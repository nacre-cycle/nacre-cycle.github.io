// Import depuis Apple Santé (0.69) : le fichier export.zip (ou export.xml) d'« Exporter toutes les données de santé ».
// Ce fichier peut peser des centaines de Mo : on le lit en flux, ligne par ligne, sans jamais le charger en entier,
// et on ne garde que les mesures du cycle. Tout reste sur le téléphone.
import type { Day, Flow } from './model.ts';
import { FLOW_RANK } from './model.ts';

const FLOW: Record<string, Flow> = { Unspecified: 'medium', Light: 'light', Medium: 'medium', Heavy: 'heavy' };
const SYM: Record<string, string> = {
  AbdominalCramps: 'cramps', Headache: 'headache', Bloating: 'bloating', BreastPain: 'breasts', Acne: 'acne', Fatigue: 'fatigue',
  LowerBackPain: 'backache', Nausea: 'nausea', Constipation: 'constipation', Diarrhea: 'diarrhea', Dizziness: 'dizziness',
  AppetiteChanges: 'appetite', HotFlashes: 'hotflash', HairLoss: 'hairloss',
};
const MUCUS: Record<string, string> = { Dry: 'dry', Sticky: 'sticky', Creamy: 'creamy', Watery: 'watery', EggWhite: 'eggwhite' };
/** Repère rapide des lignes utiles (avant de lire les attributs). */
const USEFUL = /MenstrualFlow|IntermenstrualBleeding|BasalBodyTemperature|OvulationTestResult|PregnancyTestResult|CervicalMucusQuality|NightSweats|AbdominalCramps|Headache|Bloating|BreastPain|Acne|Fatigue|LowerBackPain|Nausea|Constipation|Diarrhea|Dizziness|AppetiteChanges|HotFlashes|HairLoss/;

const attrs = (line: string) => { const o: Record<string, string> = {}; for (const m of line.matchAll(/(\w+)="([^"]*)"/g)) o[m[1]] = m[2]; return o; };

/** Lit une ligne <Record …/> d'Apple Santé et complète les jours. Retourne vrai si la ligne a servi. */
export function appleLine(line: string, days: Record<string, Day>): boolean {
  if (!line.includes('<Record') || !USEFUL.test(line)) return false;
  const a = attrs(line);
  const type = (a.type || '').replace(/^HK(Category|Quantity)TypeIdentifier/, '');
  const date = (a.startDate || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  // On garde la fin du nom de valeur (« …MenstrualFlowLight » → « Light ») : tolérant si le préfixe d'Apple varie.
  const raw = a.value || '';
  const v = (raw.match(/(NotPresent|NoChange|Unspecified|Light|Medium|Heavy|None|Mild|Moderate|Severe|Negative|LuteinizingHormoneSurge|EstrogenSurge|Positive|Indeterminate|Dry|Sticky|Creamy|Watery|EggWhite|Decreased|Increased|Present)$/) || [])[1] || raw;
  const d = () => (days[date] ||= {});
  if (type === 'MenstrualFlow') {
    const f = FLOW[v];
    if (!f) return false;
    const x = d();
    if (!x.flow || FLOW_RANK[f] > FLOW_RANK[x.flow]) x.flow = f;
    return true;
  }
  if (type === 'IntermenstrualBleeding') { const x = d(); if (!x.flow) x.flow = 'spotting'; return true; }
  if (type === 'BasalBodyTemperature') {
    let c = Number(a.value);
    if (!isFinite(c)) return false;
    if (/degF/i.test(a.unit || '')) c = (c - 32) * 5 / 9;
    if (c < 34 || c > 42) return false;
    d().temp = Math.round(c * 100) / 100;
    return true;
  }
  if (type === 'OvulationTestResult') {
    const r = v === 'Negative' ? 'neg' : v === 'LuteinizingHormoneSurge' || v === 'Positive' ? 'pos' : null;
    if (!r) return false;
    const x = d(); if (x.lh !== 'pos') x.lh = r;
    return true;
  }
  if (type === 'PregnancyTestResult') {
    const r = v === 'Negative' ? 'neg' : v === 'Positive' ? 'pos' : null;
    if (!r) return false;
    const x = d(); if (x.ptest !== 'pos') x.ptest = r;
    return true;
  }
  if (type === 'CervicalMucusQuality') { const m = MUCUS[v]; if (!m) return false; d().mucus = m; return true; }
  if (/NotPresent|NoChange/.test(v)) return false;
  if (type === 'NightSweats') { d().night = true; return true; }
  const k = type === 'AppetiteChanges' && /Decreased/.test(v) ? undefined : SYM[type]; // « appétit » de Nacre : en hausse
  if (!k) return false;
  const x = d();
  x.sym = [...new Set([...(x.sym || []), k])];
  if (v === 'Severe') x.symHi = [...new Set([...(x.symHi || []), k])];
  return true;
}

/** Début de fichier : est-ce un export d'Apple Santé ? */
export const isAppleHealth = (head: string) => /<HealthData\b|HKCategoryTypeIdentifier|HKQuantityTypeIdentifier/.test(head);

/** Lit un export Apple Santé en flux, ligne par ligne. */
export async function readAppleStream(stream: ReadableStream<Uint8Array>): Promise<{ days: Record<string, Day>; records: number; apple: boolean }> {
  const days: Record<string, Day> = {};
  const reader = stream.pipeThrough(new TextDecoderStream() as unknown as ReadableWritablePair<string, Uint8Array>).getReader();
  let buf = '', headTxt = '', records = 0, apple = false, head = true;
  for (;;) {
    const { value, done } = await reader.read();
    if (value) {
      if (head) {
        headTxt += value;
        if (headTxt.length > 2000) { apple = isAppleHealth(headTxt.slice(0, 20000)); head = false; headTxt = ''; if (!apple) { await reader.cancel(); break; } }
      }
      const lines = (buf + value).split('\n');
      buf = lines.pop() || '';
      for (const l of lines) if (appleLine(l, days)) records++;
    }
    if (done) { if (head) apple = isAppleHealth(headTxt); if (buf && appleLine(buf, days)) records++; break; }
  }
  return { days, records, apple };
}

/* ---------- ZIP (y compris ZIP64) lu par morceaux avec File.slice ---------- */
const u32 = (v: DataView, o: number) => v.getUint32(o, true);
const u16 = (v: DataView, o: number) => v.getUint16(o, true);
const u64 = (v: DataView, o: number) => Number(v.getBigUint64(o, true));
const bytes = async (f: Blob, from: number, to: number) => new DataView(await f.slice(from, to).arrayBuffer());

/** Trouve un fichier dans un ZIP et le rend en flux décompressé, sans lire le reste de l'archive. */
export async function zipEntryStream(f: Blob, nameRe: RegExp): Promise<ReadableStream<Uint8Array> | null> {
  const tailFrom = Math.max(0, f.size - 65557);
  const tail = await bytes(f, tailFrom, f.size);
  let eocd = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) if (u32(tail, i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('zip');
  let count = u16(tail, eocd + 10), cdOff = u32(tail, eocd + 16), cdSize = u32(tail, eocd + 12);
  if (cdOff === 0xffffffff || count === 0xffff || cdSize === 0xffffffff) {
    // ZIP64 : le localisateur se trouve juste avant la fin de répertoire.
    const loc = eocd - 20;
    if (loc < 0 || u32(tail, loc) !== 0x07064b50) throw new Error('zip');
    const z = await bytes(f, u64(tail, loc + 8), u64(tail, loc + 8) + 56);
    if (u32(z, 0) !== 0x06064b50) throw new Error('zip');
    count = u64(z, 32); cdSize = u64(z, 40); cdOff = u64(z, 48);
  }
  const cd = await bytes(f, cdOff, cdOff + cdSize);
  let p = 0;
  for (let n = 0; n < count && p + 46 <= cd.byteLength; n++) {
    if (u32(cd, p) !== 0x02014b50) break;
    const flags = u16(cd, p + 8), method = u16(cd, p + 10);
    let csize = u32(cd, p + 20), off = u32(cd, p + 42);
    const usize = u32(cd, p + 24);
    const nlen = u16(cd, p + 28), xlen = u16(cd, p + 30), clen = u16(cd, p + 32);
    const name = new TextDecoder().decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nlen));
    // Champ supplémentaire ZIP64 : tailles et position sur 8 octets, dans cet ordre, seulement celles marquées 0xFFFFFFFF.
    let x = p + 46 + nlen;
    const xEnd = x + xlen;
    while (x + 4 <= xEnd) {
      const id = u16(cd, x), sz = u16(cd, x + 2);
      if (id === 1) {
        let q = x + 4;
        if (usize === 0xffffffff) q += 8;
        if (csize === 0xffffffff) { csize = u64(cd, q); q += 8; }
        if (off === 0xffffffff) { off = u64(cd, q); q += 8; }
      }
      x += 4 + sz;
    }
    p = xEnd + clen;
    if (!nameRe.test(name)) continue;
    if (flags & 1) throw new Error('zip-protected');
    const lh = await bytes(f, off, off + 30);
    if (u32(lh, 0) !== 0x04034b50) throw new Error('zip');
    const start = off + 30 + u16(lh, 26) + u16(lh, 28);
    const data = f.slice(start, start + csize).stream() as ReadableStream<Uint8Array>;
    if (method === 0) return data;
    if (method === 8) return data.pipeThrough(new DecompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
    throw new Error('zip');
  }
  return null;
}

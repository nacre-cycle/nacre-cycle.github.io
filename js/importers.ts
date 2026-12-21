// Import depuis d'autres apps (Flo, Clue, drip), entièrement sur l'appareil.
// Les formats de ces apps ne sont pas tous documentés : la lecture est volontairement tolérante
// (on cherche des dates et des indications de saignement), et un résumé est montré avant de valider.
import { addDays, diff, isIso } from './core.ts';
import { FLOW_RANK, type Day, type Flow } from './model.ts';
import { isNacreCsv, readNacreCsv } from './csv.ts';

export interface ImportResult { source: 'drip' | 'clue' | 'flo' | 'apple' | 'nacre' | 'csv' | 'json' | 'unknown'; days: Record<string, Day>; periodDays: number; otherDays: number }

const pad = (n: number) => String(n).padStart(2, '0');
const localIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Lit une date ; toujours vérifiée (une date qui n'existe pas est ignorée). Les heures UTC sont ramenées à l'heure locale. */
export const toDate = (v: unknown): string | null => {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const s = String(v).trim();
  let out: string | null = null;
  // 0.70.38 : « 2026-04-01T00:00:00Z » (Flo, Apple…) = une date de calendrier écrite à minuit UTC, pas un instant :
  // la convertir à l'heure locale la ferait tomber la veille dans les Amériques.
  if (/^\d{4}-\d{2}-\d{2}T00:00(:00(\.0+)?)?(Z|[+-]00:?00)$/.test(s)) out = s.slice(0, 10);
  else if (/^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:?\d{2})$/.test(s)) {
    const d = new Date(s);
    out = isNaN(+d) ? null : localIso(d);
  } else if (/^\d{4}-\d{2}-\d{2}/.test(s)) out = s.slice(0, 10);
  else {
    const e = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (e) {
      let [a, b] = [Number(e[1]), Number(e[2])];
      // 31/12/2026 (jour d'abord) par défaut ; 12/31/2026 reconnu quand le jour dépasse 12.
      if (b > 12 && a <= 12) [a, b] = [b, a];
      out = `${e[3]}-${pad(b)}-${pad(a)}`;
    } else if (typeof v === 'number' && v > 1e11) {
      const d = new Date(v);
      out = isNaN(+d) ? null : localIso(d);
    }
  }
  return out && isIso(out) ? out : null;
};

/** Traduit une valeur de flux (texte ou nombre) vers les niveaux de Nacre. */
export function toFlow(v: unknown, dripScale = false): Flow | null {
  if (v === null || v === undefined || v === '' || v === false) return null;
  if (typeof v === 'number' || /^\d$/.test(String(v))) {
    const n = Number(v);
    if (dripScale) return (['spotting', 'light', 'medium', 'heavy'] as Flow[])[n] ?? null; // drip : 0 spotting … 3 abondant
    return n > 0 ? 'medium' : null; // échelle inconnue : 0 = rien
  }
  const s = String(v).toLowerCase().trim();
  if (/^(none|no|non|aucun|false|0)$|\bno flow\b|\bnone\b|pas de/.test(s)) return null;
  if (/spot/.test(s)) return 'spotting';
  if (/(very|super|très|tres)[ _-]?(light|léger|leger)/.test(s)) return 'light';
  if (/very|super|xheavy|très/.test(s)) return 'xheavy';
  if (/heavy|abond|strong/.test(s)) return 'heavy';
  if (/medium|moder|moyen|normal/.test(s)) return 'medium';
  if (/light|léger|leger|\blow\b|weak/.test(s)) return 'light';
  if (s === 'true' || /period|bleed|menstru|règles/.test(s)) return 'medium';
  return null;
}

const put = (days: Record<string, Day>, d: string, patch: Day) => {
  const cur = days[d] || {};
  if (patch.flow && cur.flow && FLOW_RANK[cur.flow] >= FLOW_RANK[patch.flow]) delete patch.flow;
  days[d] = { ...cur, ...patch, sym: [...new Set([...(cur.sym || []), ...(patch.sym || [])])].filter(Boolean) };
  if (!days[d].sym?.length) delete days[d].sym;
};

const SYM_MAP: [RegExp, string][] = [
  [/cramp/, 'cramps'], [/head/, 'headache'], [/bloat/, 'bloating'], [/breast|tender/, 'breasts'], [/acne|skin/, 'acne'],
  [/fatigue|tired|exhaust/, 'fatigue'], [/diarr/, 'diarrhea'], [/constip/, 'constipation'], [/digest|gas\b|stomach/, 'digestive'], [/crav/, 'cravings'], [/back/, 'backache'], [/nause/, 'nausea'],
  [/dizz|vertig/, 'dizziness'], [/migrain/, 'migraine'], [/insomn|sleepless/, 'insomnia'], [/oily/, 'oilyskin'], [/hair.?loss/, 'hairloss'], [/hot.?flash|hot.?flush/, 'hotflash'], [/appetite/, 'appetite'],
];
const symOf = (v: unknown): string[] => {
  const list = Array.isArray(v) ? v : [v];
  const out: string[] = [];
  for (const x of list) {
    const s = String(typeof x === 'object' && x ? (x as any).option ?? (x as any).name ?? '' : x).toLowerCase();
    for (const [re, k] of SYM_MAP) if (re.test(s)) out.push(k);
  }
  return out;
};

/* ---------- CSV (drip et générique) ---------- */
function splitCsv(line: string, sep: string) {
  const out: string[] = [];
  let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c;
    } else if (c === '"') q = true;
    else if (c === sep) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}

function parseCsv(text: string): ImportResult {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return summary('unknown', {}); // fichier vide (0.70.43)
  const sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : ',';
  const head = splitCsv(lines[0], sep).map((h) => h.toLowerCase());
  if (isNacreCsv(head)) return summary('nacre', readNacreCsv(text));
  const col = (re: RegExp) => head.findIndex((h) => re.test(h));
  const iDate = col(/^(date|day|jour)$/) >= 0 ? col(/^(date|day|jour)$/) : col(/date|day/);
  const iFlow = col(/bleeding\.value|^flow|flux|^period|menstru|bleed/);
  const iTemp = col(/temperature\.value|^temp/);
  const iNote = col(/note/);
  const iPain = head.findIndex((h) => /^pain/.test(h));
  const drip = head.some((h) => h.startsWith('bleeding.'));
  const days: Record<string, Day> = {};
  for (const l of lines.slice(1)) {
    const c = splitCsv(l, sep);
    const d = toDate(c[iDate]);
    if (!d) continue;
    const patch: Day = {};
    if (iFlow >= 0 && c[iFlow] !== '') {
      const f = toFlow(c[iFlow], drip);
      if (f) patch.flow = f;
    }
    if (iTemp >= 0 && c[iTemp]) {
      const t = parseFloat(c[iTemp].replace(',', '.'));
      if (t > 34 && t < 39) patch.temp = t;
    }
    if (iNote >= 0 && c[iNote]) patch.note = c[iNote];
    if (iPain >= 0) {
      const sy = head.map((h, i) => (/^pain\./.test(h) && c[i] === 'true' ? h.slice(5) : '')).filter(Boolean);
      const s = symOf(sy);
      if (s.length) patch.sym = s;
    }
    if (Object.keys(patch).length) put(days, d, patch);
  }
  return summary(drip ? 'drip' : 'csv', days);
}

/* ---------- JSON (Clue, Flo et générique) ---------- */
function parseJson(data: any): ImportResult {
  const days: Record<string, Day> = {};
  let source: ImportResult['source'] = 'json';
  const ranges: [string, string][] = [];

  const visit = (node: any, depth: number) => {
    if (depth > 8 || node === null || typeof node !== 'object') return;
    if (Array.isArray(node)) { for (const x of node) visit(x, depth + 1); return; }
    const keys = Object.keys(node);
    const lk = keys.map((k) => k.toLowerCase());
    // Début et fin de règles (Flo et autres).
    const ks = keys.find((k) => /period.?start|start.?date|^start$|cycle.?start/i.test(k));
    const ke = keys.find((k) => /period.?end|end.?date|^end$/i.test(k));
    if (ks && toDate(node[ks]) && (!ke || toDate(node[ke]))) {
      const s = toDate(node[ks])!;
      const e = ke ? toDate(node[ke])! : s;
      if (diff(s, e) >= 0 && diff(s, e) < 15) { ranges.push([s, e]); source = 'flo'; }
    }
    // Un jour avec ses valeurs (Clue ancien format : { day, period, pain… }).
    const kd = keys.find((k) => /^(day|date)$/i.test(k)) || keys.find((k) => /^(date_?time|timestamp|logged_?at|log_?date|entry_?date)$/i.test(k));
    const d = kd ? toDate(node[kd]) : null;
    if (d) {
      const patch: Day = {};
      if ('period' in node) { const f = toFlow(node.period); if (f) patch.flow = f; source = 'clue'; }
      if ('flow' in node || 'bleeding' in node) { const f = toFlow(node.flow ?? node.bleeding); if (f) patch.flow = f; }
      // Clue nouveau format : { date, type: 'period', value: { option: 'heavy' } }
      // Variantes (Flo et autres) : { date, category: 'Period', subcategory: 'Heavy' }, { name, intensity }…
      const tyRaw = [node.type, node.category, node.kind, node.event, node.name].find((x) => typeof x === 'string');
      if (tyRaw) {
        const ty = tyRaw.toLowerCase();
        const val = node.subcategory ?? node.intensity ?? node.value?.option ?? node.value;
        if (/period|bleed|flow|spotting/.test(ty)) { const f = toFlow(ty === 'spotting' ? 'spotting' : val ?? 'medium'); if (f) patch.flow = f; if (typeof node.type === 'string') source = 'clue'; }
        if (/pain|symptom|digestion|energy|skin|mind|body/.test(ty)) { const s = symOf(node.subcategory ?? node.value); if (s.length) patch.sym = s; }
        else { const s = symOf(ty); if (s.length && !/period|bleed|flow/.test(ty)) patch.sym = s; } // { name: 'cramps' }
        if (/temperature|bbt/.test(ty)) { let t = parseFloat(node.value?.value ?? node.value); if (t > 90 && t < 105) t = Math.round(((t - 32) * 5 / 9) * 100) / 100; if (t > 34 && t < 39) patch.temp = t; }
      }
      for (const k of ['pain', 'symptoms', 'tags']) if (node[k]) { const s = symOf(node[k]); if (s.length) patch.sym = [...(patch.sym || []), ...s]; }
      if (typeof node.note === 'string' || typeof node.notes === 'string') patch.note = node.note ?? node.notes;
      if (typeof node.temperature === 'number') patch.temp = node.temperature;
      if (Object.keys(patch).length) put(days, d, patch);
    }
    for (let i = 0; i < keys.length; i++) if (typeof node[keys[i]] === 'object') visit(node[keys[i]], depth + 1);
    void lk;
  };
  visit(data, 0);
  for (const [s, e] of ranges) for (let d = s; d <= e; d = addDays(d, 1)) put(days, d, { flow: 'medium' });
  return summary(Object.keys(days).length ? source : 'unknown', days);
}

export function summary(source: ImportResult['source'], days: Record<string, Day>): ImportResult {
  for (const d of Object.keys(days)) if (!isIso(d)) delete days[d];
  const periodDays = Object.values(days).filter((x) => x.flow && x.flow !== 'spotting').length;
  return { source, days, periodDays, otherDays: Object.keys(days).length - periodDays };
}

/** Lit un fichier exporté (texte). Lève une erreur si rien n'est reconnu. */
export function parseImport(text: string, name = ''): ImportResult {
  const t = text.trim();
  if (t.startsWith('{') || t.startsWith('[')) {
    let data: unknown, ok = true;
    try { data = JSON.parse(t); } catch { ok = false; } // JSON abîmé : on tente encore le tableau CSV
    if (ok) return parseJson(data);
  }
  if (/\.(csv|txt)$/i.test(name) || t.split('\n')[0].includes(',') || t.split('\n')[0].includes(';')) return parseCsv(t);
  throw new Error('format');
}

/** Fusion par date : les saisies déjà présentes gagnent, les nouvelles complètent. */
export function mergeDays(mine: Record<string, Day>, incoming: Record<string, Day>) {
  const out: Record<string, Day> = { ...mine };
  for (const d in incoming) {
    const a = mine[d];
    const b = incoming[d];
    if (!a) out[d] = { ...b };
    else if ((b.u || 0) > (a.u || 0) && b.u) out[d] = { ...a, ...b };
    else out[d] = { ...b, ...a };
  }
  return out;
}

/* ---------- ZIP (non protégé) : lecture minimale avec l'outil de décompression du navigateur ---------- */
export async function unzipTexts(buf: ArrayBuffer): Promise<{ name: string; text: string }[]> {
  const v = new DataView(buf);
  const u8 = new Uint8Array(buf);
  const out: { name: string; text: string }[] = [];
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('zip');
  const count = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  for (let n = 0; n < count; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const flags = v.getUint16(p + 8, true);
    const method = v.getUint16(p + 10, true);
    const csize = v.getUint32(p + 20, true);
    const nlen = v.getUint16(p + 28, true), xlen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true);
    const off = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + xlen + clen;
    if (flags & 1) throw new Error('zip-protected');
    if (!/\.(json|csv|cluedata|txt)$/i.test(name)) continue;
    const lnl = v.getUint16(off + 26, true), lxl = v.getUint16(off + 28, true);
    const data = u8.subarray(off + 30 + lnl + lxl, off + 30 + lnl + lxl + csize);
    let bytes: Uint8Array;
    if (method === 0) bytes = data;
    else if (method === 8) bytes = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else continue;
    out.push({ name, text: new TextDecoder().decode(bytes) });
  }
  return out;
}


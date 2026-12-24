// Import depuis Apple Santé (0.69) : le fichier XML d'« Exporter toutes les données de santé ». Son nom suit la langue du téléphone
// (export.xml, exportation.xml…) : on le reconnaît à son contenu, jamais à son nom.
// Ce fichier peut peser des centaines de Mo : on le lit en flux, ligne par ligne, sans jamais le charger en entier,
// et on ne garde que les mesures du cycle. Tout reste sur le téléphone.
import type { Day, Flow } from './model.ts';
import { FLOW_RANK } from './model.ts';
import { leave, type Left } from './formats.ts';

const FLOW: Record<string, Flow> = { Unspecified: 'medium', Light: 'light', Medium: 'medium', Heavy: 'heavy' };
const SYM: Record<string, string> = {
  AbdominalCramps: 'cramps', Headache: 'headache', Bloating: 'bloating', BreastPain: 'breasts', Acne: 'acne', Fatigue: 'fatigue',
  LowerBackPain: 'backache', Nausea: 'nausea', Constipation: 'constipation', Diarrhea: 'diarrhea', Dizziness: 'dizziness',
  AppetiteChanges: 'appetite', HotFlashes: 'hotflash', HairLoss: 'hairloss', Chills: 'chills', DrySkin: 'dryskin',
};
const MUCUS: Record<string, string> = { Dry: 'dry', Sticky: 'sticky', Creamy: 'creamy', Watery: 'watery', EggWhite: 'eggwhite' };
/** Repère rapide des lignes utiles (avant de lire les attributs). */
const USEFUL = /MenstrualFlow|IntermenstrualBleeding|BasalBodyTemperature|OvulationTestResult|PregnancyTestResult|CervicalMucusQuality|NightSweats|AbdominalCramps|Headache|Bloating|BreastPain|Acne|Fatigue|LowerBackPain|Nausea|Constipation|Diarrhea|Dizziness|AppetiteChanges|HotFlashes|HairLoss|Chills|DrySkin/;
/** Suivi du cycle et sexualité qu'Apple note et que Nacre ne reprend pas : on le dit (le reste, pas ou sommeil, n'est pas du suivi des règles). */
const OTHER: Record<string, string> = {
  SexualActivity: 'sex', Contraceptive: 'contra', ProgesteroneTestResult: 'tests', Pregnancy: 'other', Lactation: 'other', MoodChanges: 'mood', SleepChanges: 'sleep',
  PelvicPain: 'pain', VaginalDryness: 'sym', BladderIncontinence: 'sym', MemoryLapse: 'sym', Vomiting: 'sym',
};
const OTHER_RE = new RegExp(`TypeIdentifier(${Object.keys(OTHER).join('|')})"`);
/** Ce que la lecture a vu sans pouvoir le reprendre tel quel : `left` (laissé de côté) et `vague` (jours de règles sans quantité). */
export interface AppleSeen { left: Left; vague: Set<string> }

const attrs = (line: string) => { const o: Record<string, string> = {}; for (const m of line.matchAll(/(\w+)="([^"]*)"/g)) o[m[1]] = m[2]; return o; };

/** Lit une ligne <Record …/> d'Apple Santé et complète les jours. Retourne vrai si la ligne a servi. */
export function appleLine(line: string, days: Record<string, Day>, seen?: AppleSeen): boolean {
  if (!line.includes('<Record')) return false;
  const useful = USEFUL.test(line), extra = !useful && seen ? OTHER_RE.exec(line)?.[1] : '';
  if (!useful && !extra) return false;
  const a = attrs(line);
  const type = (a.type || '').replace(/^HK(Category|Quantity)TypeIdentifier/, '');
  const date = (a.startDate || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  // On garde la fin du nom de valeur (« …MenstrualFlowLight » → « Light ») : tolérant si le préfixe d'Apple varie.
  const raw = a.value || '';
  const v = (raw.match(/(NotPresent|NoChange|Unspecified|Light|Medium|Heavy|None|Mild|Moderate|Severe|Negative|LuteinizingHormoneSurge|EstrogenSurge|Positive|Indeterminate|Dry|Sticky|Creamy|Watery|EggWhite|Decreased|Increased|Present)$/) || [])[1] || raw;
  const d = () => (days[date] ||= {});
  const skip = (cat: string) => { leave(seen?.left, cat, date); return false; };
  if (extra) return /NotPresent|NoChange/.test(v) ? false : skip(OTHER[extra]);
  if (type === 'MenstrualFlow') {
    const f = FLOW[v];
    if (!f) return v === 'None' ? false : skip('flow');
    const x = d();
    // « Non précisé » n'est pas « moyen » : une vraie quantité notée le même jour passe avant.
    if (v === 'Unspecified') { if (!x.flow || x.flow === 'spotting') { x.flow = f; seen?.vague.add(date); } return true; }
    if (!x.flow || seen?.vague.delete(date) || FLOW_RANK[f] > FLOW_RANK[x.flow]) x.flow = f;
    return true;
  }
  if (type === 'IntermenstrualBleeding') { const x = d(); if (!x.flow) x.flow = 'spotting'; return true; }
  if (type === 'BasalBodyTemperature') {
    let c = Number(a.value);
    if (/degF/i.test(a.unit || '')) c = (c - 32) * 5 / 9;
    if (!(c >= 34 && c <= 42)) return skip('temp');
    d().temp = Math.round(c * 100) / 100;
    return true;
  }
  if (type === 'OvulationTestResult') {
    const r = v === 'Negative' ? 'neg' : v === 'LuteinizingHormoneSurge' || v === 'Positive' ? 'pos' : null;
    if (!r) return skip('tests');
    const x = d(); if (x.lh !== 'pos') x.lh = r;
    return true;
  }
  if (type === 'PregnancyTestResult') {
    const r = v === 'Negative' ? 'neg' : v === 'Positive' ? 'pos' : null;
    if (!r) return skip('tests');
    const x = d(); if (x.ptest !== 'pos') x.ptest = r;
    return true;
  }
  if (type === 'CervicalMucusQuality') { const m = MUCUS[v]; if (!m) return skip('mucus'); d().mucus = m; return true; }
  if (/NotPresent|NoChange/.test(v)) return false;
  if (type === 'NightSweats') { d().night = true; return true; }
  const k = type === 'AppetiteChanges' && /Decreased/.test(v) ? undefined : SYM[type]; // « appétit » de Nacre : en hausse
  if (!k) return type === 'AppetiteChanges' && skip('sym');
  const x = d();
  x.sym = [...new Set([...(x.sym || []), k])];
  if (v === 'Severe') x.symHi = [...new Set([...(x.symHi || []), k])];
  return true;
}

/** Début de fichier : est-ce un export d'Apple Santé ? */
export const isAppleHealth = (head: string) => /<(?:!DOCTYPE )?HealthData\b|HKCategoryTypeIdentifier|HKQuantityTypeIdentifier/.test(head);

/** Lit un export Apple Santé en flux, ligne par ligne. `onApple` : le fichier est bien un export d'Apple Santé ; `alive` : faux si la personne a fermé l'écran, on arrête de lire. */
export async function readAppleStream(stream: ReadableStream<Uint8Array>, o: { onApple?: () => void; alive?: () => boolean } = {}): Promise<{ days: Record<string, Day>; records: number; apple: boolean } & AppleSeen> {
  const days: Record<string, Day> = {}, seen: AppleSeen = { left: new Map(), vague: new Set() };
  const reader = stream.getReader(), dec = new TextDecoder();
  let buf = '', headTxt = '', records = 0, apple = false, head = true;
  for (;;) {
    const { value: part, done } = await reader.read(), value = dec.decode(part, { stream: !done });
    if (value) {
      if (head) {
        headTxt += value;
        apple = isAppleHealth(headTxt.slice(0, 20000));
        if (apple || headTxt.length > 20000) { head = false; headTxt = ''; if (apple) o.onApple?.(); }
        if (!head && !apple) { await reader.cancel(); break; }
      }
      const lines = (buf + value).split('\n');
      buf = lines.pop() || '';
      if (buf.length > 1e6) buf = ''; // une « ligne » d'un million de signes : fichier abîmé, on ne la garde pas en mémoire
      for (const l of lines) if (appleLine(l, days, seen)) records++;
      if (o.alive && !o.alive()) { await reader.cancel(); break; }
    }
    if (done) { if (buf && appleLine(buf, days, seen)) records++; break; }
  }
  return { days, records, apple, ...seen };
}

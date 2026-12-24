// Formats d'export des autres apps (0.93), lus dans le code public d'outils qui les ouvrent déjà (aucune app ne publie le sien) :
// Flo : github.com/BOBER3r/flo-export-mcp, CodeWithCJ/SparkyFitness, lino-zurmuehl/FLux · Clue : fabfabretti/clue-to-drip, Syns369/opencycle,
// saverkamp/spoton-data-conversions (ancien) · drip : gitlab.com/bloodyhealth/drip · Mensinator : EmmaTellblom/Mensinator · Peri : IraSoro/peri.
// Calcul pur, testé par tests/truth.js avec des fichiers fabriqués : jamais vérifié sur un vrai export.
import { addDays, diff, today } from './core.ts';
import { t } from './i18n.ts';
import type { Day, Flow } from './model.ts';

/** Les listes d'un jour, écrites ici avec une seule valeur. */
const LISTS = ['sym', 'mood', 'painAreas', 'prod', 'meds', 'sexy'] as const;
type Lists = (typeof LISTS)[number];
type Patch = { [k in Lists]?: string } & Partial<Omit<Day, Lists>>;
type Map2 = Record<string, Record<string, Patch | null>>;

/** Ce que le fichier contient et que Nacre ne reprend pas : catégorie → jours. Jamais le contenu lui-même, une note reste privée. */
export type Left = Map<string, Set<string>>;
export function leave(l: Left | undefined, cat: string, day: string) {
  if (!l || (cat !== 'date' && day > today())) return; // un jour futur est déjà compté à part
  const x = l.get(cat) || new Set<string>();
  l.set(cat, x.add(day));
}
/** Le nom d'une rubrique, dans n'importe quelle app, vers une catégorie que l'écran sait nommer. */
const CATS: [RegExp, string][] = [
  [/temperature|bbt/, 'temp'], [/^(period|spotting|flow|bleed)/, 'flow'], [/test/, 'tests'], [/^sex|libido|drive/, 'sex'], [/control|contracep|^(pill|iud|ring|patch|implant|injection)$/, 'contra'],
  [/^collection/, 'prod'], [/medic/, 'meds'], [/sleep/, 'sleep'], [/weight/, 'weight'], [/exercise|sport|activity/, 'act'], [/appoint/, 'visits'], [/note|^personal$/, 'note'], [/tags?$/, 'tags'],
  [/discharge|fluid|mucus/, 'mucus'], [/feeling|mood|mind|mental|emotion/, 'mood'], [/energy/, 'energy'], [/^pain/, 'pain'], [/symptom|digest|stool|poop|skin|hair|craving|ailment|pms/, 'sym'],
];
export const catOf = (name: string) => CATS.find(([re]) => re.test(name))?.[1] || 'other';
/** Une réponse qui ne dit rien n'est pas une perte. */
const NOTHING = /^(?:|no|none|nothing)$/;
/** La traduction d'une réponse, null si elle est écartée exprès, undefined si Nacre ne la connaît pas. */
const look = (m: Map2, a: string, b: string): Patch | null | undefined => (Object.hasOwn(m, a) && Object.hasOwn(m[a], b) ? m[a][b] : undefined);
/** null : reconnu, volontairement laissé de côté (« peau nette » n'est pas un symptôme). */
const FLO: Map2 = {
  symptom: { drawingpain: { sym: 'cramps' }, cramps: { sym: 'cramps' }, abdominalpain: { painAreas: 'belly' }, lowerabdominalpain: { painAreas: 'lowbelly' }, tenderbreasts: { sym: 'breasts' }, breasttenderness: { sym: 'breasts' }, headache: { sym: 'headache' }, backache: { sym: 'backache' }, acne: { sym: 'acne' }, fatigue: { sym: 'fatigue' }, bloating: { sym: 'bloating' }, nausea: { sym: 'nausea' }, cravings: { sym: 'cravings' }, insomnia: { sym: 'insomnia' }, diarrhea: { sym: 'diarrhea' }, increasedappetite: { sym: 'appetite' }, vaginaldryness: { sym: 'dryness' }, vaginalitching: { sym: 'vitch' }, constipation: { sym: 'constipation' }, nightsweats: { night: true }, spotting: { flow: 'spotting' }, everythingfine: null, feelgood: null },
  mood: { calm: { mood: 'calm' }, happy: { mood: 'happy' }, energetic: { energy: 3 }, sad: { mood: 'sad' }, depressed: { mood: 'sad' }, angry: { mood: 'angry' }, irritable: { mood: 'irritable' }, irritated: { mood: 'irritable' }, anxious: { mood: 'anxious' }, panic: { mood: 'anxious' }, obsessivethoughts: { mood: 'anxious' }, swings: { mood: 'swings' }, moodswings: { mood: 'swings' }, sensitive: { mood: 'sensitive' }, veryselfcritical: { mood: 'sensitive' }, feelingguilty: { mood: 'guilty' }, apathetic: { mood: 'unmotivated' }, lowenergy: { mood: 'low' }, tired: { sym: 'fatigue' }, stressed: { stress: 3 } },
  fluid: { dry: { mucus: 'dry' }, sticky: { mucus: 'sticky' }, creamy: { mucus: 'creamy' }, watery: { mucus: 'watery' }, eggwhite: { mucus: 'eggwhite' }, clumpywhite: { dis: 'unusual' }, gray: { dis: 'unusual' }, green: { dis: 'unusual' }, yellow: { dis: 'unusual' }, unusualodor: { dis: 'unusual' }, bloody: { flow: 'spotting' } },
  sex: { sexprotected: { sex: 'protected' }, protectedsex: { sex: 'protected' }, protected: { sex: 'protected' }, sexunprotected: { sex: 'unprotected' }, unprotectedsex: { sex: 'unprotected' }, unprotected: { sex: 'unprotected' }, nonedrive: { libido: 1 }, lowdrive: { libido: 1 }, lowsexdrive: { libido: 1 }, neutraldrive: { libido: 2 }, highdrive: { libido: 3 }, highsexdrive: { libido: 3 } },
  sexdrive: { none: { libido: 1 }, nonedrive: { libido: 1 }, low: { libido: 1 }, lowdrive: { libido: 1 }, lowsexdrive: { libido: 1 }, neutral: { libido: 2 }, neutraldrive: { libido: 2 }, high: { libido: 3 }, highdrive: { libido: 3 }, highsexdrive: { libido: 3 } },
  ovulationtest: { positive: { lh: 'pos' }, negative: { lh: 'neg' } },
  pregnancytest: { positive: { ptest: 'pos' }, negative: { ptest: 'neg' } },
  disturber: { stress: { stress: 3 } },
};
const CLUE: Map2 = {
  period: { light: { flow: 'light' }, medium: { flow: 'medium' }, heavy: { flow: 'heavy' }, very_heavy: { flow: 'xheavy' } },
  pain: { period_cramps: { sym: 'cramps' }, lower_back: { sym: 'backache' }, breast_tenderness: { sym: 'breasts' }, headache: { sym: 'headache' }, migraine: { sym: 'migraine' }, migraine_with_aura: { sym: 'migraine' }, ovulation: { sym: 'spotting_pain' }, pain_free: { pain: 0 } },
  feelings: { happy: { mood: 'happy' }, sad: { mood: 'sad' }, angry: { mood: 'angry' }, anxious: { mood: 'anxious' }, sensitive: { mood: 'sensitive' }, fine: { mood: 'calm' }, mood_swings: { mood: 'swings' }, irritable: { mood: 'irritable' }, confident: { mood: 'confident' } },
  mind: { stressed: { stress: 3 }, brain_fog: { sym: 'brainfog' }, unmotivated: { mood: 'unmotivated' } },
  energy: { low_energy: { energy: 1 }, exhausted: { sym: 'fatigue', energy: 1 }, tired: { sym: 'fatigue', energy: 1 }, ok: { energy: 2 }, energetic: { energy: 3 }, fully_energized: { energy: 3 } },
  digestion: { bloated: { sym: 'bloating' }, gassy: { sym: 'gas' }, nauseous: { sym: 'nausea' } },
  skin: { acne: { sym: 'acne' }, oily: { sym: 'oilyskin' }, oily_skin: { sym: 'oilyskin' }, good: null, ok: null, good_skin: null, dry_skin: { sym: 'dryskin' } },
  discharge: { none: { mucus: 'dry' }, sticky: { mucus: 'sticky' }, creamy: { mucus: 'creamy' }, watery: { mucus: 'watery' }, egg_white: { mucus: 'eggwhite' }, atypical: { dis: 'unusual' } },
  sex_life: { protected: { sex: 'protected' }, unprotected: { sex: 'unprotected' }, withdrawal: { sex: 'unprotected' }, no_sex_today: { sex: 'none' }, high_sex_drive: { libido: 3 }, low_sex_drive: { libido: 1 }, painful_intercourse: { sexy: 'sexpain' }, masturbation: { sexy: 'solo' } },
  tests: { ovulation_positive: { lh: 'pos' }, ovulation_negative: { lh: 'neg' }, pregnancy_positive: { ptest: 'pos' }, pregnancy_negative: { ptest: 'neg' } },
  birth_control_pill: { taken: { pill: 'taken' } },
  sleep_quality: { trouble_falling_asleep: { sym: 'insomnia' }, night_sweats: { night: true } },
  medication: { pain_killer: { meds: 'painkiller' }, antibiotic: { meds: 'other' }, antihistamine: { meds: 'other' }, cold_flu: { meds: 'other' } },
  // Noms courts : pas encore vus dans un vrai fichier ; ceux de l'ancien format sont acceptés aussi (voir clue).
  collection_method: { tampon: { prod: 'tampon' }, menstrual_cup: { prod: 'cup' }, pad: { prod: 'pad' }, panty_liner: { prod: 'liner' } },
};
const CLUE_OLD: Map2 = {
  period: { spotting: { flow: 'spotting' }, light: { flow: 'light' }, medium: { flow: 'medium' }, heavy: { flow: 'heavy' } },
  pain: { cramps: { sym: 'cramps' }, headache: { sym: 'headache' }, ovulation_pain: { sym: 'spotting_pain' }, tender_breasts: { sym: 'breasts' } },
  mood: { happy: { mood: 'happy' }, sad: { mood: 'sad' }, sensitive: { mood: 'sensitive' } },
  mental: { calm: { mood: 'calm' }, stressed: { stress: 3 } },
  energy: { energized: { energy: 3 }, high: { energy: 3 }, low: { energy: 1 }, exhausted: { energy: 1, sym: 'fatigue' } },
  digestion: { bloated: { sym: 'bloating' }, gassy: { sym: 'gas' }, nauseated: { sym: 'nausea' }, great_digestion: null },
  poop: { constipated: { sym: 'constipation' }, diarrhea: { sym: 'diarrhea' } },
  skin: { acne_skin: { sym: 'acne' }, oily_skin: { sym: 'oilyskin' }, dry_skin: { sym: 'dryskin' }, good_skin: null },
  craving: { carbs_craving: { sym: 'cravings' }, chocolate_craving: { sym: 'cravings' }, salty_craving: { sym: 'cravings' }, sweet_craving: { sym: 'cravings' } },
  fluid: { 'egg-white': { mucus: 'eggwhite' }, sticky: { mucus: 'sticky' }, creamy: { mucus: 'creamy' }, atypical: { dis: 'unusual' } },
  sex: { protected: { sex: 'protected' }, unprotected: { sex: 'unprotected' }, withdrawal: { sex: 'unprotected' }, high_sex_drive: { libido: 3 } },
  test: { ovulation_test_pos: { lh: 'pos' }, ovulation_test_neg: { lh: 'neg' }, pregnancy_test_pos: { ptest: 'pos' }, pregnancy_test_neg: { ptest: 'neg' } },
  pill: { taken: { pill: 'taken' }, late: { pill: 'taken' }, double: { pill: 'taken' }, missed: { pill: 'missed' } },
  collection_method: { menstrual_cup_collection_method: { prod: 'cup' }, pad_collection_method: { prod: 'pad' }, panty_liner_collection_method: { prod: 'liner' }, tampon_collection_method: { prod: 'tampon' } },
};
/** Colonnes de drip : valeur chiffrée, ou vrai/faux. */
export const DRIP: Map2 = {
  'bleeding.value': { '0': { flow: 'spotting' }, '1': { flow: 'light' }, '2': { flow: 'medium' }, '3': { flow: 'heavy' } },
  'mucus.feeling': { '0': { mucus: 'dry' }, '1': null, '2': { mucus: 'watery' }, '3': { mucus: 'watery' } },
  'mucus.texture': { '0': null, '1': { mucus: 'creamy' }, '2': { mucus: 'eggwhite' } },
  'desire.value': { '0': { libido: 1 }, '1': { libido: 2 }, '2': { libido: 3 } },
  true: { 'pain.cramps': { sym: 'cramps' }, 'pain.ovulationPain': { sym: 'spotting_pain' }, 'pain.headache': { sym: 'headache' }, 'pain.backache': { sym: 'backache' }, 'pain.nausea': { sym: 'nausea' }, 'pain.tenderBreasts': { sym: 'breasts' }, 'pain.migraine': { sym: 'migraine' }, 'mood.happy': { mood: 'happy' }, 'mood.sad': { mood: 'sad' }, 'mood.stressed': { stress: 3 }, 'mood.balanced': { mood: 'calm' }, 'mood.fine': { mood: 'calm' }, 'mood.anxious': { mood: 'anxious' }, 'mood.energetic': { energy: 3 }, 'mood.fatigue': { sym: 'fatigue' }, 'mood.angry': { mood: 'angry' } },
};

type Read = { source: 'flo' | 'clue' | 'json'; days: [string, Day][]; left: Left; /** Jours de règles dont le fichier ne dit pas la quantité (ils ne sont pas dans `days`). */ vague: Set<string> };
type ToDate = (v: unknown) => string | null;
const FLOWS: Flow[] = ['spotting', 'light', 'medium', 'heavy'];
/** Les listes d'un jour sont des tableaux ; le reste est repris tel quel. */
export function toDay(p: Patch): Day {
  const out: any = { ...p };
  for (const k of LISTS) if (p[k]) out[k] = [p[k]];
  return out;
}
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);
const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const celsius = (v: number, isC = v < 60) => Math.round((isC ? v : ((v - 32) * 5) / 9) * 100) / 100;
/** Des règles du `s` au `e` ; au-delà de 44 jours, la fin est une erreur : on ne garde que le début. Jamais dans le futur. */
function period(out: Read['days'], vague: Set<string>, s: string, e: string | null, level?: (i: number) => Flow | undefined) {
  const T = today(), end = !e || diff(s, e) < 0 || diff(s, e) > 44 ? s : e > T ? T : e;
  for (let d = s, i = 0; d <= end; d = addDays(d, 1), i++) { const flow = level?.(i); if (flow) out.push([d, { flow }]); else vague.add(d); }
}

function flo(data: any, date: ToDate): Read | null {
  const op = isObj(data.operationalData) ? data.operationalData : {};
  const cycles = arr(op.cycles), notes = arr(op.notes), events = [...arr(op.point_events_manual_v2), ...arr(data.point_events_manual_v2), ...arr(data.pointEventsManualData?.point_events_manual_v2)];
  if (!cycles.length && !notes.length && !events.length) return null;
  const out: Read['days'] = [], left: Left = new Map(), vague = new Set<string>();
  for (const c of cycles) {
    const s = isObj(c) ? date(c.period_start_date) : null;
    if (!s) continue;
    let lv: Record<string, number> = {};
    try { lv = typeof c.period_intensity === 'string' ? JSON.parse(c.period_intensity) : c.period_intensity || {}; } catch { /* intensité illisible : quantité non précisée */ }
    period(out, vague, s, date(c.period_end_date), (i) => FLOWS[lv[i]]);
  }
  for (const n of notes) { const d = isObj(n) ? date(n.date) : null; if (d && typeof n.text === 'string' && n.text.trim()) out.push([d, { note: n.text.trim() }]); }
  for (const e of events) {
    if (!isObj(e)) continue;
    const d = date(e.local_date) || date(e.date), cat = letters(e.category), sub = letters(e.subcategory);
    if (!d) { leave(left, 'date', String(e.local_date ?? e.date ?? '').slice(0, 30)); continue; }
    if (cat === 'period') { const n = Number(e.value), flow = (e.value !== undefined && e.value !== null && FLOWS[n]) || (/spot|light|medium|heavy/.exec(sub)?.[0].replace('spot', 'spotting') as Flow); if (flow) out.push([d, { flow }]); else vague.add(d); continue; }
    const t = Number(e.value);
    if (/bbt|temperature/.test(cat)) { const c = celsius(t); if (c > 34 && c < 42) out.push([d, { temp: c }]); else leave(left, 'temp', d); continue; }
    const p = look(FLO, cat, sub);
    if (p) out.push([d, toDay(p)]);
    else if (p === undefined && cat && !/^(no|none|nothing)$/.test(sub)) leave(left, catOf(cat), d);
  }
  return { source: 'flo', days: out, left, vague };
}
/** « High Sex Drive », « HighSexDrive » et « high_sex_drive » : la même réponse. */
const letters = (v: unknown) => String(v ?? '').toLowerCase().replace(/[^a-z]/g, '');
/** Export texte de Flo : « Period start date: … / Period end date: … ». */
export function floText(t: string, date: ToDate): Read | null {
  if (!/period start date\s*:/i.test(t)) return null;
  const out: Read['days'] = [], left: Left = new Map(), vague = new Set<string>();
  for (const b of t.split(/-{5,}/)) { const s = date(/period start date\s*:\s*(\S+)/i.exec(b)?.[1]); if (s) period(out, vague, s, date(/period end date\s*:\s*(\S+)/i.exec(b)?.[1])); }
  // « 2026-03-02 09:00:00 - Mood - Mood swings »
  for (const line of t.split('\n')) {
    const m = /\d{4}-\d{2}-\d{2}/.exec(line), d = m && date(m[0]);
    if (!d) continue;
    const seg = line.slice(m.index + 10).split('-').map(letters), i = seg.findIndex((x) => Object.hasOwn(FLO, x));
    if (i < 0) { if (seg.length > 2 && seg[seg.length - 2]) leave(left, catOf(seg[seg.length - 2]), d); continue; }
    const p = look(FLO, seg[i], seg.slice(i + 1).join(''));
    if (p) out.push([d, toDay(p)]);
    else if (p === undefined && i < seg.length - 1) leave(left, catOf(seg[i]), d);
  }
  return { source: 'flo', days: out, left, vague };
}

const isClueRow = (x: any) => isObj(x) && typeof x.type === 'string' && typeof x.date === 'string' && 'value' in x;
/** Réponses de Clue sans équivalent dans Nacre, gardées en étiquette avec un mot de tous les jours. */
const clueTag = (ty: string, opt: string) => (ty === 'pms' && opt === 'yes' ? t('Syndrome prémenstruel') : '');
function clue(rows: any[], date: ToDate, sym: (v: unknown) => string[]): Read {
  const out: Read['days'] = [], left: Left = new Map();
  for (const r of rows) {
    const d = date(r.date), ty = r.type.toLowerCase();
    if (!d) { leave(left, 'date', r.date.slice(0, 30)); continue; }
    if (ty === 'spotting') { out.push([d, { flow: 'spotting' }]); continue; }
    if (/^cravings?$/.test(ty)) { out.push([d, { sym: ['cravings'] }]); continue; }
    if (r.value === null) leave(left, catOf(ty), d);
    for (const v of arr(r.value)) {
      const o: Record<string, any> = isObj(v) ? v : { option: v }, opt = String(o.option ?? '').toLowerCase(), old = ty === 'collection_method' && /_method$/.test(opt), p = look(old ? CLUE_OLD : CLUE, ty, opt), tag = clueTag(ty, opt);
      const deg = typeof o.celsius === 'number' ? celsius(o.celsius) : typeof o.fahrenheit === 'number' ? celsius(o.fahrenheit, false) : ty === 'bbt' && typeof v === 'number' ? celsius(v) : 0;
      // Clue ne donne une force qu'aux douleurs.
      const push = (x: Day) => out.push([d, ty === 'pain' && x.sym && o.extent?.severity === 'severe' ? { ...x, symHi: x.sym } : x]);
      if (p) push(toDay(p));
      else if (p === null) continue;
      else if (deg > 34 && deg < 42) push({ temp: deg, ...(o.excluded ? { tempOut: true } : {}) });
      else if (/sleep/.test(ty) && typeof o.minutes === 'number') push({ sleepH: Math.round(o.minutes / 60) });
      else if (/weight/.test(ty) && typeof o.kilograms === 'number') push({ weight: o.kilograms });
      else if (/^notes?$/.test(ty) && typeof (o.text ?? o.option) === 'string') { const note = (o.text ?? o.option).trim(); if (note) push({ note }); }
      else if (ty === 'period' && /spot|light|medium|heavy/.test(opt)) push({ flow: /spot/.test(opt) ? 'spotting' : /very|super/.test(opt) ? 'xheavy' : (/light|medium|heavy/.exec(opt)![0] as Flow) });
      else if (/^(pain|digestion|stool|hair|ailments?)$/.test(ty) && sym(opt).length) push({ sym: sym(opt) });
      else if (/^(tags?|custom_tags?)$/.test(ty) && opt) push({ tags: [opt.slice(0, 30)] });
      else if (tag) push({ tags: [tag] });
      else if (!isObj(v) || 'option' in v ? !NOTHING.test(opt) : Object.keys(v).length) leave(left, catOf(ty), d);
    }
  }
  return { source: 'clue', days: out, left, vague: new Set() };
}
function clueOld(rows: any[], date: ToDate): Read {
  const out: Read['days'] = [], left: Left = new Map();
  for (const r of rows) {
    const d = isObj(r) ? date(r.day) : null;
    if (!d) { if (isObj(r)) leave(left, 'date', String(r.day).slice(0, 30)); continue; }
    for (const k in r) {
      if (k === 'bbt' && isObj(r[k]) && typeof r[k].temperature === 'number') out.push([d, { temp: celsius(r[k].temperature, r[k].is_celsius !== false), ...(r[k].is_questionable ? { tempOut: true } : {}) }]);
      else if (k === 'tags') { const t = arr(r[k]).filter((x) => typeof x === 'string' && x.trim()).map((x: string) => x.trim().slice(0, 30)); if (t.length) out.push([d, { tags: t }]); }
      else if (/^(note|notes|personal)$/.test(k) && typeof r[k] === 'string') out.push([d, { note: r[k] }]);
      else for (const v of arr(r[k])) { const opt = String(v).toLowerCase(), p = look(CLUE_OLD, k, opt); if (p) out.push([d, toDay(p)]); else if (p === undefined && k !== 'day' && typeof v === 'string' && !NOTHING.test(opt)) leave(left, catOf(k), d); }
    }
  }
  return { source: 'clue', days: out, left, vague: new Set() };
}
function mensinator(data: any, date: ToDate, sym: (v: unknown) => string[]): Read {
  const out: Read['days'] = [], left: Left = new Map(), vague = new Set<string>(), name: Record<string, string> = {};
  for (const s of arr(data.symptoms)) if (isObj(s)) name[String(s.id)] = String(s.symptom_name || '');
  const level: Record<string, Flow> = {};
  for (const x of arr(data.symptom_date)) {
    const d = isObj(x) ? date(x.symptom_date) : null, n = d ? name[String(x.symptom_id)] || '' : '';
    if (!d || !n) continue;
    const f = /^(heavy|medium|light)[_ ]?flow$/i.exec(n);
    if (f) level[d] = f[1].toLowerCase() as Flow; else { const k = sym(n); if (k.length) out.push([d, { sym: k }]); else leave(left, 'sym', d); }
  }
  for (const p of arr(data.periods)) { const d = isObj(p) ? date(p.date) : null; if (d && level[d]) out.push([d, { flow: level[d] }]); else if (d) vague.add(d); }
  return { source: 'json', days: out, left, vague };
}
function peri(rows: any[], date: ToDate): Read {
  const out: Read['days'] = [], vague = new Set<string>();
  for (const c of rows) { const s = date(c.startDate), n = Math.round(Number(c.periodLength)) || 1; if (s) period(out, vague, s, addDays(s, Math.min(44, Math.max(1, n)) - 1)); }
  return { source: 'json', days: out, left: new Map(), vague };
}

/** Un export reconnu à sa structure, ou null (le lecteur général prend alors le relais). */
export function knownFormat(data: any, date: ToDate, sym: (v: unknown) => string[]): Read | null {
  let r: Read | null = null;
  if (isObj(data)) {
    if (data.operationalData || data.point_events_manual_v2 || data.pointEventsManualData) r = flo(data, date);
    else if (Array.isArray(data.periods) && Array.isArray(data.symptom_date)) r = mensinator(data, date, sym);
    else if (Array.isArray(data.cycles) && data.cycles.length && data.cycles.every((c: any) => isObj(c) && 'startDate' in c && 'periodLength' in c)) r = peri(data.cycles, date);
    else if (Array.isArray(data.data) && data.data.length && data.data.every((x: any) => isObj(x) && typeof x.day === 'string')) r = clueOld(data.data, date);
    else { const list = Object.values(data).find((v) => Array.isArray(v) && v.length && v.every(isClueRow)) as any[] | undefined; if (list && list.some((x) => CLUE[x.type.toLowerCase()])) r = clue(list, date, sym); }
  } else if (Array.isArray(data) && data.length && data.every(isClueRow) && data.some((x) => CLUE[x.type.toLowerCase()])) r = clue(data, date, sym);
  return r && (r.days.length || r.vague.size) ? r : null;
}

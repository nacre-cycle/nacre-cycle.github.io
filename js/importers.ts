// Import depuis d'autres apps (Flo, Clue, drip), entièrement sur l'appareil.
// Les formats de ces apps ne sont pas tous documentés : la lecture est volontairement tolérante
// (on cherche des dates et des indications de saignement), et un résumé est montré avant de valider.
import { addDays, diff, isIso, today } from './core.ts';
import { isCalmDay, isEmptyDay, overCalm, FLOW_RANK, type Day, type Flow } from './model.ts';
import { DRIP, floText, knownFormat, leave, toDay, type Left } from './formats.ts';
import { csvRecords, isNacreCsv, readNacreCsv } from './csv.ts';

export interface ImportResult { source: 'drip' | 'clue' | 'flo' | 'apple' | 'samsung' | 'nacre' | 'csv' | 'json' | 'unknown'; days: Record<string, Day>; periodDays: number; otherDays: number; /** Dates lues dans l'autre ordre (jour/mois), quand le fichier ne permet pas de trancher. */ alt?: ImportResult; sample?: string; mf?: boolean; /** Jours écartés (dates futures ou impossibles). */ lost?: number; /** Valeurs de flux que Nacre ne comprend pas : montrées avant d'importer. */ unread?: string[];
  /** Ce que le fichier contient et que Nacre laisse de côté : catégorie (ou titre de colonne) → jours. */ left?: Left; /** Format deviné : d'autres informations ont pu échapper à la lecture. */ guess?: boolean;
  /** Jours de règles dont le fichier ne donne pas la quantité (notés « moyen »). */ vague?: Set<string>; /** Fichiers du ZIP illisibles ou trop gros. */ skipped?: number }

const pad = (n: number) => String(n).padStart(2, '0');
const localIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Lit une date ; toujours vérifiée (une date qui n'existe pas est ignorée). Les heures UTC sont ramenées à l'heure locale. */
export const toDate = (v: unknown): string | null => {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const s = String(v).trim().replace(/^(\d{1,2}[./]\d{1,2}[./])(\d{2})(?=$|[ T,])/, (m, a, b) => (yearFirst ? m : a + '20' + b)); // « 8/12/26 » ; avec des tirets, l'année peut être devant : on n'invente pas
  let out: string | null = null;
  // 0.70.38 : « 2026-04-01T00:00:00Z » (Flo, Apple…) = une date de calendrier écrite à minuit UTC, pas un instant :
  // la convertir à l'heure locale la ferait tomber la veille dans les Amériques.
  if (/^\d{4}-\d{2}-\d{2}T00:00(:00(\.0+)?)?(Z|[+-]00:?00)$/.test(s)) out = s.slice(0, 10);
  else if (/^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:?\d{2})$/.test(s)) {
    const d = new Date(s);
    out = isNaN(+d) ? null : localIso(d);
  } else if (/^\d{4}-\d{2}-\d{2}/.test(s)) out = s.slice(0, 10);
  else {
    const e = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:[ T,].*)?$/); // avec ou sans heure
    if (e) {
      let [a, b] = [Number(e[1]), Number(e[2])];
      if (monthFirst) [a, b] = [b, a];
      if (b > 12 && a <= 12) [a, b] = [b, a];
      out = `${e[3]}-${pad(b)}-${pad(a)}`;
    } else if (typeof v === 'number' && v > 1e11) {
      const d = new Date(v);
      out = isNaN(+d) ? null : localIso(d);
    }
  }
  return out && isIso(out) ? out : null;
};

/** L'ordre jour/mois se décide une fois pour tout le fichier (0.90) : ligne par ligne, « 03/10, 03/11, 03/13 » donnait trois mois différents.
 * Un nombre au-dessus de 12 tranche ; sinon on propose l'ordre où les dates se suivent de plus près, et l'app demande (`sure: false`). */
let monthFirst = false;
/** « 26/12/08, 26/12/09, 26/12/10 » : l'année est devant. On ne lit pas plutôt que d'inventer des règles de 2008. */
let yearFirst = false;
const yearsFront = (v: string[]): boolean => {
  const two = v.map((x) => /^\s*(\d{2})[./]\d{1,2}[./](\d{2})(?=$|[ T,])/.exec(x)).filter((m): m is RegExpExecArray => !!m), yy = new Date().getFullYear() % 100;
  return two.length > 1 && two.every((m) => +m[1] <= yy + 1 && +m[1] > yy - 15) && new Set(two.map((m) => m[2])).size > new Set(two.map((m) => m[1])).size && two.some((m) => +m[2] < yy - 15 || +m[2] > yy);
};
const SLASH = /^\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?!\d)/;
export function dateOrder(values: string[]): { monthFirst: boolean; sure: boolean; sample: string } {
  const all = values.map((v) => SLASH.exec(v)).filter((m): m is RegExpExecArray => !!m).slice(0, 5000);
  const nums = all.map((m) => [+m[1], +m[2], +m[3]]);
  if (!nums.length) return { monthFirst: false, sure: true, sample: '' };
  if (nums.some(([a]) => a > 12)) return { monthFirst: false, sure: true, sample: '' };
  if (nums.some(([, b]) => b > 12)) return { monthFirst: true, sure: true, sample: '' };
  const gaps = (mf: boolean) => nums.slice(1).reduce((p, x, i) => { const at = ([a, b, y]: number[]) => Date.UTC(y, (mf ? a : b) - 1, mf ? b : a); return p + Math.abs(at(x) - at(nums[i])); }, 0);
  const odd = all.find((m) => m[1] !== m[2]);
  return { monthFirst: gaps(true) < gaps(false), sure: !odd, sample: odd ? odd[0].trim() : '' };
}
const toC = (v: number) => (v > 90 && v < 110 ? Math.round(((v - 32) * 5 / 9) * 100) / 100 : v);
const okTemp = (v: number) => v > 34 && v < 42;
/** Texte d'un fichier, quel que soit son encodage : UTF-8, UTF-16 (Excel « Texte Unicode ») ou Windows (Excel en français). */
export function decodeText(buf: ArrayBuffer): string {
  const u = new Uint8Array(buf);
  if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(u);
  if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder('utf-16be').decode(u);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch { return new TextDecoder('windows-1252').decode(u); }
}

/** Traduit une valeur de flux (texte ou nombre) vers les niveaux de Nacre. */
export function toFlow(v: unknown, dripScale = false): Flow | null {
  if (v === null || v === undefined || v === '' || v === false) return null;
  if (typeof v === 'number' || /^\d$/.test(String(v))) {
    const n = Number(v);
    if (dripScale) return (['spotting', 'light', 'medium', 'heavy'] as Flow[])[n] ?? null; // drip : 0 spotting … 3 abondant
    return n > 0 ? 'medium' : null; // échelle inconnue : 0 = rien
  }
  const s = String(v).toLowerCase().trim();
  if (/^(?:aucune?|ningun[oa]?|nessun[oa]?|nenhum[a]?|ohne|kein\w*|sin|sem|senza|sans|no|pas de)\s[^,;.]*$/.test(s)) return null;
  if (/^(none|no|non|aucun|false|0)$|\bno flow\b|\bnone\b|pas de|\b(no|not|without|kein\w*|sin|sem|senza|sans)\s+([^\s,.;]+\s+)?(bleed|period|flow|menstru|blut|sangr|règle|regla)/.test(s)) return null;
  if (/spot|traces?|manchad|escape|schmier|macchi/.test(s)) return 'spotting';
  if (/(very|super|très|tres|muy|muito|sehr|molto)[ _-]?(light|léger|leger|faible|ligero|escaso|leve|leicht|schwach|scarso|leggero|légère|legere|leggera|ligera|escasa|scarsa)/.test(s) || /^(?:peu|poco|pouco|wenig|little|not very|nicht sehr|pas très|non molto|no muy)\b/.test(s)) return 'light';
  if (/^(?:very|muy|très|tres|sehr|molto|muito|ganz|un)?[ _-]*(?:little|peu|poc[oa]s?|pouc[oa]s?|wenig|floj[oa]|escas[oa]|frac[oa]|debole|scars[oa]|quite light)(?![a-zà-ÿ])/.test(s)) return 'light';
  if (/very|super|xheavy|très|^tres |^muy |^muito |^sehr |^molto |h[eé]morrag/.test(s)) return 'xheavy';
  if (/^(?:mucha?s?|much[oa]|a lot|lots|beaucoup|viel|muit[oa]|molt[oa]|tant[oa]|fort)$/.test(s)) return 'heavy';
  if (/heavy|abond|strong|^forte?s?$|\bforte?s?\b|abundant|intens|fuerte|stark|abbondant/.test(s)) return 'heavy';
  if (/medium|moder|moyen|normal|\bm[eé]di[oa]\b|mittel|\bregular\b/.test(s)) return 'medium';
  if (/light|léger|leger|\blow\b|weak|faible|liger|escas|\bleve\b|fraco|leicht|schwach|scars/.test(s)) return 'light';
  if (/^(true|yes|y|oui|s[ií]|sim|ja|x|vrai|wahr|vero)$/.test(s) || /period|bleed|menstru|r[eè]gles?|regla|blutung|mestruaz/.test(s)) return 'medium';
  return null;
}

/** « oui », « x », « règles », un nombre d'une échelle inconnue : lu « moyen » par toFlow, mais le fichier ne dit pas la quantité. */
const noAmount = (f: Flow | null, v: unknown) => f === 'medium' && !/medium|moder|moyen|normal|m[eé]di[oa]|mittel|regular/i.test(String(v));

const put = (days: Record<string, Day>, d: string, patch: Day) => {
  const cur = days[d] || {};
  if (patch.flow && cur.flow && FLOW_RANK[cur.flow] >= FLOW_RANK[patch.flow]) delete patch.flow;
  const out: Day = { ...cur, ...patch };
  for (const k of ['sym', 'symHi', 'mood', 'painAreas', 'prod', 'meds', 'sexy', 'tags'] as const) { const l = [...new Set([...(cur[k] || []), ...(patch[k] || [])])].filter(Boolean); if (l.length) out[k] = l; else delete out[k]; }
  if (cur.note && patch.note && cur.note !== patch.note) out.note = `${cur.note}\n${patch.note}`; // plusieurs notes le même jour
  days[d] = out;
};

/** Règles sans quantité : « moyen », sauf si autre chose dit combien ce jour-là. À appeler quand tous les jours sont lus, avant `summary`. */
function fill(days: Record<string, Day>, vague: Set<string>) {
  for (const d of [...vague]) if (days[d]?.flow && days[d].flow !== 'spotting') vague.delete(d); else put(days, d, { flow: 'medium' });
}
/** Seuls les jours gardés comptent (un jour futur a été retiré par `summary`). */
export const withVague = (r: ImportResult, vague: Set<string>): ImportResult => ({ ...r, vague: new Set([...vague].filter((d) => r.days[d])) });

const SYM_MAP: [RegExp, string][] = [
  [/fever|fi[eè]vre|fiebre|febre|fieber|febbre/, 'fever'], [/cramp|kr[aä]mpf|c[oó]lic/, 'cramps'], [/head|mal de t[eê]te|maux de t[eê]te|dolor de cabeza|dor de cabe[cç]a|kopfschmerz|mal di testa/, 'headache'], [/bloat/, 'bloating'], [/breast|tender/, 'breasts'], [/acne/, 'acne'],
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
/** Mêmes tables, en-têtes en minuscules (comme les colonnes lues). */
const DRIP_COL = Object.fromEntries(Object.entries(DRIP).map(([k, v]) => [k.toLowerCase(), Object.fromEntries(Object.entries(v).map(([a, b]) => [a.toLowerCase(), b]))]));
function parseCsv(text: string): ImportResult {
  const body = text.replace(/^\uFEFF/, ''), first = body.trimStart().split(/\r?\n/, 1)[0] || '';
  const count = (c: string) => first.split(c).length;
  const sep = count('\t') > Math.max(count(';'), count(',')) ? '\t' : count(';') > count(',') ? ';' : ',';
  // Les guillemets peuvent contenir des retours à la ligne (notes sur plusieurs lignes).
  const rows = csvRecords(body.trimStart(), sep).map((r) => r.map((x) => x.trim()));
  if (!rows.length) return summary('unknown', {}); // fichier vide (0.70.43)
  if (rows[0].length > 500) throw new Error('format'); // aucun suivi n'a 500 colonnes, et les parcourir toutes à chaque ligne bloquerait le téléphone
  const head = rows[0].map((h) => h.toLowerCase());
  if (isNacreCsv(head)) return summary('nacre', readNacreCsv(sep === '\t' ? rows.map((r) => r.map((x) => `"${x.replace(/"/g, '""')}"`).join(',')).join('\n') : body, toDate));
  const col = (re: RegExp) => head.findIndex((h) => re.test(h));
  const iDate = col(/^(date|day|jour|fecha|datum|data|giorno|tag|dia|día)$/) >= 0 ? col(/^(date|day|jour|fecha|datum|data|giorno|tag|dia|día)$/) : col(/date|day|fecha|datum/);
  const iFlow = col(/bleeding\.value|^flow|flux|^flujo|^fluxo|^flusso|^blutung|^period|menstru|mestrua|bleed|saignement|sangrado|sangramento|sanguinamento|^r[eè]gles?$|^regla$/);
  const iTemp = col(/temperature\.value|^temp/);
  const iNote = col(/^notes?(\.value)?$/) >= 0 ? col(/^notes?(\.value)?$/) : head.findIndex((h) => /note/.test(h) && !/^(temperature|bleeding|mucus|cervix|sex|desire|mood|pain)\./.test(h));
  const iNoFlow = col(/^bleeding\.exclude$/), iNoTemp = col(/^temperature\.exclude$/);
  const iPain = head.findIndex((h) => /^pain/.test(h));
  const iSym = head.findIndex((h) => /^(?:symptom|sympt[oô]m|s[ií]ntoma|sintom)/.test(h));
  const drip = head.some((h) => h.startsWith('bleeding.'));
  const days: Record<string, Day> = {}, unread = new Set<string>(), left: Left = new Map(), unsaid = new Set<string>();
  // Les colonnes que Nacre ne lit pas, nommées par leur titre (jamais leur contenu) ; les colonnes techniques ne disent rien à personne.
  const spare = (used: number[]) => rows[0].map((h, k) => ({ h: h.slice(0, 30), k })).filter(({ h, k }) => h && !used.includes(k) && !/^(?:#|n°|id|uuid|time|hora|heure|uhrzeit|ora|(?:created|updated|modified)\b.*|.*_(?:at|id|time|offset))$/i.test(h));
  const drop = (c: string[], d: string, cols: { h: string; k: number }[]) => { for (const { h, k } of cols) if (c[k] && !/^(?:0|-|–|no|non|none|false|faux|falsch|falso|nein|não)$/i.test(c[k])) leave(left, h, d); };
  const undated = (v = '') => { if (/\d/.test(v)) leave(left, 'date', v.slice(0, 30)); };
  // Un tableau de débuts et de fins (« Inicio regla ; Fin regla ») : une ligne par règles.
  const iFrom = col(/^(?:date (?:de |du |d'))?(?:d[eé]but|start|inicio|in[ií]cio|beginn|inizio|from|de)\b|^(?:date )?(?:de |du |d')?(?:period|periode|r[eè]gles|regla|menstrua|menstru|mestrua|blutung|bleeding|sangrado|saignement|cycle|ciclo|zyklus)[a-zà-ÿ]*[ _-]?(?:start|beginn|d[eé]but|in[ií]cio|inizio)/), iTo = col(/^(?:date (?:de |du |d'))?(?:fin|end|ende|fine|fim|to|bis)\b|^(?:date )?(?:de |du |d')?(?:period|periode|r[eè]gles|regla|menstrua|menstru|mestrua|blutung|bleeding|sangrado|saignement|cycle|ciclo|zyklus)[a-zà-ÿ]*[ _-]?(?:end|fin|fim)/);
  const says = head.join(' '), ends = [iFrom, iTo].map((k) => head[k] || '').join(' '), other = /billing|invoice|pay|class|school|sleep|trial|trip|holiday|factur|rechnung|fattur|sommeil|sue[nñ]o|schlaf|sonno|sono|cours|clase|aula/.test(ends) || head.some((x) => /^(?:invoice|billing|amount|price|factur|montant|importe|rechnung|betrag|fattur|importo|fatura)/.test(x));
  const perCols = /(?<![a-zà-ÿ])(?:r[eè]gles?|menstru|regla|blutung|mestrua|sangrad|saignement|bleed)/.test(says) || (!other && /(?<![a-zà-ÿ])(?:period|periode)/.test(ends)), cycCols = !other && /(?<![a-zà-ÿ])(?:cycles?|ciclos?|zyklus|cicli)(?![a-zà-ÿ])/.test(ends);
  // Un agenda, un traitement, un sommeil ont aussi un début et une fin : il faut un mot de règles ou de cycle dans les titres.
  if (iFrom >= 0 && (perCols || cycCols) && (iFlow < 0 || iFlow === iFrom || iFlow === iTo) && (iDate < 0 || iDate === iFrom || iDate === iTo)) {
    const cols = spare([iFrom, iTo]), vague = new Set<string>();
    for (const c of rows.slice(1)) { const a = toDate(c[iFrom]), b = iTo >= 0 ? toDate(c[iTo]) : null; if (!a) { undated(c[iFrom]); continue; } drop(c, a, cols); const gap = b ? Math.round((Date.parse(b) - Date.parse(a)) / 864e5) : 0, n = gap > 0 && gap <= (perCols ? 14 : 10) ? gap : 0 /* du début à la fin d'un cycle entier : seul le premier jour est un jour de règles ; dix jours ou moins, ce sont les règles */; for (let i = 0; i <= n; i++) vague.add(new Date(Date.parse(a) + i * 864e5).toISOString().slice(0, 10)); }
    fill(days, vague);
    if (Object.keys(days).length) return { ...withVague(summary('csv', days), vague), left };
    left.clear();
  }
  const cols = drip ? [] : spare([iDate, iFlow, iTemp, iNote, iSym, iNoTemp, ...(iSym < 0 ? head.flatMap((h, k) => (/^pain\./.test(h) ? [k] : [])) : [])]);
  for (const c of rows.slice(1)) {
    const d = toDate(c[iDate]);
    if (!d) { undated(c[iDate]); continue; }
    drop(c, d, cols);
    const patch: Day = {};
    const yes = (i: number) => i >= 0 && /^(true|vrai|wahr|1)$/i.test(c[i] || ''); // un tableur réécrit parfois « TRUE »
    if (iFlow >= 0 && c[iFlow] !== '') {
      const f = toFlow(c[iFlow], drip);
      if (!f && !/^(?:0|-|–|none|no|non|aucun|false|nada|ning|kein|nessun|nenhum)/i.test(c[iFlow])) unread.add(c[iFlow].slice(0, 20));
      if (!drip && noAmount(f, c[iFlow])) unsaid.add(d);
      else if (f) patch.flow = yes(iNoFlow) ? 'spotting' : f; // drip : saignement exclu du cycle = traces de sang
    }
    if (iTemp >= 0 && c[iTemp]) {
      const t = toC(parseFloat(c[iTemp].replace(',', '.')));
      if (okTemp(t)) { patch.temp = t; if (yes(iNoTemp)) patch.tempOut = true; } else leave(left, 'temp', d);
    }
    if (iNote >= 0 && c[iNote]) patch.note = c[iNote];
    if (Object.keys(patch).length) put(days, d, patch);
    if (drip) {
      const on = (h: string) => yes(head.indexOf(h.toLowerCase()));
      head.forEach((h, k) => { const p = /\.(value|feeling|texture)$/.test(h) ? (h.startsWith('bleeding') ? null : DRIP_COL[h]?.[c[k]]) : yes(k) ? DRIP_COL.true[h] : null; if (p) put(days, d, toDay(p)); });
      head.forEach((h, k) => { if (/\.note$/.test(h) && c[k]) put(days, d, { note: c[k] }); }); // notes de température, d'humeur… après la note du jour
      if (on('sex.condom')) put(days, d, { sex: 'protected' }); else if (on('sex.partner') && on('sex.none')) put(days, d, { sex: 'unprotected' });
      else if (head.some((h, k) => h.startsWith('sex.') && yes(k))) leave(left, 'sex', d);
      if (head.some((h, k) => /^cervix\.(?:opening|firmness|position)$/.test(h) && c[k])) leave(left, 'cervix', d);
      for (const [k, cat] of [['pain', 'pain'], ['mood', 'mood']]) if (on(k + '.other') && !c[head.indexOf(k + '.note')]) leave(left, cat, d);
    } else if (iSym >= 0 && c[iSym]) {
      // Tableau simple : « crampes, fièvre ». Un mot inconnu devient une étiquette, plutôt que d'être perdu ; « aucun » n'est rien.
      for (const x of c[iSym].split(/[,;|/+]/).map((v) => v.trim()).filter((v) => v && !/^(?:-|0|no|none|non|aucun|aucune|rien|ninguno|nada|nenhum|keine|nessuno)(?![a-z])/i.test(v))) { const k = symOf(x); if (k.length) put(days, d, { sym: k }); else if ((days[d]?.tags?.length || 0) < 30) put(days, d, { tags: [x.slice(0, 30)] }); else leave(left, 'tags', d); }
    } else if (iPain >= 0) {
      const s = symOf(head.map((h, i) => (/^pain\./.test(h) && yes(i) ? h.slice(5) : '')).filter(Boolean));
      if (s.length) put(days, d, { sym: s });
    }
  }
  fill(days, unsaid);
  const res: ImportResult = { ...withVague(summary(drip ? 'drip' : 'csv', days), unsaid), left }; if (unread.size) res.unread = [...unread].slice(0, 6);
  return res;
}

/* ---------- Samsung Health : le fichier « com.samsung.health.cycle.flow… .csv » ---------- */
/** Une première ligne avec le nom de la table, puis les titres. Vrai aussi si la première ligne a été retirée. */
const isSamsung = (t: string) => /^com\.samsung\.[\w.]*cycle\.flow\b/.test(t) || (/^[^\n]*\bstart_time\b/.test(t) && /^[^\n]*\bspotting\b/.test(t) && /^[^\n]*\bamount\b/.test(t));
/** Le jour noté : minuit, heure de la personne, écrit en heure universelle avec le décalage à côté (« 2026-11-02 23:00:00.000 », « UTC+0100 » = le 3 novembre).
 * Garder les dix premiers caractères décalerait toutes les règles d'un jour en Europe. */
export function samsungDay(v: string, offset = ''): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(v), ms = m ? Date.parse(`${m[1]}T${m[2]}:${m[3]}:00Z`) : /^\d{12,13}$/.test(v) ? Number(v) : NaN;
  if (isNaN(ms)) return toDate(v);
  if (m && m[2] + m[3] === '0000') return toDate(m[1]); // déjà minuit : c'est le jour lui-même
  const o = /([+-])(\d{2}):?(\d{2})$/.exec(offset.trim()), add = o ? (Number(o[2]) * 60 + Number(o[3])) * (o[1] === '-' ? -1 : 1) : -new Date(ms).getTimezoneOffset();
  const loc = ms + add * 6e4, late = loc % 864e5 === 23 * 36e5; // 23 h pile : minuit, vu de l'autre côté d'un changement d'heure
  return toDate(new Date(loc + (late ? 36e5 : 0)).toISOString().slice(0, 10));
}
function parseSamsung(t: string): ImportResult {
  const rows = csvRecords(t, ',').map((r) => r.map((x) => x.trim())), at = rows.findIndex((r) => r.some((h) => /(^|\.)start_time$/.test(h)));
  const days: Record<string, Day> = {}, left: Left = new Map(), unread = new Set<string>(), vague = new Set<string>();
  const head = (rows[at] || []).map((h) => h.replace(/^.*\./, '')), col = (h: string) => head.indexOf(h), iDay = col('start_time'), iAmount = col('amount'), iSpot = col('spotting'), iOff = col('time_offset');
  if (at >= 0) for (const c of rows.slice(at + 1)) {
    const d = samsungDay(c[iDay] || '', c[iOff]), a = c[iAmount] || '';
    if (!d) { if (c[iDay]) leave(left, 'date', c[iDay].slice(0, 30)); continue; }
    const flow: Flow | undefined = Number(c[iSpot]) === 1 ? 'spotting' : ({ 2: 'light', 3: 'medium', 4: 'heavy' } as Record<number, Flow>)[Number(a)];
    if (flow) put(days, d, { flow }); else if (Number(a) === 1 || a === '') vague.add(d); else if (Number(a) !== 0) unread.add(a.slice(0, 20));
  }
  // 1 = « non précisé » : des règles, sans dire combien. Noté « moyen » (et dit à l'écran), sauf si une autre ligne du même jour donne la quantité.
  fill(days, vague);
  return { ...withVague(summary('samsung', days), vague), left, ...(unread.size ? { unread: [...unread].slice(0, 6) } : {}) };
}

/* ---------- JSON (Clue, Flo et générique) ---------- */
function parseJson(data: any): ImportResult {
  const days: Record<string, Day> = {};
  let source: ImportResult['source'] = 'json';
  const ranges: [string, string][] = [], vague = new Set<string>();
  const setFlow = (patch: Day, d: string, v: unknown) => { const f = toFlow(v); if (noAmount(f, v)) vague.add(d); else if (f) patch.flow = f; };

  // « start / end » tout court n'est une période de règles que sous une clé qui le dit (sinon : abonnement, essai, événement…).
  const about = (x: string) => /period|cycle|menstr|bleed|regla|règle/i.test(x) && !/remind|notif|predict|forecast|subscri|trial|fertil|ovulat/i.test(x);
  const visit = (node: any, depth: number, under = '') => {
    if (depth > 8 || node === null || typeof node !== 'object') return;
    if (Array.isArray(node)) { for (const x of node) visit(x, depth + 1, under + '/#'); return; }
    const keys = Object.keys(node);
    const lk = keys.map((k) => k.toLowerCase());
    // Début et fin de règles (Flo et autres).
    // Chemin jusqu'ici, sans les noms qui ne disent rien (data, items…). Une plage sans nom n'est acceptée que dans une liste.
    const path = under.split('/').filter((x) => x && x !== '#' && !/^(data|history|items|entries|records|list|results|rows|values)$/i.test(x)), bare = !path.length && under.includes('#');
    const ks = keys.find((k) => /period.*start/i.test(k)) || keys.find((k) => /start.?date|^start$|cycle.?start/i.test(k));
    const ke = keys.find((k) => /period.*end/i.test(k)) || keys.find((k) => /end.?date|^end$/i.test(k) && (!ks || !/period/i.test(ks) || (!!toDate(node[k]) && !!toDate(node[ks]) && diff(toDate(node[ks])!, toDate(node[k])!) < 15)));
    const kind = [node.type, node.category, node.name, node.event].filter((x) => typeof x === 'string').join(' ');
    const mine = !!ks && (about(ks) || about(path.join('/')) || about(kind) || bare) && !/remind|notif|predict|forecast|subscri|trial/i.test(under + ' ' + kind);
    // Fin absente ou vide : règles en cours, seul le premier jour est sûr.
    if (ks && mine && toDate(node[ks]) && (!ke || node[ke] === null || node[ke] === '' || toDate(node[ke]))) {
      const s = toDate(node[ks])!;
      let e = (ke && toDate(node[ke])) || s;
      // Début et fin d'un CYCLE (plus de 14 jours) : seul le début des règles est sûr, avec leur durée si elle est donnée.
      const name = (path[path.length - 1] || '') + ' ' + kind;
      const cyc = !/period/i.test(ks) && (/cycle/i.test(ks + name) || (!/period|menstr|bleed/i.test(name) && (bare || /cycle/i.test(under))));
      if (cyc && diff(s, e) >= 14) { const kl = keys.find((k) => /(period|bleed|menstr).*(length|duration|days)/i.test(k)), n = kl ? Number(node[kl]) : 1; e = addDays(s, (n >= 1 && n <= 15 ? Math.round(n) : 1) - 1); }
      if (diff(s, e) >= 0 && diff(s, e) < 45) { ranges.push([s, e]); source = 'flo'; }
    }
    // Un jour avec ses valeurs (Clue ancien format : { day, period, pain… }).
    const kd = keys.find((k) => /^(day|date)$/i.test(k)) || keys.find((k) => /^(date_?time|timestamp|logged_?at|log_?date|entry_?date)$/i.test(k));
    const d = kd ? toDate(node[kd]) : null;
    if (d) {
      const patch: Day = {};
      if ('period' in node) { setFlow(patch, d, node.period); source = 'clue'; }
      if ('flow' in node || 'bleeding' in node) setFlow(patch, d, node.flow ?? node.bleeding);
      // Clue nouveau format : { date, type: 'period', value: { option: 'heavy' } }
      // Variantes (Flo et autres) : { date, category: 'Period', subcategory: 'Heavy' }, { name, intensity }…
      const tyRaw = [node.type, node.category, node.kind, node.event, node.name].find((x) => typeof x === 'string');
      if (tyRaw) {
        const ty = tyRaw.toLowerCase();
        const val = node.subcategory ?? node.intensity ?? node.value?.option ?? node.value;
        if (/period|bleed|flow|spotting|^menstruation|^menses|^menstruaci|^mestruazion|^règles|^regla/.test(ty) && !/remind|notif|predict|forecast|subscri|trial/.test(ty)) { setFlow(patch, d, ty === 'spotting' ? 'spotting' : val ?? 'yes'); if (typeof node.type === 'string') source = 'clue'; }
        if (/pain|symptom|digestion|energy|skin|mind|body/.test(ty)) { const s = symOf(node.subcategory ?? node.value); if (s.length) patch.sym = s; }
        else { const s = symOf(ty); if (s.length && !/period|bleed|flow|^menstruation|^menses|^règles|^regla/.test(ty)) patch.sym = s; } // { name: 'cramps' }
        if (/temperature|bbt/.test(ty)) { const t = toC(parseFloat(node.value?.value ?? node.value)); if (okTemp(t)) patch.temp = t; }
      }
      for (const k of ['pain', 'symptoms', 'tags']) if (node[k]) { const s = symOf(node[k]); if (s.length) patch.sym = [...(patch.sym || []), ...s]; }
      if (typeof node.note === 'string' || typeof node.notes === 'string') patch.note = node.note ?? node.notes;
      if (typeof node.temperature === 'number' && okTemp(toC(node.temperature))) patch.temp = toC(node.temperature);
      if (Object.keys(patch).length) put(days, d, patch);
    }
    for (let i = 0; i < keys.length; i++) if (typeof node[keys[i]] === 'object') visit(node[keys[i]], depth + 1, under + '/' + keys[i]);
    void lk;
  };
  const known = knownFormat(data, toDate, symOf);
  if (known) { for (const [d, x] of known.days) put(days, d, x); fill(days, known.vague); return { ...withVague(summary(known.source, days), known.vague), left: known.left }; }
  visit(data, 0);
  for (const [s, e] of ranges) for (let d = s; d <= e; d = addDays(d, 1)) vague.add(d);
  fill(days, vague);
  return { ...withVague(summary(Object.keys(days).length ? source : 'unknown', days), vague), guess: true };
}

export function summary(source: ImportResult['source'], days: Record<string, Day>): ImportResult {
  const all = Object.keys(days).length;
  for (const d of Object.keys(days)) if (!isIso(d) || d > today()) delete days[d]; // une prévision d'une autre app n'est pas une saisie
  const periodDays = Object.values(days).filter((x) => x.flow && x.flow !== 'spotting').length;
  return { source, days, periodDays, otherDays: Object.keys(days).length - periodDays, lost: all - Object.keys(days).length };
}

/** Lit un fichier exporté (texte). Lève une erreur si rien n'est reconnu. */
export const parseImport = (text: string, name = ''): ImportResult => parseMany([{ name, text }]);
/** Un ou plusieurs fichiers (ZIP) lus avec le MÊME ordre jour/mois. Lève l'erreur du fichier s'il est seul. */
export function parseMany(files: { name: string; text: string }[]): ImportResult {
  const fs = files.map((f) => ({ name: f.name, t: f.text.replace(/^\uFEFF/, '').trim() })), vals = fs.flatMap((f) => dateValues(f.t)), o = dateOrder(vals), front = yearsFront(vals);
  const read = (mf: boolean): ImportResult => {
    monthFirst = mf; yearFirst = front;
    try {
      if (fs.length === 1) return parseText(fs[0].t, fs[0].name);
      return joinResults(fs.flatMap((f) => { try { return [parseText(f.t, f.name)]; } catch { return []; } })) || summary('unknown', {});
    } finally { monthFirst = yearFirst = false; }
  };
  const r = read(o.monthFirst);
  if (o.sure) return r;
  const alt = read(!o.monthFirst);
  // Une lecture qui place des jours dans le futur n'est pas la bonne, si l'autre n'en a aucun.
  if (r.lost && !alt.lost) return { ...alt, mf: !o.monthFirst };
  if (alt.lost && !r.lost) return { ...r, mf: o.monthFirst };
  return { ...r, mf: o.monthFirst, alt: { ...alt, mf: !o.monthFirst }, sample: o.sample };
}
/** Ce que veut dire une date ambiguë, dans un ordre ou dans l'autre. */
export const orderDay = (sample: string, mf: boolean) => { const m = SLASH.exec(sample)!; return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${pad(+m[mf ? 1 : 2])}-${pad(+m[mf ? 2 : 1])}`; };
/** Les dates du fichier (jamais les notes) : colonne de date d'un tableau, ou valeurs entières d'un JSON. */
function dateValues(t: string): string[] {
  if (t.startsWith('{') || t.startsWith('[')) return [...t.matchAll(/"(\d{1,2}[./-]\d{1,2}[./-]\d{4}[^"]{0,16})"/g)].map((m) => m[1]);
  const first = t.split(/\r?\n/, 1)[0], n = (c: string) => first.split(c).length, sep = n('\t') > Math.max(n(';'), n(',')) ? '\t' : n(';') > n(',') ? ';' : ',';
  const rows = csvRecords(t, sep), h = (rows[0] || []).map((x) => x.trim().toLowerCase());
  let k = h.findIndex((x) => /^(date|day|jour)$/.test(x)) >= 0 ? h.findIndex((x) => /^(date|day|jour)$/.test(x)) : h.findIndex((x) => /date|day/.test(x));
  if (k < 0) k = h.findIndex((x) => /^(?:fecha|datum|data|giorno|tag|dia|día|d[eé]but|start|inicio|in[ií]cio|beginn|inizio)(?![a-z])/.test(x));
  if (k < 0) k = h.findIndex((x) => /start|beginn|d[eé]but|in[ií]cio|inizio/.test(x));
  return k < 0 ? [] : rows.slice(1).map((r) => r[k] || '');
}
function parseText(t: string, name: string): ImportResult {
  if (t.startsWith('{') || t.startsWith('[')) {
    let data: unknown, ok = true;
    try { data = JSON.parse(t); } catch { ok = false; } // JSON abîmé : on tente encore le tableau CSV
    if (ok) return parseJson(data);
  }
  if (isSamsung(t)) return parseSamsung(t);
  if (/^com\.(?:samsung|sec)\./.test(t)) throw new Error('format'); // les autres tableaux de Samsung Health (pas, cœur…) : rien à y chercher
  const txt = floText(t, toDate);
  if (txt) { const days: Record<string, Day> = {}; for (const [d, x] of txt.days) put(days, d, x); fill(days, txt.vague); return { ...withVague(summary(Object.keys(days).length ? 'flo' : 'unknown', days), txt.vague), left: txt.left }; }
  if (/\.(csv|txt)$/i.test(name) || /[,;\t]/.test(t.split('\n')[0])) return parseCsv(t);
  throw new Error('format');
}

/** Carnet du bébé et traitements : des listes où l'on ajoute ; deux copies d'un même jour gardent tout. */
export function joinDay(out: Day, a?: Day, b?: Day) {
  if (a?.baby && b?.baby) { const by = new Map([...b.baby, ...a.baby].map((x) => [x.k + x.t, x])); out.baby = [...by.values()].sort((x, y) => x.t - y.t); }
  if (a?.bp && b?.bp) out.bp = [...new Map([...b.bp, ...a.bp].map((x) => [x.t, x])).values()].sort((x, y) => x.t - y.t);
  if (a?.tx && b?.tx) { out.tx = { ...b.tx, ...a.tx }; for (const k in b.tx) out.tx[k] = [...new Set([...b.tx[k], ...(a.tx[k] || [])])]; }
}
/** Fusion par date : les saisies déjà présentes gagnent, les nouvelles complètent. */
export function mergeDays(mine: Record<string, Day>, incoming: Record<string, Day>) {
  const out: Record<string, Day> = { ...mine };
  for (const d in incoming) {
    const a = mine[d];
    const b = incoming[d];
    if (a && (isCalmDay(a) || (isCalmDay(b) && !isEmptyDay(a)))) { out[d] = { ...(isCalmDay(a) ? overCalm(a, b) : overCalm(b, a)) }; continue; }
    if (!a) out[d] = { ...b };
    else if ((b.u || 0) > (a.u || 0) && b.u) out[d] = { ...a, ...b };
    else {
      out[d] = { ...b, ...a };
      // Ce qui précise une saisie va avec elle : « fort » et « mesure exclue » d'un fichier ne changent pas un symptôme ou une température déjà notés ici.
      if (a.sym && !a.symHi) delete out[d].symHi;
      if (a.temp !== undefined && a.tempOut === undefined) delete out[d].tempOut;
    }
    joinDay(out[d], a, b);
  }
  return out;
}

/** Plusieurs fichiers dans un même ZIP (règles d'un côté, symptômes de l'autre) : on les réunit. */
export function joinResults(rs: ImportResult[]): ImportResult | null {
  const ok = rs.filter((r) => r.source !== 'unknown' && Object.keys(r.days).length);
  if (!ok.length) return null;
  const days: Record<string, Day> = {};
  const left: Left = new Map(), vague = new Set<string>();
  for (const r of ok) { for (const d in r.days) { const x = { ...r.days[d] }; if (r.vague?.has(d)) { delete x.flow; vague.add(d); } put(days, d, x); } r.left?.forEach((x, cat) => x.forEach((d) => leave(left, cat, d))); }
  fill(days, vague);
  return { left, guess: ok.some((r) => r.guess), ...withVague(summary(ok[0].source, days), vague), lost: ok.reduce((n, r) => n + (r.lost || 0), 0), ...(ok.some((r) => r.unread) ? { unread: ok.flatMap((r) => r.unread || []).slice(0, 6) } : {}) };
}

// Export CSV (0.58) : calcul pur, testé par tests/run.js. Une ligne par jour noté, colonnes stables (noms anglais,
// comme les exports des autres apps) ; listes séparées par « | ». Les notes ne sont incluses que si on le demande.
import type { Day } from './model.ts';

export const CSV_COLS = ['date', 'flow', 'pbac', 'pain', 'pain_areas', 'symptoms', 'mood', 'energy', 'sleep', 'sleep_hours', 'stress', 'libido', 'water', 'activity', 'weight', 'tags', 'discharge', 'sex', 'pill', 'meds', 'protections', 'temperature', 'temperature_excluded', 'ovulation_test', 'mucus', 'pregnancy_test', 'hot_flashes', 'night_sweats', 'lochia', 'symptoms_strong', 'pain_type', 'pain_when', 'pain_impact', 'mood_impact', 'pain_relief', 'sex_details', 'blood_pressure', 'period_end', 'treatments', 'baby', 'kicks', 'contractions', 'bleed_impact', 'note'];

// 0.70.53 : une cellule qui commence par = + - @ (une note « =LIEN(…) » par exemple) serait exécutée comme une formule
// par Excel ou LibreOffice. On la fait précéder d'une apostrophe (règle OWASP) ; les nombres ne sont pas touchés.
const safe = (s: string) => (/^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s) ? "'" + s : s);
const q = (v: unknown) => { const s = safe(v === undefined || v === null ? '' : String(v)); return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const list = (a?: string[]) => a?.map((x) => x.replace(/\|/g, '/')).join('|'); // « | » sépare les valeurs

export function csvText(days: Record<string, Day>, opts: { from?: string; notes: boolean; names?: Record<string, string> }): string {
  const cols = opts.notes ? CSV_COLS : CSV_COLS.filter((c) => c !== 'note');
  const lines = [cols.join(',')];
  for (const d of Object.keys(days).sort()) {
    if (opts.from && d < opts.from) continue;
    const x = days[d];
    const pb = x.pbac ? Object.entries(x.pbac).filter(([, n]) => n).map(([k, n]) => `${k}:${n}`).join('|') : '';
    const row: unknown[] = [d, x.flow, pb, x.pain, list(x.painAreas), list(x.sym), list(x.mood), x.energy, x.sleep, x.sleepH, x.stress, x.libido, x.water, list(x.act), x.weight, list(x.tags), x.dis, x.sex, x.pill, list(x.meds), list(x.prod), x.temp, x.tempOut ? 1 : x.tempOut === false ? 0 : '', x.lh, x.mucus, x.ptest, x.hot, x.night ? 1 : '', x.lochia, list(x.symHi), list(x.painKind), list(x.painWhen), x.painImpact, x.moodHit, x.painRelief, list(x.sexy), list(x.bp?.map((b) => `${b.s}/${b.d}/${b.p ?? ''}/${b.t}`)), x.end ? 1 : '', list(Object.entries(x.tx || {}).map(([k, v]) => `${opts.names?.[k] ? opts.names[k].replace(/[#:]/g, ' ') + '#' : ''}${k}:${v.join('+')}`)), list(x.baby?.map((b) => [b.k, b.t, b.e ?? '', b.ml ?? ''].join(':'))), list(x.kicks?.map((b) => [b.t, b.n, b.s].join(':'))), list(x.contr?.map((b) => [b.s, b.e].join(':'))), x.bleedOff];
    if (opts.notes) row.push(x.note);
    if (row.slice(1).every((v) => v === undefined || v === '' || v === null)) continue; // jour sans rien d'exportable
    lines.push(row.map(q).join(','));
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

/* ---------- Relecture d'un export Nacre (0.60) ---------- */
// Aller-retour complet : un CSV exporté par Nacre (éventuellement retouché dans un tableur, séparateur « ; »
// compris) redonne exactement les mêmes saisies. Les guillemets peuvent contenir des retours à la ligne.
/** Le guillemet ouvert en `i` se ferme-t-il vraiment (suivi d'un séparateur, d'une fin de ligne ou de la fin) ? Sinon, c'est du texte. */
function closes(text: string, i: number, sep: string): boolean {
  for (let j = i + 1; j < text.length; j++) if (text[j] === '"') { if (text[j + 1] === '"') { j++; continue; } const n = text[j + 1]; return n === undefined || n === sep || n === '\n' || n === '\r' || n === ' '; }
  return false;
}
export function csvRecords(text: string, sep: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c;
    } else if (c === '"' && cur.trim() === '' && closes(text, i, sep)) { q = true; cur = ''; } // un guillemet au milieu d'un mot (5" ) n'ouvre rien
    else if (c === sep) { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else cur += c;
  }
  row.push(cur);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}

export const isNacreCsv = (head: string[]) => head.includes('pbac') && head.includes('temperature_excluded');

export function readNacreCsv(text: string, dateOf: (v: string) => string | null = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)): Record<string, Day> {
  const t = text.replace(/^\uFEFF/, '');
  const first = t.split(/\r?\n/, 1)[0];
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const [head, ...rows] = csvRecords(t, sep);
  const h = head.map((x) => x.trim().toLowerCase());
  const days: Record<string, Day> = {};
  /** Nombre dans des bornes plausibles, sinon ignoré. */
  const within = (v: string, lo: number, hi: number) => { const n = num(v); return n !== undefined && n >= lo && n <= hi ? n : undefined; };
  const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) ? n : undefined; };
  const lvl = (v: string) => { const n = num(v); return n !== undefined && n >= 0 && n <= 3 ? Math.round(n) : undefined; };
  const list = (v: string) => v.split('|').map((x) => x.trim()).filter(Boolean);
  for (const r of rows) {
    const g = (k: string) => (r[h.indexOf(k)] ?? '').trim().replace(/^'(?=[=+\-@])/, ''); // apostrophe de l'export retirée
    const d = dateOf(g('date')); // un tableur réécrit souvent les dates (03/01/2026)
    if (!d) continue;
    const x: Day = {};
    const set = <K extends keyof Day>(k: K, v: Day[K] | undefined) => { if (v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)) x[k] = v; };
    if (['spotting', 'light', 'medium', 'heavy', 'xheavy'].includes(g('flow'))) x.flow = g('flow') as Day['flow'];
    if (g('pbac')) { const pb: Record<string, number> = {}; for (const it of list(g('pbac'))) { const [k, n] = it.split(':'); if (/^(pl|pm|ph|tl|tm|th|cs|cl|fl)$/.test(k) && Number(n) > 0) pb[k] = Number(n); } if (Object.keys(pb).length) x.pbac = pb; }
    set('pain', lvl(g('pain')));
    set('painAreas', list(g('pain_areas')));
    set('painKind', list(g('pain_type')));
    set('painWhen', list(g('pain_when')));
    set('painImpact', lvl(g('pain_impact')));
    set('moodHit', lvl(g('mood_impact')));
    set('painRelief', lvl(g('pain_relief')) || undefined);
    set('sym', list(g('symptoms')));
    set('symHi', list(g('symptoms_strong')).filter((k) => x.sym?.includes(k)));
    set('mood', list(g('mood')));
    set('energy', lvl(g('energy')));
    set('sleep', lvl(g('sleep')));
    set('sleepH', within(g('sleep_hours'), 0, 24));
    set('stress', lvl(g('stress')));
    set('libido', lvl(g('libido')));
    set('water', within(g('water'), 0, 60));
    set('act', list(g('activity')));
    set('weight', within(g('weight'), 20, 400));
    set('tags', list(g('tags')));
    set('dis', g('discharge') || undefined);
    set('sex', g('sex') || undefined);
    set('sexy', list(g('sex_details')));
    if (g('pill') === 'taken' || g('pill') === 'missed') x.pill = g('pill') as Day['pill'];
    set('meds', list(g('meds')));
    set('prod', list(g('protections')));
    const tp = num(g('temperature'));
    if (tp !== undefined && tp >= 34 && tp <= 39.5) x.temp = tp; // mêmes bornes que la saisie
    if (g('temperature_excluded') === '1') x.tempOut = true; else if (g('temperature_excluded') === '0') x.tempOut = false;
    if (g('ovulation_test') === 'neg' || g('ovulation_test') === 'pos') x.lh = g('ovulation_test') as Day['lh'];
    set('mucus', g('mucus') || undefined);
    if (g('pregnancy_test') === 'neg' || g('pregnancy_test') === 'pos') x.ptest = g('pregnancy_test') as Day['ptest'];
    set('hot', within(g('hot_flashes'), 0, 200));
    if (g('night_sweats') === '1') x.night = true;
    set('lochia', g('lochia') || undefined);
    { const bp = (r[h.indexOf('blood_pressure')] ?? '').split('|').map((q) => q.split('/').map(Number)).filter((q) => q.length === 4 && q[0] >= 60 && q[0] <= 260 && q[1] >= 30 && q[1] <= 160 && q[3] > 0).map(([a, b, p, ms]) => ({ t: ms, s: a, d: b, ...(p >= 30 && p <= 220 ? { p } : {}) })); set('bp', bp); }
    if (g('period_end') === '1') x.end = true;
    { const tx: Record<string, string[]> = {}; for (const it of list(g('treatments'))) { const m = it.match(/(?:^|#)([\w-]{1,40}):([a-z+]+)$/); if (m) { const v = m[2].split('+').filter((y) => ['am', 'noon', 'pm', 'night'].includes(y)); if (v.length) tx[m[1]] = v; } } if (Object.keys(tx).length) x.tx = tx; }
    { const n = (v: string) => (v === '' || v === undefined ? undefined : Number(v)), ok = (v?: number) => v !== undefined && Number.isFinite(v) && v > 0;
      set('baby', list(g('baby')).map((it) => it.split(':')).filter((q) => ['l', 'r', 'bo', 'wet', 'dirty', 'sleep'].includes(q[0]) && ok(n(q[1]))).map((q) => ({ k: q[0], t: n(q[1])!, ...(ok(n(q[2])) ? { e: n(q[2]) } : {}), ...(ok(n(q[3])) ? { ml: n(q[3]) } : {}) })) as Day['baby']);
      set('kicks', list(g('kicks')).map((it) => it.split(':').map(Number)).filter((q) => q.length === 3 && q.every((v) => Number.isFinite(v) && v >= 0) && q[0] > 0).map(([t, c, s]) => ({ t, n: c, s })));
      set('contr', list(g('contractions')).map((it) => it.split(':').map(Number)).filter((q) => q.length === 2 && q.every((v) => Number.isFinite(v) && v > 0)).map(([s, e]) => ({ s, e }))); }
    set('bleedOff', lvl(g('bleed_impact')) || undefined);
    if (h.includes('note')) set('note', (r[h.indexOf('note')] ?? '').replace(/^'(?=[=+\-@])/, '') || undefined);
    if (Object.keys(x).length) days[d] = x;
  }
  return days;
}

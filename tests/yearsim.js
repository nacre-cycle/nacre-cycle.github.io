// Une année simulée, jour après jour : les prévisions doivent rester cohérentes entre elles et ne pas sauter sans raison.
// node tests/yearsim.js [graine]
import { addDays, diff, setToday } from '../js/core.ts';
import { defaultState } from '../js/model.ts';
import { analyze, chanceWithin } from '../js/cycles.ts';
import { bleedChance, forecast } from '../js/when.ts';
import { weekAhead } from '../js/week.ts';
let seed = Number(process.argv[2]) || 1;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const PEOPLE = [['régulier', 28, 1], ['ordinaire', 30, 2.5], ['court', 23, 1.5], ['long', 41, 3], ['très long', 58, 4], ['variable', 33, 7], ['avec température', 30, 3, { temp: 1 }], ['avec tests LH', 29, 3, { lh: 1 }], ['conception', 29, 2.5, { temp: 1, lh: 1, mode: 'conception' }], ['durée déclarée fausse', 34, 2, { cycleLen: 25 }]];
const bad = new Map(); let days = 0, hit = 0, tot = 0; const note = (k, w) => { const x = bad.get(k) || { n: 0, w }; x.n++; bad.set(k, x); };
for (const [name, mu, sd, o = {}] of PEOPLE) for (let rep = 0; rep < 6; rep++) {
  const s = defaultState(); s.profile.mode = o.mode || 'standard'; if (o.cycleLen) s.profile.cycleLen = o.cycleLen;
  const T0 = '2026-01-03'; let start = T0, len = Math.max(18, Math.round(mu + sd * gauss())), prev = null, prevKey = '', lastRange = null;
  for (let n = 0; n < 420; n++) {
    const T = addDays(T0, n), i = diff(start, T); setToday(T);
    let k = i; if (i >= len) { if (lastRange) { tot++; if (T >= lastRange.from && T <= lastRange.to) hit++; } start = T; len = Math.max(18, Math.round(mu + sd * gauss())); k = 0; }
    const x = {}; if (k < 5) { x.flow = ['heavy', 'heavy', 'medium', 'light', 'light'][k]; x.sym = k < 2 ? ['cramps'] : []; }
    const ov = len - 13; if (o.temp) x.temp = Math.round((36.4 + (k > ov ? 0.35 : 0) + 0.06 * gauss()) * 100) / 100; if (o.lh && k === ov - 1) x.lh = 'pos';
    if (Object.keys(x).length) s.days[T] = x;
    const a = analyze(s, T), w = `${name} ${T} (jour ${k + 1}/${len})`; days++;
    if (!a.next) { note('pas de prévision', w); continue; }
    if (a.next.from > a.next.to) note('fourchette à l\'envers', w);
    if (a.next.to < T && !a.late) note('fourchette passée sans retard annoncé', w);
    if (a.next.from <= a.lastStart) note('prévision avant les dernières règles', w);
    if (a.late && a.inPeriod) note('en retard pendant les règles', w);
    if (a.center < a.next.from || a.center > a.next.to) note('date centrale hors de la fourchette', w);
    if (a.upcoming.some((u, j) => u.from <= (j ? a.upcoming[j - 1].from : a.next.from))) note('cycles suivants dans le désordre', w);
    if (a.fertile && (a.fertile.from <= a.lastStart || a.fertile.from > a.fertile.to || (!a.signal && diff(a.next.from, a.fertile.to) > (a.half > 5 ? 3 : 0)))) note('fenêtre fertile mal placée', `${w} ${JSON.stringify(a.fertile)} ${JSON.stringify(a.next)}`);
    const c7 = chanceWithin(a, 7); if (c7 !== null && !(c7 >= 0 && c7 <= 1.0001)) note('chance hors de 0–1', w);
    if (c7 !== null && a.late === 0 && diff(T, a.next.from) > 14 && c7 > 0.1) note('forte chance alors que la date est loin', `${w} ${c7.toFixed(2)}`);
    if (c7 !== null && T >= a.next.from && c7 < 0.2 && !a.inPeriod) note('faible chance alors que la fourchette est là', `${w} ${c7.toFixed(2)} ${JSON.stringify(a.next)}`);
    const mid = bleedChance(a, addDays(a.center, 1)); if (!a.inPeriod && a.late === 0 && a.center > T && a.used.length > 3 && a.half <= 5 && mid < 0.35) note('calendrier pâle au centre de la prévision', `${w} ${mid.toFixed(2)} ±${a.half}`);
    for (const f of forecast(a, 12)) if (f.from > f.to) note('prévision à un an incohérente', w);
    weekAhead(s, a);
    // Stabilité : sans nouvelle information (règles, signe d'ovulation), la date centrale ne bouge pas.
    const key = `${a.lastStart}|${a.signal?.date || ''}|${a.signal?.kind || ''}|${a.used.length}`;
    if (prev && key === prevKey && a.center !== prev) note('date centrale qui bouge sans raison', `${w} ${prev} → ${a.center}`);
    prev = a.center; prevKey = key; lastRange = a.basis === 'history' ? a.next : null;
  }
}
setToday(null);
for (const [k, v] of bad) console.error(`ÉCHEC : ${k} — ${v.n} fois, ex. ${v.w}`);
console.log(`${bad.size ? bad.size + ' incohérence(s)' : 'Année simulée OK'} — ${days} jours, règles dans la fourchette ${Math.round((100 * hit) / tot)} % (${tot})`);
if (tot && hit / tot < 0.75) { console.error('ÉCHEC : moins de 75 % de prévisions justes'); process.exit(1); }
process.exit(bad.size ? 1 : 0);

// Tests de la logique de Nacre : prévisions, alertes, chiffrement, import. Lancer : npm test
// Seuls les calculs sont testés (pas l'affichage). Node lit directement les fichiers TypeScript.
import { addDays, diff, setToday, APP_VERSION } from '../js/core.ts';
import { cleanDays as cleanDays0, defaultState, normalize } from '../js/model.ts';
import { fit, given, lengthDist, lutealOf, shortest } from '../js/predict.ts';
import { analyze, chanceWithin, periods, tempShift, stats } from '../js/cycles.ts';
import { computeAlerts } from '../js/alerts.ts';
import { sealFile, openFile } from '../js/crypto.ts';
import { parseImport, mergeDays } from '../js/importers.ts';
import fs from 'node:fs';
import path from 'node:path';

let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.error('ÉCHEC :', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m} (attendu ${JSON.stringify(b)}, obtenu ${JSON.stringify(a)})`);

/** État avec des règles de `plen` jours, cycles de durées données, à partir d'une date. */
function make(lengths, { start = '2026-01-05', plen = 5, flow = 'medium', ...prof } = {}) {
  const s = defaultState();
  s.onboarded = true;
  Object.assign(s.profile, prof);
  let d = start;
  const starts = [d];
  for (const L of lengths) { d = addDays(d, L); starts.push(d); }
  for (const st of starts) for (let i = 0; i < plen; i++) s.days[addDays(st, i)] = { flow };
  return { s, starts, last: starts[starts.length - 1] };
}

ok(/^\d+\.\d+\.\d+$/.test(APP_VERSION), 'version x.y.z');

/* ---------- Règles et cycles ---------- */
{
  const s = defaultState();
  s.days = { '2026-01-01': { flow: 'medium' }, '2026-01-02': { flow: 'heavy' }, '2026-01-04': { flow: 'light' }, '2026-01-10': { flow: 'spotting' }, '2026-01-29': { flow: 'light' } };
  const ps = periods(s.days);
  eq(ps.map((p) => [p.start, p.end, p.len]), [['2026-01-01', '2026-01-04', 4], ['2026-01-29', '2026-01-29', 1]], 'un jour sans saignement est toléré, le spotting ne démarre pas de règles');
}

/* ---------- Prévisions ---------- */
{
  // Robustesse (0.70.10) : 300 historiques au hasard (trous, saisies isolées, spotting, cycles de 12 à 120 jours, profils variés)
  // → analyze ne plante jamais et ses résultats restent cohérents.
  let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const flows = ['spotting', 'light', 'medium', 'heavy', 'xheavy'];
  const modes = ['cycle', 'cycle', 'cycle', 'ttc', 'perimenopause', 'pregnancy', 'postpartum'];
  const contras = ['none', 'none', 'pill', 'iud-h', 'implant'];
  let bad = [], normal = 0, withNext = 0;
  for (let k = 0; k < 300; k++) {
    const st = defaultState();
    st.profile.mode = modes[Math.floor(rnd() * modes.length)];
    st.profile.contra = contras[Math.floor(rnd() * contras.length)];
    let d = '2024-01-01';
    const n = Math.floor(rnd() * 14);
    for (let c = 0; c < n; c++) {
      const L = rnd() < 0.1 ? 12 + Math.floor(rnd() * 108) : 24 + Math.floor(rnd() * 10);
      const P = 1 + Math.floor(rnd() * 8);
      for (let i = 0; i < P; i++) if (rnd() > 0.1) st.days[addDays(d, i)] = { flow: flows[Math.floor(rnd() * flows.length)] };
      if (rnd() < 0.3) st.days[addDays(d, Math.floor(rnd() * L))] = { flow: 'spotting', sym: ['cramps'] };
      d = addDays(d, L);
    }
    const T = addDays(d, Math.floor(rnd() * 60) - 10);
    try {
      const a = analyze(st, T);
      const prob = [];
      if (a.kind === 'normal') {
        normal++; if (a.next) withNext++;
        if (!(a.len >= 15 && a.len <= 120)) prob.push('len ' + a.len);
        if (!(a.half >= 0 && a.half <= 30)) prob.push('half ' + a.half);
        if (a.next && a.next.from > a.next.to) prob.push('next inversé');
        if (a.next && a.lastStart && a.next.from <= a.lastStart) prob.push('next avant les dernières règles');
        if (a.fertile && a.next && a.fertile.from >= a.next.from) prob.push('fenêtre fertile après les règles prévues');
        if (a.cycleDay !== null && a.cycleDay < 1) prob.push('jour ' + a.cycleDay);
      }
      if (prob.length) bad.push(k + ': ' + prob.join(', '));
    } catch (e) { bad.push(k + ': exception ' + e.message); }
  }
  eq(normal > 100 && withNext > 80, true, 'robustesse : le test couvre assez de cas avec prévision'); console.log('  robustesse : ' + normal + ' cas normaux, ' + withNext + ' avec prévision');
  eq(bad.slice(0, 5), [], 'robustesse : 300 historiques au hasard sans plantage ni prévision incohérente');
}
{
  const { s, last } = make([28, 28, 28, 28, 28]);
  const a = analyze(s, addDays(last, 10));
  eq(a.len, 28, 'cycles réguliers : 28 jours');
  eq(a.half, 2, 'fourchette minimale ± 2 jours');
  eq(a.confidence, 'high', 'confiance élevée avec ≥ 4 cycles réguliers');
  eq(a.next, { from: addDays(last, 26), to: addDays(last, 30) }, 'fourchette des prochaines règles');
  eq(a.cycleDay, 11, 'jour du cycle');
  eq(a.ovulation, { from: addDays(last, 13), to: addDays(last, 17) }, 'ovulation ≈ 13 j avant la date centrale, ± 2 j');
  eq(a.fertile, { from: addDays(last, 8), to: addDays(last, 17) }, 'fenêtre fertile = 5 jours avant l\'ovulation + l\'ovulation');
  eq(a.upcoming.length, 3, '3 cycles suivants');
}
{
  const { s, last } = make([26, 34, 29, 31, 25, 33]);
  const a = analyze(s, addDays(last, 3));
  ok(a.half >= 3 && a.half <= 6, 'cycles un peu variables : fourchette moyenne');
  eq(a.confidence, 'mid', 'confiance moyenne');
}
{
  const { s, last } = make([22, 45, 30, 60, 25, 50]);
  const a = analyze(s, addDays(last, 3));
  ok(a.half >= 10 && a.half <= 22, 'cycles très variables : fourchette large, plafonnée à ± 22 (0.115)');
  ok(a.wide, 'cycles très variables signalés');
  eq(a.confidence, 'low', 'confiance faible');
  eq(a.fertile, null, 'fenêtre fertile masquée si cycles très variables');
}
{
  const s = defaultState();
  s.profile.lastStart = '2026-03-01';
  s.profile.cycleLen = 30;
  const a = analyze(s, '2026-03-10');
  eq([a.basis, a.len, a.half, a.confidence], ['declared', 30, 5, 'low'], 'démarrage : durée déclarée, ± 5, confiance faible');
  ok(a.fertile && a.fertileProvisional, 'fenêtre fertile provisoire sous 2 cycles');
  const b = analyze(defaultState(), '2026-03-10');
  eq(b.kind, 'none', 'aucune donnée : pas de prévision');
}
{
  const { s, last } = make([28, 28, 28]);
  const a = analyze(s, addDays(last, 34));
  eq(a.late, 4, 'retard compté après la fin de la fourchette, sans décaler la prévision');
  eq(a.next.to, addDays(last, 30), 'la prévision ne bouge pas en cas de retard');
}
{
  const { s, starts } = make([28, 56, 28, 28]);
  const a = analyze(s, addDays(starts[4], 3));
  ok(a.cycles[1].flagged, 'cycle de 56 jours signalé (saisie oubliée ?)');
  ok(!a.cycles[1].excluded, 'jamais exclu en silence');
  s.cycles.excluded.push(starts[1]);
  const b = analyze(s, addDays(starts[4], 3));
  eq(b.used.length, 3, 'exclu après confirmation');
}
/* ---------- Contraception ---------- */
{
  const { s, last } = make([28, 28, 28], { contra: 'hiud' });
  eq(analyze(s, addDays(last, 5)).kind, 'suppressed', 'stérilet hormonal : pas de prévision');
  const p = make([28, 28], { contra: 'pill', regimen: '21_7', packStart: '2026-05-01' }).s;
  const a = analyze(p, '2026-05-10');
  eq(a.kind, 'pack', 'pilule avec pause');
  eq(a.pack.breakStart, '2026-05-22', 'pause après 21 comprimés');
  eq(a.next, { from: '2026-05-23', to: '2026-05-26' }, 'saignement de pause attendu');
  eq(a.fertile, null, 'pas de fenêtre fertile sous pilule');
  const later = analyze(p, '2026-06-02');
  eq(later.pack.day, 5, 'nouvelle plaquette tous les 28 jours');
}
{
  const { s, last } = make([28, 28, 28, 28, 28], { contraStop: '2026-04-20' });
  const a = analyze(s, addDays(last, 3));
  ok(a.recentStop && a.confidence === 'low', 'arrêt récent de contraception : confiance faible');
}
/* ---------- Modes ---------- */
{
  const { s, last } = make([28, 28], { mode: 'pregnancy', pregStart: '2026-02-02' });
  const a = analyze(s, '2026-04-20');
  eq([a.kind, a.pregnancyWeek], ['pregnancy', 11], 'grossesse : semaines depuis les dernières règles');
  eq(computeAlerts(s, a).length, 0, 'grossesse : aucune alerte');
  void last;
}
{
  const { s } = make([28, 28], { mode: 'postpartum', birth: '2026-06-01' });
  s.days['2026-06-05'] = { flow: 'heavy' };
  const a = analyze(s, '2026-08-01');
  eq(a.kind, 'postpartum', 'post-partum : prévisions en pause avant le retour des règles');
  ok(!computeAlerts(s, a).some((x) => x.id === 'A7' || x.id === 'A6'), 'post-partum : pas d\'alerte absence ou retard');
}
{
  const { s, last } = make([28, 29, 28], { mode: 'conception' });
  const day = (k) => addDays(last, k);
  const temps = [36.4, 36.5, 36.4, 36.45, 36.5, 36.4, 36.45, 36.7, 36.75, 36.8];
  temps.forEach((t, i) => { s.days[day(8 + i)] = { ...(s.days[day(8 + i)] || {}), temp: t }; });
  eq(tempShift(s.days, last, day(20)), day(15), 'montée de température détectée (3 au-dessus des 6)');
  const a = analyze(s, day(20));
  eq(a.ovuConfirmed, day(14), 'ovulation confirmée la veille de la montée');
  const c = make([28, 28], { mode: 'conception' });
  c.s.days[addDays(c.last, 13)] = { lh: 'pos' };
  const b = analyze(c.s, addDays(c.last, 14));
  eq(b.ovulation, { from: addDays(c.last, 14), to: addDays(c.last, 15) }, 'test d\'ovulation positif : ovulation dans les 1-2 jours');
}
/* ---------- Alertes ---------- */
const ids = (s, d) => computeAlerts(s, analyze(s, d)).map((x) => x.id);
{
  const { s, last } = make([20, 20, 19]);
  ok(ids(s, addDays(last, 3)).includes('A1'), 'A1 cycles courts (< 21 j, 2 fois)');
  const teen = make([22, 22, 23], { birthYear: 2012 });
  ok(!ids(teen.s, addDays(teen.last, 3)).includes('A1'), 'A1 : seuil ado à 21 jours');
  const l = make([40, 41, 30]);
  ok(!ids(l.s, addDays(l.last, 3)).includes('A2'), 'A2 : il faut 2 cycles longs d\'affilée');
  const l2 = make([30, 40, 41]);
  ok(ids(l2.s, addDays(l2.last, 3)).includes('A2'), 'A2 cycles longs');
  const tl = make([30, 40, 41], { birthYear: 2012 });
  ok(!ids(tl.s, addDays(tl.last, 3)).includes('A2'), 'A2 : ado jusqu\'à 45 jours');
}
{
  const { s, last } = make([25, 34, 27, 33, 26, 35], { birthYear: 1990 });
  ok(ids(s, addDays(last, 3)).includes('A3'), 'A3 irrégulier (écart > 7 entre 26 et 41 ans)');
  const y = make([25, 34, 27, 33, 26, 33], { birthYear: 2004 });
  ok(!ids(y.s, addDays(y.last, 3)).includes('A3'), 'A3 : écart ≤ 9 accepté avant 26 ans');
  const t = make([25, 40, 27, 44, 26, 35], { birthYear: 2012 });
  ok(!ids(t.s, addDays(t.last, 3)).includes('A3'), 'A3 : jamais chez les ados');
}
{
  const { s, last } = make([28, 28], { plen: 9 });
  ok(ids(s, addDays(last, 12)).includes('A4'), 'A4 règles > 8 jours');
  const x = make([28, 28], { plen: 5 });
  x.s.days[addDays(x.last, 1)].flow = 'xheavy';
  x.s.days[addDays(x.last, 2)].flow = 'xheavy';
  ok(ids(x.s, addDays(x.last, 3)).includes('A5'), 'A5 flux très abondant 2 jours');
}
{
  const { s, last } = make([28, 28, 28]);
  ok(ids(s, addDays(last, 35)).includes('A6'), 'A6 retard : fin de fourchette + 5');
  ok(!ids(s, addDays(last, 34)).includes('A6'), 'A6 : pas avant');
  ok(ids(s, addDays(last, 95)).includes('A7'), 'A7 : 90 jours sans règles');
  const h = make([28, 28], { contra: 'implant' });
  ok(!ids(h.s, addDays(h.last, 95)).includes('A7'), 'A7 : pas avec un implant');
}
{
  const { s, starts, last } = make([28, 28, 28]);
  s.days[addDays(starts[2], 14)] = { flow: 'spotting' };
  s.days[addDays(last, 14)] = { flow: 'spotting' };
  ok(ids(s, addDays(last, 16)).includes('A8'), 'A8 spotting hors règles 2 cycles de suite');
  const t = make([28, 28, 28]);
  t.s.days[addDays(t.last, 5)] = { flow: 'spotting' };
  t.s.days[addDays(t.starts[2], 5)] = { flow: 'spotting' };
  ok(!ids(t.s, addDays(t.last, 16)).includes('A8'), 'A8 : le spotting collé aux règles ne compte pas');
}
{
  const { s, starts } = make([28, 28]);
  for (const st of starts) s.days[st].pain = 3;
  ok(ids(s, addDays(starts[2], 6)).includes('A9'), 'A9 douleur forte 3 règles de suite');
}
{
  const { s, last } = make([28, 28], { mode: 'perimenopause' });
  const late = addDays(last, 400);
  s.days[late] = { flow: 'light' };
  ok(ids(s, addDays(late, 1)).includes('A10'), 'A10 saignement après plus d\'un an sans règles');
}
/* ---------- Règles en cours ---------- */
{
  const s = defaultState();
  s.days['2026-05-01'] = { flow: 'medium' };
  const a = analyze(s, '2026-05-03');
  eq([a.inPeriod, a.periodDay], [true, 3], 'règles en cours tant qu\'on est dans la durée habituelle');
  s.periodDone = '2026-05-01';
  ok(!analyze(s, '2026-05-03').inPeriod, 'règles déclarées finies');
  delete s.periodDone;
  ok(!analyze(s, '2026-05-08').inPeriod, 'plus en cours après la durée habituelle sans saignement noté');
}
/* ---------- Statistiques ---------- */
{
  const { s, last } = make([27, 29, 28], { plen: 4 });
  s.days[addDays(last, 2)].sym = ['cramps'];
  const st = stats(s, analyze(s, addDays(last, 10)));
  eq([st.n, st.avgCycle, st.avgPeriod, st.min, st.max], [3, 28, 4, 27, 29], 'statistiques');
}
/* ---------- Chiffrement des sauvegardes ---------- */
{
  const json = JSON.stringify({ hello: 'règles' });
  const f = await sealFile(json, 'mot de passe');
  ok(!f.includes('règles') && !f.includes('hello'), 'le fichier .nacre ne contient rien de lisible');
  eq(await openFile(f, 'mot de passe'), json, 'le fichier .nacre se rouvre avec le bon mot de passe');
  let bad = false;
  try { await openFile(f, 'faux'); } catch { bad = true; }
  ok(bad, 'mauvais mot de passe refusé');
  // Robustesse des sauvegardes (0.70.12) : fichier modifié, tronqué ou piégé → refus propre, rapide.
  const o = JSON.parse(f);
  const flip = (x) => { const c = x.ct; const k = Math.floor(c.length / 2); return JSON.stringify({ ...x, ct: c.slice(0, k) + (c[k] === 'A' ? 'B' : 'A') + c.slice(k + 1) }); };
  const cases = [flip(o), f.slice(0, f.length - 20), JSON.stringify({ ...o, iter: 1e12 }), JSON.stringify({ ...o, iter: 10 }), JSON.stringify({ ...o, iter: '600000' }), JSON.stringify({ ...o, salt: 42 }), JSON.stringify({ ...o, iv: undefined }), '{"nacre":2}', 'null'];
  const t0 = Date.now(); let refused = 0;
  for (const c of cases) { try { await openFile(c, 'mot de passe'); } catch { refused++; } }
  eq([refused, Date.now() - t0 < 4000], [cases.length, true], 'sauvegarde modifiée, tronquée ou piégée (itérations absurdes) : refus propre et rapide');
}
{ // 0.70.41 : sauvegarde abîmée → on garde le lisible, on écarte les valeurs du mauvais type.
  const { normalize } = await import('../js/model.ts');
  { const p0 = normalize({ profile: { cycleLen: 0, periodLen: 40 } }).profile, p1 = normalize({ profile: { cycleLen: 29.6, periodLen: 4 } }).profile;
    eq([p0.cycleLen, p0.periodLen, p1.cycleLen, p1.periodLen], [undefined, undefined, 30, 4], 'Sauvegarde : durées hors limites écartées (0 j, 40 j), arrondies sinon (0.70.57)'); }
  { const q = normalize({ profile: { mode: 'bogus', contra: 42, birth: '2026-13-45', pregStart: '2026-11-02', birthYear: 3000, regimen: 'x', pillStock: { n: 2 } } }).profile;
    eq([q.mode, q.contra, q.birth, q.pregStart, q.birthYear, q.regimen, q.pillStock], ['standard', 'none', undefined, '2026-11-02', undefined, undefined, undefined], 'Sauvegarde : profil inconnu ou dates mal formées écartés, dates justes gardées (0.70.58)'); }
  { const z = normalize({ settings: { moments: [{ id: 1 }, null, { id: 'a', label: 'ok', from: '2026-12-30', to: '2027-01-02' }], myRem: [{ id: 'r', rep: 'weird', date: 'nope' }], visits: [{ id: 'v', date: '2026-12-25' }, { id: 'w', date: '2026-12-26', who: 'Gynéco', q: [{ x: 'Q ?' }] }], customSym: ['ok', 3], tags: 'abc' } }).settings;
    eq([z.moments.map((x) => x.id), z.myRem.length, z.visits.map((x) => x.id), z.customSym, z.tags], [['a'], 0, ['w'], ['ok'], []], 'Sauvegarde : moments, rappels, rendez-vous, listes perso mal formés écartés un par un (0.70.59)'); }
  const st = normalize({ days: { '2026-12-01': { flow: 'medium', sym: 'cramps', mood: ['sad', 3], temp: 'abc', note: 5, pain: 2 }, '2026-02-30': { flow: 'heavy' }, 'xx': {}, '2026-12-02': true, '2026-12-03': { flow: 'bogus', weight: 60 } } });
  eq(JSON.stringify(st.days), JSON.stringify({ '2026-12-01': { flow: 'medium', mood: ['sad'], pain: 2 }, '2026-12-03': { weight: 60 } }), 'sauvegarde abîmée : valeurs invalides écartées, le reste gardé');
  const st2 = normalize({ settings: { hiddenSym: 'cramps', autolock: 'x', theme: 'dark', seenLog: 3, show: [] }, cycles: { kept: null }, alerts: { log: [null, { id: 'a6', at: '2026-01-01', key: 'k' }] }, profile: { cycleLen: 'abc', mode: 'conception' } });
  eq([st2.settings.hiddenSym, st2.settings.autolock, st2.settings.theme, st2.settings.seenLog, typeof st2.settings.show.temp, st2.cycles.kept, st2.alerts.log.length, st2.profile.cycleLen, st2.profile.mode], [[], 60, 'dark', undefined, 'boolean', [], 1, undefined, 'conception'], 'réglages abîmés : valeur par défaut, le reste gardé');
}
/* ---------- Imports ---------- */
{
  const drip = 'date,bleeding.value,bleeding.exclude,temperature.value,note.value\n2026-01-03,2,false,36.5,\n2026-01-04,3,false,,hello\n2026-01-10,0,false,,\n';
  const r = parseImport(drip, 'drip.csv');
  eq([r.source, r.days['2026-01-03'].flow, r.days['2026-01-04'].flow, r.days['2026-01-10'].flow, r.days['2026-01-03'].temp], ['drip', 'medium', 'heavy', 'spotting', 36.5], 'import drip (CSV)');
  const clue = JSON.stringify({ data: [{ day: '2026-02-01', period: 'heavy', pain: ['cramps'] }, { day: '2026-02-02', period: 'light' }] });
  const c = parseImport(clue, 'export.cluedata');
  eq([c.days['2026-02-01'].flow, c.days['2026-02-02'].flow], ['heavy', 'light'], 'import Clue (ancien format)');
  const clue2 = JSON.stringify([{ date: '2026-03-01', type: 'period', value: { option: 'medium' } }, { date: '2026-03-01', type: 'pain', value: [{ option: 'headache' }] }]);
  eq(parseImport(clue2, 'measurements.json').days['2026-03-01'].flow, 'medium', 'import Clue (nouveau format)');
  const flo = JSON.stringify({ operationalData: { cycles: [{ period_start_date: '2026-04-01T00:00:00Z', period_end_date: '2026-04-04T00:00:00Z' }] } });
  const f = parseImport(flo, 'flo.json');
  eq(Object.keys(f.days).sort(), ['2026-04-01', '2026-04-02', '2026-04-03', '2026-04-04'], 'import Flo (dates de début et de fin)');
  { // 0.70.38 : minuit UTC = date de calendrier, quel que soit le fuseau ; un vrai instant est ramené à l'heure locale.
    const { toDate } = await import('../js/importers.ts');
    eq([toDate('2026-04-01T00:00:00Z'), toDate('2026-04-01T00:00:00.000Z'), toDate('2026-04-01T00:00+00:00')], ['2026-04-01', '2026-04-01', '2026-04-01'], 'import : minuit UTC garde sa date');
    const d = new Date('2026-04-01T23:30:00Z'), loc = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    eq(toDate('2026-04-01T23:30:00Z'), loc, 'import : un instant précis est ramené à la date locale');
  }
  const mine = { '2026-04-02': { flow: 'heavy', note: 'à moi' } };
  const m = mergeDays(mine, f.days);
  eq([m['2026-04-02'].flow, m['2026-04-02'].note, m['2026-04-03'].flow], ['heavy', 'à moi', 'medium'], 'fusion : les saisies existantes gagnent');
}
/* ---------- Cas trouvés à la relecture ---------- */
{
  const { toDate, toFlow } = await import('../js/importers.ts');
  const { isIso } = await import('../js/core.ts');
  eq([isIso('2026-02-30'), isIso('2026-28-12'), isIso('2026-12-28')], [false, false, true], 'isIso refuse les dates inexistantes');
  eq([toDate('31/12/2026'), toDate('12/31/2026'), toDate('2026-13-01')], ['2026-12-31', '2026-12-31', null], 'dates jour/mois et mois/jour');
  eq([toFlow('very light'), toFlow('no flow'), toFlow('none'), toFlow(0), toFlow(0, true), toFlow('heavy')], ['light', null, null, null, 'spotting', 'heavy'], 'lecture du flux importé');
}
{
  // Saignement daté dans le futur : ignoré.
  setToday('2026-06-01');
  const { s } = make([28, 28, 28], { start: '2026-02-01' });
  s.days['2026-12-01'] = { flow: 'heavy' };
  const a = analyze(s, '2026-06-01');
  ok(a.cycleDay > 0 && a.lastStart <= '2026-06-01', 'un saignement futur ne devient pas les dernières règles');
}
{
  // Cycle inhabituel non confirmé : hors prévision et hors alerte « irréguliers ».
  const { s } = make([28, 57, 28, 27, 28], { start: '2026-01-01' });
  const a = analyze(s, addDays('2026-01-01', 28 + 57 + 28 + 27 + 28 + 3));
  ok(a.used.every((c) => c.length < 40), 'cycle signalé exclu de la prévision');
  ok(!computeAlerts(s, a).some((x) => x.id === 'A3'), 'pas d\'alerte « irréguliers » pour un oubli');
}
{
  // Cycles courts et variables : la fenêtre fertile est raccourcie, jamais cachée sans raison.
  const { s, last } = make([15, 21, 27, 21, 15, 27, 21], { start: '2026-01-01' });
  const a = analyze(s, addDays(last, 2));
  ok(a.fertile || a.fertileReason, 'fenêtre fertile affichée ou raison donnée');
  if (a.fertile) ok(a.fertile.from > last, 'la fenêtre commence après le début des règles');
}
{
  // Post-partum : les lochies notées comme flux ne font pas un cycle.
  const s = defaultState(); s.onboarded = true;
  Object.assign(s.profile, { mode: 'postpartum', birth: '2026-01-01' });
  for (let i = 0; i < 20; i++) s.days[addDays('2026-01-01', i)] = { flow: 'medium' };
  for (let i = 0; i < 5; i++) s.days[addDays('2026-03-17', i)] = { flow: 'medium' };
  const a = analyze(s, '2026-04-01');
  eq(a.used.length, 0, 'post-partum : pas de cycle de 75 jours');
}
{
  // Après une naissance : les saignements des premières semaines ne sont jamais des règles, nulle part, dans aucun mode.
  const B = '2026-01-01', mk = (n, mode = 'postpartum') => { const s = defaultState(); s.onboarded = true; Object.assign(s.profile, { mode, birth: B }); for (const d of ['2025-02-20', '2025-03-20']) for (let i = 0; i < 5; i++) s.days[addDays(d, i)] = { flow: 'medium' }; for (let i = 0; i < n; i++) s.days[addDays(B, i)] = { flow: i < 3 ? 'xheavy' : 'medium' }; return s; };
  for (const n of [5, 25, 41, 50]) for (const mode of ['postpartum', 'standard', 'conception']) {
    const s = mk(n, mode), a = analyze(s, addDays(B, 55));
    ok(!a.periods.some((p) => p.start >= B) && !a.inPeriod && a.cycleDay === null && a.periodLen === 5, `lochies ${n} j (${mode}) : pas des règles`);
    ok(!a.next && a.late === 0 && !computeAlerts(s, a).some((x) => ['A4', 'A5', 'A6', 'A7', 'A8'].includes(x.id)), `lochies ${n} j (${mode}) : ni prévision ni fausse alerte`);
    ok(!a.cycles.some((c) => c.next > B), `lochies ${n} j (${mode}) : la grossesse n'est pas un cycle`);
  }
  const s = mk(25); for (let i = 0; i < 5; i++) s.days[addDays(B, 60 + i)] = { flow: 'light' };
  const a = analyze(s, addDays(B, 70)); ok(a.kind === 'normal' && a.lastStart === addDays(B, 60) && a.next && a.used.length === 0, 'retour des règles : les prévisions repartent de là');
  const al = (f, d, mode = 'postpartum') => { const x = mk(5, mode); f(x); return computeAlerts(x, analyze(x, addDays(B, d))); }, a11 = (l) => l.find((y) => y.id === 'A11');
  const late = al((x) => { x.days[addDays(B, 44)] = { flow: 'xheavy' }; x.days[addDays(B, 45)] = { flow: 'xheavy', pain: 3 }; }, 45);
  ok(a11(late) && !late.some((y) => y.id === 'A5'), 'hémorragie tardive (45 j) : alertée, même si ça ressemble à un retour de règles');
  ok(a11(al((x) => { x.days[addDays(B, 48)] = { flow: 'light' }; x.days[addDays(B, 60)] = { pain: 3 }; }, 60)), 'douleur forte à 60 j après un saignement : alertée');
  for (const m of ['standard', 'hormone', 'conception', 'perimenopause']) ok(a11(al((x) => { x.days[addDays(B, 10)] = { flow: 'xheavy' }; }, 10, m)), `mode ${m} : l'alerte d'après accouchement reste`);
  ok(!a11(al((x) => { x.days[addDays(B, 10)] = { flow: 'xheavy' }; }, 10, 'pregnancy')), 'grossesse : pas cette alerte');
  const k1 = a11(al((x) => { x.days[addDays(B, 10)] = { pain: 3 }; }, 10)).key, k2 = a11(al((x) => { x.days[addDays(B, 10)] = { pain: 3, flow: 'xheavy' }; }, 10)).key;
  ok(k1 !== k2, 'fermer l\'alerte pour une douleur ne cache pas un saignement noté ensuite');
  for (const birth of [undefined, '2027-01-01']) { const x = mk(20); x.profile.birth = birth; const y = analyze(x, addDays(B, 25)); ok(y.kind === 'postpartum' && !y.next && !computeAlerts(x, y).some((z) => ['A4', 'A5', 'A6'].includes(z.id)) && !y.inPeriod, `date d'accouchement ${birth || 'absente'} : rien n'est prévu, la date est demandée`); x.days[addDays(B, 25)] = { flow: 'xheavy' }; ok(a11(computeAlerts(x, analyze(x, addDays(B, 25)))), 'date absente ou future : le saignement très abondant alerte quand même'); }
  const hit = (o, d = 10) => { const x = mk(5); x.days[addDays(B, d)] = o; return computeAlerts(x, analyze(x, addDays(B, d))).some((y) => y.id === 'A11'); };
  ok(hit({ flow: 'xheavy' }) && hit({ pain: 3 }) && !hit({ flow: 'medium', pain: 1 }) && !hit({ pain: 3 }, 100), 'alerte après la naissance : seulement si très abondant ou douleur forte');
}
{
  // Enchaînements de vie (0.89) : ce qui est dit doit rester vrai d'un jour à l'autre.
  const mk = (starts, prof = {}, more = {}) => { const s = defaultState(); s.onboarded = true; Object.assign(s.profile, prof); for (const [d, n = 5, f = 'medium'] of starts) for (let i = 0; i < n; i++) s.days[addDays(d, i)] = { flow: f }; Object.assign(s, more); return s; };
  const go = (s, T) => { const a = analyze(s, T); return { a, al: computeAlerts(s, a).map((x) => x.id) }; };
  const reg = [['2026-01-01'], ['2026-01-29'], ['2026-02-26']];
  for (const n of [9, 16, 22, 30]) { const T = addDays('2026-03-26', n - 1), { a, al } = go(mk([...reg, ['2026-03-26', n]]), T); ok(a.inPeriod && a.periodDay === n && al.includes('A4'), `saignement continu de ${n} j : toujours le même, et signalé avant la fin`); }
  ok(!go(mk([...reg, ['2026-03-26', 9, 'light']], { contra: 'implant' }), '2026-04-03').al.includes('A4'), 'implant : 9 j de saignement léger, pas d\'alerte');
  // Grossesse interrompue sans saignement noté.
  { const s = mk(reg, { pregEnd: '2026-05-10' }), { a, al } = go(s, '2026-06-20'); ok(a.kind === 'none' && a.paused === '2026-05-10' && !a.next && !al.length, 'après une grossesse interrompue : ni retard ni prévision'); ok(go(s, '2026-08-10').al.includes('A7'), '… et un repère après 3 mois sans règles');
    for (let i = 0; i < 6; i++) s.days[addDays('2026-05-05', i)] = { flow: 'heavy' }; const b = go(s, '2026-05-12'); ok(b.a.paused === '2026-05-05' && !b.a.next && !b.a.inPeriod && !b.al.length, 'saignement de la perte noté : pas des règles, aucune prévision ni alerte');
    s.days['2026-05-11'] = { flow: 'xheavy', pain: 3 }; const u = go(s, '2026-05-12').al; ok(u.includes('A15') && !u.includes('A5'), 'saignement très abondant après une grossesse interrompue : alerte adaptée');
    for (let i = 0; i < 5; i++) s.days[addDays('2026-06-10', i)] = { flow: 'medium' }; const r = go(s, '2026-06-20').a; ok(r.lastStart === '2026-06-10' && r.next && !r.cycles.some((c) => c.next === '2026-06-10'), 'retour des règles : la prévision repart, la grossesse n\'est pas un cycle'); }
  // Arrêt d'une contraception hormonale.
  { const { a, al } = go(mk([['2025-02-01']], { contra: 'none', contraStop: '2026-05-01' }), '2026-05-01'); ok(!a.next && a.late === 0 && !al.length, 'retrait d\'implant : pas de « 3 mois sans règles » le jour même'); ok(go(mk([['2025-02-01']], { contra: 'none', contraStop: '2026-05-01' }), '2026-08-05').al.includes('A7'), '… mais 3 mois après l\'arrêt, oui');
    const c = go(mk([...reg, ['2026-03-26']], { contra: 'none', contraStop: '2026-04-01' }), '2026-04-10').a; ok(c.next && c.recentStop, 'arrêt juste après un saignement de pause : prévision large, comme avant'); }
  // Un seul jour noté : durée inconnue.
  { const s = mk([['2026-03-26', 1]], { periodLen: 5 }), a = go(s, '2026-03-29').a; ok(a.inPeriod && a.periodLen === 5, 'un seul jour noté : règles encore en cours au 4e jour'); eq(stats(s, analyze(s, '2026-04-10')).avgPeriod, null, 'un seul jour noté : pas de « durée moyenne de 1 jour »'); }
  // Règles déclarées finies, puis début corrigé d'un jour.
  { const s = mk([...reg, ['2026-03-26', 4]], {}, { periodDone: '2026-03-26' }); s.days['2026-03-25'] = { flow: 'light' }; ok(!go(s, '2026-03-30').a.inPeriod, 'corriger le début ne rouvre pas des règles finies'); }
  // 28 puis 84 jours : oubli probable, pas des cycles « très variables ».
  { const s = mk([['2026-01-01'], ['2026-01-29'], ['2026-04-23']]), a = go(s, '2026-04-30').a; ok(!a.wide && a.used.length === 1 && a.cycles[1].flagged, 'deux règles oubliées avec peu d\'historique : signalées'); s.profile.irregular = true; ok(!analyze(s, '2026-04-30').cycles[1].flagged, '… sauf cycles connus pour varier'); eq(stats(s, a).avgCycle, 28, 'historique : même durée que la prévision'); }
  // Pilule : saignement de pause déjà fini ; oubli sans saignement.
  { const s = mk([['2026-03-23', 3]], { contra: 'pill', regimen: '21_7', packStart: '2026-03-01' }, { periodDone: '2026-03-23' }), a = go(s, '2026-03-25').a; ok(a.next.from > '2026-04-10', 'saignement de pause fini : la date suivante est la prochaine pause');
    const o = mk([], { contra: 'pill', regimen: '21_7', packStart: '2026-03-01' }); for (let i = 0; i < 21; i++) o.days[addDays('2026-03-01', i)] = { pill: i > 9 && i < 13 ? 'missed' : 'taken' }; ok(!go(o, '2026-03-28').al.includes('A14') && go(o, '2026-04-02').al.includes('A14'), 'oubli puis aucune pause saignée : test conseillé'); o.days['2026-03-24'] = { flow: 'light' }; ok(!go(o, '2026-04-02').al.includes('A14'), '… pas si un saignement est noté'); }
  ok(go(mk([['2026-01-01']], { breastfeeding: true, birth: '2023-01-01' }), '2026-04-15').al.includes('A7'), '« J\'allaite » oublié depuis 3 ans : ne cache plus l\'absence de règles');
}
{
  // Test de grossesse positif : plus de retard ni de prévision ; un saignement ou une douleur forte ensuite demande un avis.
  const mk = (days, prof = {}) => { const s = defaultState(); s.onboarded = true; Object.assign(s.profile, prof); for (const d of ['2026-01-01', '2026-01-29', '2026-02-26']) for (let i = 0; i < 5; i++) s.days[addDays(d, i)] = { flow: 'medium' }; for (const [d, x] of Object.entries(days)) s.days[d] = x; return s; };
  const go = (s, T) => { const a = analyze(s, T); return { a, al: computeAlerts(s, a).map((x) => x.id) }; };
  const pos = { '2026-03-30': { ptest: 'pos' } };
  for (const prof of [{}, { mode: 'conception' }, { contra: 'pill', regimen: '21_7', packStart: '2026-03-20' }, { contra: 'implant' }]) { const { a, al } = go(mk(pos, prof), '2026-04-20'); ok(a.ptest === '2026-03-30' && !a.next && a.late === 0 && !a.fertile && !al.includes('A6'), `test positif (${JSON.stringify(prof)}) : ni retard ni prévision`); }
  ok(!go(mk(pos), '2026-06-15').al.includes('A7'), 'test positif : pas « 3 mois sans règles »');
  ok(!go(mk({ ...pos, '2026-04-02': { ptest: 'neg' } }), '2026-04-05').a.ptest, 'test négatif ensuite : la prévision reprend');
  { const s = mk(pos); s.settings.ptestOff = '2026-03-30'; ok(!go(s, '2026-04-05').a.ptest, '« plus d\'actualité » : la prévision reprend'); }
  ok(go(mk({ ...pos, '2026-04-08': { flow: 'spotting' } }), '2026-04-10').al.includes('A12') && go(mk({ ...pos, '2026-04-10': { pain: 3 } }), '2026-04-10').al.includes('A12') && !go(mk(pos), '2026-04-10').al.includes('A12'), 'test positif puis saignement même léger, ou douleur forte : avis le jour même');
  { const s = mk(pos); for (let i = 0; i < 6; i++) s.days[addDays('2026-04-08', i)] = { flow: 'heavy' }; ok(go(s, '2026-04-20').a.ptest && !go(s, '2026-04-20').a.next && !go(s, '2026-04-25').a.ptest && go(s, '2026-04-25').a.next, 'vrais saignements : le cycle repart après 14 jours'); }
  ok(!go(mk(pos, { mode: 'pregnancy', pregStart: '2026-02-26' }), '2026-04-10').a.ptest && !go(mk({ '2026-01-10': { ptest: 'pos' } }), '2026-03-10').a.ptest, 'mode grossesse, ou test d\'un cycle passé : sans effet');
  // Grossesse : un saignement même léger, ou une douleur forte, alerte ; les règles d'avant la grossesse non.
  const pg = (d, x) => go(mk({ [d]: x }, { mode: 'pregnancy', pregStart: '2026-02-26' }), '2026-05-10').al.includes('A13');
  ok(pg('2026-05-10', { flow: 'spotting' }) && pg('2026-05-09', { pain: 3 }) && !pg('2026-05-10', { pain: 2 }) && !pg('2026-05-01', { flow: 'light' }), 'grossesse : saignement ou douleur forte alerte');
  ok(!go(mk({}, { mode: 'pregnancy', pregStart: '2026-02-26' }), '2026-02-28').al.length, 'mode grossesse choisi pendant les dernières règles : pas de fausse alerte');
  { const one = (s, T, id = 'A12') => computeAlerts(s, analyze(s, T)).find((x) => x.id === id), s = mk({ ...pos, '2026-04-05': { flow: 'spotting' }, '2026-04-06': { flow: 'spotting' } });
    const k1 = one(s, '2026-04-05').key; ok(one(s, '2026-04-06').key.startsWith(k1), 'même saignement le lendemain : une alerte fermée ne revient pas');
    s.days['2026-04-10'] = { flow: 'xheavy' }; ok(one(s, '2026-04-10').key !== k1 && !go(s, '2026-04-10').al.includes('A5'), 'saignement qui s\'aggrave : l\'alerte revient, sans parler de règles abondantes');
    { const { visibleAlerts } = await import('../js/alerts.ts');
      for (const [m, id, prof] of [['test positif', 'A12', {}], ['grossesse', 'A13', { mode: 'pregnancy', pregStart: '2026-02-26' }]]) for (const [n, d1, d2, back] of [['douleur puis flux très fort', { pain: 3 }, { flow: 'xheavy' }, true], ['flux très fort puis douleur', { flow: 'xheavy' }, { pain: 3 }, true], ['spotting puis abondant', { flow: 'spotting' }, { flow: 'heavy' }, true], ['abondant puis léger', { flow: 'heavy' }, { flow: 'light' }, false], ['spotting deux jours', { flow: 'spotting' }, { flow: 'spotting' }, false]]) {
        const x = mk({ ...pos, '2026-04-08': d1 }, prof); x.alerts.dismissed[id] = one(x, '2026-04-08', id).key; x.days['2026-04-09'] = d2;
        eq(visibleAlerts(x, analyze(x, '2026-04-09')).some((y) => y.id === id), back, `${m}, alerte fermée puis ${n}`);
      } }
    s.days['2026-04-21'] = { pain: 3 }; ok(one(s, '2026-04-21'), 'douleur forte 16 j après le début du saignement : alerte');
    s.settings.ptestOff = '2026-03-30'; ok(one(s, '2026-04-21') && !analyze(s, '2026-04-21').ptest, '« plus d\'actualité » retire la carte, pas la surveillance');
    s.days['2026-04-28'] = { flow: 'light' }; ok(!one(s, '2026-04-28'), '… mais un saignement léger ne sonne plus'); s.days['2026-06-05'] = { pain: 3 }; ok(!one(s, '2026-06-05'), 'surveillance finie après 8 semaines');
    const t2 = (n) => { const x = mk({ [addDays('2026-02-26', n)]: { flow: 'light' } }, { mode: 'pregnancy', pregStart: '2026-02-26' }); return one(x, addDays('2026-02-26', n), 'A13').text; }; ok(/jour même/.test(t2(60)) && /tout de suite/.test(t2(100)) && !/jour même/.test(t2(100)), 'après 3 mois : la maternité tout de suite');
    const np = mk({ '2026-05-10': { flow: 'light' } }, { mode: 'pregnancy' }); ok(/jour même/.test(one(np, '2026-05-10', 'A13').text), 'sans date donnée : le saignement du jour n\'est pas pris pour le début de la grossesse');
    for (const d in np.days) if (d < '2026-05-01') delete np.days[d]; ok(/tout de suite/.test(one(np, '2026-05-10', 'A13').text), 'terme inconnu : consigne la plus prudente'); }
  // Une seule règle très ancienne ne fait pas prévoir la suivante dans quatre mois.
  const old = defaultState(); old.onboarded = true; for (const d of ['2023-01-01', '2026-01-01']) for (let i = 0; i < 4; i++) old.days[addDays(d, i)] = { flow: 'medium' };
  const o = analyze(old, '2026-01-05'); ok(diff('2026-01-01', o.next.to) < 45, 'longue pause dans les notes : pas de cycle de 3 ans');
}
{
  const l = defaultState(); l.onboarded = true; for (const d of ['2025-01-01', '2026-04-01']) for (let i = 0; i < 4; i++) l.days[addDays(d, i)] = { flow: 'medium' };
  eq(stats(l, analyze(l, '2026-04-10')).avgCycle, null, 'historique : une pause de 15 mois n\'est pas une moyenne');
}
{
  // Ménopause : un spotting après plus d'un an compte.
  const s = defaultState(); s.onboarded = true;
  Object.assign(s.profile, { mode: 'perimenopause' });
  for (let i = 0; i < 4; i++) s.days[addDays('2025-01-01', i)] = { flow: 'medium' };
  s.days['2026-12-15'] = { flow: 'spotting' };
  const a = analyze(s, '2026-12-19');
  ok(computeAlerts(s, a).some((x) => x.id === 'A10'), 'A10 aussi pour un spotting');
}
/* ---------- Données ---------- */
{
  const s = normalize({ settings: { theme: 'dark' }, days: { '2026-01-01': { flow: 'light' } } });
  ok(s.settings.theme === 'dark' && s.settings.show && s.profile.mode === 'standard', 'normalize complète un état partiel');
}
/* ---------- Traductions : textes manquants (information, pas un échec) ---------- */
{
  const root = path.join(import.meta.dirname, '..');
  const src = fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.ts')).map((f) => fs.readFileSync(path.join(root, 'js', f), 'utf8')).join('\n');
  const keys = new Set();
  for (const m of src.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1].replace(/\\'/g, "'"));
  for (const m of src.matchAll(/(?:title|text|label|A\d+): '((?:[^'\\]|\\.)*)'/g)) keys.add(m[1].replace(/\\'/g, "'"));
  for (const m of src.matchAll(/\btn\([^,]+,\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'/g)) { keys.add(m[1].replace(/\\'/g, "'")); keys.add(m[2].replace(/\\'/g, "'")); }
  // Textes choisis par une condition : t(x ? 'a' : 'b'), et toutes les phrases des alertes (traduites plus loin, pas sur place).
  for (const m of src.matchAll(/\bt\(\s*[^'(),]*\?\s*'((?:[^'\\]|\\.)*)'\s*:\s*'((?:[^'\\]|\\.)*)'/g)) { keys.add(m[1].replace(/\\'/g, "'")); keys.add(m[2].replace(/\\'/g, "'")); }
  for (const m of fs.readFileSync(path.join(root, 'js', 'alerts.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) if (/^\p{Lu}.{20,}\.$/u.test(m[1])) keys.add(m[1].replace(/\\'/g, "'"));
  keys.delete('');
  for (const l of ['en', 'es', 'pt', 'de', 'it']) {
    const d = (await import(`../js/lang/${l}.ts`)).default;
    const miss = [...keys].filter((k) => !d[k]);
    if (miss.length) console.log(`Traduction ${l} : ${miss.length} textes sur ${keys.size} non traduits`);
  }
  if (process.argv.includes('--keys')) fs.writeFileSync(path.join(root, 'tests', 'keys.json'), JSON.stringify([...keys], null, 1));
}

/* ---------- Traitement hormonal (0.26) ---------- */
{
  const { s, last } = make([28, 28, 28, 28]);
  s.profile.mode = 'hormone';
  const a = analyze(s, addDays(last, 10));
  eq(a.kind, 'normal', 'traitement hormonal avec saignements récents : prévisions');
  eq(a.fertile, null, 'traitement hormonal : jamais de fenêtre fertile');
  eq(a.fertileReason, 'hormone', 'raison : traitement hormonal');
  ok(a.half >= 7, 'traitement hormonal : fourchette large');
  const b = analyze(s, addDays(last, 120));
  eq(b.kind, 'suppressed', 'traitement hormonal sans saignement depuis 90 jours : pas de prévision');
  eq(computeAlerts(s, b).filter((x) => /^A[0-9]$/.test(x.id) || x.id === 'late').length, 0, 'traitement hormonal : aucune alerte de cycle ni de retard');
}
/* ---------- Mes rappels, prévisions à 12 cycles, moments (when.ts) ---------- */
{
  const { occursOn, forecast, momentRisk } = await import('../js/when.ts');
  const { s, last } = make([28, 28, 28, 28]);
  const a = analyze(s, addDays(last, 5));
  const w = { id: 'w', label: 'x', rep: 'week', date: '2026-03-02' };
  ok(occursOn(w, '2026-03-09', a) && !occursOn(w, '2026-03-10', a) && !occursOn(w, '2026-02-23', a), 'rappel hebdomadaire : tous les 7 jours, pas avant le début');
  const mo = { id: 'm', label: 'x', rep: 'month', date: '2026-01-31' };
  ok(occursOn(mo, '2026-02-28', a) && occursOn(mo, '2026-03-31', a) && !occursOn(mo, '2026-03-30', a), 'rappel mensuel : dernier jour des mois courts');
  ok(occursOn({ id: 'o', label: 'x', rep: 'none', date: '2026-04-01' }, '2026-04-01', a) && !occursOn({ id: 'o', label: 'x', rep: 'none', date: '2026-04-01' }, '2026-04-02', a), 'rappel unique : un seul jour');
  const cyc = { id: 'c', label: 'x', rep: 'cycle', date: last, cd: 12 };
  ok(occursOn(cyc, addDays(last, 11), a) && occursOn(cyc, addDays(last, 11 + 28), a) && !occursOn(cyc, addDays(last, 12), a), 'rappel au jour 12 du cycle, et au cycle suivant estimé');
  const fc = forecast(a, 12);
  eq(fc.length, 12, '12 cycles prévus');
  ok(diff(fc[11].from, fc[11].to) > diff(fc[0].from, fc[0].to), 'la marge grandit avec la distance');
  const onPeriod = momentRisk({ id: 'e', label: 'x', from: a.center, to: addDays(a.center, 2) }, a).p;
  const midCycle = momentRisk({ id: 'e', label: 'x', from: addDays(a.center, 14), to: addDays(a.center, 14) }, a).p;
  ok(onPeriod >= 0.6, `moment au centre de la fourchette : règles probables (${onPeriod.toFixed(2)})`);
  ok(midCycle < 0.05, `moment en milieu de cycle : très peu probable (${midCycle.toFixed(2)})`);
  const { cycleDay } = await import('../js/when.ts');
  eq(cycleDay(a, addDays(last, 4), addDays(last, 5)), 5, 'jour du cycle passé : depuis les dernières règles');
  eq(cycleDay(a, addDays(last, 30), addDays(last, 5)), 3, 'jour du cycle futur : dans le cycle estimé suivant');
  eq(cycleDay(a, '2025-01-01', addDays(last, 5)), null, 'avant les premières règles : pas de jour du cycle');
  eq(momentRisk({ id: 'e', label: 'x', from: '2026-06-01', to: '2026-06-01' }, analyze({ ...make([]).s, days: {} }, '2026-05-01')).p, -1, 'sans données : pas d\'estimation');
}
/* ---------- Température : mesure exclue ---------- */
{
  const days = {};
  const base = '2026-02-01';
  [36.4, 36.45, 36.4, 36.5, 36.42, 36.44, 36.9, 36.48, 36.75, 36.8, 36.85].forEach((v, i) => { days[addDays(base, i)] = { temp: v }; });
  eq(tempShift(days, base, addDays(base, 12)), null, 'un pic de fièvre fausse la ligne de base : montée invisible');
  days[addDays(base, 6)].tempOut = true; // pic de fièvre exclu
  eq(tempShift(days, base, addDays(base, 12)), addDays(base, 8), 'mesure exclue : la montée réapparaît');
}
/* ---------- Avant / après (when.ts) ---------- */
{
  const { beforeAfter } = await import('../js/when.ts');
  const { s, starts } = make([28, 28, 28, 30, 30, 30], { plen: 5 });
  for (const st of starts.slice(0, 3)) s.days[st].pain = 3;
  for (const st of starts.slice(3)) s.days[st].pain = 1;
  const a = analyze(s, addDays(starts[6], 3));
  const r = beforeAfter(a.cycles, s.days, starts[3]);
  eq([r.before.n, r.after.n], [3, 3], 'avant / après : cycles complets de chaque côté');
  eq([r.before.len, r.after.len, r.before.pain, r.after.pain], [28, 30, 3, 1], 'avant / après : durée et douleur moyennes');
  const mid = beforeAfter(a.cycles, s.days, addDays(starts[3], 10));
  eq([mid.before.n, mid.after.n], [3, 2], 'le cycle en cours au moment du changement n\'est compté d\'aucun côté');
}
/* ---------- Export CSV (csv.ts) ---------- */
{
  const { csvText, CSV_COLS } = await import('../js/csv.ts');
  const days = { '2026-01-01': { flow: 'heavy', pbac: { pm: 2, cl: 1 }, note: 'Rdv, "fatiguée"; vu le médecin' }, '2026-03-01': { pain: 2, sym: ['cramps', 'headache'], tempOut: true, temp: 37.2 }, '2026-03-02': { u: 5 } };
  const all = csvText(days, { notes: true }).replace(/^\uFEFF/, '').trim().split('\r\n');
  eq(all[0].split(',').length, CSV_COLS.length, 'CSV : en-tête complet');
  eq(all.length, 3, 'CSV : un jour sans rien d\'exportable est ignoré');
  ok(all[1].includes('pm:2|cl:1') && all[1].endsWith('"Rdv, ""fatiguée""; vu le médecin"'), 'CSV : protections comptées et note échappée');
  ok(all[2].includes('cramps|headache') && all[2].includes('37.2,1'), 'CSV : listes et mesure exclue');
  const noNotes = csvText(days, { notes: false, from: '2026-02-01' }).replace(/^\uFEFF/, '').trim().split('\r\n');
  eq([noNotes.length, noNotes[0].includes('note')], [2, false], 'CSV : période et notes exclues');
}
/* ---------- Aller-retour CSV Nacre ---------- */
{
  const { csvText } = await import('../js/csv.ts');
  const days = {
    '2026-01-01': { flow: 'heavy', pbac: { pm: 2, cl: 1 }, pain: 3, painAreas: ['belly'], sym: ['cramps', 'headache'], mood: ['sad'], prod: ['pad'], note: 'Ligne 1\nLigne "2"; fin' },
    '2026-01-14': { temp: 36.65, tempOut: true, lh: 'pos', mucus: 'eggwhite', sex: 'protected', energy: 2, sleepH: 7.5, water: 6, act: ['walk'], tags: ['travail'] },
    '2026-02-01': { hot: 3, night: true, weight: 61.2, stress: 3, libido: 1, pill: 'missed', meds: ['ibuprofen'], ptest: 'neg', dis: 'creamy', lochia: 'light' },
  };
  const back = parseImport(csvText(days, { notes: true }), 'nacre.csv');
  const canon = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
  eq([back.source, canon(back.days)], ['nacre', canon(days)], 'CSV Nacre : l\'aller-retour redonne exactement les saisies (notes sur plusieurs lignes comprises)');
  const semi = csvText(days, { notes: false }).replace(/,/g, ';');
  eq(parseImport(semi, 'x.csv').days['2026-01-14'].temp, 36.65, 'CSV Nacre : séparateur « ; » d\'un tableur français');
  // 0.70.53 : pas de formule exécutable dans le tableur, mais la note revient intacte.
  const evil = { '2026-03-01': { flow: 'light', note: '=HYPERLINK("http://x","clic")', tags: ['+1', '@moi'] } };
  const txt = csvText(evil, { notes: true });
  eq(txt.split('\r\n').slice(1).some((l) => /(^|,)"?[=+@]/.test(l)), false, 'CSV : aucune cellule ne commence par = + @ (formule)');
  eq(canon(parseImport(txt, 'nacre.csv').days), canon(evil), 'CSV : la note « =… » et les étiquettes reviennent intactes à la réimportation');
}
/* ---------- Import nettoyé avant fusion (0.70.61) ---------- */
{
  const { cleanDays } = await import('../js/model.ts');
  const c = cleanDays({ '2026-03-01': { flow: 'heavy', temp: 'abc', sym: 'cramps', note: 5, pain: 2, custom: 'gardé' }, '2026-02-30': { flow: 'light' } });
  const d = c['2026-03-01'] || {};
  eq([d.flow, d.temp, d.sym, d.note, d.pain, d.custom, '2026-02-30' in c], ['heavy', undefined, undefined, undefined, 2, 'gardé', false], 'Jours importés nettoyés avant fusion : mauvais types et dates impossibles écartés, le reste gardé');
}
/* ---------- Phase connue ou non (0.70.27) : pas de phase inventée ---------- */
{
  const { phaseKnown } = await import('../js/when.ts');
  const reg = make([28, 28, 28, 28, 28]);
  const T = addDays(reg.last, 10);
  eq(phaseKnown(reg.s, analyze(reg.s, T)), true, 'phase connue : cycles réguliers');
  const peri = make([28, 28, 28, 28, 28], { mode: 'perimenopause' });
  eq(phaseKnown(peri.s, analyze(peri.s, T)), false, 'phase inconnue : périménopause');
  const horm = make([28, 28, 28, 28, 28], { mode: 'hormone' });
  eq(phaseKnown(horm.s, analyze(horm.s, T)), false, 'phase inconnue : traitement hormonal');
  const irr = make([38, 72, 45, 80, 41, 63]);
  eq(phaseKnown(irr.s, analyze(irr.s, addDays(irr.last, 10))), false, 'phase inconnue : cycles très variables');
  const late = analyze(reg.s, addDays(reg.last, 40));
  ok(late.late >= 5, 'retard détecté à J41');
  eq(phaseKnown(reg.s, late), false, 'phase inconnue : retard de 5 jours ou plus');
  // L'alerte de retard donne le vrai nombre de jours (0.70.17).
  const a6 = computeAlerts(reg.s, late).find((x) => x.id === 'A6');
  eq(a6?.p?.n, late.late, 'alerte retard : nombre de jours exact');
  // Journal des alertes : date locale du jour (0.70.37 ; avant : date UTC, la veille entre minuit et 1 h).
  const { logAlerts } = await import('../js/alerts.ts');
  setToday('2026-03-08'); reg.s.alerts.log = []; logAlerts(reg.s, [a6]);
  eq(reg.s.alerts.log[0]?.at, '2026-03-08', 'journal des alertes : date du jour local');
  { // 0.70.39 : dates d'horodatage dans la langue de l'app, pas celle du téléphone.
    const i18n = await import('../js/i18n.ts');
    globalThis.document ??= { documentElement: {} };
    const ms = new Date(2026, 11, 20, 14, 5).getTime();
    i18n.setLang('de'); const de = [i18n.fmtStamp(ms), i18n.fmtTime(ms)];
    i18n.setLang('en'); const en = i18n.fmtStamp(ms);
    i18n.setLang('fr'); const fr = i18n.fmtStamp(ms);
    eq([/Dez/.test(de[0]), de[1], /Dec/.test(en), /déc/.test(fr)], [true, '14:05', true, true], 'dates d\'horodatage dans la langue de l\'app');
    i18n.setLang('fr');
    eq([i18n.fmtLong('2027-01-01'), i18n.fmtDM('2027-01-01'), i18n.fmtShort('2027-01-01'), i18n.fmtDMs('2027-01-11'), i18n.fmtDM('2027-01-21')], ['Vendredi 1er janvier', '1er janvier', '1er janv. 2027', '11 janv.', '21 janvier'], 'français : « 1er » pour le premier du mois seulement');
    i18n.setLang('en'); eq(i18n.fmtDM('2027-01-01'), '1 January', 'anglais : pas de « er »'); i18n.setLang('fr');
    const pl = (l) => { i18n.setLang(l); return [0, 1, 2].map((n) => i18n.tn(n, 'one', 'many')).join(','); };
    eq([pl('fr'), pl('pt'), pl('en'), pl('es'), pl('de'), pl('it')], ['one,one,many', 'one,one,many', 'many,one,many', 'many,one,many', 'many,one,many', 'many,one,many'], 'pluriels : 0 au singulier en français et portugais seulement');
    i18n.setLang('fr');
  }
  setToday(null);
}
/* ---------- Prévisions passées (backtest.ts) ---------- */
{
  const { backtest } = await import('../js/backtest.ts');
  const { s, starts } = make([28, 28, 28, 28, 40, 28]);
  const a = analyze(s, addDays(starts[6], 3));
  const cs = backtest(s, a);
  eq(cs.map((c) => c.start), starts.slice(3), 'prévisions passées : seulement avec au moins 2 cycles d\'historique avant');
  eq(cs[0].off, 0, 'prévisions passées : cycle régulier dans la fourchette');
  eq(cs[2].off, 10, 'prévisions passées : un retard de 12 jours est compté en jours plus tard');
  ok(cs.every((c) => c.from <= c.to), 'prévisions passées : fourchettes valides');
}
/* ---------- Étapes du rythme ---------- */
{
  const src = (await import('fs')).readFileSync(new URL('../js/info.ts', import.meta.url), 'utf8');
  const stageOf = new Function('return ' + src.match(/export const stageOf = (\(n: number\) => [^;]+);/)[1].replace(': number', ''))();
  eq([0, 1, 2, 5, 6, 12].map(stageOf), [0, 0, 1, 1, 2, 2], 'étapes : découverte < 2 cycles, apprentissage 2 à 5, bien connu dès 6');
}
/* ---------- Stock de plaquettes (when.ts) ---------- */
{
  const { pillLeft } = await import('../js/when.ts');
  const st = { n: 3, from: '2026-01-01' };
  eq(pillLeft(st, 21, '2026-01-10').left, 3, 'stock : plaquette en cours comprise');
  eq(pillLeft(st, 21, '2026-01-29').left, 2, 'stock : une plaquette de moins tous les 28 jours');
  eq(pillLeft(st, 21, '2026-02-26'), { left: 1, lastPill: '2026-03-18' }, 'stock : dernière plaquette et date du dernier comprimé actif');
  eq(pillLeft(st, 24, '2026-03-30').left, 0, 'stock : épuisé');
  const { packInfo } = await import('../js/when.ts');
  eq(packInfo('cont', '2026-01-01', '2026-01-29'), { active: 28, day: 1 }, 'plaquette en continu : nouvelle plaquette tous les 28 jours');
  eq(packInfo('24_4', '2026-01-01', '2026-01-10'), { active: 24, day: 10 }, 'plaquette 24+4 : jour dans la plaquette');
  eq(packInfo('21_7', '2026-02-01', '2026-01-10'), null, 'plaquette pas encore commencée : rien');
  {
    const { csvText, readNacreCsv } = await import('../js/csv.ts');
    const txt = csvText({ '2026-01-05': { sym: ['cramps', 'bloating'], symHi: ['cramps'] } }, { notes: false });
    eq(txt.split('\n')[1].includes('cramps'), true, 'CSV : symptômes exportés');
    const back = readNacreCsv(txt);
    eq(back['2026-01-05'].symHi, ['cramps'], 'CSV : intensité forte relue');
  }
  {
    const { normalize } = await import('../js/model.ts');
    const n = normalize({ days: { '2026-01-05': { sym: ['cramps'], symHi: ['cramps'] } }, profile: { pillStock: { n: 2, from: '2026-01-01' } }, settings: { textSize: 2 } });
    eq([n.days['2026-01-05'].symHi, n.profile.pillStock, n.settings.textSize], [['cramps'], { n: 2, from: '2026-01-01' }, 2], 'restauration : les champs récents sont gardés');
  }
  {
    // Import Apple Santé (0.69)
    const { appleLine, readAppleStream } = await import('../js/apple.ts'), { crc32, zipList, zipStream } = await import('../js/zip.ts');
    const R = (type, value, date, extra = '') => ` <Record type="${type}" sourceName="Santé" sourceVersion="17.2" ${extra}creationDate="${date} 09:00:00 +0100" startDate="${date} 08:00:00 +0100" endDate="${date} 08:00:00 +0100" value="${value}"/>`;
    const days = {};
    appleLine(R('HKCategoryTypeIdentifierMenstrualFlow', 'HKCategoryValueMenstrualFlowLight', '2024-03-02'), days);
    appleLine(R('HKCategoryTypeIdentifierMenstrualFlow', 'HKCategoryValueMenstrualFlowHeavy', '2024-03-02'), days);
    appleLine(R('HKCategoryTypeIdentifierMenstrualFlow', 'HKCategoryValueMenstrualFlowUnspecified', '2024-03-03'), days);
    appleLine(R('HKCategoryTypeIdentifierMenstrualFlow', 'HKCategoryValueMenstrualFlowNone', '2024-03-08'), days);
    appleLine(R('HKCategoryTypeIdentifierIntermenstrualBleeding', 'HKCategoryValueNotApplicable', '2024-03-15'), days);
    appleLine(R('HKQuantityTypeIdentifierBasalBodyTemperature', '97.7', '2024-03-10', 'unit="degF" '), days);
    appleLine(R('HKCategoryTypeIdentifierOvulationTestResult', 'HKCategoryValueOvulationTestResultLuteinizingHormoneSurge', '2024-03-14'), days);
    appleLine(R('HKCategoryTypeIdentifierAbdominalCramps', 'HKCategoryValueSeveritySevere', '2024-03-02'), days);
    appleLine(R('HKCategoryTypeIdentifierHeadache', 'HKCategoryValueSeverityNotPresent', '2024-03-02'), days);
    appleLine(R('HKCategoryTypeIdentifierCervicalMucusQuality', 'HKCategoryValueCervicalMucusQualityEggWhite', '2024-03-13'), days);
    appleLine(R('HKQuantityTypeIdentifierStepCount', '5000', '2024-03-02', 'unit="count" '), days);
    eq(days['2024-03-02'], { flow: 'heavy', sym: ['cramps'], symHi: ['cramps'] }, 'Apple : flux le plus fort du jour, symptôme sévère = intensité forte, « absent » ignoré');
    eq([days['2024-03-03'].flow, days['2024-03-08'], days['2024-03-15'].flow], ['medium', undefined, 'spotting'], 'Apple : flux non précisé, « aucun » ignoré, saignement hors règles');
    eq([days['2024-03-10'].temp, days['2024-03-14'].lh, days['2024-03-13'].mucus], [36.5, 'pos', 'eggwhite'], 'Apple : température en °F convertie, test LH, glaire');
    const d2 = {}; appleLine(R('HKCategoryTypeIdentifierMenstrualFlow', 'MenstrualFlowLight', '2024-05-01'), d2); appleLine(R('HKCategoryTypeIdentifierNausea', 'HKCategoryValuePresencePresent', '2024-05-01'), d2);
    eq(d2['2024-05-01'], { flow: 'light', sym: ['nausea'] }, 'Apple : valeurs reconnues par leur fin, même si le préfixe varie');
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE HealthData [\n]>\n<HealthData locale="fr_FR">\n' + 'x'.repeat(3000) + '\n' + [R('HKCategoryTypeIdentifierMenstrualFlow', 'HKCategoryValueMenstrualFlowMedium', '2024-04-01'), R('HKCategoryTypeIdentifierMenstrualFlow', 'HKCategoryValueMenstrualFlowLight', '2024-04-02')].join('\n') + '\n</HealthData>\n';
    const r1 = await readAppleStream(new Blob([xml]).stream());
    eq([r1.apple, r1.records, Object.keys(r1.days)], [true, 2, ['2024-04-01', '2024-04-02']], 'Apple : lecture en flux d\'export.xml');
    // ZIP compressé (deflate) avec un autre fichier avant export.xml, comme dans l'archive d'Apple.
    const zlib = await import('node:zlib');
    const entry = (name, data) => { const raw = Buffer.from(data), comp = zlib.deflateRawSync(raw), nb = Buffer.from(name); return { nb, raw, comp }; };
    const es = [entry('apple_health_export/export_cda.xml', '<cda/>'), entry('apple_health_export/export.xml', xml)];
    const parts = [], cds = []; let off = 0;
    for (const e of es) {
      const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(e.comp.length, 18); lh.writeUInt32LE(e.raw.length, 22); lh.writeUInt16LE(e.nb.length, 26);
      const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(crc32(e.raw), 16); cd.writeUInt32LE(e.comp.length, 20); cd.writeUInt32LE(e.raw.length, 24); cd.writeUInt16LE(e.nb.length, 28); cd.writeUInt32LE(off, 42);
      parts.push(lh, e.nb, e.comp); cds.push(cd, e.nb); off += 30 + e.nb.length + e.comp.length;
    }
    const cdBuf = Buffer.concat(cds), eocd = Buffer.alloc(22); eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(es.length, 8); eocd.writeUInt16LE(es.length, 10); eocd.writeUInt32LE(cdBuf.length, 12); eocd.writeUInt32LE(off, 16);
    const zip = new Blob([Buffer.concat([...parts, cdBuf, eocd])]);
    const list = await zipList(zip), st = await zipStream(zip, list.find((e) => e.name.endsWith('/export.xml')));
    const r2 = await readAppleStream(st);
    eq([r2.records, r2.days['2024-04-01'].flow], [2, 'medium'], 'Apple : export.zip décompressé en flux');
    eq(list.map((e) => e.name), ['apple_health_export/export_cda.xml', 'apple_health_export/export.xml'], 'Apple : sommaire du ZIP');
  }
  {
    const { t } = await import('../js/i18n.ts');
    eq(t('Annuler|défaire'), 'Annuler', 'i18n : le contexte après « | » n\'est jamais affiché');
  }
  {
    // Robustesse import / restauration (0.70.11) : fichiers abîmés ou bizarres → jamais d'exception, jamais de date invalide.
    const { parseImport } = await import('../js/importers.ts');
    const { analyze } = await import('../js/cycles.ts');
    let seed = 777; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
    const atoms = [null, true, 0, -1, 1e15, 'heavy', 'spotting', '2024-13-45', '2024-02-30', '31/12/2024', '12/31/2024', '', 'x'.repeat(300), '2024-06-01T23:30:00Z', {}, [], NaN];
    const junk = (dep) => {
      const r = rnd();
      if (dep > 4 || r < 0.35) return pick(atoms);
      if (r < 0.6) return Array.from({ length: Math.floor(rnd() * 5) }, () => junk(dep + 1));
      const o = {}; for (let i = 0; i < 1 + Math.floor(rnd() * 5); i++) o[pick(['date', 'day', 'period', 'flow', 'type', 'value', 'category', 'subcategory', 'start_date', 'end_date', 'symptoms', 'note', 'temperature', 'timestamp', 'name', '__proto__', 'constructor'])] = junk(dep + 1); return o;
    };
    const texts = [];
    for (let k = 0; k < 150; k++) texts.push(JSON.stringify(junk(0)));
    for (let k = 0; k < 60; k++) texts.push(Array.from({ length: 1 + Math.floor(rnd() * 6) }, () => Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => String(pick(atoms)).replace(/[,\n]/g, ' ')).join(pick([',', ';', '\t']))).join('\n'));
    texts.push('', '{', '[[[[', '\uFEFFdate,flow\n2024-01-01,heavy', '<?xml version="1.0"?><HealthData>', 'null');
    const bad = [];
    for (const [k, x] of texts.entries()) {
      try {
        const r = parseImport(x, pick(['a.json', 'b.csv', 'c.txt', '']));
        for (const d of Object.keys(r.days)) if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isNaN(Date.parse(d))) bad.push(k + ' date ' + d);
        const st = normalize({ days: r.days });
        analyze(st, '2026-12-21');
      } catch (e) { if (e.message !== 'format') bad.push(k + ' exception ' + e.message); } // « format » = message clair à l'écran (voulu)
      try { const st = normalize(JSON.parse(texts[k])); analyze(st, '2026-12-21'); } catch (e) { if (!(e instanceof SyntaxError)) bad.push(k + ' normalize ' + e.message); }
    }
    eq(({}).polluted, undefined, 'robustesse : pas de pollution du prototype');
    eq(bad.slice(0, 5), [], 'robustesse : ' + texts.length + ' fichiers abîmés → ni exception ni date invalide (import, restauration)');
  }
  {
    // Variantes JSON (0.69.3)
    const { parseImport } = await import('../js/importers.ts');
    const r = parseImport(JSON.stringify({ data: { points: [
      { date: '2024-06-01', category: 'Period', subcategory: 'Heavy' },
      { date: '2024-06-02', category: 'Period', subcategory: 'Light' },
      { date: '2024-06-01', category: 'Symptoms', subcategory: 'Cramps' },
      { timestamp: '2024-06-03', name: 'dizziness' },
      { date: '2024-06-10', type: 'bbt', value: 97.7 },
    ] } }));
    eq([r.days['2024-06-01'].flow, r.days['2024-06-01'].sym, r.days['2024-06-02'].flow, r.days['2024-06-03'].sym, r.days['2024-06-10'].temp], ['heavy', ['cramps'], 'light', ['dizziness'], 36.5], 'JSON : catégorie/sous-catégorie, timestamp, nom de symptôme, °F');
    eq(r.source, 'json', 'JSON : une forme inconnue n\'est pas étiquetée Clue');
    const c = parseImport(JSON.stringify([{ date: '2024-06-01', type: 'period', value: { option: 'medium' } }, { date: '2024-06-01', type: 'pain', value: [{ option: 'cramps' }, { option: 'headache' }] }]));
    eq([c.source, c.days['2024-06-01'].flow, c.days['2024-06-01'].sym], ['clue', 'medium', ['cramps', 'headache']], 'JSON : format Clue (type + value.option) toujours reconnu');
  }
}
/* ---------- Moteur par probabilités (0.71) ---------- */
{
  const sum = (d) => d.reduce((x, y) => x + y, 0);
  const pr = { mean: 29, tau: 3.5, sd: 2.8 };
  const d = lengthDist([28, 29, 27, 28], pr);
  ok(Math.abs(sum(d) - 1) < 1e-9, 'moteur : les probabilités font 100 %');
  const g = given(d, 35);
  ok(Math.abs(sum(g) - 1) < 1e-9 && sum(g.slice(0, 35)) === 0, 'moteur : les jours passés sans règles sont retirés');
  const w = shortest(d, 0.75);
  ok(w.p >= 0.75 && w.p - Math.min(d[w.from], d[w.to]) < 0.75, 'moteur : la plus petite fourchette qui contient 75 %');
  ok(Math.abs(fit([28, 28, 29, 28, 27, 50, 28, 28], pr).mean - 28.2) < 0.7, 'moteur : un cycle atypique ne déplace presque pas la moyenne');
  ok(fit([30, 30, 30, 26, 26, 26], pr).mean < 28, 'moteur : les cycles récents comptent plus');
  eq([lutealOf([]).mean, Math.round(lutealOf([11, 11, 11, 11]).mean * 10) / 10, lutealOf([3, 40]).n], [13, 11.7, 0], 'moteur : phase lutéale personnelle, valeurs impossibles ignorées');

  // Une probabilité doit être vraie : parmi les cas annoncés « 75 % », environ 3 sur 4 tombent juste (cycles simulés).
  let seed = 11; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const gs = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  let hit = 0, wk = 0, wkP = 0; const N = 1500;
  for (let i = 0; i < N; i++) {
    const mu = 29 + 3 * gs(), dr = () => Math.max(16, Math.round(mu + 2.6 * gs() + (rnd() < 0.05 ? 4 + rnd() * 14 : 0)));
    const q = lengthDist([dr(), dr(), dr(), dr(), dr()], pr), y = dr(), v = shortest(q, 0.75);
    if (y >= v.from && y <= v.to) hit++;
    if (y >= 27) { const c = given(q, 27); wkP += sum(c.slice(27, 30)); if (y < 30) wk++; }
  }
  ok(hit / N > 0.72 && hit / N < 0.86, 'moteur : la fourchette à 75 % tombe juste environ 3 fois sur 4 (' + Math.round((100 * hit) / N) + ' %)');
  ok(Math.abs(wk - wkP) / wk < 0.12, 'moteur : les chances sur 3 jours correspondent à ce qui arrive (' + wk + ' annoncés ' + Math.round(wkP) + ')');
}
{
  const { s, last } = make([28, 28, 28, 28, 28]);
  const T = addDays(last, 25), p1 = chanceWithin(analyze(s, T), 3), p2 = chanceWithin(analyze(s, addDays(last, 29)), 3);
  ok(p1 > 0 && p2 > p1 && p2 <= 1, 'chances : elles montent quand la date approche');
  const calm = analyze(s, addDays(last, 22));
  // Ovulation repérée tard (jour 21) : la prévision recule d'autant, et ce n'est pas un retard.
  const temps = (from, shift, to) => { for (let i = from; i <= to; i++) s.days[addDays(last, i)] = { ...s.days[addDays(last, i)], temp: i >= shift ? 36.8 : 36.4 }; };
  temps(8, 21, 26);
  const b = analyze(s, addDays(last, 32));
  eq([b.signal?.kind, b.signal?.date, b.late], ['temp', addDays(last, 20), 0], 'ovulation tardive repérée par la température : pas de faux retard');
  ok(diff(calm.center, b.center) >= 4 && diff(calm.center, b.center) <= 6, 'ovulation tardive : la date centrale suit (ovulation + 13 j)');
  ok(b.fertile.to >= addDays(last, 20) && b.fertile.from <= calm.fertile.from, 'hors projet de grossesse, la fenêtre fertile s\'élargit, jamais ne se resserre');
  s.profile.mode = 'perimenopause'; ok(!analyze(s, addDays(last, 32)).fertile, 'périménopause : fenêtre fertile toujours masquée');
}
/* ---------- Journal de la douleur (0.73) ---------- */
{
  const { painSummary } = await import('../js/painsum.ts');
  const { s, starts, last } = make([28, 28, 28]);
  for (const st of starts) { s.days[st] = { ...s.days[st], pain: 3, painAreas: ['lowbelly', 'lowback'], painWhen: ['stool'], painImpact: 2, painRelief: 1 }; s.days[addDays(st, 1)] = { ...s.days[addDays(st, 1)], pain: 1, painAreas: ['lowbelly'] }; }
  s.days[addDays(starts[1], 14)] = { pain: 2, painWhen: ['sex'] };
  s.days[addDays(starts[1], 15)] = { pain: 0, painAreas: ['head'] };
  const T = addDays(last, 4), a = analyze(s, T), p = painSummary(s, a, starts[0], T);
  eq([p.days, p.strong, p.stopped, p.outside], [9, 4, 4, 1], 'douleur : jours, forts, perturbés, hors règles');
  eq([p.zones, p.when, p.relief], [{ lowbelly: 8, lowback: 4 }, { stool: 4, sex: 1 }, [0, 4, 0, 0]], 'douleur : zones, moments, soulagement (un jour sans douleur ne compte pas)');
  eq(p.byCycle.map((c) => [c.days, c.strong]), [[2, 1], [3, 1], [2, 1], [2, 1]], 'douleur : jours par cycle');
  eq(painSummary(s, a, addDays(T, -2), T).days, 0, 'douleur : période sans douleur');
  // Aller-retour CSV, avec les nouveaux champs et le flux très abondant (perdu à la réimportation avant 0.73).
  const { csvText, readNacreCsv } = await import('../js/csv.ts');
  const d0 = { '2026-03-01': { flow: 'xheavy', pain: 3, painAreas: ['lowbelly', 'sideR'], painKind: ['stab'], painWhen: ['sex', 'urine'], painImpact: 0, painRelief: 3 } };
  const back = readNacreCsv?.(csvText(d0, { notes: true }));
  if (back) { const x = (back.days || back)['2026-03-01']; eq([x.flow, x.painKind, x.painWhen, x.painImpact, x.painRelief, x.painAreas], ['xheavy', ['stab'], ['sex', 'urine'], 0, 3, ['lowbelly', 'sideR']], 'CSV : flux très abondant et précisions de douleur conservés'); } else ok(false, 'CSV : lecteur introuvable');
  eq(cleanDays0({ '2026-03-01': { pain: 2, painKind: 'x', painImpact: 'y' } }), { '2026-03-01': { pain: 2 } }, 'sauvegarde abîmée : précisions de douleur du mauvais type écartées');
}
/* ---------- Calendrier par probabilités (0.81) ---------- */
{
  const { bleedChance } = await import('../js/when.ts');
  const { s, last } = make([28, 28, 28, 28, 28]);
  const a = analyze(s, addDays(last, 10)), p = (n) => bleedChance(a, addDays(last, n));
  ok(p(30) > 0.75 && p(20) < 0.1 && p(9) === 0, 'calendrier : jour central très probable, milieu de cycle non, passé jamais');
  ok(p(58) > 0.3 && p(58) < p(30), 'calendrier : le cycle suivant est moins sûr');
  ok(Array.from({ length: 120 }, (_, i) => p(10 + i)).every((x) => x >= 0 && x <= 1), 'calendrier : toujours entre 0 et 1');
  const late = analyze(s, addDays(last, 34)); ok(bleedChance(late, addDays(last, 35)) > 0.3, 'calendrier : en retard, les prochains jours restent probables');
  ok(late.upcoming[0].from > a.upcoming[0].from, 'en retard : les cycles suivants se décalent');
  eq(Array.from({ length: 60 }, (_, i) => bleedChance(analyze(s, addDays(last, 160)), addDays(last, 160 + i))).filter((x) => x > 0), [], 'calendrier : après 160 jours, plus aucun jour teinté');
  ok(bleedChance(analyze(s, addDays(last, 1)), addDays(last, 2)) >= 0.9, 'calendrier : règles en cours, demain aussi');
}
/* ---------- Périménopause (0.80) ---------- */
{
  const { monthsBetween, periSummary } = await import('../js/perisum.ts');
  eq([monthsBetween('2026-01-15', '2026-02-14'), monthsBetween('2026-01-15', '2026-02-15'), monthsBetween('2025-12-31', '2026-12-30'), monthsBetween('2025-12-31', '2026-12-31')], [0, 1, 11, 12], 'mois entiers sans règles');
  const { s, last } = make([30, 45], { mode: 'perimenopause' });
  const T = addDays(last, 200); s.days[addDays(T, -3)] = { hot: 3, night: true, sleep: 1, mood: ['irritable'] }; s.days[addDays(T, -2)] = { sym: ['hotflash'] };
  const p = periSummary(s, analyze(s, T));
  eq([p.months, p.full, p.rows.length, p.rows.reduce((x, r) => x + r.hot, 0), p.rows.reduce((x, r) => x + r.night, 0)], [6, false, 6, 2, 1], 'périménopause : mois et signes comptés');
  ok(periSummary(s, analyze(s, addDays(last, 400))).full, 'périménopause : 12 mois atteints');
}
/* ---------- Oubli ou rapport à risque (0.79, relu en 0.81.2) ---------- */
{
  const { advice, testIn } = await import('../js/urgentrules.ts');
  const all = [];
  for (const type of ['combi', 'deso', 'dros', 'levo', 'idk']) for (const late of ['3', '12', '24', 'more']) for (const week of ['first', 'mid', 'last', 'inactive']) for (const sex of ['yes', 'no']) all.push({ type, late, week, sex, r: advice({ what: 'pill', type, late, week, sex }) });
  const bad = (f) => all.filter((x) => x.r && f(x)).map((x) => [x.type, x.late, x.week, x.sex].join('/'));
  eq(all.filter((x) => !x.r).length, 0, 'urgence : une réponse pour chaque combinaison complète');
  eq(bad((x) => !x.r.over && x.week !== 'inactive' && (x.late === '24' || x.late === 'more' || (x.late === '12' && ['levo', 'idk'].includes(x.type)))), [], 'urgence : jamais « protection maintenue » au-delà du délai');
  eq(bad((x) => x.r.ec !== (x.r.over && x.sex === 'yes')), [], 'urgence : conseillée si et seulement si oubli et rapport récent');
  eq(bad((x) => x.r.ec && (!x.r.steps.includes('condomEc') || x.r.steps.includes('condom7') || !x.r.steps.includes('iud') || !x.r.steps.includes('test'))), [], 'urgence : préservatifs jusqu\'aux règles, stérilet et test toujours cités');
  eq(bad((x) => x.r.over && !x.r.ec && !x.r.steps.includes('condom7')), [], 'oubli sans rapport : préservatifs 7 jours');
  eq(bad((x) => x.r.over && x.r.steps.includes('nobreak') !== (x.week === 'last' && ['combi', 'dros', 'idk'].includes(x.type))), [], 'fin de plaquette : enchaîner, seulement si la pilule a une pause');
  eq(bad((x) => x.r.over && !x.r.steps.includes('leaflet')), [], 'oubli : la notice toujours citée');
  eq(advice({ what: 'pill', type: 'dros', late: 'more', week: 'inactive' }).steps, ['placebo', 'covered'], 'comprimé inactif oublié : rien à craindre');
  ok(advice({ what: 'pill', type: 'combi', late: '24', week: 'mid' }) === null && advice({ what: 'pill' }) === null && advice({}) === null, 'pas de conseil sans les réponses nécessaires');
  for (const since of ['1', '3', '5', 'late']) { const r = advice({ what: 'sex', since }); ok(r.steps.includes('condomEc') && r.steps.includes('test') && r.steps.includes('sti'), `rapport à risque (${since}) : préservatifs, test, dépistage`); }
  ok(advice({ what: 'sex', since: '5' }).steps.includes('uli') && !advice({ what: 'sex', since: '5' }).steps.includes('both'), 'rapport de 3 à 5 jours : ulipristal ou stérilet');
  // Le test ne tombe jamais avant 21 jours, même si le rapport est au plus récent de la tranche.
  eq([['1', 0], ['3', 1], ['5', 3], ['late', 5]].map(([since, n]) => testIn({ since }) + n), [21, 21, 21, 21], 'rappel du test : jamais avant 3 semaines');
}
/* ---------- Saignement après la ménopause (0.81.2) ---------- */
{
  const { periSummary } = await import('../js/perisum.ts');
  const { s, last } = make([30, 40], { mode: 'perimenopause' });
  s.days[addDays(last, 210)] = { flow: 'spotting' }; // un spotting au milieu ne remet pas le compteur à zéro
  const T = addDays(last, 430); s.days[T] = { flow: 'light' };
  const a = analyze(s, T);
  ok(computeAlerts(s, a).some((x) => x.id === 'A10'), 'saignement après 12 mois : alerte, même avec un spotting entre-temps');
  ok(periSummary(s, a).back && !periSummary(s, analyze(s, addDays(last, 400))).back, 'saignement après 12 mois : la carte ne dit pas « c\'est fréquent »');
}
/* ---------- Corrections du moteur (0.78.2, relecture indépendante) ---------- */
{
  for (const L of [21, 24, 35, 45, 50, 60, 90, 120]) {
    const { s, last } = make([L, L, L, L]); const a = analyze(s, addDays(last, 5));
    eq([a.len, a.wide, a.next.from <= addDays(last, L) && a.next.to >= addDays(last, L), a.half <= 4], [L, false, true, true], `cycles réguliers de ${L} jours : prévus à ${L} jours, fourchette étroite`);
  }
  const { momentRisk } = await import('../js/when.ts');
  const R = () => make([28, 28, 29, 28, 27, 28]);
  { const { s, last } = R(); s.days[addDays(last, 33)] = { lh: 'pos' }; const a = analyze(s, addDays(last, 34)); ok(a.late >= 3 && !a.signal, 'test LH positif après la date attendue : le retard reste visible'); }
  { const { s, last } = make([35, 34, 36, 35, 35]); const T = [36.35, 36.3, 36.4, 36.35, 36.3, 36.35, 36.6, 36.6, 36.65, 36.3, 36.35, 36.3, 36.35, 36.4, 36.3];
    T.forEach((t0, i) => { s.days[addDays(last, i)] = { ...s.days[addDays(last, i)], temp: t0 }; });
    const a = analyze(s, addDays(last, 26)); eq([a.signal, a.late], [null, 0], 'fausse montée de température (elle retombe) : ignorée'); }
  { const { s, last } = R(); for (let i = 13; i <= 18; i++) s.days[addDays(last, i)] = { lh: 'pos' }; const a = analyze(s, addDays(last, 19)); eq(a.signal.date, addDays(last, 14), 'tests LH positifs plusieurs jours : on part du premier');
    s.profile.mode = 'conception'; const b = analyze(s, addDays(last, 19)); ok(b.fertile.from <= addDays(last, 9) && b.fertile.to >= addDays(last, 19), 'conception : la fenêtre couvre toute la série de tests positifs'); }
  { const { s, last } = R(); const day = (n) => ({ id: '', label: '', from: addDays(last, n), to: addDays(last, n) });
    ok(momentRisk(day(1), analyze(s, last)).p > 0.8, 'règles demain, au 1er jour : oui');
    ok(momentRisk(day(37), analyze(s, addDays(last, 36))).p > 0.15, 'règles demain, en retard : les chances du jour');
    ok(analyze(s, addDays(last, 100)).dist === null && chanceWithin(analyze(s, addDays(last, 85)), 7) < 0.75, 'très long retard : jamais de fausse certitude'); }
}
/* ---------- Avant mes règles (0.78) ---------- */
{
  const { pmsSummary } = await import('../js/pmssum.ts');
  const fill = (preBad, postBad) => { const { s, starts, last } = make([28, 28, 28, 28]); for (const st of starts.slice(1)) for (let i = 1; i <= 5; i++) { const p = addDays(st, -i), q = addDays(st, 5 + i); s.days[p] = { ...s.days[p], mood: [i <= preBad ? 'irritable' : 'calm'] }; s.days[q] = { ...s.days[q], mood: [i <= postBad ? 'irritable' : 'calm'] }; } return pmsSummary(s, analyze(s, addDays(last, 20))); };
  const pre = fill(4, 0);
  eq([pre.verdict, pre.clear, pre.items[0].k, Math.round(pre.items[0].pre * 100), pre.items[0].post], ['pre', 4, 'm:irritable', 80, 0], 'avant mes règles : rythme prémenstruel net');
  eq([fill(4, 4).verdict, fill(1, 0).verdict, fill(0, 0).verdict], ['always', 'none', 'none'], 'avant mes règles : difficile tout le temps, ou rien de net');
  eq(fill(5, 3).verdict, 'more', 'avant mes règles : tout le cycle, mais plus avant');
  const { s, last } = make([28, 28, 28]);
  eq(pmsSummary(s, analyze(s, addDays(last, 5))).verdict, 'few', 'avant mes règles : sans humeur notée, on ne conclut rien');
}
/* ---------- Ta semaine à venir (0.77) ---------- */
{
  const { weekAhead } = await import('../js/week.ts');
  const { s, starts, last } = make([28, 28, 28, 28]);
  eq(weekAhead(s, analyze(s, addDays(last, 26))), [], 'semaine : sans symptôme noté, rien');
  for (const st of starts) { s.days[st].sym = ['cramps']; s.days[addDays(st, -2)] = { mood: ['irritable'] }; s.days[addDays(st, 13)] = { sym: ['headache'] }; }
  delete s.days[addDays(starts[0], -2)];
  const a = analyze(s, addDays(last, 24)), rows = weekAhead(s, a), by = Object.fromEntries(rows.map((r) => [r.k, r.p]));
  ok(!by.flow, 'semaine : la date des règles est déjà dite juste au-dessus');
  const top = (p) => p.indexOf(Math.max(...p));
  eq([top(by['s:cramps']), top(by['m:irritable'])], [4, 2], 'semaine : crampes le 1er jour des règles, irritabilité 2 jours avant');
  ok(!by['s:headache'], 'semaine : un symptôme de milieu de cycle n\'apparaît pas avant les règles');
  ok(rows.every((r) => r.p.every((p) => p >= 0 && p <= 1)), 'semaine : chances entre 0 et 1');
  const mid = Object.fromEntries(weekAhead(s, analyze(s, addDays(last, 10))).map((r) => [r.k, r.p]));
  ok(top(mid['s:headache']) === 3 && !mid['s:cramps'], 'semaine : au milieu du cycle, le mal de tête du 14e jour');
}
/* ---------- PDF (0.76) ---------- */
{
  const { makePdf, wrap, width, clean } = await import('../js/pdf.ts');
  const long = [{ x: 'Durée moyenne ' }, { x: 'très importante', b: true }, { x: ' « œdème » : 4,7 jours et unmotvraimentbeaucoupbeaucouptroplongpourtenirsuruneseuleligne fin' }];
  const ls = wrap(long, 10, 120);
  ok(ls.every((l) => l.reduce((p, r) => p + width(r.x, 10, r.b), 0) <= 121), 'PDF : aucune ligne plus large que la page');
  eq(ls.flat().map((r) => r.x).join('').replace(/\s/g, ''), clean(long.map((r) => r.x).join('')).replace(/\s/g, ''), 'PDF : aucun texte perdu au retour à la ligne');
  eq(clean('Ça va 😀 ≥ 3\u202f°C → ok Привет'), 'Ça va  >= 3\u00a0°C -> ok ??????', 'PDF : émojis retirés, signes proches, inconnus en « ? »');
  const doc = makePdf([{ k: 'h1', x: 'Résumé (test) \\ ok' }, ...Array.from({ length: 90 }, (_, i) => ({ k: 'p', runs: [{ x: 'Ligne ' + i }] })), { k: 'table', head: ['A', 'B'], rows: Array.from({ length: 80 }, (_, i) => ['x' + i, 'texte assez long '.repeat(9)]) }, { k: 'img', data: new Uint8Array([255, 216, 255, 217]), w: 10, h: 5, maxW: 100 }], { title: 'Résumé', foot: '{p}/{n}', lang: 'fr' });
  const txt = Buffer.from(doc).toString('latin1');
  ok(txt.startsWith('%PDF-1.4') && txt.trimEnd().endsWith('%%EOF'), 'PDF : début et fin corrects');
  const x0 = Number(/startxref\n(\d+)/.exec(txt)[1]);
  ok(txt.startsWith('xref', x0), 'PDF : table des objets bien placée');
  const rows = txt.slice(x0).split('\n').slice(3).filter((l) => / n $/.test(l)).map((l) => Number(l.slice(0, 10)));
  ok(rows.length > 8 && rows.every((o, i) => txt.startsWith(`${i + 1} 0 obj`, o)), 'PDF : chaque objet est à l\'endroit annoncé');
  const lens = [...txt.matchAll(/\/Length (\d+)[^\n]*>>\nstream\n/g)];
  ok(lens.every((m) => txt.slice(m.index + m[0].length + Number(m[1])).trimStart().startsWith('endstream')), 'PDF : longueurs des contenus exactes');
  const n = Number(/\/Count (\d+)/.exec(txt)[1]);
  ok(n >= 3 && txt.includes(`(${n}/${n})`), 'PDF : pages numérotées');
  ok(!/Ligne 89[\s\S]*Ligne 0\)/.test(txt) && !/ -\d+(\.\d+)? Tm/.test(txt), 'PDF : rien n\'est écrit sous la page');
  ok(!/Creat|Producer|Author/.test(txt), 'PDF : aucun nom ni logiciel dans les propriétés');
}
/* ---------- Dates italiennes (0.81.3) ---------- */
{
  const { elide } = await import('../js/i18n.ts');
  eq([elide('Tra il 8 e il 11 gennaio'), elide('Dal 11 marzo al 8 aprile'), elide('Il 8 maggio'), elide('il 18 e il 1 e il 80'), elide('dal 8,5')], ['Tra l\'8 e l\'11 gennaio', 'Dall\'11 marzo all\'8 aprile', 'L\'8 maggio', 'il 18 e il 1 e il 80', 'dal 8,5'], 'italien : élision devant 8 et 11');
}
/* ---------- Dis-le à Nacre (0.72) ---------- */
{
  const { testSay, testExamples } = await import('./say.js');
  testSay(eq, ok);
  const src = fs.readFileSync(new URL('../js/ask.ts', import.meta.url), 'utf8');
  const fr = [...src.slice(src.indexOf('EXAMPLES = ()')).split('];')[0].matchAll(/t\('((?:[^'\\]|\\.)*)'\)/g)].map((m) => m[1].replace(/\\'/g, "'"));
  const langs = { fr };
  for (const l of ['en', 'es', 'pt', 'de', 'it']) { const d = (await import(`../js/lang/${l}.ts`)).default; langs[l] = fr.map((k) => d[k] || k); }
  testExamples(eq, ok, langs);
}
setToday(null);
void diff;
if (fail) { console.error(`${fail} échec(s) sur ${n} tests`); process.exit(1); }
console.log(`Tests OK (${n})`);

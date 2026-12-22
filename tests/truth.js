// Les analyses ne doivent rien inventer : on simule des personnes dont les notes sont tirées au hasard (aucun lien réel), et on compte
// combien de fois Nacre affirme quelque chose. Puis des personnes avec un vrai lien, qu'elle doit retrouver. Et des imports piégés.
import * as ui from './ui.js';
const { S, render } = await import('../js/app.ts');
const { addDays, setToday } = await import('../js/core.ts');
const { defaultState } = await import('../js/model.ts');
const { analyze } = await import('../js/cycles.ts');
const { findLinks } = await import('../js/links.ts');
const { habits } = await import('../js/extras.ts');
const { pmsSummary } = await import('../js/pmssum.ts');
const { parseImport, decodeText, dateOrder, joinResults, parseMany } = await import('../js/importers.ts');
const { csvText } = await import('../js/csv.ts');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC : ' + m); } };
const same = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
const eq = (a, b, m) => ok(same(a) === same(b), `${m} (${JSON.stringify(a)} au lieu de ${JSON.stringify(b)})`);
let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const T = '2026-12-20'; setToday(T);
const SY = ['headache', 'bloating', 'fatigue', 'acne', 'backache'], MO = ['calm', 'irritable', 'sad', 'happy'], TG = ['café', 'alcool', 'télétravail'];
function person(nc, { q = 1, ps = 0.15, real = '' } = {}) {
  const s = defaultState('fr'); s.onboarded = true; s.settings.plus = true;
  const lens = Array.from({ length: nc }, () => 26 + Math.floor(rnd() * 5)); let d = addDays(T, -14 - lens.reduce((a, b) => a + b, 0)); const first = d, starts = [];
  for (const l of [...lens, 0]) { starts.push(d); for (let i = 0; i < 5; i++) s.days[addDays(d, i)] = { flow: 'medium' }; d = addDays(d, l); }
  for (let x = first; x <= T; x = addDays(x, 1)) {
    if (rnd() > q) continue;
    const y = (s.days[x] = { ...s.days[x], sym: SY.filter(() => rnd() < ps), mood: MO.filter(() => rnd() < ps), pain: rnd() < 0.1 ? 2 : 0, sleepH: 5 + Math.floor(rnd() * 4), stress: 1 + Math.floor(rnd() * 3), energy: 1 + Math.floor(rnd() * 3), tags: TG.filter(() => rnd() < 0.25) });
    const next = starts.find((z) => z > x);
    if (real === 'lien' && y.tags.includes('alcool') && rnd() < 0.75 && !y.sym.includes('headache')) y.sym.push('headache');
    if (real === 'avant' && next && addDays(x, 5) >= next && rnd() < 0.8 && !y.sym.includes('bloating')) y.sym.push('bloating');
    if (real === 'avant' && !(next && addDays(x, 5) >= next)) y.sym = y.sym.filter((k) => k !== 'bloating' || rnd() < 0.3);
  }
  S.state = s; S.locked = false; S.tab = 'today'; S.a = analyze(s, T);
  return s;
}
const sheet = (type, x = {}) => { S.sheets = [{ type, ...x }]; render(); const h = ui.html(); S.sheets = []; return h; };
const N = 60;
for (const [name, o] of [['tous les jours', {}], ['un jour sur deux', { q: 0.5 }], ['symptômes fréquents', { ps: 0.3 }]]) for (const nc of [2, 4, 8]) {
  const hit = { liens: 0, 'surtout vers': 0, courbes: 0, habitudes: 0, 'syndrome prémenstruel': 0 };
  for (let i = 0; i < N; i++) {
    const s = person(nc, o);
    if (findLinks(s).length) hit.liens++;
    if (/Surtout vers le jour/.test(sheet('symstats', { f: 'sym', k: 'headache' }))) hit['surtout vers']++;
    if (/au plus haut/.test(sheet('trends'))) hit.courbes++;
    if (habits(s, S.a).length) hit.habitudes++;
    if (['pre', 'more', 'after'].includes(pmsSummary(s, S.a).verdict)) hit['syndrome prémenstruel']++;
  }
  for (const k in hit) ok(hit[k] <= N * 0.12, `notes au hasard, ${name}, ${nc} cycles : « ${k} » affirmé chez ${hit[k]} personnes sur ${N}`);
}
let link = 0, peak = 0, hab = 0;
for (let i = 0; i < N; i++) { if (findLinks(person(8, { real: 'lien' })).some((l) => l.f.id === 'tag:alcool' && l.o.id === 's:headache')) link++; const s = person(5, { real: 'avant' }); if (/avant tes règles/.test(sheet('symstats', { f: 'sym', k: 'bloating' }))) peak++; if (habits(s, S.a).some((h) => h.k === 'bloating' && h.phase === 'pre')) hab++; }
ok(link >= N * 0.85, `vrai lien alcool → mal de tête, 8 cycles : retrouvé chez ${link} sur ${N}`);
ok(peak >= N * 0.85 && hab >= N * 0.85, `vrais ballonnements avant les règles, 5 cycles : retrouvés chez ${peak} et ${hab} sur ${N}`);

{ // Notes seulement les jours où ça va mal : les crampes des deux premiers jours sont quand même reconnues, au bon jour.
  const s = person(7, { q: 0 }); for (const p of analyze(s, T).periods) for (const i of [0, 1]) s.days[addDays(p.start, i)].sym = ['cramps']; S.a = analyze(s, T);
  ok(habits(s, S.a).some((h) => h.k === 'cramps' && h.phase === 'period'), 'crampes notées seulement quand elles sont là : habitude reconnue'); ok(/Surtout vers le jour [12] de/.test(sheet('symstats', { f: 'sym', k: 'cramps' })), 'jour affiché = jour le plus noté'); }
/* Imports */
const flow = (r) => Object.keys(r.days).filter((d) => r.days[d].flow).sort();
eq(flow(parseImport('date,flow\n03/10/2026,medium\n03/11/2026,medium\n03/12/2026,light\n03/13/2026,light\n', 'a.csv')), ['2026-03-10', '2026-03-11', '2026-03-12', '2026-03-13'], 'dates américaines');
eq(flow(parseImport('date,flow\n03/10/2026,medium\n04/10/2026,medium\n05/10/2026,light\n', 'a.csv')), ['2026-10-03', '2026-10-04', '2026-10-05'], 'dates européennes ambiguës : les jours qui se suivent');
eq(flow(parseImport('date,flow\n03/10/2026,medium\n03/11/2026,medium\n03/12/2026,light\n', 'a.csv')), ['2026-03-10', '2026-03-11', '2026-03-12'], 'dates américaines ambiguës : les jours qui se suivent');
ok(dateOrder(['31/12/2026']).sure && !dateOrder(['31/12/2026']).monthFirst && dateOrder(['12/31/2026']).monthFirst, 'un nombre au-dessus de 12 tranche');
{ const r = parseImport('date,flow,note\n03/10/2026,medium,rdv le 25/12/2026\n03/11/2026,light,\n', 'a.csv'); eq([flow(r), flow(r.alt), r.sample], [['2026-03-10', '2026-03-11'], ['2026-10-03', '2026-11-03'], '03/10/2026'], 'ordre ambigu : l\'autre lecture est proposée, une date dans une note ne compte pas'); }
ok(!parseImport('date,flow\n2026-03-10,medium', 'a.csv').alt, 'dates claires : aucune question');
eq(flow(parseImport(JSON.stringify({ cycles: [{ start_date: '2026-01-01', end_date: '2026-01-28' }, { start_date: '2026-01-29', end_date: '2026-02-25', period_length: 4 }] }))), ['2026-01-01', '2026-01-29', '2026-01-30', '2026-01-31', '2026-02-01'], 'début et fin de cycle : pas 28 jours de règles');
eq(flow(parseImport(JSON.stringify([{ cycle_start_date: '2026-01-01', cycle_end_date: '2026-01-28', period_start_date: '2026-01-01', period_end_date: '2026-01-03' }]))).length, 3, 'dates de règles préférées aux dates de cycle');
for (const [m, j] of [['périodes dans items', { periods: { items: [{ start: '2026-01-01', end: '2026-01-03' }] } }], ['cycles dans data', { cycles: { data: [{ start: '2026-01-01', end: '2026-01-03' }] } }], ['liste sans titre', [{ start_date: '2026-01-01', end_date: '2026-01-03' }]]]) eq(flow(parseImport(JSON.stringify(j))).length, 3, `import : ${m}`);
eq(parseImport(JSON.stringify([{ date: '2026-01-01', name: 'Menstrual cramps' }, { date: '2026-01-02', name: 'premenstrual_syndrome' }, { date: '2026-01-03', name: 'Menstrual cup' }, { date: '2026-01-04', type: 'headache' }])).periodDays, 0, 'crampes, syndrome, coupe : pas des règles');
for (const [m, j, k] of [['menstrual_cycles', { menstrual_cycles: [{ start_date: '2026-01-01', end_date: '2026-01-28' }] }, 1], ['menstrualCycles', { menstrualCycles: [{ start: '2026-01-01', end: '2026-01-28' }] }, 1], ['type menstrual_cycle', [{ type: 'menstrual_cycle', start_date: '2026-01-01', end_date: '2026-01-28' }], 1], ['data', { data: [{ start_date: '2026-01-01', end_date: '2026-01-04' }] }, 4], ['history', { history: [{ start_date: '2026-01-01', end_date: '2026-01-04' }] }, 4], ['period_start_date + end_date', [{ period_start_date: '2026-01-01', end_date: '2026-01-04' }], 4]]) eq(flow(parseImport(JSON.stringify(j))).length, k, `import : ${m}`);
eq(flow(parseImport(JSON.stringify({ start_date: '2025-01-01', end_date: '2026-12-01', measurements: [{ date: '2026-03-01', type: 'period', value: { option: 'heavy' } }] }))), ['2026-03-01'], 'en-tête d\'export (période couverte) : pas des règles');
setToday('2026-02-20'); { const r = parseImport('date,flow\n02/08/2026,medium\n', 'a.csv'); eq([flow(r), !!r.alt], [['2026-02-08'], false], 'une lecture dans le futur est écartée toute seule'); } setToday(T);
eq(Object.keys(parseImport('date,flow,note\n2026-01-01,light,"jamais fermé\n2026-01-02,light,\n2026-01-03,heavy,"ok"\n', 'a.csv').days).length, 3, 'guillemet jamais fermé');
{ const r = parseMany([{ name: 'a.csv', text: 'date,flow\n03/10/2026,medium\n03/11/2026,light' }, { name: 'b.csv', text: 'date,flow,note\n03/09/2026,,mal au dos' }]); eq(Object.keys(r.days).sort(), ['2026-03-09', '2026-03-10', '2026-03-11'], 'ZIP : tous les fichiers lus dans le même ordre'); eq(Object.keys(r.alt.days).sort(), ['2026-09-03', '2026-10-03', '2026-11-03'], '… et l\'autre lecture aussi'); }
eq(Object.keys(parseImport('date,flow,note\n2026-01-01,light,tampon 5" plein\n2026-01-02,light,\n2026-01-03,heavy,\n', 'a.csv').days).length, 3, 'guillemet au milieu d\'une note : la suite du fichier est lue');
eq(parseImport('date,flow\n2026-01-01,"No cramps, heavy flow"\n2026-01-02,"Sans caillot, règles abondantes"\n2026-01-03,no period\n2026-01-04,No menstrual bleeding\n', 'a.csv').periodDays, 2, 'négations : « no cramps, heavy flow » reste un flux');
eq([parseImport('date,flow,Daily notes\n2026-01-01,light,coucou\n', 'a.csv').days['2026-01-01'].note, flow(parseImport('date,flow\n03/02/2026 00:00,light\n15/02/2026 00:00,light\n', 'a.csv')).length, flow(parseImport(JSON.stringify([{ date: '2026-01-01', name: 'Menstruation' }]))).length], ['coucou', 2, 1], 'colonne « Daily notes », dates avec heure, « Menstruation »');
eq(parseImport(JSON.stringify({ subscription: { start_date: '2026-03-01', end_date: '2026-03-08' }, events: [{ date: '2026-03-02', name: 'Period reminder' }, { date: '2026-03-03', period: 'No bleeding' }, { date: '2026-03-04', period: 'not bleeding' }] })).source, 'unknown', 'abonnement, rappel, « no bleeding » : pas des règles');
eq(flow(parseImport(JSON.stringify({ cycles: [{ start_date: '2026-03-01', end_date: '2026-03-03' }, { period_start_date: '2026-04-01', period_end_date: null }] }))), ['2026-03-01', '2026-03-02', '2026-03-03', '2026-04-01'], 'règles en cours, sans date de fin');
eq(flow(parseImport(JSON.stringify({ cycles: [{ start_date: '2026-03-01', end_date: '2026-03-03' }, { start_date: '2027-03-01', end_date: '2027-03-05' }] }))).length, 3, 'prévisions futures d\'une autre app : ignorées');
eq(flow(parseImport(JSON.stringify({ periods: [{ start_date: '2026-03-01', end_date: '2026-03-20' }] }))).length, 20, 'saignement de 20 jours : gardé');
eq(parseImport(JSON.stringify([{ date: '2026-03-02', period: 'heavy', temperature: 97.7 }])).days['2026-03-02'].temp, 36.5, 'température en °F');
eq(parseImport(JSON.stringify([{ date: '2026-03-02', period: 'heavy', temperature: 365 }])).days['2026-03-02'].temp, undefined, 'température impossible');
const drip = parseImport('date,bleeding.value,bleeding.exclude,temperature.value,temperature.exclude,temperature.note,note.value\n2026-01-03,2,false,38.4,true,fièvre,"ligne 1\nligne 2"\n', 'drip.csv').days['2026-01-03'];
eq([drip.note, drip.tempOut, drip.flow], ['ligne 1\nligne 2\nfièvre', true, 'medium'], 'drip : notes réunies, mesure exclue');
const mine = { '2026-03-01': { flow: 'medium', sym: ['cramps'], sleepH: 7, note: 'Très mal « ça passe »' }, '2026-03-14': { mood: ['calm'], temp: 36.6 } }, csv = csvText(mine, { notes: true });
eq(parseImport(csv, 'nacre.csv').days, mine, 'CSV Nacre : aller-retour');
eq(parseImport(csv.replace('2026-03-01', '01/03/2026').replace('2026-03-14', '14/03/2026').replace(/,/g, ';'), 'nacre.csv').days, mine, 'CSV Nacre réenregistré par un tableur français');
const w = new Uint8Array([...csv.slice(1)].map((c) => ({ '’': 0x92 })[c] ?? (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63)));
ok(decodeText(w.buffer).includes('Très mal'), 'fichier Windows : accents lisibles');
const u16 = new Uint8Array(2 + csv.length * 2); u16.set([0xff, 0xfe]); [...csv.slice(1)].forEach((c, i) => { u16[2 + i * 2] = c.charCodeAt(0) & 255; u16[3 + i * 2] = c.charCodeAt(0) >> 8; });
eq(Object.keys(parseImport(decodeText(u16.slice(0, 2 + (csv.length - 1) * 2).buffer), 'x.csv').days).length, 2, 'fichier UTF-16');
eq(Object.keys(joinResults([parseImport('date,flow\n2026-03-01,heavy', 'a.csv'), parseImport('[{"date":"2026-03-01","symptoms":["cramps"]},{"date":"2026-03-09","symptoms":["headache"]}]')]).days['2026-03-01']).sort(), ['flow', 'sym'], 'deux fichiers dans un ZIP : réunis');
eq(csvText({ '2026-03-01': { sym: ['a|b'] } }, { notes: false }).includes('a|b'), false, 'symptôme personnel contenant « | »');
/* Formats des autres apps, d'après le code public d'outils qui les lisent (dates inventées) */
{
  const j = (o, f = 'x.json') => parseImport(JSON.stringify(o), f).days, ev = (category, subcategory, day, x = {}) => ({ category, subcategory, date: day + ' 23:30:00.0', local_date: day + ' 23:30:00.0', ...x });
  const cyc = (s, e, i) => ({ period_start_date: s + ' 00:00:00.0', period_end_date: e && e + ' 00:00:00.0', ...(i ? { period_intensity: JSON.stringify(i) } : {}) });
  const evs = [ev('Symptom', 'DrawingPain', '2026-03-01'), ev('Mood', 'Swings', '2026-03-10'), ev('Fluid', 'Eggwhite', '2026-03-12'), ev('OvulationTest', 'Positive', '2026-03-13'), ev('Bbt', 'N/A', '2026-03-14', { value: 36.62 }), ev('Symptom', 'EverythingFine', '2026-03-20')];
  for (const [m, o] of [['dans operationalData', { operationalData: { cycles: [cyc('2026-03-01', '2026-03-04', { 0: 2, 1: 3, 2: 1, 3: 0 })], point_events_manual_v2: evs } }], ['à la racine', { operationalData: { cycles: [cyc('2026-03-01', '2026-03-04', { 0: 2, 1: 3, 2: 1, 3: 0 })] }, point_events_manual_v2: evs }], ['dans pointEventsManualData', { operationalData: { cycles: [cyc('2026-03-01', '2026-03-04', { 0: 2, 1: 3, 2: 1, 3: 0 })] }, pointEventsManualData: { point_events_manual_v2: evs } }]])
    eq(j(o), { '2026-03-01': { flow: 'medium', sym: ['cramps'] }, '2026-03-02': { flow: 'heavy' }, '2026-03-03': { flow: 'light' }, '2026-03-04': { flow: 'spotting' }, '2026-03-10': { mood: ['sensitive'] }, '2026-03-12': { mucus: 'eggwhite' }, '2026-03-13': { lh: 'pos' }, '2026-03-14': { temp: 36.62 } }, `Flo, événements ${m}`);
  eq(j({ operationalData: { cycles: [cyc('2026-12-18', null)], notes: [{ text: 'une', date: '2026-03-02 09:00:00.0' }, { text: 'deux', date: '2026-03-02 19:00:00.0' }] }, predictions: { cycles: [cyc('2026-11-01', '2026-11-04')] } }), { '2026-12-18': { flow: 'medium' }, '2026-03-02': { note: 'une\ndeux' } }, 'Flo : règles en cours, deux notes, prévisions ignorées');
  eq(j({ operationalData: { cycles: [] }, point_events_manual_v2: [{ category: 'Symptom', subcategory: 'Headache', date: '2026-03-01 23:30:00.0', local_date: '2026-03-02 00:30:00.0' }] }), { '2026-03-02': { sym: ['headache'] } }, 'Flo : jour local');
  eq(flow(parseImport('Period start date: 2026-03-01 00:00:00\nPeriod end date: 2026-03-03 00:00:00\nPregnant: False\n---------------\nPeriod start date: 2026-03-29 00:00:00\nPeriod end date: 2026-03-30 00:00:00\n', 'res.txt')).length, 5, 'Flo : export texte');
  const m = (date, type, value) => ({ id: date + type, date, type, value }), o = (...a) => a.map((option) => ({ option }));
  eq(j([m('2026-04-01', 'period', { option: 'very_heavy' }), m('2026-04-01', 'pain', o('period_cramps', 'lower_back')), m('2026-04-02', 'spotting', { option: 'red' }), m('2026-04-03', 'feelings', o('angry')), m('2026-04-04', 'skin', o('good_skin')), m('2026-04-05', 'tests', o('ovulation_positive')), m('2026-04-06', 'bbt', { celsius: 36.55, excluded: true }), m('2026-04-07', 'discharge', o('egg_white'))]),
    { '2026-04-01': { flow: 'xheavy', sym: ['cramps', 'backache'] }, '2026-04-02': { flow: 'spotting' }, '2026-04-03': { mood: ['irritable'] }, '2026-04-05': { lh: 'pos' }, '2026-04-06': { temp: 36.55, tempOut: true }, '2026-04-07': { mucus: 'eggwhite' } }, 'Clue (measurements.json)');
  eq(j({ version: 5, settings: {}, data: [{ day: '2026-04-01', period: 'heavy', pain: ['cramps', 'tender_breasts'], mood: ['sad'] }, { day: '2026-04-02', tags: ['no headache'], skin: ['good_skin'] }, { day: '2026-04-03', bbt: { temperature: 97.9, is_celsius: false, is_questionable: true } }, { day: '2026-04-04', pill: 'missed', sex: ['protected'] }] }),
    { '2026-04-01': { flow: 'heavy', sym: ['cramps', 'breasts'], mood: ['sad'] }, '2026-04-02': { tags: ['no headache'] }, '2026-04-03': { temp: 36.61, tempOut: true }, '2026-04-04': { pill: 'missed', sex: 'protected' } }, 'Clue (ancien .cluedata)');
  eq(parseImport('date,bleeding.value,bleeding.exclude,mucus.texture,note.value,temperature.note,pain.cramps,mood.anxious,sex.partner,sex.condom,desire.value\n2026-05-01,3,FALSE,,au lit,,TRUE,,,,\n2026-05-02,2,TRUE,,,,,,,,\n2026-05-03,,,2,,,,true,true,true,2\n', 'data.csv').days,
    { '2026-05-01': { flow: 'heavy', note: 'au lit', sym: ['cramps'] }, '2026-05-02': { flow: 'spotting' }, '2026-05-03': { mucus: 'eggwhite', libido: 3, mood: ['anxious'], sex: 'protected' } }, 'drip : colonnes, majuscules, saignement exclu');
  eq(j({ periods: [{ id: '1', date: '2026-06-01' }, { id: '2', date: '2026-06-02' }], symptoms: [{ id: '1', symptom_name: 'Heavy_Flow' }, { id: '2', symptom_name: 'Cramps' }], symptom_date: [{ symptom_date: '2026-06-01', symptom_id: '1' }, { symptom_date: '2026-06-02', symptom_id: '2' }] }), { '2026-06-02': { sym: ['cramps'], flow: 'medium' }, '2026-06-01': { flow: 'heavy' } }, 'Mensinator');
  eq(parseImport('date;flux;symptômes\n2026-05-01;moyen;crampes, fièvre\n2026-05-02;;no headache\n2026-05-03;;mal de tête / jambes lourdes\n2026-05-04;;aucun\n', 'suivi.csv').days, { '2026-05-01': { flow: 'medium', sym: ['cramps', 'fever'] }, '2026-05-03': { sym: ['headache'], tags: ['jambes lourdes'] } }, 'tableau simple : colonne des symptômes');
  eq(Object.keys(j({ cycles: [{ cycleLength: 28, periodLength: 4, startDate: '2026-06-01' }], version: 1 })).length, 4, 'Peri');
  eq(j({ operationalData: { cycles: [cyc('2026-01-01', '2026-02-20')] } }), { '2026-01-01': { flow: 'medium' } }, 'fin de règles impossible (51 jours) : le début est gardé');
}
console.log(bad ? `${bad} échec(s) sur ${n}` : `Analyses et imports honnêtes OK (${n})`);
process.exit(bad ? 1 : 0);

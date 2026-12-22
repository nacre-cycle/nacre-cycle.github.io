// Enchaînements de vie : on appuie sur les vrais boutons, on avance dans le temps, et on lit ce que l'écran dit.
// Les autres tests vérifient que les écrans s'affichent ; celui-ci, que ce qu'ils disent reste vrai.
import * as ui from './ui.js';
const { S, render, listen } = await import('../js/app.ts');
const { addDays, setToday } = await import('../js/core.ts');
const { defaultState } = await import('../js/model.ts');
const { analyze, stats } = await import('../js/cycles.ts');
globalThis.indexedDB ??= { open() { return {}; } };
process.on('unhandledRejection', () => {}); // l'enregistrement n'existe pas ici
listen();
let n = 0, bad = 0, T = '2026-06-01';
const go = (d) => { T = d; setToday(d); S.month = d.slice(0, 7); S.sheets = []; render(); };
const start = (d, prof = {}, starts = []) => { const s = defaultState('fr'); s.onboarded = true; Object.assign(s.profile, prof); s.settings.fertileAck = true; S.state = s; S.locked = false; for (const [x, len = 5, f = 'medium'] of starts) bleed(x, len, f); go(d); };
const bleed = (d, len = 5, f = 'medium') => { for (let i = 0; i < len; i++) S.state.days[addDays(d, i)] = { ...S.state.days[addDays(d, i)], flow: f, u: 1 }; };
const fire = async (type, el) => { for (const f of ui.listeners[type] || []) await f({ type, target: el, preventDefault() {}, stopPropagation() {} }); };
const tap = async (a, data = {}) => { const el = { dataset: { a, ...data }, tagName: 'BUTTON', querySelector: () => null, contains: () => false, matches: () => false, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }), classList: { add() {}, remove() {} }, focus() {}, closest(q) { return /data-a/.test(q) ? this : null; } }; await fire('click', el); render(); };
const fill = async (name, value) => { const el = { dataset: { in: name, on: 'change' }, value, type: 'date', max: '', closest() { return this; } }; await fire('change', el); render(); };
const strip = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').replace(/&#39;/g, "'").replace(/\s+/g, ' ').replace(/(\| ?)+/g, ' | ');
const home = () => { S.tab = 'today'; S.sheets = []; render(); return strip(ui.html()); };
const A = () => analyze(S.state, T);
const says = (yes, no, label) => { const h = home(); n++; const miss = [].concat(yes || []).filter((x) => !h.includes(x)), over = [].concat(no || []).filter((x) => h.includes(x)); if (miss.length || over.length) { bad++; console.error(`ÉCHEC : ${label}\n   attendu ${JSON.stringify(miss)} ; en trop ${JSON.stringify(over)}\n   ${h.slice(0, 600)}`); } };
const ok = (c, label) => { n++; if (!c) { bad++; console.error('ÉCHEC : ' + label); } };
const mode = (v) => tap('m-set', { v }), contra = (v) => tap('ct-set', { v });
const REG = [['2026-02-01'], ['2026-03-01'], ['2026-03-29'], ['2026-04-26']];

/* Grossesse */
start('2026-06-08', { mode: 'conception' }, REG); S.state.days['2026-06-08'] = { ptest: 'pos' };
says(['Ton test est positif'], ['En retard', 'Chances de conception'], 'test positif');
await mode('pregnancy'); says(['de grossesse'], ['Ton test est positif'], 'mode grossesse'); ok(S.state.profile.pregStart === '2026-04-26', 'début de grossesse = dernières règles');
await fill('m-preg', '2026-04-20'); go('2026-06-20'); await mode('standard'); await mode('pregnancy'); ok(S.state.profile.pregStart === '2026-04-20', 'appui par erreur sur « Suivre mon cycle » : date de grossesse gardée');
await tap('m-born'); ok(S.state.profile.birth === '2026-06-20', '« J\'ai accouché »'); await mode('pregnancy'); ok(S.state.profile.pregStart === '2026-04-20' && !S.state.profile.birth, '« J\'ai accouché » par erreur : tout revient');
go('2026-07-01'); await mode('standard'); says(['Prévisions en pause'], ['En retard', 'Ton test est positif', 'jour de ton cycle'], 'grossesse interrompue'); go('2026-07-25'); says(['Prévisions en pause'], ['retard'], '… trois semaines après');
await contra('implant'); go('2026-10-20'); says([], ['Pas de règles depuis 3 mois'], 'implant posé ensuite : l\'absence de règles est attendue');
start('2026-05-10', {}, REG); await mode('pregnancy'); go('2026-05-11'); await mode('standard'); says(['Prochaines règles', 'Entre le'], ['en pause'], 'mode grossesse par erreur, corrigé le lendemain');
// Après une grossesse interrompue : saignements, retour des règles, nouvelle grossesse.
const loss = async (runs, end) => { start('2026-05-26', { mode: 'pregnancy', pregStart: '2026-04-01', pregIn: '2026-05-01' }, [['2026-02-05'], ['2026-03-04'], ['2026-04-01']]); for (const [d, k, f] of runs) if (d < end) bleed(d, k, f); go(end); await mode('standard'); for (const [d, k, f] of runs) bleed(d, k, f); };
await loss([['2026-06-01', 26, 'heavy']], '2026-06-02'); go('2026-06-26'); says(['Saignement ou douleur après la grossesse'], ['de tes règles', 'Entre le'], 'saignement abondant 26 jours après une perte : signalé');
go('2026-06-10'); says(['Noter ma journée'], ['Mes règles ont commencé'], '… pendant les saignements, pas de bouton « règles »');
await loss([['2026-06-01', 6], ['2026-07-04', 5]], '2026-06-29'); go('2026-07-06'); ok(A().lastStart === '2026-07-04' && !!A().next, 'mode changé 4 semaines après : les vraies règles sont reconnues');
await loss([['2026-06-01', 3, 'light'], ['2026-06-16', 4, 'heavy'], ['2026-06-25', 2, 'light']], '2026-06-19'); go('2026-06-25'); says([], ['de tes règles'], 'saignements en plusieurs fois : toujours la même perte');
await loss([['2026-06-01', 6]], '2026-06-02'); go('2026-07-08'); S.state.days['2026-07-08'] = { ptest: 'pos' }; render(); await mode('pregnancy'); ok(S.state.profile.pregStart === '2026-06-01', 'enceinte de nouveau avant le retour des règles : semaine comptée depuis la perte');
start('2026-06-20', { mode: 'postpartum', birth: '2026-04-01', pregIn: '2026-01-01' }); await mode('pregnancy'); await mode('standard'); says([], ['fin de la grossesse'], 'grossesse tapée par erreur après un accouchement');
/* Accouchement */
start('2026-05-10', {}, REG); await mode('postpartum'); await mode('standard'); ok(!S.state.profile.birth, 'accouchement choisi par erreur : pas de date gardée'); says(['Entre le'], ['lochies'], '… et la prévision revient');
start('2026-06-20', { birth: '2026-06-01', contraStop: '2024-05-01' }); says(['lochies'], ['depuis l\'arrêt', '3 mois'], 'pilule arrêtée avant la grossesse : n\'a plus d\'effet après la naissance');
// Entre deux nouveautés (0.92) : quitter un mode trop vite ne coupe pas les alertes, « Annuler » n'efface pas la suite.
const preg = async (d) => { start(d, { mode: 'pregnancy', pregStart: '2026-01-10', pregIn: '2026-02-10' }, [['2025-12-13'], ['2026-01-10']]); };
await preg('2026-10-10'); await tap('m-born'); go('2026-10-12'); await mode('standard'); bleed('2026-10-12', 1, 'xheavy'); ok(S.state.profile.birth === '2026-10-10', 'vraie naissance, mode quitté deux jours après : date gardée'); says(['Saignement ou douleur après l\'accouchement'], [], '… et alerte active');
await preg('2026-04-10'); await mode('postpartum'); await mode('standard'); bleed('2026-04-10', 1, 'xheavy'); says(['Saignement ou douleur après la grossesse'], ['retard'], 'perte, puis « accouchement » tapé par erreur : alerte active');
await preg('2026-10-10'); await mode('standard'); await mode('postpartum'); await fill('m-birth', '2026-10-07'); bleed('2026-10-10', 1, 'xheavy'); says(['après l\'accouchement'], ['après la grossesse'], 'une seule alerte pour une naissance');
await preg('2026-04-10'); await mode('perimenopause'); says(['Prévisions en pause'], ['mois sans règles'], 'perte puis périménopause : la grossesse ne compte pas'); go('2026-04-22'); says([], ['3 mois'], '… pas d\'alerte dix jours après');
start('2026-05-10', {}, REG); await contra('pill'); go('2026-05-11'); await contra('none'); ok(!S.state.profile.contraStop, 'pilule choisie par erreur, corrigée le lendemain : pas d\'« arrêt »'); says(['Entre le'], ['en pause'], '… la prévision reste');
start('2026-06-10', {}, REG); { const { undoable, commit: co } = await import('../js/app.ts'); undoable('x', (s) => { delete s.days['2026-04-26']; }); co((s) => { s.days['2026-06-10'] = { flow: 'light', u: 1 }; }); await tap('undo'); ok(S.state.days['2026-06-10']?.flow === 'light', '« Annuler » après avoir noté autre chose : la saisie reste'); undoable('x', (s) => { delete s.days['2026-03-29']; }); await tap('undo'); ok(S.state.days['2026-03-29']?.flow === 'medium', '« Annuler » tout de suite : le jour revient'); }
start('2026-05-24', {}, [...REG, ['2026-05-24', 80]]); go('2026-08-11'); says(['Jour 80 de tes règles'], ['retard', 'Dernières règles il y a'], 'saignement de 80 jours : jamais « en retard »');
/* Contraception */
start('2026-05-10', { contra: 'pill', regimen: '21_7', packStart: '2026-05-01' }, REG); await contra('ring'); ok(!S.state.profile.packStart, 'pilule → anneau : la date de plaquette ne sert plus'); await contra('pill'); ok(S.state.profile.packStart === '2026-05-01', '… et revient si c\'était une erreur');
await contra('none'); go('2026-11-20'); await contra('pill'); ok(!S.state.profile.packStart, 'pilule reprise six mois après : date redemandée');
start('2026-05-10', { contra: 'copper', contraDate: '2026-01-05', contraYears: 5 }, REG); await contra('injection'); says([], ['était prévue', 'dépassée'], 'stérilet → injection : la date de pose n\'est pas une date d\'injection');
start('2026-05-10', { contra: 'implant' }, [['2025-02-01']]); await contra('none'); says(['Prévisions en pause'], ['3 mois sans règles', 'retard'], 'implant retiré aujourd\'hui');
start('2026-05-10', { mode: 'pregnancy', pregStart: '2026-03-01', contra: 'injection', contraDate: '2026-01-01' }); says([], ['injection'], 'enceinte : aucun rappel de contraception');
start('2026-05-15', { contra: 'pill', regimen: '21_7', packStart: '2026-05-01' }); S.state.days['2026-05-10'] = { pill: 'missed' }; await fill('ct-pack', '2026-05-15'); go('2026-05-20'); says([], ['Pas de saignement pendant la pause'], 'pause sautée : pas de « pause sans saignement »');
/* Règles */
start('2026-05-24', {}, REG); await tap('period-start'); go('2026-05-27'); says(['Jour 4 de tes règles'], ['Règles de 1 jour'], 'un seul jour noté : encore en cours');
start('2026-05-24', {}, [...REG, ['2026-05-24', 9]]); go('2026-06-01'); says(['Saignement qui dure'], [], 'neuf jours de saignement'); await tap('end-at', { v: '2026-06-01' }); says([], ['Tu saignes depuis'], '… déclarés finis');
start('2026-05-24', {}, [...REG, ['2026-05-24', 22]]); go('2026-06-14'); says(['Jour 22 de tes règles', 'Saignement qui dure'], ['fertile', 'lutéale', 'Mes règles ont commencé'], 'vingt-deux jours de saignement : ni phase ni fenêtre fertile');
start('2026-05-24', {}, REG); for (const d of ['2026-02-01', '2026-03-01', '2026-03-29', '2026-04-26']) for (let i = 1; i < 5; i++) delete S.state.days[addDays(d, i)]; ok(stats(S.state, A()).avgPeriod === null, 'débuts seuls : durée inconnue'); for (const d of ['2026-03-29', '2026-04-26']) S.state.days[d].end = true; ok(stats(S.state, A()).avgPeriod === 1, 'vraies règles d\'un jour, déclarées finies : comptées');
start('2026-06-20', { cycleLen: 28 }, [['2026-02-01'], ['2026-03-23'], ['2026-05-12']]); ok(A().used.length === 2, 'vingt-huit jours déclarés, cinquante en vrai : les vrais cycles comptent');
start('2026-05-10', { lastStart: '2026-05-01' }, [['2026-05-01']]); for (let i = 0; i < 5; i++) await tap('wipe-day', {}), 0; S.state.days = {}; const { commit } = await import('../js/app.ts'); S.state.days['2026-05-01'] = { flow: 'medium' }; commit((s) => { s.days = {}; }); ok(!S.state.profile.lastStart, 'premier jour effacé : plus de prévision fondée dessus');
console.log(bad ? `${bad} échec(s) sur ${n}` : `Enchaînements de vie OK (${n})`);
process.exit(bad ? 1 : 0);

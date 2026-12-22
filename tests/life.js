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
/* Rapport de consultation (0.96) : ce qui compte y est, et rien ne contredit l'accueil */
{ const { reportHtml } = await import('../js/info.ts'), { consultFlags } = await import('../js/insights.ts'), { suggestedQuestions } = await import('../js/review.ts');
  const rep = () => { S.sheets = []; render(); return strip(reportHtml()); }, has = (yes, no, label) => { const h = rep(); const miss = yes.filter((x) => !h.includes(x)), over = no.filter((x) => h.includes(x)); ok(!miss.length && !over.length, `rapport, ${label} : manque [${miss}] en trop [${over}]`); }, flags = () => consultFlags(S.state, A()).map((f) => f.title);
  start('2026-06-20', { mode: 'pregnancy', pregStart: '2026-04-26', pregIn: '2026-05-30' }, [...REG, ['2026-06-18', 2, 'light']]); has(['Dernières règles le 26 avr. 2026', 'Terme estimé', 'Autres saignements', '18 juin 2026'], ['Dernières règles le 18 juin'], 'enceinte avec un saignement'); ok(!suggestedQuestions().some((x) => x.includes('Saignement ou douleur')), 'une alerte urgente n\'est pas une question');
  start('2026-05-28', { mode: 'conception' }, REG); S.state.days['2026-05-27'] = { ptest: 'pos', u: 1 }; has(['Test de grossesse positif le 27 mai 2026', 'Dernières règles le 26 avr. 2026'], [], 'test positif'); ok(flags().includes('Test de grossesse positif'), 'test positif dans « Quand consulter »');
  start('2026-06-10', { contra: 'none', pregStart: '2026-04-26', pregEnd: '2026-06-01' }, [...REG, ['2026-06-01', 7, 'heavy']]); has(['Fin de grossesse notée le 1', 'Autres saignements', 'Dernières règles le 26 avr. 2026'], [], 'après une perte');
  start('2026-06-14', {}, [...REG, ['2026-05-26', 20, 'heavy']]); has(['Dernières règles le 26 mai 2026', '20, en cours', 'Abondant'], [], 'saignement de vingt jours en cours');
  start('2026-05-20', {}, REG); for (const d of ['2026-04-26', '2026-04-27', '2026-05-10']) Object.assign(S.state.days[d] = { ...S.state.days[d], u: 1 }, { pain: 3, meds: ['antiinflam'] }); has(['3 jours douloureux', 'gêne au quotidien non précisée', '3 jours avec un antidouleur'], ['journée perturbée', 'journées perturbées'], 'douleurs fortes sans précision');
  start('2026-05-20', { contra: 'hiud', contraDate: '2026-04-30' }, REG); S.state.days['2026-05-17'] = { flow: 'spotting', u: 1 }; for (const d of ['2026-03-29', '2026-03-30', '2026-04-26', '2026-04-27']) S.state.days[d].flow = 'heavy'; has(['Date de la pose', '30 avr. 2026', '17 mai 2026', 'Traces de sang'], [], 'stérilet hormonal et traces'); ok(!flags().includes('Règles abondantes ou longues'), 'règles d\'avant le stérilet : plus signalées');
  start('2026-06-10', { contra: 'none', contraStop: '2026-04-15', contraPrev: 'pill' }, REG); has(['Contraception hormonale arrêtée le 15 avr. 2026', 'Pilule'], [], 'pilule arrêtée');
  start('2026-05-10', { mode: 'perimenopause', birthYear: 1978 }, [['2025-08-01'], ['2025-08-29'], ['2025-11-07'], ['2025-12-07'], ['2026-02-15'], ['2026-04-26']]); has(['28 / 70'], ['peut-être oubliées'], 'périménopause : les cycles courts comptent');
  start('2026-05-10', {}, REG.map(([d]) => [d, 1])); has([], ['Moyen'], 'débuts seuls : ni durée ni flux inventés');
  start('2026-05-02', {}, REG); S.state.days['2026-04-27'].pbac = { ph: 6, cl: 2 }; has(['130', 'gros caillots : 2'], [], 'score et caillots, sans Nacre+');
  start('2026-07-16', { contra: 'none', pregStart: '2026-04-26', pregEnd: '2026-06-01' }, [...REG, ['2026-06-01', 7, 'heavy'], ['2026-07-05']]); ok(!flags().includes('Saignements entre les règles') && !suggestedQuestions().some((x) => x.includes('échographie')), 'saignement d\'une perte : jamais « entre les règles »'); has(['26 avr. 2026', '5 juil. 2026', 'Fin de grossesse'], ['interrompue'], 'perte puis retour des règles : les règles d\'avant restent');
  start('2026-06-15', {}, [...REG, ['2026-05-26', 7]]); S.state.days['2026-05-21'] = { ptest: 'pos', u: 1 }; has(['Test de grossesse positif le 21 mai', 'Dernières règles le 26 avr. 2026', 'Autres saignements'], ['Dernières règles le 26 mai'], 'test positif puis saignement'); ok(flags().includes('Saignement après un test positif'), '… signalé dans « Quand consulter »');
  start('2026-06-20', { mode: 'pregnancy' }, [...REG, ['2026-06-10', 2]]); has(['Autres saignements', '10 juin 2026'], ['Dernières règles le 10 juin'], 'enceinte sans date de début');
  start('2026-05-30', {}, REG); S.state.days['2026-05-30'] = { ptest: 'pos', u: 1 }; for (const d of ['2026-04-26', '2026-04-27']) S.state.days[d].flow = 'xheavy'; ok(home().includes('Flux très abondant') === flags().includes('Flux très abondant'), 'test positif : « Quand consulter » reprend l\'accueil');
  { const long = (prof) => { start('2026-05-01', prof, [['2025-06-25'], ['2025-09-13'], ['2025-10-13'], ['2025-12-27'], ['2026-01-31'], ['2026-05-01']]); return A().cycles.filter((c) => c.flagged).length; }; ok(long({}) > 0 && long({ mode: 'perimenopause' }) < long({}), 'cycles courts : la règle ne change qu\'en périménopause'); }
  start('2026-06-14', {}, REG); { const h = A(); ok(h.late >= 5 && flags().includes('Retard'), 'retard : accueil et « Quand consulter » d\'accord'); }
}
/* Bouton principal selon le moment (0.95) */
{ const main = () => { home(); return /class="mainact"><button[^>]*data-a="([a-z-]+)"/.exec(ui.html())?.[1]; };
  start('2026-05-05', {}, REG); ok(main() === 'open', 'jour 10 : noter ma journée'); await tap('go-start'); ok(strip(ui.html()).includes('ont commencé aujourd'), '… le début des règles demande une confirmation'); await tap('period-start-close'); ok(S.state.days['2026-05-05']?.flow, '… puis est noté');
  start('2026-05-22', {}, REG); ok(main() === 'period-start', 'règles proches : elles d\'abord'); go('2026-06-02'); ok(main() === 'period-start', 'en retard : elles d\'abord'); start('2026-05-22', {}, []); ok(main() === 'period-start', 'sans prévision : elles d\'abord'); }
/* Outils secondaires (0.94) */
{
  const { notifPlan, icsText } = await import('../js/tools.ts'), { momentRisk, occursOn, bleedChance } = await import('../js/when.ts'), { demoDays } = await import('../js/data.ts'), { monthlyReminders } = await import('../js/more.ts');
  const plan = () => { const a = A(); return notifPlan(S.state, a).filter((x) => x.b.includes('petit rappel')).map((x) => x.d); }, quiet = { period: false, pill: false, strings: false, breast: false, contra: true };
  const text = (sh) => { S.sheets = [sh]; render(); return strip(ui.html()); };
  // Démonstration : ce qu'on a noté soi-même survit à un import, même si elle date de plusieurs semaines.
  start('2026-05-10', {}, []); S.state.days['2026-04-02'] = { note: 'migraine', u: 1 }; await tap('demo-on'); go('2026-06-02'); await tap('period-start');
  S.sheets = [{ type: 'import', result: { days: { '2026-01-05': { flow: 'medium' } } } }]; await tap('im-other');
  ok(Object.keys(S.state.days).sort().join() === '2026-01-05,2026-04-02,2026-06-02' && !S.state.demo, 'import après la démonstration : mes notes restent, la démonstration part');
  // Événement lointain avec des cycles courts.
  start('2026-06-01', {}, [['2026-02-18'], ['2026-03-13'], ['2026-04-05'], ['2026-04-28'], ['2026-05-21']]); { const a = A(), far = (n, len) => momentRisk({ id: '', label: '', from: addDays(T, n), to: addDays(T, n + len - 1) }, a).p;
    ok(far(355, 8) > 0.25 && far(390, 1) > 0.1 && bleedChance(a, addDays(T, 390)) > 0.1, 'dans un an, cycles de 23 jours : jamais « très peu probable »'); }
  // Notifications : les mêmes jours que les cartes de l'accueil.
  start('2026-05-10', { contra: 'injection', contraDate: '2026-02-16' }, REG); Object.assign(S.state.settings.remind, quiet); ok(plan().includes('2026-05-11'), 'injection demain : notification');
  start('2026-05-10', { contra: 'ring', regimen: '21_7', packStart: '2026-05-01' }, REG); Object.assign(S.state.settings.remind, quiet); ok(plan().join() === '2026-05-22,2026-05-29', 'anneau : jour du retrait et jour de la pose');
  start('2026-05-10', { contra: 'patch', regimen: 'cont', packStart: '2026-05-01' }, REG); Object.assign(S.state.settings.remind, quiet); ok(plan().join() === '2026-05-15,2026-05-22,2026-05-29', 'patch en continu : chaque semaine');
  for (const c of ['none', 'copper', 'hiud', 'pill']) for (const d of ['2026-04-28', '2026-05-10', '2026-05-29']) { start(d, { contra: c }, REG); Object.assign(S.state.settings.remind, quiet, { strings: true }); const ds = plan(); for (const x of ds) { setToday(x); const a = analyze(S.state, x); ok(!!monthlyReminders(S.state, a), `notification du ${x} (${c}) : une carte attend vraiment`); setToday(d); } if (c === 'none' || c === 'pill') ok(!ds.length, `${c} : pas de rappel des fils`); if (c === 'hiud' && d === '2026-05-29') ok(ds.length === 1, 'stérilet hormonal : rappel des fils'); }
  // Rappel « jour du cycle » en retard.
  start('2026-05-30', {}, REG); { const a = A(), r = (cd) => ({ id: 'x', label: 'x', rep: 'cycle', date: T, cd }); ok(occursOn(r(35), T, a) && !occursOn(r(7), T, a), 'jour 35 en retard : le rappel du jour 35, pas celui du jour 7'); }
  // Mode discret, agenda en retard.
  { const a = A(), f = icsText(a, false, false), first = /DTSTART;VALUE=DATE:(\d+)/.exec(f)[1]; ok(a.late > 0 && first === '20260530' && !/nacre/i.test(f), 'agenda en retard : commence aujourd\'hui, et rien ne nomme Nacre'); ok(/Nacre/.test(icsText(a, true, false)), 'agenda clair : nom gardé'); }
  // Fautes de frappe.
  start('2026-05-10', {}, REG); S.state.days[T] = { weight: 60, temp: 36.6, u: 1 }; S.sheets = [{ type: 'day', date: T }];
  for (const [k, v] of [['d-weight', '600'], ['d-temp', '366']]) await fill(k, v); ok(S.state.days[T].weight === 60 && S.state.days[T].temp === 36.6, 'valeur impossible : l\'ancienne reste'); await fill('d-weight', ''); ok(S.state.days[T].weight === undefined && S.state.days[T].temp === 36.6, 'champ vidé : effacé');
  // Moments, comparaison et partage quand les prévisions sont en pause.
  start('2026-05-10', { contra: 'implant' }, REG); S.state.settings.plus = true; S.state.settings.moments = [{ id: 'm', label: 'Mariage', from: '2026-08-01', to: '2026-08-02' }];
  { const h = text({ type: 'moments' }); ok(h.includes('Pas d\'estimation en ce moment') && !h.includes('au moins un début'), 'moment sous implant : dit pourquoi'); ok(!text({ type: 'compare' }).includes('Ovulation estimée'), 'implant : pas d\'ovulation dans la comparaison'); ok(text({ type: 'partner' }).includes('Rien à partager'), 'implant : pas de message vide'); }
  // Résumé de l'année ouvert en août : la carte de décembre reste.
  start('2026-08-10', {}, REG); S.sheets = [{ type: 'year', y: 2026 }]; await tap('year-done', { y: '2026' }); ok(!S.state.settings.yearSeen, 'résumé ouvert en août : proposé en décembre');
  // Même symptôme écrit à la main.
  { const real = document.getElementById; let v = ''; document.getElementById = (id) => (id === 'c-new' ? { value: v } : real(id)); const add = async (x, kind) => { S.sheets = [{ type: 'custom', kind }]; v = x; await tap('c-add', { kind }); };
    S.state.settings.hiddenSym = ['cramps']; await add('crampes', 'sym'); await add('Acouphènes', 'sym'); await add('acouphenes', 'sym'); await add('Constipation', 'sym'); await add('constipation', 'sym'); document.getElementById = real;
    ok(S.state.settings.customSym.join() === 'Acouphènes,constipation' && !S.state.settings.hiddenSym.length, 'symptôme déjà connu : pas de doublon'); }
  // Effacement automatique : des règles partent d'un bloc.
  start('2026-06-03', {}, [['2025-06-01'], ['2025-07-01'], ['2025-07-31']]); S.state.settings.autoErase = 1; S.state.settings.lastDay = '2026-06-02'; render(); await new Promise((r) => setTimeout(r, 5)); ok(S.state.days['2025-06-01'] && S.state.days['2025-06-05'], 'règles à cheval sur la limite : entières');
  go('2026-06-07'); await new Promise((r) => setTimeout(r, 5)); ok(!Object.keys(S.state.days).some((d) => d < '2025-07-01'), '… puis effacées ensemble');
  // Relecture du 22 décembre : jours de démonstration touchés, événements d'accord avec le calendrier, ovulation sous hormones.
  start('2026-05-10', {}, []); await tap('demo-on'); { const dem = demoDays(), first = Object.keys(dem).find((d) => dem[d].flow), late = Object.keys(dem).filter((d) => dem[d].flow).pop(); Object.assign(S.state.days[first] = { ...S.state.days[first] }, { mood: ['happy'], u: 1 }); S.state.days[addDays(late, 1)] = { flow: 'medium', auto: true, u: 1 };
    S.sheets = [{ type: 'import', result: { days: { '2025-01-05': { flow: 'medium' } } } }]; await tap('im-other'); const { u, ...x } = S.state.days[first] || {}; ok(JSON.stringify(x) === '{"mood":["happy"]}' && Object.keys(S.state.days).length === 2, 'démonstration touchée : seul ce qu\'on a ajouté reste'); }
  for (const len of [21, 28, 35]) { start('2026-06-01', {}, [0, 1, 2, 3, 4, 5].map((k) => [addDays('2026-05-25', -len * k)]).reverse()); const a = A(); let gap = 0, top = 0; for (let k = 5; k < 398; k++) { const d = addDays(T, k), p = momentRisk({ id: '', label: '', from: d, to: d }, a).p; gap = Math.max(gap, Math.abs(p - bleedChance(a, d))); top = Math.max(top, momentRisk({ id: '', label: '', from: d, to: addDays(d, 14) }, a).p); } ok(gap < 0.08 && top <= 1, `cycles de ${len} jours : « Mes moments » et le calendrier disent la même chose (écart ${gap.toFixed(2)})`); }
  { const { ovuKnown } = await import('../js/when.ts'), seen = () => A().cycles.filter((c) => ovuKnown(S.state, c)).length;
    start('2026-05-10', { contra: 'pill', regimen: '21_7' }, REG); await contra('implant'); ok(seen() === 0, 'pilule puis implant : aucune ovulation passée');
    await contra('none'); ok(seen() === 0, '… même après l\'arrêt');
    start('2026-05-10', {}, REG); const all = seen(); await contra('pill'); ok(all === 3 && seen() === 3, 'première pilule aujourd\'hui : les cycles d\'avant restent lisibles'); await contra('none'); ok(seen() === 3 && !S.state.profile.hormoFrom, '… choisie par erreur : rien ne change');
    start('2026-05-10', { contraStop: '2026-05-01' }, REG); ok(seen() === 0, 'arrêt récent : les cycles d\'avant étaient sous hormones'); }
}
console.log(bad ? `${bad} échec(s) sur ${n}` : `Enchaînements de vie OK (${n})`);
process.exit(bad ? 1 : 0);

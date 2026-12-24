// Stérilet et implant (0.122) : fièvre et douleur, fils, date de changement, ovulation, pas de saignement depuis un mois.
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {}; const ui = await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render, listen } = await import('../js/app.ts'), { defaultState } = await import('../js/model.ts'), { setToday, addDays } = await import('../js/core.ts'), { loadContent } = await import('../js/content.ts'), { loadLang } = await import('../js/i18n.ts');
const { computeAlerts } = await import('../js/alerts.ts'), { consultFlags } = await import('../js/insights.ts');
listen(); process.on('unhandledRejection', () => {});
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
const strip = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').replace(/&#39;/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ');
const T = '2026-12-24';
const start = (prof = {}, days = {}, lang = 'fr') => { const s = defaultState(lang); s.onboarded = true; s.settings.lang = lang; Object.assign(s.profile, { birthYear: 1992, ...prof }); s.days = days; S.state = s; S.locked = false; S.sheets = []; S.tab = 'today'; setToday(T); render(); };
const H = { contra: 'hiud', contraDate: '2026-08-25', contraYears: 8 }, C = { contra: 'copper' };
const ids = () => computeAlerts(S.state, S.a).map((x) => x.id), d = (k) => addDays(T, -k);
// ---------- Alerte ----------
for (const [p, days, want, m] of [
  [H, { [d(0)]: { pain: 2, sym: ['fever'], u: 1 } }, true, 'fièvre et douleur moyenne'],
  [H, { [d(0)]: { pain: 3, temp: 38.3, u: 1 } }, true, '38,3 et douleur forte'],
  [C, { [d(2)]: { sym: ['fever'], u: 1 }, [d(0)]: { pain: 2, u: 1 } }, true, 'cuivre, fièvre avant-hier, douleur aujourd\'hui'],
  [H, { [d(0)]: { pain: 1, sym: ['fever'], u: 1 } }, false, 'douleur légère : non'],
  [H, { [d(0)]: { sym: ['fever'], u: 1 } }, false, 'fièvre seule, posé depuis 4 mois : non'],
  [{ contra: 'copper', contraDate: d(10) }, { [d(0)]: { sym: ['fever'], u: 1 } }, true, 'fièvre seule, posé il y a 10 jours'],
  [H, { [d(4)]: { pain: 3, sym: ['fever'], u: 1 } }, false, 'il y a 4 jours : fini'],
  [H, { [d(0)]: { pain: 3, temp: 37.4, u: 1 } }, false, 'pas de fièvre'],
  [{ contra: 'pill' }, { [d(0)]: { pain: 2, sym: ['fever'], u: 1 } }, false, 'pilule : non'],
]) { start(p, days); ok(ids().includes('A16') === want, 'alerte : ' + m); if (want) { ok(/Fièvre et douleur avec un stérilet/.test(strip(ui.html())), 'accueil : ' + m); ok(consultFlags(S.state, S.a).some((f) => f.id === 'A16'), 'Quand consulter : ' + m); } }
start(H, { [d(1)]: { pain: 2, sym: ['fever'], u: 1 } }); { const k1 = computeAlerts(S.state, S.a).find((x) => x.id === 'A16').key; S.state.days[T] = { pain: 3, u: 1 }; render(); const k2 = computeAlerts(S.state, S.a).find((x) => x.id === 'A16').key; ok(k1 !== k2 && k1.split('|')[0] === k2.split('|')[0], 'la douleur devient forte : l\'alerte revient'); }
// ---------- « Dis-le » ----------
await loadContent('fr');
const say = (q) => { S.sheets = [{ type: 'say', q, started: true }]; render(); const h = strip(document.getElementById('app').innerHTML); S.sheets = []; return h.slice(h.lastIndexOf('Dis-le à Nacre')); };
start(H); say('test'); await new Promise((r) => setTimeout(r, 150));
const see = (p, q, re, no, m = q) => { start(p); const h = say(q); ok(re.test(h), `${m} → ${h.slice(0, 260)}`); if (no) ok(!no.test(h), `${m} : ne doit pas dire ${no} → ${h.slice(0, 400)}`); };
const FEV = /Fièvre et douleur avec un stérilet/;
for (const q of ['mal au ventre et un peu de fièvre', 'j\'ai de la fièvre et très mal au ventre avec mon stérilet', '38,5 de fièvre et des crampes']) see(H, q, FEV);
see({ contra: 'none' }, 'j\'ai mal au ventre et de la fièvre depuis la pose de mon stérilet', FEV);
for (const [p, q] of [[H, 'mal au ventre mais pas de fièvre'], [H, 'mon fils a de la fièvre et mal au ventre'], [{ contra: 'pill' }, 'mal au ventre et un peu de fièvre'], [H, 'mal au ventre']]) { start(p); ok(!FEV.test(say(q)), 'pas la carte : ' + q); }
const NOFEEL = /Je ne sens plus les fils de mon stérilet/;
for (const q of ['j\'arrive pas à sentir les fils ce soir', 'je ne sens plus les fils', 'je ne trouve pas les fils', 'je ne sens plus les fils de mon stérilet']) see(H, q, NOFEEL, /Mon ou ma partenaire/);
see(H, 'mon copain sent les fils', /Mon ou ma partenaire/); start({ contra: 'pill' }); ok(!NOFEEL.test(say('je ne sens plus les fils')), 'sans stérilet : pas la réponse'); start(H); ok(!NOFEEL.test(say('mes fils me trouvent fatiguée')), 'mes enfants');
see(H, 'quand est-ce que je dois changer mon stérilet ?', /Quand le changer \?.*25 août 2034/, /pas compris|3919/);
see(H, 'combien de temps je peux garder mon stérilet avant de le changer', /25 août 2034|Quelle différence|quelle différence/);
see({ contra: 'hiud' }, 'quand changer mon stérilet ?', /Cela dépend du modèle.*Noter la date de pose/);
see({ contra: 'copper', contraDate: '2016-01-10', contraYears: 10 }, 'quand dois-je retirer mon stérilet ?', /dépassée depuis le 10 janv/);
see({ contra: 'implant', contraDate: '2025-02-01', contraYears: 3 }, 'quand faut-il changer mon implant ?', /1er févr\. 2028/);
start(H); ok(!/Quand le changer/.test(say('retirer mon stérilet pour tomber enceinte, combien de temps ?')), 'retrait et projet de grossesse : pas la date');
start(H); ok(!/Quand le changer/.test(say('j\'ai mal quand on change mon stérilet')), 'une douleur garde sa réponse');
see(H, 'on m\'a posé mon stérilet le 25 août', /Date de la pose.*Noter la date de pose/, /fait-elle mal/); start(H); ok(!/Noter la date de pose/.test(say('on m\'a posé un stérilet hier et je saigne beaucoup')), 'pose et saignement : l\'aide d\'abord');
// Relecture : l'aide n'est jamais remplacée. Grossesse, saignement, mal-être : pas de réponse « date ».
const DATE = /Quand le changer|vers le 25 août|Noter la date de pose/;
for (const q of ['je suis enceinte avec mon stérilet, quand faut-il le retirer ?', 'on m\'a posé mon stérilet hier et je suis enceinte', 'trop de saignements, quand retirer mon stérilet ?', 'on m\'a posé mon stérilet il y a 3 semaines et j\'ai encore des saignements', 'je suis enceinte et je ne sens plus les fils']) { start(H); ok(!DATE.test(say(q)), 'pas de date : ' + q); }
start(H, { [d(1)]: { ptest: 'pos', u: 1 } }); ok(!DATE.test(say('quand dois-je retirer mon stérilet ?')), 'test positif : pas de date');
for (const q of ['pas de règles mais des saignements depuis 3 semaines, est-ce que je suis enceinte ?', 'pas un jour sans saignement depuis 2 mois, suis-je enceinte ?', 'plus de saignements depuis un mois, est-ce que je suis enceinte ?']) { start(H); ok(!/pas de règles sous contraception/.test(say(q)), 'pas « normal » : ' + q); }
for (const q of ['courbe de la température normale et crampes', 'j\'ai de la température 36,6 et des crampes', 'pas de température mais mal au ventre', 'ma température est normale mais j\'ai des crampes']) { start(H); ok(!FEV.test(say(q)), 'pas de fièvre : ' + q); }
see(H, 'j\'ai de la température et mal au ventre', FEV);
for (const q of ['je n\'ai pas eu un jour sans saignement depuis 2 mois, suis-je enceinte ?', 'jamais sans saignement depuis un mois, suis-je enceinte ?']) { start(H); ok(!/pas de règles sous contraception/.test(say(q)), 'saigne tout le temps : ' + q); }
start(H); ok(/3919/.test(say('il m\'a fait mettre un stérilet')), 'contrainte : le 3919 reste');
see(H, 'est-ce que j\'ovule encore ?', /Souvent oui, surtout avec le temps/); start({ contra: 'copper' }); ok(!/Souvent oui, surtout avec le temps/.test(say('est-ce que j\'ovule encore ?')), 'cuivre : pas cette réponse');
const NORM = /pas de règles sous contraception/;
for (const q of ['il n\'y a pas de règles depuis un mois, est-ce que je suis enceinte ?', 'je n\'ai rien eu depuis un mois, est-ce que je suis enceinte ?', 'pas de saignement depuis un mois avec mon stérilet, suis-je enceinte ?', 'je n\'ai pas de règles depuis 2 mois, est-ce que je suis enceinte ?']) see(H, q, NORM, /Va aux urgences|retard de règles/);
for (const [p, q] of [[{ contra: 'none' }, 'je n\'ai rien eu depuis un mois, est-ce que je suis enceinte ?'], [H, 'je saigne et j\'ai mal, est-ce que je suis enceinte ?'], [H, 'je suis enceinte'], [H, 'je suis enceinte et je ne saigne pas']]) { start(p); ok(!NORM.test(say(q)), 'pas « normal » : ' + q); }
// ---------- Fiche ----------
start(H); S.sheets = [{ type: 'contra' }]; render(); ok(/À changer vers le 25 août 2034/.test(strip(ui.html())), 'fiche : date de changement');
start({ contra: 'hiud' }); S.sheets = [{ type: 'contra' }]; render(); ok(!/À changer vers/.test(strip(ui.html())), 'fiche sans date : rien');
// ---------- Première ouverture (0.124) ----------
{ const fire = async (type, el) => { for (const f of ui.listeners[type] || []) await f({ type, target: el, preventDefault() {}, stopPropagation() {} }); };
  const el = (ds, value) => { const e = { dataset: ds, value, id: 'x', tagName: ds.in ? 'INPUT' : 'BUTTON', querySelector: () => null, contains: () => false, matches: () => false, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }), closest: (q) => (q.includes('data-a') && ds.a) || (q.includes('data-in') && ds.in) ? e : null, getAttribute: () => null, setAttribute() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } }; return e; };
  const tap = (a, data = {}) => fire('click', el({ a, ...data })), put = (v) => fire('change', el({ in: 'ob-cdate', on: 'change' }, v));
  const open = () => { S.state = defaultState('fr'); S.locked = false; S.sheets = []; setToday(T); const steps = 9; for (let i = 0; i < steps; i++) { S.ob = { step: i, draft: { ...S.ob.draft } }; render(); if (/Tu utilises une contraception/.test(strip(ui.html()))) return true; } return false; }, page = () => strip(ui.html());
  S.ob = { step: 0, draft: { mode: 'standard' } }; ok(open(), 'l\'étape contraception existe'); await tap('ob-set', { v: 'hiud' });
  ok(/Date de la pose/.test(page()) && /Facultatif/.test(page()) && !/Durée prévue/.test(page()), 'date de pose demandée, durée pas encore');
  await put('2099-01-01'); ok(!S.ob.draft.contraDate, 'date future refusée'); await put('0026-08-25'); ok(!S.ob.draft.contraDate, 'année impossible refusée');
  await put('2026-08-25'); ok(S.ob.draft.contraDate === '2026-08-25' && /Durée prévue/.test(page()), 'date donnée : la durée se demande'); await tap('ob-years', { v: '8' }); ok(/À changer vers le 25 août 2034/.test(page()), 'date de changement');
  await tap('ob-set', { v: 'none' }); ok(!S.ob.draft.contraDate && !S.ob.draft.contraYears && !/Date de la pose/.test(page()), 'autre méthode : la date s\'en va');
  await tap('ob-set', { v: 'copper' }); await put('2015-01-10'); await tap('ob-years', { v: '10' }); ok(/dépassée depuis le 10 janv/.test(page()), 'durée dépassée : le dire'); 
  await tap('ob-finish'); await new Promise((r) => setTimeout(r, 60)); ok(S.state.profile.contra === 'copper' && S.state.profile.contraDate === '2015-01-10' && S.state.profile.contraYears === 10, `profil rempli (${JSON.stringify([S.state.profile.contra, S.state.profile.contraDate, S.state.profile.contraYears])})`);
  S.state = defaultState('fr'); S.ob = { step: 0, draft: { mode: 'standard', contra: 'pill', regimen: '21_7', contraDate: '2026-08-25' } }; await tap('ob-finish'); await new Promise((r) => setTimeout(r, 60)); ok(!S.state.profile.contraDate, 'pilule : pas de date de pose'); }
// ---------- Autres langues ----------
const L = { en: ['when should I change my coil?', 'I can\'t feel the threads', 'I have a fever and tummy pain', 'no bleeding for a month, am I pregnant?', 'my coil was fitted yesterday', 'do I still ovulate?'], es: ['¿cuándo tengo que cambiar el DIU?', 'no noto los hilos', 'tengo fiebre y dolor de vientre', 'sin sangrado desde hace un mes, ¿estoy embarazada?', 'me pusieron el DIU ayer', '¿todavía ovulo?'], pt: ['quando devo trocar o DIU?', 'não sinto os fios', 'estou com febre e dor na barriga', 'sem sangramento há um mês, estou grávida?', 'colocaram meu DIU ontem', 'ainda ovulo?'], de: ['wann muss ich die Spirale wechseln?', 'ich spüre die Fäden nicht', 'ich habe Fieber und Bauchschmerzen', 'seit einem Monat keine Blutung, bin ich schwanger?', 'meine Spirale wurde gestern eingesetzt', 'habe ich noch einen Eisprung?'], it: ['quando devo cambiare la spirale?', 'non sento i fili', 'ho la febbre e mal di pancia', 'nessun sanguinamento da un mese, sono incinta?', 'mi hanno messo la spirale ieri', 'ovulo ancora?'] };
const BADL = { en: ['too much bleeding, when can I have my coil removed?', 'my coil was fitted 3 weeks ago and I am still bleeding', 'is any bleeding normal if I am pregnant?', 'I haven\'t had a day without bleeding for 2 months, could I be pregnant?', 'never without bleeding for a month, am I pregnant?', 'no bleeding today but for 3 weeks before, am I pregnant?'], es: ['demasiado sangrado, ¿cuándo quitar el DIU?', 'estoy embarazada, ¿cuándo quitar el DIU?'], pt: ['estou grávida, quando retirar o DIU?', 'nenhum dia sem sangramento há 2 meses, estou grávida?'], de: ['kein Tag ohne Blutung seit 2 Monaten, bin ich schwanger?', 'ich bin schwanger, wann muss die Spirale gezogen werden?'], it: ['sono incinta, quando devo togliere la spirale?', 'nessun giorno senza sanguinamento da 2 mesi, sono incinta?'] };
const SAD = { en: 'I can\'t do this anymore, when can I have my coil removed?', es: 'ya no puedo más, ¿cuándo quitar el DIU?', de: 'ich kann nicht mehr, wann kann ich die Spirale entfernen lassen?', fr: 'je n\'en peux plus, quand retirer mon stérilet ?' };
const helpOf = (h) => (h.match(/href="(?:tel|sms):[^"]+"/g) || []).length;
for (const [lang, q] of Object.entries(SAD)) { await loadLang(lang); await loadContent(lang); start(H, {}, lang); S.sheets = [{ type: 'say', q, started: true }]; render(); ok(helpOf(document.getElementById('app').innerHTML) > 0, `${lang} : mal-être, les numéros restent → ${q}`); }
for (const [lang, qs] of Object.entries(BADL)) { await loadLang(lang); await loadContent(lang); const D = (await import(`../js/lang/${lang}.ts`)).default, xs = (await import(`../js/content/${lang}/index.ts`)).default.answers, no = xs.find((x) => x.art === 'c_hiud'); for (const q of qs) { start(H, {}, lang); S.sheets = [{ type: 'say', q, started: true }]; render(); const h = strip(document.getElementById('app').innerHTML); ok(![strip(D['Quand le changer ?']), strip(D['Noter la date de pose']), strip(no.q)].some((x) => h.includes(x)), `${lang} : pas de réponse rassurante → ${q}`); } }
await loadLang('en'); await loadContent('en'); { const D = (await import('../js/lang/en.ts')).default, F = strip(D['Fièvre et douleur avec un stérilet']); for (const [q, want] of [['I don\'t have a temperature but I have cramps', false], ['cramps and a temperature of 36.6', false], ['I have a temperature and cramps', true], ['I just got a temperature and cramps', true]]) { start(H, {}, 'en'); S.sheets = [{ type: 'say', q, started: true }]; render(); ok(strip(document.getElementById('app').innerHTML).includes(F) === want, `en : fièvre ${want} → ${q}`); } }
for (const [lang, qs] of Object.entries(L)) { await loadLang(lang); await loadContent(lang); const D = (await import(`../js/lang/${lang}.ts`)).default, tr = (k) => strip(D[k] || '§§' + k), xs = (await import(`../js/content/${lang}/index.ts`)).default.answers;
  const th = xs.find((x) => x.art === 'strings' ) , no = xs.find((x) => x.art === 'c_hiud');
  const wants = [tr('Quand le changer ?'), strip(th?.q || '§'), tr('Fièvre et douleur avec un stérilet'), strip(no?.q || '§'), tr('Noter la date de pose'), tr('Ovulation et stérilet hormonal')];
  qs.forEach((q, i) => { start(H, {}, lang); S.sheets = [{ type: 'say', q, started: true }]; render(); const h = strip(document.getElementById('app').innerHTML); ok(h.includes(wants[i]) || (i === 3 && helpOf(document.getElementById('app').innerHTML) > 0) /* la carte prudente l'emporte */, `${lang} : ${q} → attendu « ${wants[i]} » → ${h.slice(h.indexOf(q.slice(0, 8)), h.indexOf(q.slice(0, 8)) + 300)}`); }); }
log(bad ? `${bad} problème(s) sur ${n}` : `Stérilet et implant OK (${n} contrôles)`);
process.exit(bad ? 1 : 0);

// Relecture des textes de santé (0.155) : ne plus arriver à uriner, la vue qui change, le fer, un saignement sous Enantone, le sein, arrêter d'allaiter. Et ce qui ne doit pas changer.
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {}; const ui = await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render, listen } = await import('../js/app.ts'), { defaultState } = await import('../js/model.ts'), { setToday, addDays } = await import('../js/core.ts'), { loadContent } = await import('../js/content.ts'), { loadLang, setLang, t } = await import('../js/i18n.ts'), { computeAlerts, visibleAlerts, ALERT_IDS, ALERT_LABELS } = await import('../js/alerts.ts');
const { peeSaid } = await import('../js/urine.ts'), { plainQ } = await import('../js/answers.ts');
listen(); process.on('unhandledRejection', () => {});
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
const strip = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').replace(/&#39;/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ');
const T = '2026-07-10', MILK = { mode: 'postpartum', birth: '2026-06-10', breastfeeding: true, birthYear: 1997, contra: 'none' }, PREG = { mode: 'pregnancy', pregStart: '2026-01-20', birthYear: 1997 }, STD = { birthYear: 1997 };
const start = (prof, days = {}, set = {}, lang = 'fr') => { const s = defaultState(lang); s.onboarded = true; s.settings.lang = lang; Object.assign(s.profile, prof); Object.assign(s.settings, set); s.days = days; S.state = s; S.locked = false; S.sheets = []; S.tab = 'today'; setToday(T); render(); };
const sheet = (sh) => { S.sheets = [sh]; render(); const h = ui.html(); S.sheets = []; return h; };
const raw = (q) => { const h = sheet({ type: 'say', q, started: true }), i = h.lastIndexOf('id="say-out"'); return h.slice(i).replace(/<p class="center say-help"[\s\S]*$/, ''); }, say = (q) => strip(raw(q));
const go = async (l) => { await loadLang(l); setLang(l); await loadContent(l); };
const num = (h, k) => h.split(`href="tel:${k}"`).length - 1, CALL = { fr: '15', en: '999', es: '112', pt: '192', de: '112', it: '112' };
await go('fr'); start(STD); raw('bonjour'); await new Promise((r) => setTimeout(r, 1500));

// ---------- Ne plus arriver à uriner ----------
const V = {
  fr: [['je n\'arrive plus à uriner', 'je n\'arrive plus à uriner depuis l\'accouchement', 'j\'arrive pas à faire pipi depuis ce matin', 'je ne peux plus uriner', 'impossible d\'uriner depuis ce matin', 'j\'ai une rétention urinaire', 'je n\'arrive même plus à uriner', 'j\'arrive plus a uriné', 'j\'ai un test positif et je n\'arrive plus à uriner', 'j\'ai accouché sans douleur mais je n\'arrive plus à uriner'], ['je n\'arrive pas à faire pipi sur le test', 'je n\'arrive pas à me retenir d\'uriner', 'je n\'arrive pas à uriner sans avoir mal', 'je n\'arrive pas à uriner debout', 'je n\'arrive pas à faire pipi pour le test', 'mon bébé n\'arrive pas à faire pipi', 'j\'ai envie d\'uriner tout le temps', 'je n\'arrive plus à dormir', 'je peux uriner avec un tampon ?', 'je fais de la rétention d\'eau']],
  en: [['i can\'t pee', 'I can\'t pee since giving birth', 'i\'m unable to urinate', 'i still can\'t pee', 'I can\'t seem to pee', 'I haven\'t been able to pee', 'I have a positive test and I can\'t pee'], ['i can\'t pee on the test', 'I haven\'t been able to pee on a pregnancy test', 'i can\'t stop peeing', 'my baby can\'t pee', 'can i pee with a tampon in', 'i can\'t pee without pain', 'i can\'t sleep']],
  es: [['no puedo orinar', 'ya no consigo hacer pis desde el parto', 'no me sale el pis', 'no soy capaz de orinar'], ['no puedo orinar en el test', 'no puedo aguantar las ganas de orinar', 'no puedo dormir', 'no puedo orinar sin dolor']],
  pt: [['não consigo urinar', 'não consigo mais fazer xixi desde o parto', 'o xixi não sai'], ['não consigo segurar o xixi', 'não consigo urinar sem dor', 'não consigo fazer xixi no teste', 'não consigo dormir']],
  de: [['ich kann nicht mehr pinkeln', 'ich kann seit der Geburt nicht pinkeln', 'ich habe Angst, weil ich nicht pinkeln kann', 'ich kann kein Wasser lassen', 'seit der Geburt kann ich nicht mehr pinkeln', 'kann nicht mehr pinkeln', 'kann seit gestern nicht pinkeln'], ['ich kann nicht auf den Teststreifen pinkeln, der Test ist nass', 'ich kann nicht schlafen', 'mein Baby kann nicht pinkeln', 'kann man mit Tampon nicht pinkeln?', 'kann mein Baby nicht mehr pinkeln?', 'kann ich mit Tampon nicht pinkeln?', 'ich kann auf den Test nicht pinkeln', 'ich kann im Stehen nicht pinkeln', 'ich muss ständig pinkeln']],
  it: [['non riesco più a urinare', 'non riesco a fare pipì dal parto', 'non riesco a fare la pipì'], ['non riesco a trattenere la pipì', 'non riesco a urinare senza dolore', 'non riesco a dormire', 'non riesco a fare pipì sul test']],
};
for (const [l, [yes, no]] of Object.entries(V)) {
  await go(l); const H = t('Ne plus arriver à uriner'); for (const p of [STD, MILK, PREG]) { start(p, {}, {}, l); for (const q of yes) { const h = raw(q), k = num(h, CALL[l]); ok(strip(h).includes(H) && k >= 1 && k <= (p === MILK ? 2 : 2), `${l} (${p.mode || 'standard'}) : ${q}, ${k} fois le numéro → ${strip(h).slice(0, 200)}`); } }
  for (const q of no) ok(!peeSaid(q), `${l}, pas cette carte : ${q} (${plainQ(q)})`);
}
await go('fr'); const PEE = 'Ne plus arriver à uriner';
{ start(MILK); const h = raw('je n\'arrive plus à faire pipi'); ok(/tel:3114/.test(h) && num(h, '15') === 1, 'après une naissance : les numéros dessous, une seule fois, et l\'écoute reste'); }
for (const [q, a, k] of [['il m\'a frappée et je n\'arrive plus à uriner', 'tel:3919', 'la violence'], ['je n\'arrive plus à uriner et je veux mourir', 'tel:3114', 'la détresse'], ['je n\'arrive plus à uriner et je saigne énormément, je vais tomber', 'data-page="emergency"', 'l\'urgence']]) for (const p of [STD, MILK]) { start(p); const h = raw(q), i = h.search(new RegExp(a.replace('emergency', '(?:emergency|afterbirth)'))), j = h.indexOf(PEE); ok(i >= 0 && j > i && num(h, '15') >= 1, `${k} d'abord : ${q} → ${strip(h).slice(0, 200)}`); }
start(STD); ok(/3919/.test(raw('je n\'arrive pas à faire pipi sur le test')) && !say('je n\'arrive pas à faire pipi sur le test').includes(PEE), 'le test : comme avant');
// Une détresse dite autrement : l'écoute qui venait sans cette carte vient toujours.
for (const [l, q, ks] of [['it', 'non riesco a urinare, sono disperata', ['0223272327']], ['it', 'non riesco a urinare', ['0223272327']], ['de', 'ich kann nicht pinkeln, ich bin verzweifelt', ['08001110111']], ['en', 'i can\'t pee, i\'m all alone', ['116123', '988']], ['pt', 'o xixi não sai', ['188']], ['es', 'no puedo orinar, estoy desesperada', ['024']]]) { await go(l); start(STD, {}, {}, l); const h = raw(q), H = t('Ne plus arriver à uriner'); ok(strip(h).includes(H) && num(h, CALL[l]) >= 1 && ks.every((k) => num(h, k) >= 1), `${l}, l'écoute reste : ${q} → ${[...h.matchAll(/tel:(\d+)/g)].map((m) => m[1])}`); }
await go('fr');
// Une boule dans le vagin, la page « Quand appeler ».
start(MILK); { const s = say('j\'ai une boule dans le vagin'); ok(/Le plus souvent, ce n'est pas une urgence/.test(s) && /Si tu n'arrives plus du tout à uriner : va aux urgences, ou appelle le 15 ou le 112/.test(s) && !s.includes(PEE), 'une boule : les urgences si plus rien ne sort → ' + s.slice(0, 300)); }
{ const s = strip(sheet({ type: 'info', page: 'afterbirth' })), a = s.indexOf('tu n\'arrives plus du tout à uriner'), b = s.indexOf('le jour même si'), c = s.indexOf('uriner te brûle'); ok(a > 0 && a < b && b < c, 'la page : plus rien, le 15 ; ça brûle, le jour même'); ok(/un sein est douloureux, et chaud ou rouge \(ça se voit moins sur une peau noire ou foncée\)/.test(s), 'la page : le sein'); }

// ---------- La vue ----------
start(STD); { const s = say('je vois mal l\'écran'); ok(/le jour même si tu vois flou ou double/.test(s) && /si un œil fait soudain très mal, appelle le 15 ou le 112/.test(s), 'la vue : le jour même → ' + s); }
for (const [p, k] of [[PREG, 'enceinte'], [MILK, 'après une naissance'], [{ ...MILK, breastfeeding: false, loss: true }, 'après une perte']]) { start(p); const s = say('je vois mal l\'écran'); ok(/une vue trouble, des éclairs, la vue perdue d'un coup, même d'un seul œil, ou un œil qui fait soudain très mal : appelle le 15 ou le 112 sans attendre/.test(s) && !/le jour même/.test(s) && !/bébé|maternité/.test(s), `la vue, ${k} : tout de suite → ` + s); }
start({ ...MILK, birth: '2025-06-10' }); ok(/le jour même si tu vois flou/.test(say('je vois mal l\'écran')), 'un an après : la réponse habituelle');
for (const l of ['en', 'es', 'pt', 'de', 'it']) { await go(l); start(STD, {}, {}, l); ok(raw({ en: 'text is too small', es: 'letra más grande', pt: 'letra maior', de: 'Schrift größer', it: 'testo più grande' }[l]).includes('set-zoom'), l + ' : la taille du texte'); }
await go('fr');

// ---------- Le fer ----------
const IRON = { fr: ['je prends le fer à jeun ou en mangeant ?', /l'estomac vide ; s'il te gêne, avec ou juste après un repas/], en: ['should i take iron on an empty stomach?', /best on an empty stomach; if it upsets you/], es: ['¿puedo tomar hierro en ayunas?', /con el estómago vacío; si te sienta mal/], pt: ['posso tomar ferro em jejum?', /de estômago vazio; se fizer mal/], de: ['Eisen nüchtern nehmen?', /auf nüchternen Magen; wenn du es schlecht verträgst/], it: ['posso prendere il ferro a digiuno?', /a stomaco vuoto; se ti dà fastidio/] };
for (const [l, [q, r]] of Object.entries(IRON)) { await go(l); start(STD, {}, {}, l); ok(r.test(say(q)), `${l}, le fer : ${q} → ${say(q).slice(0, 200)}`); }
await go('fr'); start(STD);

// ---------- Un saignement sous Enantone ----------
{ const { addDays } = await import('../js/core.ts'), { computeAlerts } = await import('../js/alerts.ts'); start(STD, { [T]: { flow: 'heavy', pain: 3, u: 1 } }, { treat: [{ id: 'e', name: 'Enantone', times: ['am'], every: 4, from: addDays(T, -55), nx: { d: addDays(T, 1), at: addDays(T, 1) } }] });
  const x = computeAlerts(S.state, S.a).find((y) => y.id === 'A17'); ok(/ou un traitement hormonal ajouté, peut l'expliquer/.test(x?.text || '') && /aujourd'hui si ça saigne beaucoup ou si tu as très mal/.test(x?.text || ''), 'Enantone : deux raisons, et un délai → ' + JSON.stringify(x)); }

// ---------- Le sein, arrêter d'allaiter ----------
start(MILK); { const s = say('j\'ai un sein rouge et chaud'); ok(/souvent rouge \(ça se voit moins sur une peau noire ou foncée\)/.test(s) && /quand ton bébé le demande/.test(s) && !/vider le sein/.test(s), 'le sein → ' + s.slice(0, 300)); }
start({ ...MILK, breastfeeding: false, loss: true }); ok(!/ton bébé|lait infantile/.test(say('j\'ai un sein rouge et chaud')) && !/lait infantile/.test(say('je veux arrêter d\'allaiter')), 'après une perte : ni bébé, ni lait infantile');
start(MILK); ok(/Avant 1 an, remplace chaque tétée enlevée par du lait infantile/.test(say('je veux arrêter d\'allaiter')) && !/lait infantile/.test(say('je n\'allaite plus')), 'arrêter : le lait infantile avant 1 an'); start({ ...MILK, birth: '2025-06-10' }); ok(/Arrêter d'allaiter/.test(say('je veux arrêter d\'allaiter')) && !/lait infantile/.test(say('je veux arrêter d\'allaiter')), 'après 1 an : non');
{ const { readFileSync } = await import('node:fs'); for (const [l, r] of Object.entries({ fr: /vider le sein/, en: /empty the breast/, es: /vaciar el pecho/, pt: /esvaziar o seio/, de: /Brust zu leeren/, it: /svuotare il seno/ })) ok(!r.test(readFileSync(new URL(`../js/content/${l}/bebe.ts`, import.meta.url), 'utf8')), l + ' : l\'article ne donne plus cette raison'); }

log(bad ? `${bad} problème(s) sur ${n}` : `Santé, relecture OK (${n} contrôles)`);
process.exit(bad ? 1 : 0);

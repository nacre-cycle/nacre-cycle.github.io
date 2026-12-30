// « Dis-le » (0.179) : les phrases de tous les jours. Ce qui se note, ce qui ne se note pas, et l'aide qui reste.
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {}; const ui = await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render } = await import('../js/app.ts'), { defaultState } = await import('../js/model.ts'), { setToday, addDays } = await import('../js/core.ts'), { loadContent } = await import('../js/content.ts'), { loadLang, setLang, t } = await import('../js/i18n.ts');
const { understand } = await import('../js/say.ts'), { analyze } = await import('../js/cycles.ts');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
const T = '2026-07-10', patch = (l, q) => understand(q, l, T, {}).days.map((d) => [d.date, d.patch]), one = (l, q) => { const d = patch(l, q); return d.length === 1 ? d[0][1] : d.length ? { many: d.length } : {}; };
// L'eau en litres, en verres de 25 cl.
for (const [l, q, w] of [['fr', "j'ai bu 1,5 litre d'eau", 6], ['fr', "j'ai bu 2 l d'eau", 8], ['en', 'drank 2 liters of water', 8], ['es', 'bebí 1 litro de agua', 4], ['pt', 'bebi 2 litros de água', 8], ['de', 'ich habe 2 liter wasser getrunken', 8], ['it', "ho bevuto 1,5 litri d'acqua", 6]]) ok(one(l, q).water === w, `${l}, eau : ${q} → ${JSON.stringify(one(l, q))}`);
for (const [l, q] of [['fr', 'j\'ai bu 2 litres de vin'], ['fr', 'faut-il boire 2 litres d\'eau'], ['fr', 'j\'ai pas bu 2 litres d\'eau'], ['fr', 'j\'ai perdu 1,5 litre de sang'], ['fr', 'j\'ai bu 20 litres d\'eau'], ['fr', 'j\'ai bu 5 litres d\'eau']]) ok(one(l, q).water === undefined, `${l}, pas d'eau à noter : ${q}`);
// Une température en °F.
ok(one('en', 'temp 97.9 this morning').temp === 36.61, 'en : 97.9 °F'); ok(one('en', 'fever 101.2').temp === undefined && one('en', 'it was 97.5 degrees outside').temp === undefined && one('en', 'temp 101.5').temp === undefined, 'en : ni une fièvre, ni la météo');
// Une course dite par sa distance.
for (const [l, q] of [['en', 'ran 5k'], ['en', 'i ran 2 miles'], ['es', 'corrí 5 km'], ['de', '5 km gelaufen'], ['it', 'ho corso 5 km'], ['fr', "j'ai couru 5 km"]]) ok((one(l, q).act || one(l, q).activity || []).toString().includes('run') || JSON.stringify(one(l, q)).includes('run'), `${l}, course : ${q} → ${JSON.stringify(one(l, q))}`);
for (const [l, q] of [['en', 'i ran out of tampons'], ['en', "i can't run 5k anymore"], ['fr', "j'ai pas couru 5 km"], ['fr', 'mon fils a couru 5 km'], ['de', 'es ist schlecht gelaufen']]) ok(!JSON.stringify(one(l, q)).includes('"run'), `${l}, pas une course : ${q}`);
// Des traces, un flux, une humeur.
ok(one('fr', 'juste quelques traces marron').flow === 'spotting', 'fr : traces marron'); ok(one('fr', 'traces roses').flow === 'spotting', 'fr : traces roses'); ok(!one('fr', 'pas de traces marron').flow, 'fr : pas de traces');
ok(one('fr', "flux très abondant aujourd'hui").flow === 'xheavy' && one('fr', 'flux léger').flow === 'light' && !one('fr', 'flux').flow, 'fr : le flux seul avec sa force');
ok((one('fr', 'humeur massacrante').mood || []).includes('irritable'), 'fr : humeur massacrante'); ok((one('en', 'breaking out on my chin').sym || []).includes('acne') && !(one('en', 'breaking out in hives').sym || []).includes('acne'), 'en : boutons, pas une urticaire');
ok(one('fr', 'journée stressante au boulot').stress === 3 && (one('fr', "j'ai mis une cup").prod || []).includes('cup'), 'fr : stressante, une cup'); ok(one('it', 'ciclo abbondante oggi').flow === 'heavy' && one('it', 'ciclo leggero').flow === 'light', 'it : ciclo abbondante');
// « Sans raison » n'est pas une négation, et l'écoute reste proposée.
const CRY = [['fr', 'j\'ai pleuré sans raison'], ['en', 'cried for no reason'], ['es', 'lloré sin motivo'], ['pt', 'chorei sem motivo'], ['de', 'grundlos geweint'], ['it', 'ho pianto senza motivo']];
for (const [l, q] of CRY) ok((one(l, q).mood || []).includes('sad'), `${l}, pleurs : ${q}`);
ok(!(one('en', "i didn't cry for no reason").mood || []).length, 'en : pas pleuré');
// Une durée et une question : pas un saignement d'aujourd'hui.
for (const [l, q] of [['fr', "c'est normal d'avoir des règles de 9 jours"], ['en', 'is a 9 day period normal'], ['en', 'is a 9 day period ok']]) ok(!one(l, q).flow, `${l}, durée : ${q}`);
ok(one('fr', "j'ai mes règles, c'est normal d'avoir mal").flow === 'medium', 'fr : des règles et « normal » se notent');
// « Ciclo dal 3 all'8 » : des règles ; de 3 à 28 : tout un cycle.
ok(patch('it', "ciclo dal 3 all'8").length === 6 && patch('it', 'ciclo dal 3 al 8').length === 6 && patch('it', 'ho avuto il ciclo dal 3 al 8 luglio').length === 6 && patch('it', 'ciclo dal 1 al 28').length === 0, 'it : ciclo dal 3 all\'8');
// Relecture 0.179 : un mot de plus et la phrase dit autre chose ; rien ne se coche.
for (const [l, q] of [['pt', 'bebi 1 litro de água sanitária'], ['it', 'ho bevuto 1 litro di acqua ossigenata'], ['es', 'bebí 1 litro de agua con lejía'], ['fr', "j'ai bu 1 litre d'eau de javel"], ['es', 'corrí 3 km para escapar de él'], ['en', 'i used to run 5k'], ['it', 'corso preparto a 3 km'], ['fr', "mon mec est d'une humeur massacrante, il casse tout"], ['fr', 'humeur massacrante envie de tout arrêter'], ['fr', 'traces roses sur mon test de grossesse'], ['fr', "traces marron sur les bras il m'a serrée"], ['en', 'sores breaking out on my vulva'], ['fr', 'mon mec est stressant et il me fait peur'], ['fr', 'une cup coincée depuis 2 jours'], ['en', 'i had a bad dream he came back'], ['it', 'ciclo abbondante e svengo'], ['en', 'temp 97.9, he broke the door again'], ['en', 'temp 97.9, i feel empty and useless'], ['fr', '96,5 tout le temps il me surveille'], ['en', 'his temp is 97.8'], ['en', 'he ran 5k today'], ['en', 'he drank 2 liters of water'], ['en', 'drank 2 liters of water and die today'], ['fr', "j'ai bu 2 litres d'eau 💊💊💊"], ['it', "ciclo dal 3 all'8, non è il mio"], ['it', 'in corso da 5 km'], ['it', 'nel corso di 6 km'], ['it', 'ciclo dal 4 al 9, la mia coinquilina']]) ok(!patch(l, q).length, `${l}, rien à cocher : ${q} → ${JSON.stringify(patch(l, q))}`);
// L'écran.
let L = 'fr'; const st = () => { const s = defaultState(L); s.settings.lang = L; s.onboarded = true; s.profile.birthYear = 1994; for (const k of [-97, -68, -40, -12]) for (let i = 0; i < 5; i++) s.days[addDays(T, k + i)] = { flow: 'medium' }; setToday(T); S.state = s; S.a = analyze(s, T); };
const raw = (q) => { S.sheets = [{ type: 'say', q, started: true }]; render(); const h = ui.html(); S.sheets = []; return h.slice(h.lastIndexOf('id="say-out"')); };
const go = async (l) => { L = l; await loadLang(l); setLang(l); await loadContent(l); st(); raw('ok'); await new Promise((r) => setTimeout(r, l === 'fr' ? 1200 : 200)); };
const PLANS = { fr: ['rdv gynéco le 12 janvier à 14h', 'rdv gynéco le 12 janvier à 14h pour mes douleurs'], en: ['gyno appointment january 12 at 2pm'], es: ['cita con la ginecóloga el 12 de enero'], pt: ['consulta com a ginecologista dia 12 de janeiro'], de: ['frauenarzttermin am 12. januar um 14 uhr'], it: ['visita dalla ginecologa il 12 gennaio alle 14'] };
for (const l of ['fr', 'en', 'es', 'pt', 'de', 'it']) {
  await go(l);
  for (const q of PLANS[l]) { const h = raw(q); ok(h.includes('data-a="say-plan"') && !h.includes('data-a="say-save"'), `${l}, rendez-vous : ${q}`); }
  const cry = CRY.find((x) => x[0] === l)[1]; ok(raw(cry).includes('tel:'), `${l}, l'écoute reste : ${cry}`);
}
await go('fr');
ok(raw("rdv échographie le 20 juillet, je saigne beaucoup").includes('tel:15"'), 'fr : un rendez-vous et un saignement, les secours restent');
ok(!raw('rdv gynéco le 3 août, boule au sein').includes('say-plan'), 'fr : une boule au sein garde sa réponse');
ok(!raw('j\'ai rdv demain pour une IVG').includes('say-plan') , 'fr : une IVG garde son aide');
await go('en'); ok(raw('what happens at a gyno appointment').includes(t('Garder en note du jour')) || !raw('what happens at a gyno appointment').includes('say-plan'), 'en : une question sur la visite reste une question');
ok(raw('is a 9 day period normal').includes('7 days'), 'en : règles de 9 jours, la réponse');
log(bad ? `${bad} problème(s) sur ${n}` : `Phrases de tous les jours OK (${n} contrôles)`); process.exit(bad ? 1 : 0);

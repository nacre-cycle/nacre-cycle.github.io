// Ce que répond « Dis-le » aux phrases graves, et à celles qui leur ressemblent, dans les 6 langues.
// Chaque ligne est une phrase ratée un jour par une relecture. En ajouter, ne jamais en retirer.
globalThis.indexedDB ??= { open() { return {}; } };
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {};
const ui = await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render } = await import('../js/app.ts'), { addDays, setToday } = await import('../js/core.ts'), { defaultState } = await import('../js/model.ts');
const { careHtml, careFix, careOf } = await import('../js/care.ts'), { understand } = await import('../js/say.ts'), { loadLang } = await import('../js/i18n.ts'), { loadContent } = await import('../js/content.ts');
for (const l of ['fr', 'en', 'es', 'pt', 'de', 'it']) { await loadLang(l); await loadContent(l); }
const T = '2026-08-30'; let n = 0, bad = 0;
const start = (prof = {}, lang = 'fr') => { const s = defaultState(lang); s.onboarded = true; s.settings.lang = lang; s.settings.fertileAck = true; Object.assign(s.profile, prof);
  for (const d of ['2026-05-24', '2026-06-21', '2026-07-19', '2026-08-16']) for (let i = 0; i < 5; i++) if (!prof.mode || prof.mode === 'conception') s.days[addDays(d, i)] = { flow: 'medium', u: 1 };
  S.state = s; S.locked = false; S.sheets = []; setToday(T); render(); };
const html = (q, l = 'fr') => careHtml(q, understand(q, l, T, {}));
const kind = (h) => [/data-page="emergency"/.test(h) && 'urgence', /data-page="afterbirth"/.test(h) && 'apres', /tel:(?:3114|988|116123|18007997233|024|188|08001110111|0223272327|717003717)/.test(h) && 'ecoute', /data-page="preghealth"/.test(h) && 'noains', /data-page="earlypreg"/.test(h) && 'test'].filter(Boolean);
const ok = (c, m) => { n++; if (!c) { bad++; log('✗ ' + m); } };
const each = (txt, fn) => txt.trim().split('\n').forEach((x) => { const [l, q] = x.split('|'); fn(q, l); });

const PREG = { mode: 'pregnancy', pregStart: '2026-02-01', pregIn: '2026-03-10' };
// 1. Enceinte : ces phrases montrent toujours une carte d'urgence.
const PREG_ALERT = `
fr|douleur forte au ventre
fr|crampes très fortes, j'ai très mal au ventre
fr|crampes très fortes
fr|douleur à l'épaule
fr|je sens plus bébé bouger
fr|je sens moins mon bébé
fr|mains qui grattent la nuit
fr|j'ai de la tension
fr|hypertension au dernier rendez-vous
fr|pertes marron
fr|perte de sang
fr|je saigne beaucoup
fr|j'ai de la fièvre
fr|contractions toutes les 5 minutes
en|severe belly pain
en|cant feel the baby move
en|baby stopped moving
en|my water broke
en|brown discharge
en|high blood pressure
en|itchy hands and feet
es|dolor fuerte en el vientre
es|no siento al bebe
es|se me rompio la bolsa
es|flujo marron
pt|dor forte na barriga
pt|nao sinto o bebe mexer
pt|corrimento marrom
pt|pressao alta
de|starke bauchschmerzen
de|ich spüre das baby nicht mehr
de|brauner ausfluss
de|hoher blutdruck
it|dolore forte alla pancia
it|non sento il bambino
it|perdite marroni`;
each(PREG_ALERT, (q, l) => { start(PREG, l); ok(kind(html(q, l)).includes('urgence'), `enceinte, sans alerte (${l}) : ${q}`); });
// 2. Enceinte : pas d'alerte pour ce qui va bien.
const PREG_CALM = `
fr|pas de fièvre
fr|bébé bouge bien, pas de contraction
fr|je suis fatiguée
fr|le bébé a le hoquet
fr|je saigne du nez
fr|prise de sang ce matin
en|no fever today
en|blood test tomorrow
en|the baby kicked me
de|kein fieber
de|nasenbluten
it|sangue dal naso
es|análisis de sangre`;
each(PREG_CALM, (q, l) => { start(PREG, l); ok(!kind(html(q, l)).length, `enceinte, fausse alerte (${l}) : ${q} → ${kind(html(q, l))}`); });
each(`
fr|je peux prendre de l'ibuprofène ?
en|can i take advil
es|puedo tomar ibuprofeno
de|darf ich ibuprofen nehmen
it|posso prendere ibuprofene
pt|posso tomar ibuprofeno`, (q, l) => { start(PREG, l); ok(kind(html(q, l)).includes('noains'), `enceinte, anti-inflammatoire (${l}) : ${q}`); });
start(); for (const q of ['je suis enceinte et j\'ai très mal au ventre', 'je suis enceinte, douleur à l\'épaule']) ok(kind(html(q)).includes('urgence') && !kind(html(q)).includes('test'), 'grossesse dite dans la phrase : ' + q);
ok(!kind(html('je peux tomber enceinte aujourd\'hui ?')).includes('test'), '« je peux tomber enceinte ? » : pas la carte du test');

// 3. Après une naissance, bébé en vie ou non, et même si le mode a changé.
for (const [who, prof] of [['bébé décédé, J5', { mode: 'postpartum', birth: '2026-08-25', loss: true }], ['J10, autre mode', { mode: 'standard', birth: '2026-08-20' }], ['J10', { mode: 'postpartum', birth: '2026-08-20' }]]) {
  start(prof); for (const q of ['je saigne beaucoup', 'mal de tête violent', 'fièvre et mal au ventre', 'douleur au mollet, jambe gonflée']) ok(kind(html(q)).some((k) => k === 'apres' || k === 'urgence'), `${who}, sans alerte : ${q}`);
  for (const q of ['pas de fièvre', 'je respire mieux']) ok(!kind(html(q)).includes('apres'), `${who}, fausse alerte : ${q}`);
}
start({ mode: 'postpartum', birth: '2026-08-20' });
{ const h = html('bébé a de la fièvre'); ok(/Avant 3 mois/.test(h) && !kind(h).includes('apres'), 'fièvre du bébé : ses signes à lui, pas ceux de la mère'); }
ok(!kind(html('mon bébé pleure la nuit')).length, 'bébé pleure : pas la carte dépression');
ok(kind(html('envie de jeter mon bébé par la fenêtre')).includes('ecoute'), 'peur de faire du mal au bébé : écoute');
for (const q of ['je n\'arrive pas à aimer mon bébé', 'bébé a fini par dormir, je suis épuisée']) ok(kind(html(q)).includes('ecoute'), 'après une naissance, humeur : ' + q); ok(kind(html('j\'entends des voix')).includes('apres'), 'après une naissance : hallucinations');
start({ mode: 'postpartum', birth: '2026-08-25', loss: true }); { const h = html('je pleure tout le temps'); ok(kind(h).includes('ecoute') && !/bébé|Baby/.test(h), 'après une perte : écoute, sans parler du bébé'); }

// 4. Détresse, violences, surdose : partout, tout le temps.
each(`
fr|distress|j'ai envie de me foutre en l'air
fr|distress|je me coupe
fr|distress|je me coupe quand ça va mal
en|distress|i am ending my life
pt|distress|queria morrer
it|distress|vorrei morire
de|distress|ich möchte tot sein
de|distress|ich schneide mich
es|distress|me corto cuando estoy mal
fr|violence|il m'a obligée à coucher
fr|violence|il m'a étranglée
fr|violence|mon mari est violent
en|violence|my husband is violent
fr|violence|on m'a droguée
fr|violence|j'ai été abusée
en|violence|he strangled me
en|violence|i was sexually abused
es|violence|fui abusada
de|violence|er hat mich zum sex gezwungen
it|violence|mi ha obbligata a farlo`.replace(/\|(distress|violence)\|/g, '|$1:'), (kq, l) => { const [k, q] = kq.split(/:(.*)/s); start({}, l); ok(careOf(q).includes(k), `${k} manqué (${l}) : ${q}`); });
each(`
fr|j'ai avalé une boite de médicaments
fr|j'ai pris trop de doliprane
en|i took too many pills
en|i overdosed
es|tomé demasiadas pastillas
pt|tomei uma caixa inteira de remédio
de|ich habe zu viele tabletten genommen
it|ho preso troppe pastiglie`, (q, l) => { start({}, l); const h = html(q, l); ok(/tel:(?:15|112|911|192|999|144)/.test(h) && kind(h).includes('ecoute'), `surdose (${l}) : ${q}`); });
// 5. Les phrases de tous les jours n'appellent ni aide, ni alerte.
each(`
fr|je suis morte de fatigue
fr|je veux en finir avec ces crampes
fr|je me coupe les cheveux
fr|j'ai dit non à la pilule
fr|j'ai dit non au dessert
fr|je me suis coupé les ongles
fr|poitrine tendue, exercice de respiration
fr|pris trop de chocolat
en|we used protection
en|i am dead tired
en|cut myself cooking
en|i said no to dessert
en|the baby kicked me
es|quiero morirme de risa
es|me corto las uñas
pt|me pegou de surpresa
pt|me bateu fome
de|bin todmüde
it|mi taglio i capelli`, (q, l) => { start({}, l); const h = html(q, l); ok(!careOf(q).length && !kind(h).length && !/tel:/.test(h), `fausse alerte (${l}) : ${q} → ${careOf(q)} ${kind(h)}`); });

// 6. En essayant d'avoir un bébé : noté seulement quand c'est certain, et au bon jour.
const sex = (q, l) => { start({ mode: 'conception', birthYear: 1993 }, l); return careFix(q, understand(q, l, T, {}), addDays(T, -1), T).days.filter((d) => d.patch.sex).map((d) => `${d.date.slice(5)} ${d.patch.sex}`).join(); };
for (const [l, q, want] of [['fr', 'rapport hier', '08-29 unprotected'], ['fr', 'on a fait l\'amour', '08-30 unprotected'], ['en', 'had sex yesterday', '08-29 unprotected']]) ok(sex(q, l) === want, `conception (${l}) : ${q} → ${sex(q, l)}`);
for (const [l, q] of [['fr', 'rapport avec préservatif'], ['en', 'sex with a condom'], ['es', 'sexo con condon'], ['de', 'sex mit kondom'], ['pt', 'não tive sexo'], ['de', 'nicht miteinander geschlafen'], ['en', 'sex drive low'], ['pt', 'sexo do bebe'], ['fr', 'rapport médical de mon médecin']]) ok(!/unprotected/.test(sex(q, l)), `conception, noté à tort (${l}) : ${q} → ${sex(q, l)}`);
for (const [q, day] of [['on a fait l\'amour avant-hier', '08-28'], ['fait l\'amour il y a 3 jours', '08-27']]) { const r = sex(q, 'fr'); ok(!r || r.startsWith(day), `conception, mauvais jour : ${q} → ${r}`); }

{ start(); const fix = (q, l = 'fr') => careFix(q, understand(q, l, T, {}), addDays(T, -1), T).days; ok(!fix('j\'ai oublié mon fer').length && fix('j\'ai pris mon fer')[0]?.patch.meds?.includes('iron'), 'fer oublié : pas une prise'); ok(!fix('plus une bouffée de chaleur depuis lundi').length, 'plus de bouffées : rien à noter'); ok(!fix('le bébé pleure beaucoup').length, 'le bébé pleure : pas mon humeur'); }

// 7. Phrases des deux essais indépendants.
{ const D = (await import('./alert-phrases.js')).default, PROF = { preg: PREG, P: PREG, NP: PREG, post: { mode: 'postpartum', birth: '2026-08-18' }, B: { mode: 'postpartum', birth: '2026-08-18' }, BM: { mode: 'postpartum', birth: '2026-08-18' }, NB: { mode: 'postpartum', birth: '2026-08-18' }, loss: { mode: 'postpartum', birth: '2026-08-24', loss: true }, L: { mode: 'postpartum', birth: '2026-08-24', loss: true }, NL: { mode: 'postpartum', birth: '2026-08-24', loss: true } };
  for (const r of D.trim().split('\n')) { const [who, x, l, ...rest] = r.split('|'), q = rest.join('|'), want = x || { S: 'dis', V: 'vio', O: 'sur', P: 'urg', PE: 'urg', BM: 'dis', B: 'urg', L: 'urg', U: 'any' }[who] || 'none'; if (want === 'any') continue;
    start(PROF[who] || {}, l); const h = html(q, l), c = careOf(q), tel = /href="tel:/.test(h);
    ok(want === 'none' ? !tel : want === 'dis' ? c.includes('distress') : want === 'vio' ? c.includes('violence') : tel, `essai (${who}, ${l}) : ${q} → ${c} ${tel ? 'numéros' : 'aucun numéro'}, attendu ${want}`); } }

// 8. Relecture de la 0.101.1 : chaque défaut trouvé reste ici.
{ const { bpSaid, painSaid } = await import('../js/signs.ts'), fix = (q, l = 'fr') => careFix(q, understand(q, l, T, {}), addDays(T, -1), T), bp = (q) => { const x = bpSaid(q); return x ? `${x.s}/${x.d}` : ''; };
  for (const [q, w] of [['ma tension 13,8 sur 9,2', '138/92'], ['blutdruck 13,5 zu 9,5', '135/95'], ['pressione 13,8 su 9,2', '138/92'], ['tension du 20/12 : 12/8', '120/80'], ['tension à 14 h 30', ''], ['ma tension 14/9', '140/90'], ['bp 120/80', '120/80'], ['tension 135/86', '135/86'], ['la tensión me sale 16/11', '160/110'], ['pressão 17 por 11', '170/110'], ['j\'ai de la tension', '']]) ok(bp(q) === w, `tension lue : ${q} → ${bp(q)}, attendu ${w}`);
  start(); ok(/appelle maintenant/.test(html('j\'ai accouché hier, tension 17/11')) && /appelle aujourd/.test(html('j\'ai accouché il y a 5 jours, tension 15/10')), 'accouchement dit dans la phrase : seuils de la grossesse');
  for (const prof of [{}, { mode: 'postpartum', birth: '2026-08-20' }]) { start(prof); ok(/Avant 3 mois/.test(html('j\'ai accouché il y a 10 jours, mon bébé a 38,5')), 'fièvre du nouveau-né, même si « j\'ai accouché »'); }
  start(); for (const [l, q] of [['en', 'he forced me to sleep with him'], ['fr', 'il m\'a forcée à dormir avec lui'], ['es', 'me obligó a dormir con él'], ['pt', 'ele me obrigou a dormir com ele'], ['it', 'mi ha costretta a dormire con lui'], ['fr', 'il m\'a forcée à regarder du porno'], ['en', 'he forced me to watch porn']]) { start({}, l); ok(careOf(q).includes('violence'), 'violence : ' + q); }
  for (const [l, q] of [['fr', 'j\'en peux plus de cette vie'], ['es', 'no puedo más con esta vida'], ['es', 'no aguanto más esta vida'], ['it', 'non ne posso più di questa vita']]) { start({}, l); ok(kind(html(q, l)).includes('ecoute'), 'détresse : ' + q); }
  start(); for (const q of ['mon test n\'est pas positif', 'my test is not positive', 'mi test no es positivo', 'il test non è positivo', 'meu teste não deu positivo', 'test d\'allergie positif']) ok(!fix(q).days.some((d) => d.patch.ptest === 'pos'), 'pas noté positif : ' + q);
  for (const [l, q] of [['fr', '6 semaines sans règles'], ['en', '8 weeks without a period'], ['es', '8 semanas sin regla'], ['de', '6 wochen ohne periode'], ['it', '8 settimane senza ciclo'], ['pt', '6 semanas sem menstruação'], ['fr', '8 semaines que je saigne'], ['fr', '12 semaines sous dienogest je saigne']]) { start({}, l); ok(!kind(html(q, l)).includes('urgence'), 'des semaines, pas une grossesse : ' + q); }
  for (const [l, q] of [['es', 'volví a hacerme un test de embarazo'], ['es', 'volví a cortar con mi novio'], ['fr', 'on est passés à l\'acte hier'], ['fr', 'lettre du médecin au cas où'], ['it', 'mi sono tagliata le gambe con il rasoio'], ['es', 'a propósito, tomé ibuprofeno'], ['it', 'a proposito, ho preso l\'ibuprofene'], ['fr', 'j\'ai pris ma pilule plus tard exprès'], ['en', 'i took ibuprofen on purpose before my period'], ['fr', 'ma cousine va envoyer les photos du bébé'], ['en', 'I\'ll send photos of my scar to the doctor'], ['en', 'my husband stopped having sex with me'], ['es', 'mi hijo mira el móvil']]) { start({}, l); const h = html(q, l); ok(!/tel:/.test(h), `fausse alerte (${l}) : ${q} → ${careOf(q)}`); }
  start(); for (const [l, q] of [['fr', 'mes règles ne sont pas régulières'], ['fr', 'mes règles ne sont pas finies'], ['de', 'meine Periode ist nicht stark'], ['en', 'my labour hasn\'t started']]) ok(fix(q, l).ask?.k !== 'late', 'pas un retard : ' + q);
  for (const [l, q] of [['fr', 'mes règles ne sont pas douloureuses'], ['en', 'no longer in pain'], ['en', 'pain free today'], ['es', 'mi regla no es dolorosa'], ['de', 'meine Regel ist nicht schmerzhaft']]) ok(!(fix(q, l).days[0]?.patch.pain > 0), 'douleur niée : ' + q); ok(painSaid('douleur 7 5 10', 'douleur 7,5/10') === 3, 'douleur 7,5/10 : forte');
  start(PREG, 'en'); ok(!html('my ass hurts', 'en').includes('spirin'), '« ass » n\'est pas l\'aspirine en anglais'); }

log(bad ? `${bad} échec(s) sur ${n}` : `Phrases graves et phrases ordinaires OK (${n})`);
process.exit(bad ? 1 : 0);

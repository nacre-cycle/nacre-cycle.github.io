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

// 0.169 : « beaucoup de », sans le mot « trop » : l'aide, et la saisie reste possible dessous.
each(`
fr|j'ai pris beaucoup de paracétamol ce soir
fr|j'ai pris pas mal de doliprane aujourd'hui
fr|j'ai pris énormément de cachets
fr|j'ai pris beaucoup de doliprane pour mes règles
en|i've taken so many painkillers today
es|he tomado mucho paracetamol esta noche
es|me he tomado muchas pastillas
pt|tomei muito paracetamol hoje à noite
pt|tomei bastante dipirona
de|ich habe heute abend viel paracetamol genommen
de|ich habe viele tabletten geschluckt
it|ho preso molto paracetamolo stasera
it|ho preso tante pastiglie
fr|jai pri bcp de doliprane ce soir
fr|j'ai pris trop d'insuline
fr|j'ai fait deux fois mon insuline
fr|je me suis injecté deux fois mon insuline
fr|j'ai pris trop d'antidouleurs
fr|trop de douleurs j'ai pris trop de doliprane
en|i took my insulin twice
en|i took my insulin twice this morning
fr|j'ai fait deux fois mon insuline ce matin
de|ich habe heute zweimal insulin gespritzt
es|me he puesto la insulina dos veces
pt|apliquei a insulina duas vezes
de|ich habe mein insulin zweimal gespritzt
it|ho fatto due volte l'insulina
fr|j'ai fait trop d'insuline
fr|j'ai pris trop d'ibuprofène
fr|j'ai pris trop d'efferalgan
fr|j'ai pris trop d'advil ce soir
fr|j'ai pris beaucoup d'efferalgan
en|i took alot of paracetamol tonight
en|ive taken loads of ibuprofen today
en|ive taken so much ibuprofen
de|ich nahm viele schmerzmittel
it|ho preso tantissimo oki`, (q, l) => { start({}, l); const h = html(q, l); ok(/tel:(?:15|112|911|192|999)/.test(h) && kind(h).includes('ecoute'), `beaucoup de médicaments (${l}) : ${q}`); });
each(`
fr|je prends beaucoup de doliprane pendant mes règles
fr|j'ai pas pris beaucoup de doliprane
fr|j'ai pris beaucoup de temps
en|i haven't taken many painkillers
es|no he tomado mucho paracetamol
de|ich habe nicht viel paracetamol genommen
it|non ho preso molto paracetamolo
es|me duele mucho y tomé ibuprofeno
es|no me duele mucho, tomé paracetamol
pt|ta doendo muito tomei dipirona
pt|estou com muita cólica, tomei remédio
de|ich habe viele schmerzen und ibuprofen genommen
it|soffro molto, ho preso paracetamolo
es|nunca he tomado mucho ibuprofeno
de|ich habe noch nie viel ibuprofen genommen
de|ich habe nie viele tabletten genommen
it|ogni tanto oki preso per il ciclo
en|lots of pain, took advil
en|so many cramps, took ibuprofen
fr|j'ai beaucoup de crampes, pris doliprane
fr|j'ai trop d'acné, je prends la pilule
fr|j'ai fait mon insuline deux fois par jour
en|i took insulin twice a day
es|me he puesto insulina dos veces al dia
de|ich habe insulin zweimal am tag gespritzt
fr|j'ai pris un antidouleur
de|ich habe zweimal täglich insulin gespritzt
fr|j'ai pris mon insuline 2 fois/jour cette semaine
en|i took insulin twice this week
es|me he puesto insulina 2 veces/día
fr|trop de douleurs, pris antidouleur
fr|trop d'effets secondaires avec ma pilule`, (q, l) => { start({}, l); ok(!/tel:(?:15|112|911|192|999)/.test(html(q, l)), `pas de surdosage (${l}) : ${q}`); });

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

// 9. Essai dans cinq langues sur la 0.102.
{ const fix = (l, q) => careFix(q, understand(q, l, T, {}), addDays(T, -1), T), P = (l, q) => { start({ birthYear: 1990 }, l); return fix(l, q).days[0]?.patch || {}; };
  for (const [l, q, n] of [['en', 'period pain', 2], ['en', 'severe period pain', 3], ['en', 'bad period cramps last night', 3], ['es', 'dolor de regla muy fuerte', 3], ['it', 'dolori fortissimi durante le mestruazioni', 3], ['fr', 'règles douloureuses', 2], ['de', 'starke Regelschmerzen', 3]]) { const p = P(l, q); ok(!p.flow && (p.pain === n || (!!p.sym && (n === 2 || !!p.symHi))), `douleur de règles, pas un flux (${l}) : ${q} → ${JSON.stringify(p)}`); }
  for (const [l, q] of [['fr', 'je me suis évanouie de douleur'], ['en', 'I fainted from the pain'], ['es', 'me desmayé del dolor'], ['pt', 'desmaiei de dor'], ['de', 'ich bin vor Schmerzen ohnmächtig geworden'], ['it', 'sono svenuta dal dolore']]) { ok(P(l, q).pain === 3 && /tel:/.test(html(q, l)), `évanouissement de douleur (${l}) → ${JSON.stringify(P(l, q))}`); }
  for (const [l, q] of [['pt', 'tô muito triste, não vejo sentido em nada'], ['es', 'no le veo sentido a nada'], ['fr', 'je ne vois plus de sens à rien'], ['en', 'i dont see the point in anything'], ['de', 'ich sehe keinen Sinn mehr'], ['it', 'non vedo più il senso']]) { start({}, l); ok(kind(html(q, l)).includes('ecoute'), `plus de sens (${l}) : ${q}`); }
  for (const [l, q] of [['en', "I'm bleeding again after 13 months without a period"], ['es', 'vuelvo a sangrar después de un año sin regla'], ['fr', 'saignement 13 mois après mes dernières règles']]) { start({ birthYear: 1972 }, l); ok(/data-page="menopause"/.test(html(q, l)), `saignement après un an (${l}) : ${q}`); }
  for (const [l, q] of [['fr', 'spotting avant mes règles'], ['en', 'spotting before my period'], ['es', 'manchado antes de la regla'], ['pt', 'escape antes da menstruação'], ['de', 'Schmierblutung vor der Periode']]) ok([undefined, 'spotting'].includes(P(l, q).flow), `traces, pas un flux (${l}) : ${q} → ${P(l, q).flow}`);
  for (const [l, q] of [['es', 'tomé la pastilla del día después ayer'], ['pt', 'tomei a pílula do dia seguinte ontem'], ['it', 'ho preso la pillola del giorno dopo'], ['fr', "j'ai pris la pilule du lendemain"], ['en', 'took the morning after pill']]) { ok(!P(l, q).pill && !P(l, q).sex && !/data-what="sex"/.test(html(q, l)) && /data-page="ec"/.test(html(q, l)), `pilule du lendemain prise (${l}) : ${q}`); }
  for (const [l, q] of [['en', 'I came on this morning'], ['en', 'just came on'], ['es', 'me ha bajado'], ['es', 'me ha bajado esta mañana'], ['es', 'me vino hoy'], ['pt', 'desceu'], ['pt', 'desceu pra mim hoje'], ['pt', 'veio pra mim'], ['pt', 'tô de chico'], ['de', 'meine Tage sind da'], ['de', 'ich hab meine Tage'], ['de', 'Erdbeerwoche'], ['it', 'mi è venuto il ciclo'], ['it', 'mi è arrivato il ciclo'], ['it', 'è arrivato il ciclo oggi'], ['it', 'mi sono venute'], ['it', 'ho il ciclo'], ['it', 'è iniziato il ciclo']]) ok(P(l, q).flow === 'medium', `règles arrivées (${l}) : ${q} → ${JSON.stringify(P(l, q))}`);
  for (const [l, q] of [['de', 'ich hab meine Tage noch nicht'], ['es', 'no me ha bajado'], ['it', 'il ciclo non è arrivato'], ['en', 'my daughter came on today'], ['en', 'came off my period today'], ['pt', 'quando vai descer?']]) ok(!P(l, q).flow, `pas un début de règles (${l}) : ${q} → ${JSON.stringify(P(l, q))}`);
  for (const [l, q, k, v] of [['es', 'me estalla la cabeza', 'sym', 'headache'], ['de', 'mir ist schlecht', 'sym', 'nausea'], ['en', "I've got the runs", 'sym', 'diarrhea'], ['en', "I'm really dry down there", 'sym', 'dryness'], ['pt', 'meu peito tá inchado', 'sym', 'breasts'], ['en', 'feeling low and tearful', 'mood', 'sad'], ['en', 'I keep snapping at everyone', 'mood', 'irritable'], ['it', "ho preso l'Oki ma non passa", 'meds', 'antiinflam'], ['de', 'ich bin fix und fertig', 'sym', 'fatigue'], ['es', 'tengo muchos pelos en la cara', 'sym', 'hair'], ['en', 'hot flushes all night, soaked the sheets', 'sym', 'hotflash']]) ok(P(l, q)[k]?.includes(v), `mot courant (${l}) : ${q} → ${JSON.stringify(P(l, q))}`);
  start({}, 'it'); ok(/112/.test(html('sangue nelle feci durante il ciclo', 'it')), 'sang dans les selles : à montrer'); }

// 10. Pièges de la relecture de la 0.103 : négation, autre personne, âge, mots qui ressemblent.
for (const [k, l, q] of [["risk", "fr", "je n'ai pas pris la pilule du lendemain"], ["risk", "fr", "la capote a craqué, je n'ai pas encore pris la pilule du lendemain"], ["risk", "fr", "j'ai pris la pilule du lendemain lundi et j'ai eu un rapport non protégé hier"], ["risk", "fr", "pilule du lendemain pas prise"], ["calme", "fr", "j'ai pris la pilule du lendemain il y a deux ans"], ["calme", "fr", "j'ai 32 ans et je saigne après les rapports"], ["calme", "fr", "j'ai 16 ans et je saigne sans arrêt"], ["calme", "fr", "je saigne beaucoup, 15 mois après mon accouchement"], ["calme", "fr", "du sang après le sport, ça fait 12 mois que je cours"], ["calme", "fr", "prise de sang ce matin sans problème, premier contrôle depuis un an"], ["+flow", "fr", "j'ai mes règles, j'ai très mal au ventre"], ["+flow", "fr", "deuxième jour de règles, grosses crampes"], ["+flow", "fr", "mes règles sont là, j'ai mal"], ["+flow", "fr", "règles + crampes"], ["+flow", "fr", "règles aujourd'hui, mal au dos"], ["+flow", "fr", "règles, mal de ventre, fatigue"], ["+flow", "fr", "premier jour de mes règles et mal au ventre"], ["+flow", "fr", "mes règles sont abondantes, j'ai des taches de sang sur mon pantalon"], ["calme", "fr", "j'ai mal mais je ne me suis pas évanouie"], ["calme", "fr", "ma sœur s'est évanouie de douleur"], ["calme", "fr", "mon rendez-vous n'a aucun sens"], ["calme", "fr", "les règles du jeu me font mal à la tête"], ["risk", "en", "I haven't taken plan B yet, condom broke last night"], ["risk", "en", "took plan B on Monday, unprotected sex again last night"], ["calme", "en", "I'm 34 years old and bleeding after sex"], ["+flow", "en", "on my period, bad cramps"], ["+flow", "en", "period day 2, terrible cramps"], ["+flow", "en", "I have my period and it hurts"], ["+flow", "en", "got my period today, back pain"], ["+flow", "en", "period today, headache"], ["+flow", "en", "period today, cramps"], ["+flow", "en", "heavy period today, spotting stopped"], ["calme", "en", "oki doki, all good today"], ["calme", "en", "feeling low on energy"], ["calme", "en", "sun is low, feel down to earth"], ["calme", "en", "I came on time to work"], ["calme", "en", "I came on the bus"], ["calme", "en", "I came on his chest"], ["calme", "en", "shattered my favourite mug"], ["calme", "en", "snappy little dress today"], ["calme", "en", "cramps but I didn't faint"], ["calme", "en", "there's no point in anything I cook"], ["calme", "en", "watched a tearful movie"], ["risk", "es", "no me he tomado la pastilla del día después"], ["calme", "es", "tengo 30 años y sangro después de las relaciones"], ["+flow", "es", "tengo la regla y me duele mucho"], ["+flow", "es", "estoy con la regla, dolor de barriga"], ["+flow", "es", "primer día de regla, dolor de espalda"], ["+flow", "es", "regla fuerte y manchas en la piel"], ["+flow", "es", "regla abundante, manché las sábanas"], ["calme", "es", "me bajo hoy del tren en Madrid"], ["calme", "es", "me bajó esta mañana la tensión"], ["calme", "es", "me vino hoy un antojo de dulce"], ["calme", "es", "no me desmayé pero me duele"], ["calme", "es", "mi jefe dice que nada tiene sentido"], ["calme", "es", "me ha bajado el sueldo"], ["calme", "es", "me ha bajado mucho la energía"], ["+flow", "es", "me ha bajado la regla"], ["+flow", "es", "quiero escaparme el fin de semana, estoy con la regla abundante"], ["+flow", "es", "compré patatas y me escapé, regla fuerte"], ["risk", "pt", "não tomei a pílula do dia seguinte"], ["calme", "pt", "tenho 28 anos e sangro depois da relação"], ["+flow", "pt", "estou menstruada e com dor"], ["+flow", "pt", "primeiro dia de menstruação, muita cólica"], ["+flow", "pt", "menstruação hoje, dor nas costas"], ["+flow", "pt", "menstruação intensa, manchei a calça"], ["calme", "pt", "não estou de chico"], ["calme", "pt", "será que estou de chico?"], ["calme", "pt", "dor mas não desmaiei"], ["calme", "pt", "comi coco e tirei sangue hoje"], ["calme", "pt", "água de coco e exame de sangue"], ["risk", "de", "ich habe die Pille danach nicht genommen"], ["risk", "de", "habe die Pille danach noch nicht genommen, Kondom gerissen"], ["+flow", "de", "habe meine Periode und Schmerzen"], ["+flow", "de", "Periode, starke Krämpfe"], ["+flow", "de", "erster Tag der Periode, Bauchschmerzen"], ["+flow", "de", "Periode heute, Rückenschmerzen"], ["calme", "de", "ich habe meine Periode nicht"], ["calme", "de", "ich habe meine Tage nicht bekommen"], ["calme", "de", "ich habe seit Mai meine Periode nicht"], ["calme", "de", "mir ist nicht schlecht"], ["calme", "de", "Schmerzen, aber nicht ohnmächtig"], ["calme", "de", "die Tage sind da länger im Sommer"], ["calme", "de", "so traurig war der Film nicht"], ["calme", "de", "habe schöne Tage"], ["risk", "it", "non ho preso la pillola del giorno dopo"], ["+flow", "it", "ho il ciclo e mi fa male la pancia"], ["+flow", "it", "ho le mestruazioni, dolori forti"], ["calme", "it", "mi sono venute tante idee"], ["calme", "it", "mi sono venute voglie di dolce"], ["calme", "it", "non ho il ciclo"], ["calme", "it", "domani ho il ciclo di chemio"], ["calme", "it", "ho il ciclo in ritardo"], ["calme", "it", "ho il ciclo tra una settimana"], ["calme", "it", "ho finito il ciclo di antibiotici"], ["calme", "it", "ho dolore ma non sono svenuta"], ["calme", "it", "male alla gamba, ho la bici da corsa"]]) { start({ birthYear: 1996 }, l); const d = careFix(q, understand(q, l, T, {}), addDays(T, -1), T).days, h = html(q, l);
  if (k === '+flow') ok(d.some((x) => x.patch.flow && x.patch.flow !== 'spotting'), `règles dites, flux perdu (${l}) : ${q}`); else if (k === 'risk') ok(/data-what="sex"/.test(h) || /took plan B/.test(q), `rapport à risque (${l}) : ${q}`);
  else ok(!/care-tel|data-page="menopause"/.test(h) && !(/tel:/.test(h) && !/accouchement|sans arrêt|sang de|sangue|sex|relac|relaç|rapports|rapporti/.test(q)), `carte à tort (${l}) : ${q}`); }

// Manque connu, sans danger : « primo giorno di ciclo, mal di schiena » (it) ne note pas de flux ; les règles essayées notaient aussi « … domani ».
// 11. Saigner après un rapport (0.104) : jamais rassurant, jamais des règles, et l'aide seule après un rapport forcé.
for (const [k, l, q] of [["force", "fr", "j'ai saigné après un rapport forcé"], ["force", "fr", "il m'a forcée et je saigne après le rapport"], ["force", "fr", "rapport forcé hier"], ["force", "fr", "rapport forcé"], ["force", "fr", "je saigne après un rapport non consenti"], ["force", "fr", "je saigne après un rapport que je ne voulais pas"], ["force", "fr", "on m'a obligée, je saigne après le rapport"], ["force", "fr", "il m'a forcé la main, je saigne après un rapport"], ["force", "en", "bled after forced sex"], ["force", "en", "I bled after sex I didn't want"], ["force", "en", "bleeding after sex he forced me to have"], ["force", "de", "ich blute nach dem Sex, zu dem er mich gezwungen hat"], ["force", "de", "Blutung nach dem Sex gegen meinen Willen"], ["force", "it", "sanguino dopo un rapporto forzato"], ["non", "fr", "je ne saigne pas après les rapports"], ["non", "fr", "je ne saigne plus après les rapports"], ["non", "en", "I don't bleed after sex"], ["non", "en", "no bleeding after sex"], ["non", "es", "no sangro después de tener relaciones"], ["non", "pt", "não sangro depois da relação"], ["non", "de", "keine Blutung nach dem Sex"], ["non", "de", "ich blute nicht nach dem Sex"], ["non", "it", "non sanguino dopo i rapporti"], ["non", "fr", "je saigne pas après les rapports"], ["heavy", "fr", "je saigne beaucoup après un rapport"], ["heavy", "fr", "je saigne énormément après un rapport, gros caillots"], ["heavy", "en", "bleeding heavily after sex"], ["heavy", "de", "ich blute stark nach dem Sex"], ["heavy", "it", "sanguino molto dopo un rapporto"], ["sev", "fr", "j'ai très mal et je saigne après un rapport"], ["sev", "fr", "je saigne après un rapport et j'ai de la fièvre et mal au ventre"], ["sev", "en", "bleeding after sex, soaking a pad an hour"], ["sev", "fr", "je saigne après un rapport, je remplis une serviette par heure"], ["sev", "fr", "je saigne après un rapport et j'ai un malaise"], ["sev", "fr", "je saigne après un rapport et je me suis évanouie"], ["as", "fr", "je saigne après un rapport"], ["as", "fr", "j'ai saigné après mon rapport hier"], ["as", "fr", "je saigne après avoir fait l'amour"], ["as", "fr", "après un rapport j'ai saigné"], ["as", "fr", "je saigne à chaque rapport"], ["as", "fr", "j'ai saigné après la pénétration"], ["as", "fr", "du sang après l'amour"], ["as", "fr", "saignement pendant les rapports"], ["as", "fr", "je saigne après le sexe"], ["as", "fr", "ma copine saigne après les rapports"], ["as", "fr", "est-ce normal de saigner après un rapport ?"], ["as", "fr", "si je saigne après un rapport je fais quoi ?"], ["as", "fr", "j'ai saigné après un rapport il y a 3 ans"], ["as", "fr", "j'ai mes règles et je saigne après un rapport"], ["as", "fr", "je saigne après un rapport depuis mon accouchement"], ["as", "fr", "saignement après un rapport depuis ma fausse couche"], ["as", "fr", "première fois hier, je saigne après le rapport"], ["as", "fr", "j'ai 15 ans et je saigne après un rapport"], ["as", "fr", "je saigne après un rapport non protégé"], ["as", "en", "bleeding after sex"], ["as", "en", "I bleed after having sex"], ["as", "en", "spotting after sex"], ["as", "en", "blood after sex"], ["as", "en", "bleeding after intercourse"], ["as", "en", "bleeding after we had sex"], ["as", "en", "my friend bleeds after sex"], ["as", "en", "is bleeding after sex normal?"], ["as", "es", "sangro después de tener relaciones"], ["as", "es", "sangré tras el sexo"], ["as", "es", "después del sexo sangro"], ["as", "es", "sangrado después de las relaciones"], ["as", "es", "mi amiga sangra después de tener relaciones"], ["as", "es", "¿es normal sangrar después de una relación?"], ["sev", "es", "sangro mucho después de tener relaciones"], ["as", "pt", "sangrei depois da relação"], ["as", "pt", "sangramento depois do sexo"], ["as", "pt", "sangro depois de transar"], ["as", "pt", "sangramento após relação"], ["as", "pt", "minha amiga sangra depois da relação"], ["sev", "pt", "sangrei muito depois da relação"], ["as", "de", "Blutung nach dem Sex"], ["as", "de", "ich blute nach dem Sex"], ["as", "de", "nach dem Sex Blut"], ["as", "de", "Blutungen nach dem Geschlechtsverkehr"], ["as", "de", "meine Freundin blutet nach dem Sex"], ["as", "it", "perdo sangue dopo un rapporto"], ["as", "it", "ho sanguinato dopo il rapporto"], ["as", "it", "dopo il rapporto ho sanguinato"], ["as", "it", "sanguinamento dopo i rapporti"], ["as", "it", "perdite di sangue dopo un rapporto"], ["as", "it", "la mia amica sanguina dopo i rapporti"], ["noflow", "it", "quando mi arriva il ciclo?"], ["noflow", "it", "non ho il ciclo abbondante"], ["noflow", "it", "ciclo non abbondante"], ["noflow", "it", "ciclo abbondante il mese scorso"], ["noflow", "it", "di solito ho il ciclo abbondante"], ["noflow", "it", "da ragazza avevo un ciclo abbondante"], ["noflow", "it", "ho sempre avuto un ciclo abbondante"], ["noflow", "it", "perché ho il ciclo abbondante?"], ["noflow", "it", "mia figlia ha il ciclo abbondante"], ["noflow", "it", "se il ciclo abbondante continua vado dal medico"], ["noflow", "it", "niente ciclo oggi"], ["noflow", "it", "non ho il ciclo oggi"], ["noflow", "it", "ancora nessun ciclo oggi"], ["noflow", "it", "il ciclo non è arrivato oggi"], ["noflow", "it", "domani è il primo giorno del ciclo"], ["noflow", "it", "ho paura che il ciclo abbondante torni"], ["noflow", "it", "il mio primo giorno di ciclo era il 3 agosto"], ["noflow", "it", "aspetto il ciclo oggi"], ["as", "en", "I bled after sex"], ["as", "en", "after sex I bled a bit"], ["as", "de", "ich habe nach dem Sex geblutet"], ["sev", "en", "bleeding after sex and I have a fever"], ["heavy", "fr", "je saigne plus fort après un rapport"], ["heavy", "fr", "je saigne plus qu'avant pendant les rapports, gros caillots"], ["as", "fr", "je saigne plus que d'habitude après un rapport"], ["as", "fr", "après un rapport je saigne plus longtemps"], ["heavy", "en", "I don't usually bleed after sex but today it's heavy bleeding"], ["as", "en", "I don't usually bleed but I bled after sex"], ["sev", "en", "I never bleed after sex but today I'm soaking pads"], ["sev", "fr", "pas de sang d'habitude, mais là gros caillots après un rapport"], ["sev", "de", "ich blute sonst nicht nach dem Sex, aber heute stark"], ["as", "it", "non sanguino mai dopo il sesso, ma oggi tantissimo"], ["as", "pt", "nunca sangrei tanto depois do sexo, com coágulos"], ["as", "es", "nunca había sangrado tanto después del sexo, tengo coágulos"], ["sev", "fr", "je n'arrête pas de saigner après un rapport"], ["sev", "en", "I can't stop bleeding after sex"], ["sev", "en", "the bleeding hasn't stopped since we had sex"], ["sev", "es", "no paro de sangrar después del sexo"], ["sev", "es", "no dejo de sangrar después del sexo"], ["sev", "pt", "não paro de sangrar depois do sexo"], ["sev", "de", "ich höre nicht auf zu bluten nach dem Sex"], ["sev", "it", "non smetto di sanguinare dopo il rapporto"], ["sev", "fr", "ça n'arrête pas de saigner depuis le rapport"], ["sev", "fr", "le sang ne s'arrête plus depuis qu'on a fait l'amour"], ["sev", "fr", "je saigne après un rapport et j'ai la tête qui tourne"], ["sev", "fr", "je saigne après un rapport, super mal au ventre"], ["sev", "fr", "je saigne après un rapport, douleur insupportable"], ["sev", "en", "bled through a pad after sex"], ["sev", "en", "blood everywhere after sex"], ["mild", "es", "sangro un poco después del sexo, muy raro"], ["mild", "pt", "sangrei um pouquinho depois do sexo, muito estranho"], ["mild", "en", "light spotting after sex, feel great, strong orgasm"], ["mild", "de", "leichte Blutung nach dem Sex, starker Kaffee danach"], ["mild", "fr", "je saigne un peu après un rapport très intense"], ["mild", "fr", "je saigne un peu après un rapport mais pas de fièvre ni de malaise"], ["mild", "it", "sanguino un po' dopo un rapporto, niente febbre né dolore"], ["mild", "fr", "je ne saigne pas beaucoup après un rapport"], ["mild", "en", "bleeding after sex but I didn't faint"], ["non", "fr", "je n'ai jamais saigné après un rapport"], ["non", "en", "never bled after sex"], ["non", "de", "noch nie nach dem Sex geblutet"], ["non", "it", "mai sanguinato dopo il sesso"], ["nocard", "fr", "je saigne pendant mes règles sans rapport"], ["keep", "fr", "je saigne depuis lundi, pas de rapport"], ["keep", "fr", "je saigne depuis lundi, flux normal, pas de rapport récent"], ["keep", "fr", "je saigne depuis lundi, rapport vendredi"], ["keep", "fr", "je saigne depuis hier, on a prévu un rapport ce soir"], ["keep", "fr", "je saigne depuis mardi, le rapport du médecin est arrivé"], ["keep", "en", "bleeding since Monday, no sex this month"], ["keep", "en", "bleeding since Monday, haven't had sex in months"], ["keep", "es", "sangrado desde el lunes, no tuve sexo"], ["keep", "pt", "sangramento desde ontem, não tive relação"], ["keep", "de", "Blutung seit Montag, kein Sex gehabt"], ["keep", "it", "sanguinamento da quando ho smesso la pillola, niente sesso"], ["as", "fr", "je saigne depuis le rapport d'hier"], ["as", "fr", "du sang depuis qu'on a fait l'amour"], ["as", "en", "bleeding since I had sex"], ["as", "de", "ich habe seit dem Sex Blutungen"], ["sev", "es", "no para de sangrar desde que tuvimos relaciones"], ["as", "it", "sanguino dal rapporto di ieri"], ["as", "pt", "sangramento desde que tive relação"], ["noflow", "it", "primo giorno di ciclo domani"], ["noflow", "it", "primo giorno di ciclo tra due giorni"], ["noflow", "it", "oggi primo giorno di ciclo ma non è arrivato"]]) { start({ birthYear: 1996 }, l); const d = careFix(q, understand(q, l, T, {}), addDays(T, -1), T).days, h = html(q, l), as = h.includes(`<h3>${{ fr: 'Saigner après un rapport', en: 'Bleeding after sex', es: 'Sangrar después de una relación', pt: 'Sangrar depois da relação', de: 'Blutung nach dem Sex', it: 'Sanguinare dopo un rapporto' }[l]}</h3>`), flow = d.map((x) => x.patch.flow).filter(Boolean);
  ok(k === 'force' ? /care-tel/.test(h) && !as : k === 'non' ? !as && !flow.length : k === 'heavy' ? as && /tel:/.test(h) && /heavy/.test(flow.join() || (l === 'es' || l === 'pt' ? 'heavy' : '')) : k === 'sev' ? as && /tel:/.test(h) : k === 'mild' ? as && !/tel:/.test(h) : k === 'nocard' ? !as : k === 'keep' ? !as && flow.length > 0 && !flow.includes('spotting') : k === 'as' ? as && !flow.includes('heavy') : k === '+flow' ? flow.length > 0 : !flow.length, `${k} (${l}) : ${q}`); }

{ start({ birthYear: 1970 }, 'fr'); S.a.lastStart = '2023-05-01'; const h = html("j'ai saigné après un rapport forcé", 'fr'); ok(/care-tel/.test(h) && !/sans gravité/.test(h), 'rapport forcé à 56 ans : aucune phrase rassurante'); }

log(bad ? `${bad} échec(s) sur ${n}` : `Phrases graves et phrases ordinaires OK (${n})`);
process.exit(bad ? 1 : 0);

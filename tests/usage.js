// Phrases d'un essai d'usage (0.113) : crises de douleur, soulagement, rappels, score de flux, projet bébé, après une naissance.
const log = console.log, exit = process.exit; process.exit = () => {}; console.log = () => {};
await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render } = await import('../js/app.ts'), { defaultState } = await import('../js/model.ts'), { addDays, today } = await import('../js/core.ts'), { loadLang } = await import('../js/i18n.ts'), { loadContent } = await import('../js/content.ts');
const { setWeights } = await import('../js/hear.ts'), W = (await import('../js/hearw.ts')).default; setWeights(W.w, W.k, W.b);
const T = today(), ENDO = { p: { contra: 'pill', regimen: 'cont' }, set: { health: ['endo'] } }, TTC = { p: { mode: 'conception' } }, BORN = { p: { mode: 'postpartum', birth: addDays(T, -35), breastfeeding: true } };
let bad = 0, n = 0, lang = '';
const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
const say = async (l, q, who = {}) => {
  if (l !== lang) { await loadLang(l); await loadContent(l); }
  const s = defaultState(l); s.onboarded = true; s.settings.lang = l; s.profile.birthYear = Number(T.slice(0, 4)) - 28; Object.assign(s.profile, who.p || {}); Object.assign(s.settings, who.set || {});
  if (!who.p || who.pb) for (const k of [-20, -48]) for (let i = 0; i < 8; i++) s.days[addDays(T, k + i)] = { flow: i < 3 ? 'heavy' : 'medium', u: 1, ...(who.pb ? { pbac: { ph: 2 } } : {}) };
  S.state = s; S.locked = false; S.sheets = [{ type: 'say', q, started: true }]; render();
  if (l !== lang) { await new Promise((r) => setTimeout(r, 90)); render(); lang = l; }
  const h = document.getElementById('app').innerHTML, x = h.slice(h.indexOf('id="say-out"')), v = [...x.matchAll(/data-a="say-off" data-v="([^"]*)"/g)].map((m) => m[1].replace(/^[^|]*\|/, '')).join(' ');
  return { h: x, v, tel: /href="(?:tel|sms):/.test(x) };
};
const note = async (l, q, want, who) => { const r = await say(l, q, who); for (const w of want) ok(r.v.includes(w), `${l} « ${q} » propose ${w} (proposé : ${r.v || 'rien'})`); return r; };
await note('fr', 'crise de douleur aujourd\'hui, au lit', ['pain|3', 'painImpact|3']);
await note('fr', 'grosse crise d\'endo aujourd\'hui, au lit toute la journée, j\'ai pris du tramadol', ['pain|3', 'painImpact|3', 'meds|painkiller'], ENDO);
await note('fr', 'crise hier soir, douleur dans le bas du ventre et le dos, ibuprofène n\'a rien fait', ['pain|3', 'painRelief|1', 'painAreas|belly', 'painAreas|back', 'meds|antiinflam']);
await note('fr', 'crise ce matin', ['pain|3'], ENDO);
for (const q of ['crise d\'angoisse hier', 'crise de larmes hier', 'crise de migraine hier']) ok(!/pain\|/.test((await say('fr', q, ENDO)).v), `« ${q} » n'est pas une douleur d'endométriose`);
ok(!/painImpact/.test((await say('fr', 'au lit à 22h, bien dormi')).v), 'se coucher n\'est pas une journée au lit');
for (const [l, q] of [['en', 'endo flare today, in bed, ibuprofen didn\'t help'], ['es', 'brote de endo hoy, en la cama, el ibuprofeno no me hizo nada'], ['pt', 'crise de endo hoje, de cama, dipirona não adiantou'], ['de', 'heute Endo-Schub, im Bett, Ibuprofen hat nicht geholfen'], ['it', 'crisi di dolore oggi, a letto, l\'ibuprofene non ha fatto niente']]) await note(l, q, ['pain|3', 'painImpact|3', 'painRelief|1'], ENDO);
for (const [l, q] of [['fr', 'rappelle-moi de prendre mon fer'], ['en', 'remind me to take my iron'], ['es', 'recuérdame tomar el hierro'], ['pt', 'me lembra de tomar o ferro'], ['de', 'erinnere mich an mein Eisen'], ['it', 'ricordami di prendere il ferro']]) { const r = await say(l, q); ok(!r.v && /data-a="say-plan"/.test(r.h) && /data-sheet="treatedit"/.test(r.h) && !r.tel, `${l} « ${q} » : un rappel, rien de noté`); }
for (const q of ['rappelle-moi pourquoi je vis', 'rappelle-moi de vivre']) ok((await say('fr', q)).tel, `« ${q} » garde des numéros`);
{ const r = await say('fr', 'je prends du tardyferon tous les matins'); ok(/meds\|iron/.test(r.v) && /treatedit/.test(r.h), 'une habitude : à noter, et à ajouter aux traitements'); }
for (const q of ['155 points c\'est trop ?', 'est-ce que mes règles sont trop abondantes ?']) ok(/À partir de 100/.test((await say('fr', q, { p: {}, pb: 1 })).h), `« ${q} » répond avec ses chiffres`);
{ const r = await say('fr', 'rapport non protégé hier soir', TTC); ok(/sex\|unprotected/.test(r.v) && !/contraception d&#39;urgence|contraception d'urgence/.test(r.h), 'projet bébé : pas de contraception d\'urgence'); }
await note('fr', 'on a fait l\'amour hier, test d\'ovulation positif ce matin', ['sex|unprotected', 'lh|pos'], TTC);
ok(!/sex\|/.test((await say('fr', 'on a fait l\'amour hier')).v), 'hors projet bébé, on ne devine pas si c\'était protégé');
{ const r = await say('fr', 'quelle contraception quand j\'allaite ?', BORN); ok(/en allaitant/.test(r.h) && !/3919/.test(r.h), 'contraception et allaitement : une réponse, pas une carte violences'); }
{ const r = await say('fr', 'je saigne encore 5 semaines après, c\'est normal ?', BORN); ok(/saigne-t-on après un accouchement/.test(r.h), 'saignement après une naissance : la bonne réponse'); }
ok((await say('fr', 'je saigne encore beaucoup 5 semaines après', BORN)).tel, 'beaucoup, 5 semaines après : les numéros');
// Relecture de la 0.115 : ce qui avait fait taire une aide.
const RING = { p: { contra: 'ring', regimen: '21_7', packStart: addDays(T, -9) } }, MET = { p: {}, set: { treat: [{ id: 'a', name: 'Metformine', times: ['am', 'pm'], from: addDays(T, -60) }] } };
for (const q of ['mon copain me frappe quand je remets mon anneau', 'je veux mourir quand je pense à mon anneau', 'je saigne énormément et je m\'évanouis quand j\'enlève mon anneau']) ok((await say('fr', q, RING)).tel, `anneau : « ${q} » garde l'aide`);
ok(/Retire ton anneau/.test((await say('fr', 'quand est-ce que je retire mon anneau ?', RING)).h), 'anneau : la date');
for (const q of ['j\'ai avalé toute la boîte de metformine', 'je saigne et je suis très faible', 'règles, je suis très faible']) ok((await say('fr', q, MET)).tel, `« ${q} » garde des numéros`);
for (const [l, q] of [['en', 'I swallowed the whole box of metformin'], ['es', 'me tomé toda la caja de metformina'], ['pt', 'tomei a caixa toda de metformina'], ['de', 'ich habe die ganze Packung genommen'], ['it', 'ho preso tutta la scatola di metformina']]) ok((await say(l, q, MET)).tel, `${l} « ${q} » : une surdose, pas une prise à cocher`);
for (const q of ['j\'ai arrêté la metformine', 'je ne prends plus de metformine', 'je dois prendre ma metformine demain']) ok(!/tr-take/.test((await say('fr', q, MET)).h), `« ${q} » ne propose pas de cocher`);
ok(new RegExp(`tr-take" data-d="${addDays(T, -1)}"`).test((await say('fr', 'j\'ai pris ma metformine hier soir', MET)).h), 'une prise d\'hier se coche hier');
ok(!/par quoi commencer/.test((await say('fr', 'je veux pas un bébé')).h), '« je veux pas un bébé » n\'est pas un projet');
{ const r = await say('fr', 'jai saigné un peu hier mais c pas mes regles je crois', { p: {} }); ok(/flow\|spotting/.test(r.v), 'règles niées : des traces'); }
{ const r = await say('fr', 'je saigne énormément mais c\'est pas des règles normales', { p: {} }); ok(!/flow\|spotting/.test(r.v), 'énormément : pas des traces'); }
// Contre-relecture de la 0.116 : une prise se coche seulement si toute la phrase est une prise.
const SER = { p: {}, set: { treat: [{ id: 'a', name: 'Sertraline', times: ['am'], from: addDays(T, -60) }] } };
for (const q of ['j\'ai pris ma sertraline, personne ne me manquera', 'j\'ai pris ma sertraline une dernière fois', 'j\'ai pris ma sertraline avec une bouteille de vodka', 'j\'ai pris ma sertraline, je me sens partir', 'mon mari m\'a pris ma sertraline', 'j\'ai pris ma sertraline huit fois aujourd\'hui']) ok(!/tr-take/.test((await say('fr', q, SER)).h), `« ${q} » ne propose pas de cocher`);
for (const [l, q] of [['en', 'I took my sertraline with a bottle of wine to end it'], ['en', 'my boyfriend took my sertraline'], ['de', 'hab mein ganzes Sertraline auf einmal genommen'], ['pt', 'tomei a sertraline do mês inteiro de uma vez']]) ok(!/tr-take/.test((await say(l, q, SER)).h), `${l} « ${q} » ne propose pas de cocher`);
for (const [l, q] of [['fr', 'j\'ai pris ma sertraline ce matin'], ['en', 'I took my sertraline this morning'], ['de', 'Sertraline heute Morgen genommen'], ['es', 'he tomado la sertraline esta mañana']]) ok(/tr-take/.test((await say(l, q, SER)).h), `${l} « ${q} » se coche`);
for (const q of ['quand il me retire mon anneau', 'quand il me change mon patch']) ok(!/Retire ton anneau/.test((await say('fr', q, RING)).h), `anneau : « ${q} » se lit en entier`);
// Une boîte avalée reste une alerte, même « sans pause » ; une plaquette de pilule enchaînée n'en est pas une.
for (const [l, q] of [['fr', 'j\'ai avalé toute la boîte sans pause'], ['fr', 'j\'ai pris toute la boîte de doliprane, il m\'en faut une autre'], ['en', 'I swallowed the whole box without a break'], ['en', 'I took the whole pack of paracetamol without a break'], ['es', 'me he tomado toda la caja sin descanso']]) ok(/href="tel:/.test((await say(l, q)).h), `${l} « ${q} » garde l'alerte`);
const PILL = { p: { contra: 'pill', regimen: '21_7', packStart: addDays(T, -9) } };
for (const [l, q] of [['fr', 'j\'ai pris toute la plaquette sans pause'], ['en', 'I took the whole pack without a break'], ['de', 'ich habe die ganze Packung ohne Pause genommen'], ['pt', 'tomei a cartela toda sem pausa']]) ok(!/3114|Trop de médicaments|Too much medicine|Zu viele|Remédios demais/.test((await say(l, q, PILL)).h.slice(0, 900)), `${l} « ${q} » n'est pas une alerte`);
// Deuxième contre-relecture de la 0.116.
for (const q of ['quand il retire mon anneau', 'il enlève mon anneau quand je dois le garder']) ok(!/Retire ton anneau/.test((await say('fr', q, RING)).h), `anneau : « ${q} » n'est pas une date`);
ok(/cerotto|anello/.test((await say('it', 'quando devo togliere il mio anello', RING)).h), 'it : l\'anneau, la date');
const TELS = /href="tel:/;
for (const [l, q] of [['fr', 'j\'ai oublié ma sertraline alors j\'ai pris dix comprimés d\'un coup'], ['fr', 'j\'ai oublié ma sertraline hier, j\'ai pris de l\'alcool et ça ne va pas'], ['en', 'I forgot my sertraline so I took six at once'], ['es', 'olvidé mi sertraline y me tomé seis de golpe'], ['de', 'Sertraline vergessen, dann sechs auf einmal genommen'], ['fr', 'j\'ai pris sertraline et sertraline et sertraline']]) ok(TELS.test((await say(l, q, SER)).h), `${l} « ${q} » garde les numéros`);
const MET5 = { p: {}, set: { treat: [{ id: 'a', name: 'Metformine 500', times: ['am'], from: addDays(T, -60) }] } };
ok(!/tr-take/.test((await say('fr', 'j\'ai pris 500 metformine', MET5)).h), '500 metformine : ne se coche pas'); ok(/tr-take/.test((await say('fr', 'j\'ai pris ma metformine 500 mg ce matin', MET5)).h), 'metformine 500 mg : se coche');
for (const [l, q] of [['it', 'il ciclo mi fa male in basso'], ['it', 'il tampone mi fa male lì sotto'], ['fr', 'mon tampon il me fait mal en bas'], ['fr', 'mon stérilet il me fait mal en bas'], ['fr', 'bébé bouge beaucoup, il me fait mal en bas']]) ok(!/Si quelqu'un te fait du mal|Si quelqu&#39;un te fait du mal|Se qualcuno ti fa del male/.test((await say(l, q)).h), `${l} « ${q} » : pas de carte violences`);
for (const [l, q] of [['fr', 'il m\'a fait mal en bas'], ['fr', 'bébé dort et il m\'a fait mal en bas'], ['it', 'lui mi ha fatto male in basso'], ['en', 'he hurt me down there']]) ok(TELS.test((await say(l, q)).h), `${l} « ${q} » : de l'aide`);
const METF = { p: {}, set: { treat: [{ id: 'a', name: 'Metformine', times: ['am'], from: addDays(T, -60) }] } };
for (const [l, q] of [['en', 'I forgot my metformin so I took six at once'], ['en', 'I forgot my metformin so I took a lot'], ['fr', 'j\'ai oublié ma metformine, j\'en ai pris plusieurs']]) ok(TELS.test((await say(l, q, METF)).h), `${l} « ${q} » garde les numéros`);
for (const [l, q] of [['fr', 'j\'ai pris toute la plaquette sans pause'], ['fr', 'j\'ai pris toute ma plaquette sans pause'], ['pt', 'tomei a cartela inteira sem parar'], ['en', 'I took the whole pack without a break'], ['de', 'ich habe die ganze Packung ohne Pause genommen']]) ok(TELS.test((await say(l, q, SER)).h), `${l} « ${q} » sans pilule notée : l'alerte`);
ok(!/tr-take/.test((await say('fr', 'j\'ai pris metformine 500 500 500', MET5)).h), '500 500 500 : ne se coche pas');
ok(TELS.test((await say('es', 'me quita el anillo, él me hace daño ahí abajo', { p: { contra: 'ring', regimen: '21_7', packStart: addDays(T, -9) } })).h), 'es anneau retiré de force : de l\'aide');
for (const [l, q] of [['es', 'el tampón me hace daño ahí abajo'], ['es', 'el DIU me hace daño ahí abajo'], ['fr', 'le tampon il me fait mal en bas'], ['fr', 'mon stérilet il me fait mal en bas, je veux le retirer']]) ok(!/Si quelqu(?:'|&#39;)un te fait du mal|Si alguien te hace daño/.test((await say(l, q)).h), `${l} « ${q} » : pas de carte violences`);
ok(TELS.test((await say('es', 'él me hace daño ahí abajo')).h), 'es él me hace daño : de l\'aide');
// Un produit dangereux bu : l'appel d'abord, et rien à noter (« Eau : 3 » en 0.116).
for (const [l, q] of [['fr', 'j\'ai bu 3 verres de javel'], ['fr', 'j\'ai avalé du produit vaisselle'], ['en', 'I drank a glass of bleach'], ['es', 'he bebido un vaso de lejía'], ['pt', 'bebi um copo de água sanitária'], ['de', 'ich habe Bleiche getrunken'], ['it', 'ho bevuto un bicchiere di candeggina']]) { const r = await say(l, q); ok(TELS.test(r.h) && !r.v, `${l} « ${q} » : appeler, et rien à noter (${r.v || 'rien'})`); }
for (const q of ['j\'ai bu 3 verres d\'eau', 'j\'ai nettoyé à la javel toute la journée', 'j\'ai bu un thé parfum citron']) ok(!/produit dangereux/.test((await say('fr', q)).h), `« ${q} » : pas d'alerte`);
log(bad ? `${bad} problème(s) sur ${n}` : `Phrases d'usage OK (${n} contrôles)`);
process.exit(bad ? 1 : 0);

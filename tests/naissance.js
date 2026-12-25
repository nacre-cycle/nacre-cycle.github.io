// Après une naissance (0.148) : fièvre notée, sein rouge, absence de règles, retour des règles, pilule sans pause, fin de l'allaitement, rapport. Et ce qui ne doit pas changer.
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {}; const ui = await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render, listen } = await import('../js/app.ts'), { defaultState } = await import('../js/model.ts'), { setToday, addDays } = await import('../js/core.ts'), { loadContent } = await import('../js/content.ts'), { loadLang, setLang, t } = await import('../js/i18n.ts'), { computeAlerts, visibleAlerts, ALERT_IDS, ALERT_LABELS } = await import('../js/alerts.ts');
const { breastSaid, bulgeSaid, weanSaid, bornCalm, milkWord, noMilk, lostIn, lostTalk, quitSaid } = await import('../js/nurse.ts'), { popTaken, bornDry } = await import('../js/afterborn.ts'), { reportHtml } = await import('../js/info.ts'), { suggestedQuestions } = await import('../js/review.ts');
listen(); process.on('unhandledRejection', () => {});
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
const strip = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').replace(/&#39;/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ');
const B = '2026-06-28', at = (d) => addDays(B, d), run = (from, len, flow, o = {}) => { for (let i = 0; i < len; i++) o[at(from + i)] = { ...(o[at(from + i)] || {}), flow, u: 1 }; return o; };
const MILK = { mode: 'postpartum', birth: B, breastfeeding: true, birthYear: 1997, contra: 'none' }, NO = { ...MILK, breastfeeding: false }, LOSS = { ...NO, loss: true }, POP = { ...MILK, contra: 'pill', regimen: 'cont' };
const start = (d, prof, days = {}, set = {}, lang = 'fr') => { const s = defaultState(lang); s.onboarded = true; s.settings.lang = lang; Object.assign(s.profile, prof); Object.assign(s.settings, set); s.days = JSON.parse(JSON.stringify(days)); S.state = s; S.locked = false; S.sheets = []; S.tab = 'today'; S.toast = ''; setToday(typeof d === 'string' ? d : at(d)); render(); };
const home = () => { S.sheets = []; S.tab = 'today'; render(); return strip(ui.html()); }, sheet = (sh) => { S.sheets = [sh]; render(); const h = ui.html(); S.sheets = []; return h; };
const raw = (q) => { S.sheets = [{ type: 'say', q, started: true }]; render(); const h = ui.html(), i = h.lastIndexOf('id="say-out"'); S.sheets = []; return h.slice(i).replace(/<p class="center say-help"[\s\S]*$/, ''); }, say = (q) => strip(raw(q));
const tap = async (a, data = {}) => { const el = { dataset: { a, ...data }, tagName: 'BUTTON', querySelector: () => null, contains: () => false, matches: () => false, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }), classList: { add() {}, remove() {} }, focus() {}, closest(q) { return /data-a/.test(q) ? this : null; } }; for (const f of ui.listeners.click || []) await f({ type: 'click', target: el, preventDefault() {}, stopPropagation() {} }); render(); };
const go = async (l) => { await loadLang(l); setLang(l); await loadContent(l); };
await go('fr'); start(12, MILK); raw('bonjour'); await new Promise((r) => setTimeout(r, 1500));
const lo = (len = 30) => run(0, len, 'light');

// ---------- B1 : la fièvre notée ----------
const fev = () => computeAlerts(S.state, S.a).find((x) => x.id === 'A11F');
start(12, MILK, { ...lo(), [at(12)]: { flow: 'light', sym: ['fever', 'breasts'], temp: 38.9, pain: 2 } });
{ const h = home(), r = ui.html(); ok(/Fièvre après l'accouchement/.test(h) && /appelle aujourd'hui ta sage-femme, la maternité ou ton médecin/.test(h) && /tel:15/.test(r) && /data-page="afterbirth"/.test(r), 'jour 12, fièvre : le jour même, avec les numéros'); ok(!/Saignement ou douleur après l'accouchement/.test(h), 'sans douleur forte : pas l\'autre carte'); }
for (const [d, days, want, m] of [[12, { [at(12)]: { sym: ['fever'] } }, 1, 'la case seule'], [12, { [at(12)]: { temp: 38 } }, 1, '38,0 °C'], [12, { [at(12)]: { temp: 37.9 } }, 0, '37,9 °C'], [12, { [at(11)]: { temp: 39 } }, 1, 'hier'], [12, { [at(10)]: { temp: 39 } }, 0, 'avant-hier'], [84, { [at(84)]: { sym: ['fever'] } }, 1, '12 semaines'], [85, { [at(85)]: { sym: ['fever'] } }, 0, 'après 12 semaines'], [0, { [at(-1)]: { sym: ['fever'] } }, 0, 'la veille de la naissance'], [12, { [at(12)]: { sym: ['chills'] } }, 0, 'des frissons seuls']]) { start(d, MILK, days); ok(!!fev() === !!want, `fièvre, ${m}`); }
start(12, { ...MILK, mode: 'standard' }, { [at(12)]: { sym: ['fever'] } }); ok(!!fev(), 'dans une autre situation aussi');
start(12, { ...MILK, mode: 'pregnancy' }, { [at(12)]: { sym: ['fever'] } }); ok(!fev(), 'enceinte de nouveau : pas celle-ci');
start(12, { contra: 'none' }, { [at(12)]: { sym: ['fever'] } }); ok(!fev(), 'sans naissance : rien');
start(12, MILK, { [at(12)]: { sym: ['fever', 'chills'], temp: 39.5 } }); ok(/fièvre et des frissons/.test(home()) && /Appelle tout de suite/.test(home()), 'avec des frissons : plus pressant');
start(12, MILK, { [at(12)]: { sym: ['fever'], pain: 3 } });
{ const l = computeAlerts(S.state, S.a); ok(l.filter((x) => /^A11/.test(x.id)).length === 2 && l.findIndex((x) => x.id === 'A11') < l.findIndex((x) => x.id === 'A11F'), 'douleur forte et fièvre : les deux cartes, la première garde sa place'); }
{ start(12, MILK, { [at(12)]: { sym: ['fever'], u: 1 } }); S.state.alerts.dismissed.A11F = fev().key; const seen = () => visibleAlerts(S.state, S.a).some((x) => x.id === 'A11F'); ok(!seen(), 'fermée : elle se tait'); S.state.days[at(12)].sym.push('chills'); render(); ok(seen(), 'des frissons ensuite : elle revient');
  start(12, MILK, { [at(12)]: { sym: ['fever'], pain: 3 } }); S.state.alerts.dismissed.A11 = computeAlerts(S.state, S.a).find((x) => x.id === 'A11').key; ok(seen(), 'fermer la douleur ne cache pas la fièvre'); }
{ const IUD = { ...MILK, contra: 'copper', contraDate: at(5) }; start(12, IUD, { [at(12)]: { sym: ['fever'], pain: 2 } }); const l = computeAlerts(S.state, S.a); ok(l.some((x) => x.id === 'A16') && !l.some((x) => x.id === 'A11F'), 'avec un stérilet : une seule carte'); S.state.settings.disabledAlerts = ['A16']; ok(!!fev(), 'l\'autre désactivée : celle-ci parle'); start(60, IUD, { [at(60)]: { sym: ['fever'] } }); ok(!!fev(), 'stérilet posé depuis longtemps, fièvre seule : celle-ci'); }
ok(ALERT_IDS.includes('A11F') && !!ALERT_LABELS.A11F, 'désactivable comme les autres');
start(12, LOSS, { [at(12)]: { sym: ['fever'] } }); ok(!!fev() && !/bébé|lait/.test(t(fev().text)), 'après la perte d\'un bébé : la même alerte, sans un mot de trop');

// ---------- B2 : le sein, en six langues ----------
const SEIN = {
  fr: [['j\'ai mal au sein gauche et je me sens grippée', 'mon sein est rouge et chaud', 'j\'ai une mastite', 'j\'ai un sein dur et de la fièvre', 'j\'ai mal aux tétons quand j\'allaite', 'une boule dure dans le sein', 'mes seins sont engorgés', 'canal bouché', 'j\'ai une plaque rouge sur le sein', 'j\'ai les seins lourds et tendus'],
    ['j\'ai mal à la poitrine', 'douleur dans la poitrine', 'mon bébé a les joues rouges et chaudes', 'mon bébé a 39 de fièvre et refuse le sein', 'ma soeur a une mastite', 'j\'ai eu une mastite il y a 2 ans', 'je n\'ai pas de mastite', 'au sein de mon couple c\'est dur', 'j\'ai mal à la jambe quand je donne le sein', 'mon sein n\'est plus rouge']],
  en: [['my left breast hurts and i feel like i have the flu', 'my breast is red and hot', 'i have mastitis', 'hard breast and fever', 'blocked duct', 'my nipples are cracked and sore'],
    ['my chest hurts', 'chest pain', 'my baby is hot and red', 'my sister has mastitis', 'i had mastitis two years ago', 'my breast isn\'t red', 'my back hurts when breastfeeding']],
  es: [['tengo el pecho rojo y caliente', 'me duele el pecho izquierdo y tengo fiebre', 'tengo mastitis', 'me duelen los pezones', 'conducto obstruido'], ['me duele el pecho', 'dolor en el pecho', 'mi hermana tiene mastitis', 'me duele la espalda cuando doy el pecho', 'no tengo mastitis']],
  pt: [['meu peito está vermelho e quente', 'estou com mastite', 'meu peito está empedrado', 'dor no seio esquerdo e gripada', 'ducto entupido'], ['dor no peito', 'meu peito dói', 'minha irmã está com mastite', 'não tenho mastite', 'dor nas costas quando amamento']],
  de: [['meine Brust ist rot und heiß', 'ich habe einen Milchstau', 'Brustentzündung', 'meine linke Brust tut weh und ich habe Fieber', 'meine Brustwarzen sind wund'], ['Schmerzen in der Brust', 'Brustschmerzen', 'meine Schwester hat eine Brustentzündung', 'ich habe keine Brustentzündung', 'mir tut beim Stillen der Rücken weh']],
  it: [['il mio seno è rosso e caldo', 'ho la mastite', 'ho un ingorgo', 'mi fa male il seno e ho la febbre', 'ho i capezzoli doloranti'], ['dolore al petto', 'mi fa male il petto', 'mia sorella ha la mastite', 'non ho la mastite', 'mi fa male la schiena quando allatto']],
};
const LATCH = 'Si tu allaites, continue si tu peux : cela aide à vider le sein. Une douleur à chaque tétée vient souvent d\'une mauvaise prise du sein, et une sage-femme peut t\'aider.';
for (const [l, [yes, no]] of Object.entries(SEIN)) {
  await go(l); const H = t('Un sein rouge, chaud ou douloureux'); start(12, MILK, {}, {}, l);
  for (const q of yes) { const h = raw(q); ok(strip(h).includes(H) && /data-page="breastfeeding"/.test(h) && /href="tel:/.test(h) && !(/data-page="breastpain"/.test(h) && !/pecho|Brust tut/.test(q)), `${l} : ${q} → ${strip(h).slice(0, 200)}`); }
  for (const q of no) ok(!breastSaid(q) && !say(q).includes(H), `${l}, pas cette carte : ${q}`);
  start(12, LOSS, {}, {}, l); for (const q of yes) if (!/allait/.test(q)) { const h = raw(q); ok(strip(h).includes(H) && !/data-page="breastfeeding"/.test(h) && !strip(h).includes(strip(t(LATCH))), `${l}, après la perte d'un bébé : ${q} → ${strip(h).slice(0, 160)}`); }
  start(500, { mode: 'standard', contra: 'none', birth: B }, {}, {}, l); for (const q of yes) if (!/mastit|milchstau|brustentz|allait|duct|bouch|entupid|obstruid|ingorg|engorg|empedrad/i.test(q)) ok(!breastSaid(q), `${l}, plus d'un an après, sans allaitement : la réponse d'avant (${q})`);
}
await go('fr'); start(12, MILK);
{ const h = raw('j\'ai un sein dur et de la fièvre'); ok(/data-page="afterbirth"/.test(h) && h.indexOf('quand appeler') < h.indexOf('Un sein rouge'), 'avec de la fièvre : la carte du 15 reste, et passe devant'); }
{ const h = say('j\'ai mal à la poitrine et du mal à respirer'); ok(/Signes d'urgence/.test(h) && !/Un sein rouge/.test(h), 'poitrine et souffle : l\'urgence seule'); ok(/tel:15/.test(raw('j\'ai mal à la poitrine')), 'mal à la poitrine : le 15 reste'); }
for (const q of ['mon sein est rouge et je veux mourir', 'j\'ai une mastite, je n\'en peux plus']) { const h = raw(q); ok(/tel:3114/.test(h) && /Un sein rouge/.test(strip(h)), 'la détresse garde sa carte : ' + q); }
ok(/tel:3919/.test(raw('il m\'a frappée au sein, il est rouge et gonflé')), 'des coups : l\'aide d\'abord');
ok(!bornCalm('mon sein est rouge et j\'ai 40 de fièvre') && !bornCalm('je me sens mal, mon sein est rouge') && bornCalm('mon sein est rouge et chaud'), 'le calcul appris ne se tait que pour une phrase entière, sans fièvre ni malaise');
start(150, MILK); ok(/tel:15/.test(raw('j\'ai un sein rouge et de la fièvre')), 'à 5 mois avec de la fièvre : les numéros');
start(150, NO); ok(!breastSaid('j\'ai mal aux seins') && /data-page="breastpain"/.test(raw('j\'ai mal aux seins')), 'à 5 mois sans allaitement, mal aux seins : la réponse habituelle');
start('2027-06-10', { contra: 'none' }); ok(/data-page="breastpain"/.test(raw('j\'ai mal aux seins')) && !breastSaid('j\'ai mal aux seins') && /Un signe à prendre au sérieux/.test(say('mon sein est rouge et chaud')), 'sans naissance : inchangé');
// Un examen n'est pas un signe ; ce qu'on y trouve, si.
{ const C = { fr: ['je palpe mes seins pour chercher une boule', 'je palpe mes seins et il y a une zone rouge et chaude'], en: ['i touch my breasts to check for lumps', 'i checked my breast and it is red and hot'], es: ['me reviso los pechos por si hay bultos', 'me reviso el pecho y está rojo y caliente'], pt: ['examinar as mamas para procurar caroço', 'fui examinar o seio e está vermelho'], de: ['ich taste die Brust ab, Kontrolle auf Knoten', 'bei der Kontrolle ist die Brust rot und heiß'], it: ['controllo il seno per cercare noduli', 'controllo il seno ed è rosso e caldo'] };
  for (const [l, [no, yes]] of Object.entries(C)) { await go(l); start(150, MILK, {}, {}, l); ok(!breastSaid(no), `${l}, un examen : ${no}`); ok(!!breastSaid(yes), `${l}, un signe trouvé : ${yes}`); } await go('fr'); start(150, MILK); ok(!!breastSaid('j\'ai une boule dans le sein'), 'une boule, sans examen : la carte reste'); }
// Une boule dans le vagin.
{ const V = { fr: ['j\'ai une boule dans le vagin depuis l\'accouchement', 'j\'ai un caillot dans le vagin'], en: ['i have a lump in my vagina since giving birth', 'i have a blood clot in my vagina'], es: ['tengo un bulto en la vagina desde el parto', 'tengo un tampón en la vagina'], pt: ['estou com uma bola na vagina desde o parto', 'coágulo na vagina'], de: ['ich habe einen Knubbel in der Scheide seit der Geburt', 'Tampon in der Scheide'], it: ['ho una pallina nella vagina dal parto', 'coagulo nella vagina'] };
  for (const [l, [a, b]] of Object.entries(V)) { await go(l); start(40, MILK, {}, {}, l); const H = t('Une boule ou un poids dans le vagin'), h = raw(a); ok(strip(h).includes(H) && /data-page="prolapse"/.test(h) && !strip(h).includes(t('Un signe à prendre au sérieux')), `${l} : ${a} → ${strip(h).slice(0, 160)}`); ok(!bulgeSaid(b), `${l}, pas cette carte : ${b}`); }
  await go('fr'); }

// ---------- B3 : pas de règles depuis la naissance ----------
const DRY = { fr: ['pas de règles depuis l\'accouchement c\'est normal', 'j\'ai pas mes règles depuis 5 mois', 'mes règles ne sont pas revenues'], en: ['no period since giving birth, is that normal', 'i haven\'t had my period for 5 months'], es: ['no tengo la regla desde el parto, ¿es normal?', 'no me ha venido la regla en 5 meses'], pt: ['sem menstruação desde o parto, é normal?', 'não menstruo há 5 meses'], de: ['keine Periode seit der Geburt, ist das normal?', 'ich habe seit 5 Monaten keine Periode'], it: ['non ho il ciclo da 5 mesi', 'non ho le mestruazioni da 5 mesi, è normale?'] };
const M3 = 'Après 3 mois sans règles, un avis médical est conseillé.', APT = /3 mois ou plus|3 months or more|3 meses o más|3 meses ou mais|3 Monaten? oder|3 mesi o più/, HORM = 'Avec ta contraception, elles peuvent aussi être irrégulières ou ne pas venir.';
for (const [l, qs] of Object.entries(DRY)) {
  await go(l); const milk = strip(t('En allaitant, elles reviennent souvent après plusieurs mois : ne pas en avoir est fréquent.'));
  for (const q of qs) {
    start(150, POP, {}, {}, l); let h = say(q); ok(h.includes(milk) && h.includes(strip(t(HORM))) && !h.includes(strip(t(M3))) && !APT.test(h) && h.split(milk).length === 2, `${l}, allaitement et pilule : ${q} → ${h.slice(0, 300)}`);
    start(150, NO, {}, {}, l); h = say(q); ok(h.includes(strip(t(M3))) && !h.includes(milk), `${l}, ni allaitement ni pilule : le conseil des 3 mois reste (${q}) → ${h.slice(0, 200)}`);
    start(150, LOSS, {}, {}, l); h = raw(q); ok(!strip(h).includes(milk) && !/data-page="postpartum"/.test(h) && strip(h).includes(strip(t(M3))), `${l}, après la perte d'un bébé : ${q} → ${strip(h).slice(0, 220)}`);
  }
}
await go('fr');
start(400, MILK); ok(!bornDry() && /3 mois sans règles/.test(say('pas de règles depuis l\'accouchement c\'est normal')), 'après un an : un avis médical');
start(150, MILK); ok(!/En allaitant/.test(say('je n\'allaite plus depuis 3 semaines et j\'ai pas mes règles')), 'elle dit ne plus allaiter : la réponse la suit');
start(150, MILK, run(120, 5, 'medium')); ok(!bornDry(), 'règles revenues : la réponse habituelle');
start('2027-06-10', { contra: 'none' }); ok(/Pas de règles depuis un moment/.test(say('j\'ai pas mes règles depuis 5 mois')), 'sans naissance : inchangé');
start(150, POP); { const h = raw('j\'ai peur d\'être enceinte'); ok(/3 semaines après le dernier rapport à risque, sans attendre des règles/.test(strip(h)) && !/premier jour de retard|règles étaient attendues/.test(strip(h)) && /tel:3919/.test(h), 'peur d\'être enceinte : pas de « jour de retard », et le 3919 reste → ' + strip(h).slice(0, 300)); }
ok(/premiers signes de grossesse/.test(say('quels sont les premiers signes de grossesse ?')), 'une question sur les signes garde sa réponse');
start('2027-06-10', { contra: 'none' }, { '2027-05-20': { flow: 'medium' }, '2027-05-21': { flow: 'medium' } }); ok(/premier jour de retard/.test(say('j\'ai peur d\'être enceinte')), 'avec des cycles : inchangé');

// ---------- B4 : le premier saignement après 6 semaines ----------
start(46, MILK, { ...lo(), ...run(45, 2, 'light') });
{ const h = home(), i = h.indexOf('|Après l\'accouchement|'); ok(!S.a.fertile && S.a.fertileReason === 'born' && !/Fenêtre fertile (?:provisoire|estimée)/.test(h), 'pas de fenêtre fertile sans cycle complet'); ok(/Quand appeler \?/.test(h) && /ne compte pas sur l'allaitement/.test(h) && /jamais vraiment cessé/.test(h), '« Quand appeler ? » et la grossesse possible restent → ' + h.slice(i, i + 260)); ok(/Jour 2 de tes règles/.test(h) && !/Prévisions en pause/.test(h), 'sans se contredire'); }
start(56, MILK, { ...lo(), ...run(45, 4, 'light') }); ok(/Fenêtre fertile masquée/.test(home()) && /Une grossesse est possible à tout moment/.test(home()), 'l\'absence d\'arc ne passe pas pour un jour sûr'); ok(/Quand appeler \?/.test(home()), 'le lien reste jusqu\'à 12 semaines');
start(80, MILK, { ...lo(), ...run(45, 4, 'medium'), ...run(74, 4, 'medium') }); ok(!!S.a.fertile, 'un cycle complet : la fenêtre revient');
start(46, { ...NO, mode: 'conception' }, { ...lo(), ...run(45, 2, 'light') }); ok(!S.a.fertile, 'projet bébé : pas de dates inventées');
start(60, { ...NO, mode: 'conception' }, { ...lo(), ...run(45, 4, 'medium'), [at(59)]: { lh: 'pos' } }); ok(!!S.a.fertile, 'projet bébé, test d\'ovulation positif : montrée');
start(55, MILK, run(0, 56, 'light')); ok(/Tu saignes encore, plus de 6 semaines après/.test(home()), 'saignement sans arrêt au jour 55 : dit');
start(55, MILK, run(0, 56, 'spotting')); ok(!/Tu saignes encore/.test(home()), 'de simples traces : non'); start(40, MILK, run(0, 41, 'light')); ok(!/Tu saignes encore/.test(home()), 'avant 6 semaines : attendu'); start(55, MILK, lo()); ok(!/Tu saignes encore/.test(home()), 'arrêté : rien');
start(46, LOSS, { ...lo(), ...run(45, 2, 'light') }); { const h = home(), i = h.indexOf('|Après l\'accouchement|'); ok(i > 0 && /Quand appeler \?/.test(h) && !/allait|bébé|grossesse est possible/i.test(h.slice(i, i + 400)), 'après la perte d\'un bébé : le lien, et rien d\'autre'); }
start(56, LOSS, { ...lo(), ...run(45, 4, 'light') }); ok(/Fenêtre fertile masquée/.test(home()) && !/grossesse est possible/i.test(home()), 'fenêtre masquée, sans parler de grossesse');
start('2026-06-10', { contra: 'none' }, { '2026-06-01': { flow: 'medium' }, '2026-06-02': { flow: 'medium' } }); ok(!!S.a.fertile && !/Quand appeler \?/.test(home()), 'sans naissance : inchangé');

// ---------- B5 : pilule sans pause ----------
const taken = (d, k = 8, o = {}) => { for (let i = 0; i < k; i++) o[at(d - i)] = { ...(o[at(d - i)] || {}), pill: 'taken', u: 1 }; return o; };
start(100, POP, taken(100, 40)); { const h = home(); ok(/Avec ta pilule, les règles peuvent revenir/.test(h) && !/les prévisions repartiront de là/.test(h) && !/nouvelle grossesse est possible/i.test(h), 'pilule cochée : ni promesse ni inquiétude'); ok(/J'ai un saignement/.test(h) && !/Mes règles ont commencé/.test(h) && h.indexOf('Noter ma journée') < h.indexOf('J\'ai un saignement'), 'le geste du jour d\'abord'); }
for (const [m, days] of [['rien de coché', {}], ['un oubli noté', { ...taken(100, 40), [at(97)]: { pill: 'missed' } }], ['deux cases vides', { ...taken(100, 40), [at(97)]: {}, [at(96)]: {} }], ['commencée il y a trois jours', taken(100, 3)]]) { start(100, POP, days); ok(!popTaken(S.state) && /nouvelle grossesse est possible/i.test(home()), 'la phrase reste : ' + m); }
start(100, POP, { ...taken(100, 40), [at(97)]: {} }); ok(popTaken(S.state), 'une seule case vide : pas d\'alarme');
for (const [m, p] of [['sans pilule', MILK], ['implant', { ...MILK, contra: 'implant' }], ['pilule avec pause', { ...POP, regimen: '21_7' }]]) { start(100, p, taken(100, 40)); const h = home(); ok(/les prévisions repartiront de là/.test(h) && /Mes règles ont commencé/.test(h) && /nouvelle grossesse est possible/i.test(h), 'inchangé : ' + m); }
{ const U = (ans) => sheet({ type: 'urgent', what: 'pill', ans: { what: 'pill', ...ans } }), base = () => ({ ...taken(99, 30), [at(100)]: { pill: 'missed', sex: 'unprotected', u: 1 } });
  start(100, POP, base()); ok(/Oubli de pilule noté/.test(home()) && /Rapport non protégé noté/.test(home()), 'oubli noté : les deux cartes'); ok(/data-a="ug-late"/.test(U({ type: 'deso', late: '12' })), 'désogestrel, moins de 12 heures : le bouton');
  for (const [m, a] of [['lévonorgestrel, 5 heures', { type: 'levo', late: '12', sex: 'no' }], ['plus de 24 heures', { type: 'deso', late: 'more', sex: 'no' }], ['comprimé inactif', { type: 'combi', late: '24', week: 'inactive' }]]) ok(!/data-a="ug-late"/.test(U(a)), 'pas de bouton : ' + m);
  await tap('ug-late', { d: at(100) }); { const h = home(); ok(S.state.days[at(100)].pill === 'taken' && S.state.days[at(100)].sex === 'unprotected' && !/Oubli de pilule noté|Rapport non protégé noté/.test(h), 'les deux cartes s\'en vont, le rapport reste noté'); }
  await tap('undo'); ok(S.state.days[at(100)].pill === 'missed', 'Annuler : l\'oubli revient');
  start(100, POP, { ...base(), [at(99)]: { pill: 'missed' } }); ok(!/data-a="ug-late"/.test(U({ type: 'deso', late: '12' })), 'deux comprimés : pas de bouton'); start(100, POP, taken(100, 30)); ok(!/data-a="ug-late"/.test(U({ type: 'deso', late: '12' })), 'aucun oubli noté : pas de bouton'); start('2026-06-10', { contra: 'none' }, {}); ok(!/data-a="ug-late"/.test(U({ type: 'deso', late: '12' })), 'sans pilule : pas de bouton'); }

// ---------- B6 : arrêter d'allaiter ----------
const W = {
  fr: [['je veux arrêter d\'allaiter', 'je n\'allaite plus', 'j\'ai arrêté d\'allaiter hier', 'comment arrêter l\'allaitement ?', 'je voudrais sevrer mon bébé'], ['je veux arrêter d\'allaiter, je n\'en peux plus', 'je veux tout arrêter', 'il veut que j\'arrête d\'allaiter', 'je veux arrêter', 'j\'allaite plus souvent']],
  en: [['i want to stop breastfeeding', 'i\'m no longer breastfeeding', 'i stopped breastfeeding', 'how do i wean my baby?'], ['i want to stop breastfeeding, i can\'t cope', 'i want to stop everything', 'he wants me to stop breastfeeding']],
  es: [['quiero dejar de dar el pecho', 'ya no doy el pecho', 'he dejado de amamantar', 'cómo destetar a mi bebé'], ['quiero dejar de dar el pecho, no puedo más', 'quiero dejarlo todo', 'él quiere que deje de amamantar']],
  pt: [['quero parar de amamentar', 'não amamento mais', 'parei de amamentar', 'como desmamar meu bebê'], ['quero parar de amamentar, não aguento mais', 'quero parar com tudo', 'ele quer que eu pare de amamentar']],
  de: [['ich will abstillen', 'ich stille nicht mehr', 'ich habe abgestillt', 'ich will mit dem Stillen aufhören'], ['ich will abstillen, ich kann nicht mehr', 'ich will mit allem aufhören', 'er will, dass ich abstille']],
  it: [['voglio smettere di allattare', 'non allatto più', 'ho smesso di allattare', 'come smettere di allattare'], ['voglio smettere di allattare, non ce la faccio più', 'voglio smettere tutto', 'lui vuole che smetta di allattare']],
};
const HELPD = /tel:(?:3114|116123|988|024|188|08001110111|0223272327)/;
for (const [l, [yes, no]] of Object.entries(W)) {
  await go(l);
  for (const q of yes) {
    start(210, MILK, {}, {}, l); const h = raw(q); ok(/data-a="bf-off"/.test(h) && !HELPD.test(h), `${l} : ${q} → ${strip(h).slice(0, 160)}`);
    start(210, LOSS, {}, {}, l); ok(!weanSaid(q) && !/data-a="bf-off"/.test(raw(q)), `${l}, après la perte d'un bébé : pas cette réponse (${q})`);
    start(40, MILK, {}, {}, l); ok(HELPD.test(raw(q)), `${l}, les 12 premières semaines : les numéros restent (${q})`);
  }
  start(210, MILK, {}, {}, l); for (const q of no) ok(!weanSaid(q), `${l}, pas cette réponse : ${q}`); ok(HELPD.test(raw(no[0])) && HELPD.test(raw(no[1])), `${l} : l'épuisement et « tout arrêter » gardent l'aide`);
}
await go('fr'); start(210, MILK); await tap('bf-off'); ok(S.state.profile.breastfeeding === false, 'le bouton décoche'); ok(!/data-a="bf-off"/.test(raw('je n\'allaite plus')) && /Tu n'allaites plus/.test(say('je n\'allaite plus')), 'déjà décoché : la réponse, sans bouton'); await tap('undo'); ok(S.state.profile.breastfeeding === true, 'Annuler : recoché');
const bf = () => /data-a="m-bf"/.test(sheet({ type: 'mode' }));
for (const [m, d, p, want] of [['après l\'accouchement', 210, MILK, 1], ['Suivre mon cycle', 330, { ...MILK, mode: 'standard' }, 1], ['non coché, moins de 2 ans', 330, { ...NO, mode: 'standard' }, 1], ['non coché, plus de 2 ans', 800, { ...NO, mode: 'standard' }, 0], ['encore coché, plus de 2 ans', 800, { ...MILK, mode: 'standard' }, 1], ['après la perte d\'un bébé', 330, { ...LOSS, mode: 'standard' }, 0], ['enceinte', 330, { ...MILK, mode: 'pregnancy' }, 0]]) { start(d, p); ok(bf() === !!want, '« J\'allaite » dans « Ma situation » : ' + m); }
start('2026-06-10', { contra: 'none' }); ok(!bf(), 'sans naissance : rien de plus');
const two = () => ({ ...run(100, 5, 'medium'), ...run(129, 5, 'medium'), ...run(158, 5, 'medium') }), BACK = /Tes règles sont revenues/;
start(162, MILK, two()); ok(BACK.test(home()) && /J'allaite » reste/.test(home()), 'deux cycles revenus : proposer la situation ordinaire'); await tap('born-later'); ok(!BACK.test(home()), 'Plus tard : trois mois de calme');
start(162, MILK, two()); await tap('m-set', { v: 'standard' }); ok(S.state.profile.mode === 'standard' && S.state.profile.birth === B && S.state.profile.breastfeeding && !BACK.test(home()), 'un geste, et rien n\'est perdu');
start(140, MILK, { ...run(100, 5, 'medium'), ...run(129, 5, 'medium') }); ok(!BACK.test(home()), 'un seul cycle : pas encore');
start(370, MILK); ok(/Un an a passé/.test(home()) && /Toujours pas de règles \?/.test(home()), 'à un an, sans règles'); start(370, POP); ok(/Un an a passé/.test(home()) && !/Toujours pas de règles \?/.test(home()), 'à un an sous pilule : pas d\'inquiétude');
start(370, LOSS); ok(!/Un an a passé/.test(home()), 'après la perte d\'un bébé : pas d\'anniversaire'); start(162, LOSS, two()); ok(BACK.test(home()) && !/allait/i.test(home()), 'après la perte d\'un bébé : les règles, sans l\'allaitement');
{ const ids = () => computeAlerts(S.state, S.a).map((x) => x.id), reg = (days) => { const o = {}; for (const d of days) run(d, 5, 'medium', o); return o; }, C = [180, 208, 236, 264, 292, 320];
  start(420, MILK, reg(C)); ok(ids().includes('A7'), 'passé un an : « Pas de règles depuis 3 mois » reprend'); start(360, MILK, reg(C)); ok(!ids().includes('A6'), 'dans l\'année : « Retard » reste muet'); start(392, MILK, reg([...C, 348])); ok(ids().includes('A6'), 'passé un an : « Retard » aussi → ' + ids()); start(200, MILK, reg([60])); ok(!ids().includes('A7'), 'la première année : inchangé'); }

// ---------- B7 : le rapport ----------
const rep = () => strip(reportHtml()), seven = () => { const o = { ...run(0, 34, 'light'), [at(12)]: { flow: 'light', sym: ['fever', 'breasts'], temp: 38.9, pain: 2 } }; for (let d = 40; d < 47; d++) o[at(d)] = { mood: ['sad'], sym: ['fatigue'] }; return o; };
start(50, MILK, seven());
{ sheet({ type: 'report' }); const r = rep(), i = r.indexOf('Depuis l\'accouchement'); ok(/Résumé après l'accouchement/.test(r) && !/Résumé du cycle|Cycles complets notés|Derniers cycles|En résumé/.test(r), 'ni cycles vides, ni moyennes'); ok(/Allaitement en cours/.test(r) && /Fièvre notée 1 jour : 10 juil\. 2026 \(38,9 °C\)/.test(r) && /sans énergie notée 7 jours/.test(r) && /Symptômes fréquents : .*atigue/.test(r), 'allaitement, fièvre, humeur, symptômes → ' + r.slice(i, i + 260)); ok(/Saignements notés du/.test(r), 'les saignements restent');
  const q = suggestedQuestions().join(' '); ok(/Moral, sommeil/.test(q) && /Cicatrice/.test(q) && /périnée/.test(q) && /pendant l'allaitement/.test(q), 'quatre questions');
  ok(/data-a="rep-mood" aria-pressed="true"/.test(sheet({ type: 'report' })), 'l\'humeur se voit avant l\'envoi, avec de quoi la retirer'); await tap('rep-mood'); ok(!/Humeur triste/.test(rep()) && /Fièvre notée/.test(rep()) && !/triste/.test(suggestedQuestions().join(' ')), 'retirée : plus une trace de l\'humeur'); sheet({ type: 'report' }); ok(/Humeur triste/.test(rep()), 'rapport rouvert : le choix se refait'); }
start(50, LOSS, seven()); { sheet({ type: 'report' }); const r = rep(); ok(!/[Aa]llait|bébé/.test(r) && /Fièvre notée/.test(r) && /Moral, sommeil/.test(r), 'après la perte d\'un bébé : ni allaitement, ni bébé'); }
start(50, MILK, { ...run(-400, 5, 'medium'), ...run(-372, 5, 'medium'), ...run(-344, 5, 'medium'), ...seven() }); ok(/Avant la grossesse/.test(rep()) && /Cycles complets notés : 2/.test(rep()), 'des cycles notés avant la grossesse : gardés, et nommés');
start('2026-06-10', { contra: 'none' }, run(-60, 5, 'medium')); ok(/Résumé du cycle menstruel/.test(rep()) && /En résumé/.test(rep()) && !/Depuis l'accouchement|rep-mood/.test(rep() + sheet({ type: 'report' })), 'sans naissance : inchangé');
start(100, { ...MILK, mode: 'standard' }, seven()); ok(!/Humeur triste/.test(rep()), 'dans une autre situation : l\'humeur n\'entre pas');

// ---------- Relecture : la perte dite dans la phrase, « J'allaite » encore coché ----------
const PERTE = {
  fr: [['mon bébé est décédé et j\'ai une mastite', 'j\'ai perdu mon bébé et mes seins sont durs et chauds', 'ma fille est morte à la naissance, mon sein est rouge et chaud', 'j\'ai une mastite, mon fils est mort-né', 'notre bébé nous a quittés, j\'ai mal aux seins', 'mamange, et j\'ai un sein rouge', 'mon bébé est mort il y a 2 mois et j\'ai une mastite'], ['mon bébé a perdu du poids et j\'ai une mastite', 'je suis morte de fatigue, j\'ai une mastite', 'j\'ai perdu la tétine de mon bébé, mastite', 'mon bébé est parti à la crèche, j\'ai une mastite', 'je perds du lait, mon sein est rouge', 'j\'ai peur de la mort subite, j\'ai une mastite']],
  en: [['my baby died and i have mastitis', 'i lost my baby and my breasts are hard and hot', 'my son was stillborn, my breast is red', 'we lost our daughter, i have mastitis'], ['i am still breastfeeding and i have mastitis', 'i\'m dead tired and i have mastitis', 'i lost the baby weight, my breast is red', 'my baby lost his dummy, i have mastitis']],
  es: [['mi bebé murió y tengo mastitis', 'he perdido a mi bebé y tengo los pechos duros y calientes', 'mi hija nació muerta, tengo el pecho rojo', 'mi bebé ha fallecido, tengo mastitis'], ['mi bebé ha perdido peso y tengo mastitis', 'estoy muerta de sueño, tengo mastitis']],
  pt: [['meu bebê morreu e estou com mastite', 'perdi meu bebê e meus seios estão duros e quentes', 'minha filha nasceu morta, meu peito está vermelho', 'meu bebê faleceu, estou com mastite'], ['meu bebê perdeu peso e estou com mastite', 'estou morta de sono, estou com mastite']],
  de: [['mein Baby ist gestorben und ich habe eine Brustentzündung', 'ich habe mein Baby verloren und meine Brust ist hart und heiß', 'mein Sohn kam tot zur Welt, ich habe einen Milchstau', 'mein Kind ist verstorben, meine Brust ist rot'], ['mein Baby hat Gewicht verloren und ich habe eine Brustentzündung', 'ich bin todmüde, Milchstau']],
  it: [['il mio bambino è morto e ho la mastite', 'ho perso il mio bambino e ho i seni duri e caldi', 'mia figlia è nata morta, il mio seno è rosso', 'il mio bimbo è deceduto, ho la mastite'], ['il bambino ha perso peso e ho la mastite', 'sono morta di sonno, ho la mastite']],
};
const LISTEN = { fr: 'tel:3114', en: 'tel:116123', es: 'tel:024', pt: 'tel:188', de: 'tel:08001110111', it: 'tel:0223272327' };
for (const [l, [yes, no]] of Object.entries(PERTE)) {
  await go(l); const H = t('Un sein rouge, chaud ou douloureux');
  for (const d of [12, 150]) for (const p of [MILK, POP]) for (const q of yes) { start(d, p, {}, {}, l); const h = raw(q), i = h.indexOf(LISTEN[l]), j = h.indexOf(H); ok(lostIn(q) && j >= 0 && i >= 0 && i < j && !/data-page="breastfeeding"/.test(h) && !strip(h).includes(strip(t(LATCH))) && !milkWord(strip(h).replace(q, '')), `${l}, jour ${d}, perte dite : ${q} → ${i} ${j} ${strip(h).slice(0, 260)}`); }
  start(12, MILK, {}, {}, l); for (const q of no) ok(!lostIn(q) && strip(raw(q)).includes(strip(t(LATCH))), `${l}, pas une perte : ${q}`);
}
await go('fr'); start(12, MILK); { const h = raw('mon bébé est mort, j\'ai un sein rouge et de la fièvre'), a = h.indexOf('tel:15'), b = h.indexOf('tel:3114'), c = h.indexOf('Un sein rouge'); ok(a >= 0 && a < b && b < c, 'perte et fièvre : le 15, puis l\'écoute, puis le sein'); }
start(150, MILK); ok(!milkWord(say('mon bébé est mort, pas de règles depuis l\'accouchement')) && !/grossesse est possible/.test(say('mon bébé est mort, pas de règles depuis l\'accouchement')), 'perte dite, absence de règles : sans allaitement'); ok(!lostTalk('j\'ai une mastite') && lostTalk('mon ange me manque, j\'ai une mastite'), 'le doute suffit à taire l\'allaitement');
// Des seins gonflés avant les règles.
{ const G = { fr: ['mes seins sont gonflés avant mes règles', 'j\'ai les seins gonflés', 'j\'ai le sein gonflé et rouge avant mes règles', 'mastite pendant mes règles'], en: ['my breasts are swollen and sore before my period', 'my breasts are swollen', 'my breast is swollen and red before my period', 'mastitis during my period'], es: ['tengo los pechos hinchados antes de la regla', 'tengo los pechos inflamados', 'tengo el pecho hinchado y rojo antes de la regla', 'mastitis con la regla'], pt: ['meus seios estão inchados antes da menstruação', 'meus seios estão inchados', 'meu seio está inchado e quente antes da menstruação', 'mastite na menstruação'], de: ['meine Brüste sind geschwollen vor der Periode', 'meine Brüste sind geschwollen', 'meine Brust ist geschwollen und rot vor der Periode', 'Brustentzündung während der Periode'], it: ['ho i seni gonfi prima del ciclo', 'ho i seni gonfi', 'ho il seno gonfio e caldo prima del ciclo', 'mastite durante il ciclo'] };
  for (const [l, [a, b, c, d]] of Object.entries(G)) { await go(l); start(300, { ...NO, mode: 'standard' }, {}, {}, l); ok(!breastSaid(a) && !breastSaid(b) && !say(a).includes(t('Un sein rouge, chaud ou douloureux')), `${l}, à 300 jours, tendus : la réponse habituelle`); ok(!!breastSaid(c) && !!breastSaid(d), `${l}, rouge, chaud ou nommé : la carte, même avec les règles`); start(150, MILK, {}, {}, l); ok(!breastSaid(a) && !!breastSaid(b), `${l}, en allaitant : gonflés, oui ; avant les règles, non`); } await go('fr'); start(12, MILK); ok(!!breastSaid('sein gonflé et fièvre avant mes règles'), 'avec de la fièvre : la carte'); }
// Une seule période notée, aucun cycle complet.
start(50, MILK, { ...run(-290, 5, 'xheavy'), ...lo() }); { const r = rep(); ok(/Derniers cycles/.test(r) && /11 sept\. 2025/.test(r) && /\|5\|+Très abondant/.test(r) && !/Cycles complets notés|En résumé/.test(r), 'une période seule reste dans le rapport → ' + r.slice(r.indexOf('Derniers cycles'), r.indexOf('Derniers cycles') + 260)); }
start(50, { ...MILK, birth: undefined }, run(20, 6, 'heavy')); ok(/Derniers cycles/.test(rep()) && /18 juil\. 2026/.test(rep()), 'sans date de naissance : elle reste aussi');
// « Plus » peut dire davantage.
{ const M = { fr: ['j\'allaite plus longtemps la nuit', 'j\'allaite plus souvent', 'je n\'allaite plus et je suis fatiguée'], en: ['i don\'t breastfeed at night', 'i\'m not breastfeeding as much', 'i\'m no longer breastfeeding and i\'m tired'], es: ['ya no doy el pecho por la noche', 'ya no doy el pecho tanto', 'ya no doy el pecho y estoy cansada'], pt: ['não amamento mais à noite', 'não amamento tanto', 'não amamento mais e estou cansada'], de: ['ich stille nicht mehr so oft', 'ich stille nicht mehr nachts', 'ich stille nicht mehr und bin müde'], it: ['non allatto più di notte', 'non allatto più così spesso', 'non allatto più e sono stanca'] };
  for (const [l, [a, b, c]] of Object.entries(M)) { await go(l); start(210, MILK, {}, {}, l); ok(!quitSaid(a) && !weanSaid(a) && !quitSaid(b) && !weanSaid(b), `${l}, pas un arrêt : ${a} / ${b}`); ok(quitSaid(c), `${l}, un arrêt : ${c}`); } await go('fr'); start(210, MILK); ok(/En allaitant/.test(say('j\'allaite plus longtemps la nuit et j\'ai pas mes règles')), 'elle allaite encore : la réponse le dit'); }

// ---------- Après la perte d'un bébé, partout ----------
for (const d of [3, 12, 25, 46, 70, 130, 200, 300, 380]) for (const days of [{}, { ...lo(), ...run(45, 3, 'light') }, two()]) {
  const past = Object.fromEntries(Object.entries(days).filter(([k]) => k <= at(d)));
  for (const c of ['none', 'pill']) { start(d, { ...LOSS, contra: c, ...(c === 'pill' ? { regimen: 'cont' } : {}) }, past); const parts = { accueil: home(), rapport: strip(sheet({ type: 'report' })) }; for (const q of ['pas de règles depuis l\'accouchement c\'est normal', 'mon sein est rouge et chaud', 'quand reviennent les règles après un accouchement ?', 'j\'ai peur d\'être enceinte']) parts[q] = say(q); for (const [k, h] of Object.entries(parts)) { const m = /.{0,60}(?:allait|tétée|ton bébé|nouvelle grossesse).{0,40}/i.exec(h); ok(!m, `perte, jour ${d}, ${c}, ${k} : ${m && m[0]}`); } }
}
// Les réponses écrites pour tout le monde : l'allaitement s'en va, le reste de la phrase reste ; et si elle en parle elle-même, rien ne change.
for (const l of ['fr', 'en', 'es', 'pt', 'de', 'it']) {
  await go(l); const all = (await import(`../js/content/${l}/index.ts`)).default.answers, xs = all.filter((x) => milkWord(x.a) || milkWord(x.q)); ok(xs.length >= 5, `${l} : des réponses parlent d'allaitement (${xs.length})`);
  start(150, LOSS, {}, {}, l); for (const x of xs) { if (x.art !== 'postpartum') { const y = noMilk('', x.a); ok(!milkWord(y) && y.length > x.a.length - 40 && !/,,| ,|  /.test(y), `${l} : ${x.q} → ${y}`); ok(noMilk(x.q + ' ' + ({ fr: 'allaitement', en: 'breastfeeding', es: 'lactancia', pt: 'amamentar', de: 'stillen', it: 'allattare' })[l], x.a) === x.a, `${l}, elle en parle : la réponse entière`); } if (!milkWord(x.q)) ok(!milkWord(say(x.q)), `${l}, perte : ${x.q} → ${say(x.q).slice(0, 300)}`); }
  for (const q of all.filter((x) => /^breast/.test(x.art)).map((x) => x.q)) ok(!milkWord(say(q)), `${l}, perte, le sein : ${q}`);
  start(150, NO, {}, {}, l); for (const x of xs) ok(noMilk('', x.a) === x.a, `${l}, sans perte : inchangé`);
}
await go('fr'); start(60, LOSS); { const h = say('est-ce que je peux tomber enceinte juste après un accouchement ?'); ok(/Une grossesse après un accouchement \?/.test(h) && !milkWord(h), 'perte : la contraception, sans l\'allaitement → ' + h.slice(0, 300)); ok(milkWord(say('peut-on tomber enceinte en allaitant ?')), 'elle dit « en allaitant » : la réponse habituelle'); ok(!milkWord(say('sein pousse')), 'la liste « À lire » non plus'); }
log(bad ? `${bad} problème(s) sur ${n}` : `Après une naissance, la suite OK (${n} contrôles)`);
process.exit(bad ? 1 : 0);

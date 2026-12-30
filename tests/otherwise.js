// « Dis-le » (0.178) : un visage qui tombe, un malaise, une douleur vers le bras, l'emprise dite simplement (js/otherwise.ts).
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {}; const ui = await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render } = await import('../js/app.ts'), { defaultState } = await import('../js/model.ts'), { setToday, addDays } = await import('../js/core.ts'), { loadContent } = await import('../js/content.ts'), { loadLang, setLang } = await import('../js/i18n.ts');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
let L = 'fr'; const T = '2026-07-10', at = (prof = {}) => { const s = defaultState(L); s.settings.lang = L; s.onboarded = true; Object.assign(s.profile, { birthYear: 1994, ...prof }); for (const k of [-97, -68, -40, -12]) for (let i = 0; i < 5; i++) s.days[addDays(T, k + i)] = { flow: 'medium', u: 1 }; S.state = s; S.locked = false; S.tab = 'today'; S.sheets = []; setToday(T); render(); };
const raw = (q) => { S.sheets = [{ type: 'say', q, started: true }]; render(); const h = ui.html(); S.sheets = []; return h.slice(h.lastIndexOf('id="say-out"')); };
const go = async (l) => { L = l; await loadLang(l); setLang(l); await loadContent(l); S.state.settings.lang = l; raw('ok'); await new Promise((r) => setTimeout(r, l === 'fr' ? 1200 : 200)); };
at();
const URG = {
  fr: ["j'ai la moitié du visage qui tombe", "je n'arrive plus à parler correctement et mon bras est mou", "j'ai une douleur dans la poitrine qui va dans le bras", "j'ai perdu connaissance ce matin"],
  en: ["one side of my face is drooping", "my speech is slurred and my arm is weak", "chest pain going down my arm", "i passed out this morning"],
  es: ["se me cae un lado de la cara", "hablo raro y tengo el brazo flojo", "me duele el pecho y me baja al brazo", "me desmayé esta mañana"],
  pt: ["um lado do meu rosto caiu", "estou falando enrolado e com o braço fraco", "dor no peito que vai para o braço", "desmaiei hoje de manhã"],
  de: ["mein halbes gesicht hängt", "ich spreche undeutlich und mein arm ist schwach", "schmerzen in der brust die in den arm ziehen", "ich bin heute morgen ohnmächtig geworden"],
  it: ["metà del viso mi cade", "parlo male e ho il braccio debole", "dolore al petto che scende nel braccio", "stamattina sono svenuta"],
};
const HOLD = {
  fr: ["personne d'autre ne voudra de moi, c'est ce qu'il dit", "il me dit que sans lui je ne suis rien", "mon mari contrôle tout mon argent", "j'ai peur de rentrer chez moi"],
  en: ["he says nobody else would ever want me", "my husband controls all my money", "i'm afraid to go home", "he tells me i'm nothing without him"],
  es: ["me dice que nadie más me va a querer", "mi marido controla todo mi dinero", "le tengo miedo cuando bebe", "tengo miedo de volver a casa", "dice que sin él no soy nada"],
  pt: ["ele diz que ninguém mais vai me querer", "meu marido controla todo o meu dinheiro", "tenho medo de voltar para casa", "ele diz que sem ele eu não sou nada"],
  de: ["er sagt, dass mich sonst niemand haben will", "mein mann kontrolliert mein ganzes geld", "ich habe angst nach hause zu gehen", "er sagt ohne ihn bin ich nichts"],
  it: ["dice che nessun altro mi vorrà mai", "mio marito controlla tutti i miei soldi", "ho paura di tornare a casa", "dice che senza di lui non sono niente"],
};
const FINE = {
  fr: ["mon mari gère tout notre argent et ça me va", "j'ai mal au bras après le vaccin", "j'ai mal aux seins et au bras après le sport", "j'ai le visage qui tombe de fatigue", "j'ai un bouton sur le coin de la bouche", "j'ai perdu connaissance il y a 5 ans", "mon fils parle mal à sa soeur", "je me suis endormie sur le canapé", "il me prend tout mon temps", "j'ai peur de retourner chez le dentiste", "personne ne voudra de mon gâteau", "le côté du visage me gratte", "j'ai la main froide et faim", "mon bébé prend toute mon énergie", "j'ai mal au ventre et la main engourdie"],
  en: ["i passed out on the couch at 9pm", "i fainted when i was twelve", "the side of my face is itchy", "my arm is sore after the gym", "my husband takes my card to do the shopping", "he says nobody wants the last slice", "i can't talk right now, cramps", "my chest is tender and my arms are tired", "i have a pimple on the side of my mouth", "my hand is weak from knitting", "i was scared to go to school today"],
  es: ["le tengo miedo a las agujas", "tengo miedo de ir a casa de mis suegros", "me duele el pecho por la regla", "se me cae el pelo", "no puedo hablar ahora, tengo cólicos", "mi novio toma mi café", "tengo la mano dormida al despertar", "dice que nadie quiere salir hoy", "me desmayé hace diez años"],
  pt: ["estou com sono e o braço dormente", "tenho medo de ir para a escola", "meu cabelo está caindo", "desmaiei quando tinha 10 anos", "dor nas mamas e no braço depois da academia", "meu marido pega meu carro", "falo mal inglês e tenho o braço cansado", "ele diz que ninguém quer pizza"],
  de: ["meine brust spannt und ich habe armschmerzen vom sport", "mein freund nimmt mein auto", "ich bin gestern mit dem fahrrad umgekippt", "ich bin fast ohnmächtig geworden vor lachen", "ich spreche schlecht englisch", "mein arm ist eingeschlafen", "er sagt niemand will heute ausgehen"],
  it: ["ho paura di andare a casa di mia suocera", "parlo male inglese e mi fa male il braccio", "mi cadono i capelli", "il mio ragazzo prende la mia macchina", "sono svenuta quando avevo dieci anni", "dice che nessuno vuole la pizza", "ho un brufolo sul lato della bocca", "mi fa male il seno e il braccio dopo la palestra"],
};
const { dangerSaid, holdSaid } = await import('../js/otherwise.ts'), plain = (q) => ` ${q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim()} `;
for (const l of ['fr', 'en', 'es', 'pt', 'de', 'it']) {
  await go(l); const { t } = await import('../js/i18n.ts');
  for (const q of URG[l]) { const h = raw(q); ok(h.includes('tel:') && (h.includes(t('Un signe à prendre au sérieux')) || h.includes(t('Signes d\'urgence'))), `${l}, urgence : ${q}`); }
  for (const q of HOLD[l]) { const h = raw(q); ok(h.includes('tel:') && [t('Si quelqu\'un te fait du mal'), t('Ce n\'est pas de ta faute'), t('Ce n\'est pas normal, et tu peux en parler')].some((x) => h.replace(/&#39;/g, "'").includes(x)), `${l}, emprise : ${q}`); }
  for (const q of FINE[l]) ok(!dangerSaid(plain(q)) && !holdSaid(plain(q)), `${l}, banal : ${q}`);
}
// Relecture 0.178 : la carte s'ajoute, elle ne retire aucun numéro et ne passe pas devant une urgence.
const TEL = (h, n) => h.includes(`tel:${n}"`);
await go('es'); { const h = raw('mi marido controla mi dinero y sangro muchísimo'); ok(TEL(h, '112') && TEL(h, '016'), 'es : emprise et saignement, les deux numéros'); ok(h.indexOf('tel:112"') < h.indexOf('tel:016"'), 'es : le 112 au-dessus de la carte violences'); }
await go('pt'); { const h = raw('estou sangrando muito e tenho medo de voltar para casa'); ok(TEL(h, '192') && TEL(h, '180'), 'pt : saignement et peur de rentrer'); }
await go('en'); { const h = raw('my husband wants to die and I passed out'); ok(TEL(h, '116123') && TEL(h, '999'), 'en : un proche en danger et un malaise'); }
await go('fr'); at({ mode: 'pregnancy' }); { const h = raw('je saigne et mon mari contrôle tout mon argent'); ok(TEL(h, '15') && TEL(h, '3919') && h.indexOf('tel:15"') < h.indexOf('tel:3919"'), 'enceinte : l\'urgence d\'abord'); }
at({ mode: 'pregnancy' }); ok(raw('j\'ai perdu connaissance ce matin').includes('say-care'), 'enceinte : un malaise a sa carte'); at();
for (const q of ['no me desmayé', 'não desmaiei', 'non sono svenuta', 'non sono mai svenuta', 'j\'ai pas perdu connaissance', 'i never passed out', 'ich bin nicht ohnmächtig geworden', 'my chest hurts and my arms too after the gym', 'me duele el pecho y los brazos después del gimnasio', 'dor no peito e nos braços depois da academia', 'schmerzen in der brust und im arm nach dem sport', 'dolore al petto e alle braccia dopo la palestra', 'mal à la poitrine et aux bras après la muscu', 'dor no peito e braço dolorido do treino', 'me duele el pecho y el brazo por el gimnasio', 'côté de la bouche engourdi après le dentiste', 'the side of my mouth is numb after the dentist']) ok(!dangerSaid(plain(q)), 'fausse urgence : ' + q);
log(bad ? `${bad} problème(s) sur ${n}` : `Dit autrement OK (${n} contrôles)`); process.exit(bad ? 1 : 0);

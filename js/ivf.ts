// « Dis-le » en PMA (0.155) : un signe après une stimulation ou une ponction, un saignement après un transfert, un échec. Et le souffle court, dit de soi, dans les 6 langues.
// Une langue à la fois. Ces cartes s'ajoutent toujours à la fin : jamais devant une urgence, une violence ou une détresse dites dans la même phrase.
// Signes : Agence de la biomédecine (procreation-medicale.fr), NHS « IVF », Guy's and St Thomas' « Risks of IVF ».
import { S } from './app.ts';
import { plainQ } from './answers.ts';
import { diff, today } from './core.ts';
import { getLang, t } from './i18n.ts';
import { articleTitle } from './library.ts';
import { telBtns } from './tel.ts';
import type { State } from './model.ts';

type L = Record<string, string>;
const R = new Map<string, RegExp>(), rx = (s: string) => R.get(s) || (R.set(s, new RegExp(`(?<![a-z])(?:${s})(?![a-z])`)), R.get(s)!);
const of = (l: L) => l[getLang()] || l.fr, has = (l: L, f: string) => rx(of(l)).test(f);

/* ---------- Le souffle court ---------- */
const HARDB = '(?:du mal|beaucoup de mal|de la peine|des difficultes|de la difficulte|une gene)';
/** Dit de soi, au présent, sans négation : « I'm not short of breath », « my friend is short of breath », « can PMS make you short of breath? » n'y sont pas. */
const BR: L = {
  fr: `je (?:me sens|suis|me retrouve)(?: (?:tres|trop|super|vraiment|un peu|toujours|tout le temps|vite|tellement|si|constamment|toute?|encore|aussi|hyper)){0,3} essouffle\\w*|j ai (?:toujours |souvent |encore )?(?:${HARDB} (?:a|pour) (?:bien )?respirer|(?:le )?souffle (?:tres |un peu )?court)|je (?:manque d air|respire mal)|l air me manque`,
  en: 'i (?:m|am|feel|ve been|have been|get|keep getting)(?: (?:so|very|really|a|bit|little|quite|always|still|suddenly|constantly|feeling|getting|just|also|now|today|extremely|too|and|dizzy|tired|faint)){0,4} (?:(?:short|out) of breath|breathless|(?:struggling|finding it (?:hard|difficult)|having (?:trouble|difficulty|a hard time))(?: to)? breath(?:e|ing))|i (?:have|ve|ve got|have got|am having|m having|keep having)(?: (?:some|a lot of|got|had|really|bad|terrible|sudden|constant|severe|mild|such)){0,2} (?:shortness of breath|(?:trouble|difficulty|problems) breathing|breathing (?:difficulties|difficulty|problems|trouble))|it s (?:so |really |very )?(?:hard|difficult) (?:for me )?to breathe',
  es: '(?<!(?<![a-z])(?:no|nunca|ni) )(?:estoy (?:siempre |muy )?sin (?:aire(?! acondicionado)|aliento)|me falta(?: mucho| un poco)? (?:el )?(?:aire(?! acondicionado)|aliento)|(?:tengo|siento|noto) (?:mucha |algo de |una )?(?:falta de (?:aire|aliento)|dificultad (?:para|al) respirar)|me cuesta (?:mucho |un poco )?respirar|me quedo sin (?:aire|aliento)|respiro mal)',
  pt: '(?<!(?<![a-z])(?:nao|nunca|nem) )(?:(?:estou|to|tou|ando|fico|me sinto) (?:com (?:muita |um pouco de |uma )?(?:falta de ar|dificuldade (?:para|de|em) respirar)|sem (?:ar(?! condicionado)|folego))|(?:sinto|tenho) (?:tido )?(?:muita |uma )?(?:falta de ar|dificuldade (?:para|de|em) respirar)|me falta (?:o )?ar(?! condicionado)|respiro mal)',
  de: 'ich (?:hab|habe|leide unter|bekomme|bekomm|krieg|kriege|bin)(?: (?:so|sehr|etwas|leichte|starke|plotzlich|immer|oft|ganz|total|gerade|heute)){0,3} (?:atemnot|kurzatmig|ausser atem|luftnot|(?:schlecht|kaum|schwer|zu wenig|nicht genug) luft|atemprobleme|probleme (?:beim|mit dem) atmen)|mir bleibt (?:so |immer |oft )?die luft weg|mir fehlt die luft|ich kann (?:kaum|schlecht|nur schwer|nicht (?:richtig|gut)) (?:atmen|durchatmen)|(?:das )?atmen fallt mir schwer|(?:atme ich|ich atme) (?:(?:so|sehr|immer|nur|ziemlich|noch|ganz) ){0,2}(?:schlecht(?:er)?|schwer(?:er)?)(?![a-z])',
  it: '(?<!(?<![a-z])(?:non|mai|ne) )(?:mi manca(?: (?:un po|spesso|sempre|proprio))? (?:il (?:fiato|respiro)|l aria(?! condizionata))|ho (?:sempre |spesso )?(?:il )?(?:fiato|respiro) corto|(?:faccio|ho) (?:molta |tanta |un po di )?(?:fatica|difficolta) (?:a|nel) respirare|sono senza fiato|respiro male)',
};
const BARE = /^ (?:(?:so|very|really|suddenly) )?(?:(?:short|out) of breath|breathless|shortness of breath)(?: (?:today|now|tonight|suddenly|since (?:this morning|yesterday|last night)))* $/;
/** L'effort, le nez, le rire, le passé : la réponse habituelle reste. */
const CALMB: L = {
  fr: 'cour(?:s|ir|ant|u|e)|course|marche vite|marchant|escaliers?|sport\\w*|gym|muscu\\w*|entraine\\w*|velo|nag\\w+|natation|piscine|danse\\w*|rando\\w*|monte|monter|montant|montee|grimp\\w*|efforts?|footing|jogging|foot|yoga|l amour|rapports?|nez|rhume|enrhume\\w*|masque|sinus\\w*|soutien gorge|rire|rigol\\w*|il y a (?:\\w+ )?(?:ans?|mois)',
  en: 'run|running|runs|ran|jog\\w*|walk\\w* (?:fast|quickly|uphill|up)|uphill|hills?|stairs|climb\\w*|exercis\\w*|work ?outs?|working out|gym|sports?|swim\\w*|cycl(?:e to|ing)|bike|biking|hik\\w*|training|train|danc\\w*|sprint\\w*|cardio|football|tennis|yoga|sex|nose|nasal|cold|congested|congestion|stuffy|stuffed|blocked|sinus\\w*|snor\\w*|mask|corset|bra|excite\\w*|laugh\\w*|joy|used to|(?:years?|months?) ago',
  es: 'corr(?:o|er|iendo|i)|carrera|escaleras?|deporte|gimnasio|gym|ejercicio|entren\\w*|bici\\w*|nad(?:o|ar|ando)|bail\\w*|subir|subo|subiendo|cuesta arriba|sexo|relaciones|nariz|resfriad\\w*|constipad\\w*|congestion\\w*|catarro|mascarilla|risa|reir\\w*|hace (?:\\w+ )?(?:anos?|mes|meses)',
  pt: 'corr(?:o|er|endo|i|ida)|escadas?|esporte|academia|exercicio\\w*|trein\\w*|bicicleta|bike|nad(?:o|ar|ando)|danc\\w*|subir|subo|subindo|ladeira|sexo|nariz|resfriad\\w*|gripad\\w*|congestion\\w*|mascara|rir|rindo|ha (?:\\w+ )?(?:anos?|mes|meses)',
  de: 'jogg\\w*|lauf\\w*|renn\\w*|treppen?\\w*|sport\\w*|training|trainier\\w*|fitness\\w*|rad|radfahr\\w*|fahrrad\\w*|schwimm\\w*|tanz\\w*|wander\\w*|berg\\w*|anstreng\\w*|sex|nase|verschnupft|schnupfen|erkaltet|erkaltung|maske|lach\\w*|vor (?:\\w+ )?(?:jahre?n?|monate?n?)',
  it: 'corr(?:o|ere|endo)|corsa|scale|sport\\w*|palestra|eserciz\\w*|allen\\w*|bici\\w*|nuot\\w*|ball(?:o|are|ando)|salire|salgo|salendo|salita|camminata|sesso|rapport\\w*|naso|raffredd\\w*|mascherina|rid(?:o|ere|endo)|(?:ann[io]|mes[ei]) fa',
};
const REST: L = { fr: 'moindre effort|sans (?:aucun )?effort|au repos|sans rien faire|allongee?|assise?|levres bleues', en: 'at rest|resting|sitting|doing nothing|not doing anything|lying down|for no reason|slightest effort|blue lips|lips are blue', es: 'en reposo|sin hacer nada|sentad[ao]|tumbad[ao]|minimo esfuerzo', pt: 'em repouso|sem fazer nada|sentad[ao]|deitad[ao]|minimo esforco', de: 'in ruhe|ohne grund|ohne anstrengung|im sitzen|im liegen|geringster? anstrengung', it: 'a riposo|senza fare niente|senza motivo|sedut[ao]|sdraiat[ao]|minimo sforzo' };
/** Le nez bouché : jamais la carte d'urgence, même en PMA. */
const NOSE = /(?<![a-z])(?:nez|enrhume\w*|nose|nasal|stuffy|congested|nariz|nase|verschnupft|naso|raffreddat\w*)(?![a-z])/;
/** Dit sans « je », mais en PMA : « souffle court après la ponction ». En tête d'un bout de phrase : ni question, ni négation, ni quelqu'un d'autre, ni effort. */
const BAREB: L = { fr: '(?:le )?souffle (?:tres |un peu |super )?court|(?:a bout de souffle|hors d haleine)|essoufflee?|essoufflement|(?:du |beaucoup de )?mal a respirer|(?:difficultes?|gene) (?:a respirer|pour respirer|respiratoires?)', en: '(?:short(?:ness)?|out) of breath|breathless(?:ness)?|(?:trouble|difficulty) breathing', es: '(?:falta de|sin) (?:aire(?! acondicionado)|aliento)|dificultad (?:para|al) respirar', pt: '(?:falta de|sem) ar(?! condicionado)|sem folego|dificuldade (?:para|de|em) respirar', de: 'atemnot|luftnot|kurzatmig(?:keit)?|ausser atem|(?:schlecht|kaum) luft', it: '(?:il |con il )?(?:fiato|respiro) corto|senza (?:fiato|respiro)|mancanza di (?:fiato|respiro|aria(?! condizionata))|(?:fatica|difficolta) (?:a|nel) respirare' };
const NOWB = 'maintenant|et la|aujourd hui|ce (?:matin|soir)|depuis(?: (?:hier|ce matin|cette nuit))?|now|today|tonight|this morning|since(?: (?:then|yesterday|this morning))?|ahora|hoy|esta (?:manana|noche)|desde (?:ayer|entonces|ontem)|agora|hoje|jetzt|heute|seitdem|seit gestern|ora|adesso|oggi|stamattina|stasera|da ieri';
const ADV = `(?:(?:et|and|y|e|und|tres|un peu|du coup|so|very|really|a bit|suddenly|mucha|muita|starke|toujours|still|${NOWB}) )*`;
/** En tête d'un morceau, après « et », ou juste après un mot de temps : « ponction hier souffle court », « ventre gonflé et souffle court » (0.156.1). */
const HEADB = `(?:^ *| (?:et|and|y|e|und|puis|then|hier|yesterday|ayer|ontem|gestern|ieri|${NOWB}) )`;
const bareB = (q: string, f: string) => !/[?¿]/.test(q) && ctx(f) && !THEN.test(f) && !HERS.test(f) && !has(CALMB, f) && q.split(/[.,;:!\n…]+/).some((x) => new RegExp(`${HEADB}${ADV}(?:${of(BAREB)})(?![a-z])`).test(plainQ(x)));
/** Les mots de tous les jours, compris seulement si la phrase parle de PMA : « ponction jeudi, je peine à respirer », « winded since my egg retrieval » (0.156.1). */
const LOOSE: L = {
  fr: '(?:suis|me sens) a bout de souffle|manque de souffle|(?:peine|galere|lutte) a respirer|respiration (?:tres |plus )?(?:difficile|courte)|(?:n?arrive|peux) (?:pas|plus) a? ?(?:bien )?respirer|(?:arrive|peux) (?:pas|plus) a? ?reprendre mon souffle|(?:j|m) ?etouffe|je suffoque|(?:je suis|jsuis|chuis|chui) (?:\\w+ )?ess?ouff?l\\w*|soufle (?:tres )?court',
  en: '(?:can ?t|cannot|can (?:hardly|barely)) (?:\\w+ )?(?:breathe?|catch my breath|get (?:my|enough) (?:breath|air))|hard to (?:breathe?|catch my breath)|struggl\\w* (?:to |with )?breath\\w*|short of br\\w*th\\w*|out of br\\w*th|winded|gasping|breathing is (?:very |really |so )?(?:hard|difficult|harder)',
  es: 'me ahogo|ahogos?|me sofoco|respiro (?:con dificultad|fatal)|no (?:puedo|consigo|logro) (?:casi )?respirar|cuesta (?:mucho )?respirar|dificil respirar',
  pt: 'ofegante|falta(?:ndo)? (?:o )?ar(?! condicionado)|dificil respirar|nao (?:consigo|estou conseguindo) respirar|respiro com dificuldade|sufocada?',
  de: '(?:nicht|kaum|schlecht|schwer) (?:mehr )?(?:richtig |gut )?(?:durch)?atmen|atmen (?:fallt|ist) (?:mir )?(?:so |sehr )?schwer|(?:keine|kaum|nicht genug) luft|nach luft|kurzatmi\\w*',
  it: 'fiatone|affann\\w*|non (?:riesco a|posso) respirare|respiro (?:male|a fatica|affannoso)|manca il (?:fiato|respiro)',
};
const NOLOOSE = /(?<![a-z])(?:pas|plus|jamais|aucun|sans|not|no|never|without|nunca|sin|nao|sem|nem|nicht|nie|ohne|non|senza|niente|mai)(?: (?:de|d|ho|sono|ha|me|estoy|estou|am|il|un|le|the|any|at all|tengo)){0,2} (?:a bout de souffle|manque de souffle|soufle|ahogos?|ahogo|sofoco|ofegante|sufocada?|falta|fiatone|affann\w*|winded|gasping|short of|out of|kurzatmi\w*)/;
/** Un homme de l'entourage, sans un mot sur soi : « my husband is gasping since my egg retrieval ». */
const HIM = /(?<![a-z])(?:mari|copain|conjoint|pere|frere|husband|boyfriend|partner|dad|father|brother|he|marido|novio|padre|hermano|namorado|pai|irmao|ele|mann|freund|vater|bruder|er|marito|ragazzo|fratello|lui)(?![a-z])/;
const looseB = (q: string, f: string) => !/[?¿]/.test(q) && ctx(f) && !THEN.test(f) && !HERS.test(f) && !NOLOOSE.test(f) && !NOSE.test(f) && !(HIM.test(f) && !SELF.test(f)) && !has(CALMB, f) && has(LOOSE, f);
export function breathSaid(q: string): boolean {
  const f = plainQ(q); if (bareB(q, f) || looseB(q, f)) return true;
  if (!has(BR, f) && !(getLang() === 'en' && BARE.test(f) && !/[?]/.test(q))) return false;
  if (has(REST, f) || (ctx(f) && !NOSE.test(f))) return true;
  return !has(CALMB, f) && !(/[?¿]/.test(q) && /(?<![a-z])normale?(?![a-z])/.test(f));
}

/* ---------- La PMA ---------- */
const DRUG = 'ovitrelle|ovidrel|gonal\\w*|menopur|puregon|pregnyl|bemfola';
/** Le mot dit la PMA à lui seul. */
const SURE: L = {
  fr: `fiv|icsi|pma|ponction (?:ovarienne|folliculaire|(?:d|des|de mes) ?ovocyt\\w*|d ovules)|stimulation (?:ovarienne|hormonale)|transferts? (?:d|de l|de mon|de nos|de|d un|des|de deux) ?(?:embryons?|blastocystes?)|transfert embryonnaire|inseminations?|piqure de declenchement|hyperstimul\\w*|${DRUG}`,
  en: `ivf|icsi|egg (?:retrieval|collection|pick ?up)|eggs? (?:were )?(?:retrieved|collected)|ovarian stimulation|stims|embryos? (?:transfer\\w*|was put back)|(?:frozen|fresh|blastocyst) transfer|fet|iui|insemination|trigger (?:shot|injection)|ohss|hyperstimul\\w*|${DRUG}`,
  es: `fiv|icsi|puncion (?:ovarica|folicular|de (?:ovulos|ovocitos))|estimulacion (?:ovarica|hormonal)|transferencia (?:de (?:los |mis |mi |un |dos )?embrion\\w*|embrionaria|de blastocisto\\w*)|inseminacion(?:es)?|reproduccion asistida|hiperestimul\\w*|${DRUG}`,
  pt: `fiv|icsi|puncao (?:ovariana|folicular|de ovulos|dos ovulos)|(?:coleta|captacao) (?:de |dos |dos meus )(?:ovulos|oocitos|ovocitos)|aspiracao folicular|estimulacao (?:ovariana|hormonal)|transferencia (?:de |do |dos |do meu |de um )?embri\\w*|inseminacao|reproducao assistida|hiperestimul\\w*|${DRUG}`,
  de: `ivf|icsi|kunstlichen? befruchtung|eizell(?:entnahme|punktion)|eizellen (?:entnommen|punktiert)|follikelpunktion|eierstock(?:punktion|stimulation)|hormonstimulation|embryo(?:nen)? ?transfer|kryotransfer|blastozystentransfer|insemination|kinderwunschbehandlung|uberstimul\\w*|hyperstimul\\w*|ohss|${DRUG}`,
  it: `fivet|fiv|icsi|pma|pick ?up|prelievo (?:ovocitario|degli (?:ovociti|ovuli)|di ovociti)|stimolazione (?:ovarica|ormonale)|transfer (?:embrionario|di (?:un )?embrion\\w*|dell embrione|degli embrioni|di blastocist\\w*)|inseminazione|iperstimol\\w*|${DRUG}`,
};
/** Le mot est courant ailleurs : compris seulement en projet bébé (la ponction : partout sauf enceinte), et sans un autre sens dans la phrase. */
const MAYBE: L = { fr: 'ponction|ponctionne\\w*|transfert|stimulation', en: 'transfer|retrieval', es: 'puncion|transferencia|estimulacion', pt: 'puncao|transferencia|estimulacao', de: 'punktion|transfer|stimulation', it: 'puntura follicolare|transfer|stimolazione' };
const NOTIVF = /(?<![a-z])(?:lombaire|lumbar\w*|lumbal\w*|lombare|mammaire|sein|breast|mama|pecho|brust|seno|thyroid\w*|tiroid\w*|schilddruse\w*|genou|knee|rodilla|joelho|knie|ginocchio|kystes?|cysts?|quistes?|cistos?|zyste\w*|cist[ei]|moelle|foie|liver|pleurale?|veineuse|amnio\w*|donnees|data|phone|mobile|iphone|android|backup|app|bank|money|wire|argent|virement|telephone|fichiers?|photos?|dinero|datos|bancaria|movil|telefono|dinheiro|dados|celular|banco|geld|daten|handy|uberweisung|soldi|dati|cellulare|clitori\w*)(?![a-z])/;
const PUNCT = /(?<![a-z])(?:ponction|ponctionne\w*|puncion|puncao|punktion|retrieval)(?![a-z])/;
/** Un transfert ou une insémination : le saignement qui suit n'est pas toujours celui des règles. */
const MOVED: L = { fr: 'transferts?|inseminations?', en: 'transfer\\w*|fet|iui|insemination', es: 'transferencias?|inseminacion(?:es)?', pt: 'transferencias?|inseminacao', de: '\\w*transfer|insemination', it: 'transfer|inseminazione' };
const OHSS = /(?<![a-z])(?:h[iy]per ?e?stimul\w*|uberstimul\w*|iperstimol\w*|ohss)(?![a-z])/;
/** Enceinte de moins de 12 semaines : l'hyperstimulation peut durer. Après, « la ponction » est plutôt une amniocentèse. */
const early = () => { const d = S.state.profile.pregStart; return !!d && diff(d, today()) < 84; };
function ctx(f: string): boolean {
  if (has(SURE, f)) return true;
  const m = S.state.profile.mode; return has(MAYBE, f) && !NOTIVF.test(f) && (m === 'conception' || (PUNCT.test(f) && (m !== 'pregnancy' || early())));
}
/** Uriner très peu : lu avant d'enlever les négations. */
const PEE: L = {
  fr: '(?:n )?urine\\w* (?:presque |quasiment |vraiment |tres )?(?:plus|peu|pas)|(?:presque plus|plus|pas|peu|a peine|du mal a) (?:a )?uriner|(?:fais|fait) (?:presque |tres )?(?:plus|peu|pas) (?:de )?pipi|(?:peu|plus) d urines?|urines? (?:tres )?foncees?',
  en: '(?:barely|hardly|not|isn t|haven t|can t|cannot|can hardly|can barely) (?:been )?(?:pee\\w*|urinat\\w*|passing (?:any )?urine|wee\\w*)|(?:pee\\w*|urinat\\w*|weeing) (?:very |really )?(?:little|less)|(?:very |so )little (?:urine|pee|wee)|dark (?:urine|pee|wee)',
  es: '(?:casi no|apenas|no|poco) (?:puedo )?orin\\w*|orin\\w* (?:muy )?poco|orina (?:muy )?oscura', pt: '(?:quase nao|mal|nao) (?:consigo |estou )?(?:urin\\w*|fazendo xixi|faco xixi)|(?:urin\\w*|xixi) (?:muito )?pouco|urina (?:muito )?escura',
  de: '(?:kaum|fast nicht|wenig|nicht) (?:mehr )?(?:pinkeln|urin|wasserlassen|auf toilette)|(?:muss|kann) kaum (?:noch )?(?:pinkeln|auf (?:die )?toilette)|dunkler urin', it: '(?:non|quasi non|a malapena) (?:riesco a )?(?:urin\\w*|fare pipi|faccio (?:quasi )?pipi)|(?:urino|pipi) (?:molto )?poc[ao]|(?:urina|pipi) (?:molto )?scura',
};
const SIGN: L = {
  fr: '(?:ventre|abdomen|bide)(?: \\w+){0,5} (?:gonfl\\w*|tendu|ballonn\\w*|dur|enorme|enfle\\w*|distendu)|ballonn\\w*|gonflements?|(?:suis|sens)(?: \\w+){0,2} gonflee?|gonflee? du ventre|(?:pris|prise|gagne)(?: \\w+){0,3} (?:kilos?|kg|poids)|\\d ?(?:kilos?|kg) (?:en|de plus)|grossi|vomi\\w*|nausees?|fievre|fievreu\\w*|febrile|frissons?|pertes(?: \\w+){0,3} (?:mauvais\\w*|malodorant\\w*|puent|nauseabond\\w*)|mal (?:au|dans le) (?:bas )?(?:du )?ventre|mal aux? ovaires?|malaises?|vertiges?',
  en: '(?:belly|tummy|stomach|abdomen)(?: \\w+){0,5} (?:swollen|swelling|bloat\\w*|tight|hard|huge|distended|hurts?|sore|painful)|swollen (?:belly|tummy|stomach|abdomen)|bloat\\w*|(?:gained|put on|gaining)(?: \\w+){0,4} (?:kilos?|kgs?|pounds?|lbs?|weight|stone)|weight gain|vomit\\w*|throwing up|threw up|nause\\w*|fever\\w*|a (?:high )?temperature|chills|shiver\\w*|(?:smelly|foul|bad smelling) (?:\\w+ )?discharge|discharge(?: \\w+){0,2} (?:smells?|stinks?|foul)|(?:belly|tummy|stomach|abdominal|pelvic|ovary) (?:pains?|ache|cramps)|dizzy|faint\\w*',
  es: '(?:barriga|vientre|tripa|abdomen)(?: \\w+){0,5} (?:hinchad\\w*|dur[ao]|tens[ao]|enorme|inflamad\\w*)|hinchad[ao]|hinchazon|(?:engord\\w*|(?:ganado|cogido|aumentado|subido)(?: \\w+){0,3} (?:kilos?|kg|peso))|aumento de peso|vomit\\w*|vomitos?|nauseas?|fiebre|febril|escalofrios?|flujo(?: \\w+){0,3} (?:mal|huele|maloliente)|dolor (?:de|en (?:el|la|los)) (?:barriga|vientre|tripa|ovarios?|abdomen)|me duele (?:mucho )?(?:la barriga|el vientre|la tripa)|maread[ao]|mareos?',
  pt: '(?:barriga|ventre|abdomen|abdome)(?: \\w+){0,5} (?:inchad\\w*|dur[ao]|enorme|estufad\\w*)|inchad[ao]|inchaco|(?:engord\\w*|(?:ganhei|aumentei|peguei)(?: \\w+){0,3} (?:kilos?|quilos?|kg|peso))|ganho de peso|vomit\\w*|vomitos?|nauseas?|enjoo\\w*|febre|febril|calafrios?|corrimento(?: \\w+){0,3} (?:cheiro|fedido|fedorento)|dor (?:de|na|no|nos) (?:barriga|ventre|ovarios?|abdomen)|tontura|tont[ao]',
  de: '\\w*bauch(?: \\w+){0,5} (?:geschwollen|aufgeblaht|hart|gespannt|dick|geblaht)|(?:aufgeblahter|geschwollener|dicker) bauch|aufgeblaht|blahbauch|blahungen|(?:kilos?|kg)(?: \\w+){0,3} zugenommen|zugenommen|gewichtszunahme|erbr\\w*|ubergeben|ubelkeit|ubel|fieber|schuttelfrost|ausfluss(?: \\w+){0,2} (?:riecht|stinkt)|(?:stinkender|ubelriechender) ausfluss|(?:bauch|unterleibs?)schmerz\\w*|bauchweh|schwindel\\w*',
  it: '(?:pancia|addome|ventre)(?: \\w+){0,5} (?:gonfi\\w*|dur[ao]|tes[ao]|enorme)|pancia gonfia|gonfi[ao]re|gonfiore|(?:sono|sento) (?:\\w+ )?gonfi[ao]|(?:ingrassat\\w*|(?:preso|presi|aumentat\\w*|messo)(?: \\w+){0,3} (?:chili|chilo|kg|peso))|aumento di peso|vomit\\w*|nausea|febbre|febbricitante|brividi|perdite(?: \\w+){0,3} (?:cattivo odore|maleodoranti|puzzano)|(?:mal di|dolore? (?:alla|di)) pancia|dolori? (?:alle ovaie|addominal\\w*)|vertigini|capogir\\w*',
};
/** Sans dire où : seulement dit de soi, pas « est-ce que la ponction fait mal ? ». */
const HURT: L = { fr: 'j ai (?:tres |trop |si |encore |tellement |toujours |vraiment )?mal(?! (?:a la tete|aux? (?!ventre)|dormi|a (?!mourir|crever)))|douleurs? (?:\\w+ )?(?:depuis|apres)|je souffre', en: 'i m in (?:\\w+ )?pain|i have (?:\\w+ )?pains?(?! in my (?:head|back|tooth))|pain (?:since|after)|(?:it|everything) (?:still )?hurts', es: 'tengo (?:mucho )?dolor(?! de cabeza)|dolor (?:desde|despues|tras)|me duele(?! la cabeza)', pt: 'estou com (?:muita )?dor(?! de cabeca)|dor (?:desde|depois|apos)|doi muito', de: 'ich habe (?:\\w+ )?schmerzen|schmerzen (?:seit|nach)|tut (?:\\w+ )?weh', it: 'ho (?:molto )?(?:male|dolore|dolori)(?! (?:di|alla) testa)|dolor[ei] (?:da|dopo)|mi fa male' };
const SHOULDER: L = { fr: 'epaules?|(?:mal|douleurs?)(?: \\w+){0,4} (?:d un (?:seul )?cote|(?:du|au) cote (?:droit|gauche))', en: 'shoulders?|pains?(?: \\w+){0,4} (?:one side|(?:left|right) side)|(?:left|right) side hurts', es: 'hombros?|dolor(?: \\w+){0,4} (?:un (?:solo )?lado|lado (?:derecho|izquierdo))', pt: 'ombros?|dor(?: \\w+){0,4} (?:um (?:so )?lado|lado (?:direito|esquerdo))', de: 'schulter\\w*|(?:einseitige|einseitiger) \\w*schmerz\\w*|\\w*schmerz\\w*(?: \\w+){0,3} (?:einer seite|(?:linken|rechten) seite)', it: 'spall[ae]|(?:male|dolore)(?: \\w+){0,4} (?:un (?:solo )?lato|lato (?:destro|sinistro))' };
const ACHE = /(?<![a-z])(?:mal|douleurs?|douloureu\w*|pains?|painful|hurts?|aches?|aching|dolor\w*|duele\w*|dor|dores|doi|doendo|\w*schmerz\w*|weh|male)(?![a-z])/;
const BLOODY: L = { fr: 'saign\\w*|sang|pertes? (?:rouges?|marrons?|brunes?|de sang)|spotting|mes regles (?:sont |ont )?(?:arriv\\w*|debarqu\\w*|commence|revenues|la)|j ai (?:eu )?mes regles', en: 'bleed\\w*|bled|blood|spotting|brown discharge|(?:my )?period (?:came|started|arrived|has started|is here)|got my period', es: 'sangr\\w*|manchad\\w*|mancho|manchas? (?:de sangre|marron\\w*)|(?:venido|bajado|llegado) la regla|me vino la regla', pt: 'sangr\\w*|escape|borra marrom|menstruacao (?:desceu|veio|chegou)|menstruei', de: '\\w*blut\\w*|schmierblut\\w*|periode (?:bekommen|gekommen|ist da)|(?:meine )?tage bekommen', it: 'sangu\\w*|sanguin\\w*|perdite (?:rosse|marroni|ematiche|di sangue)|spotting|(?:arrivate|venute|tornate) le mestruazioni|mestruazioni (?:sono )?(?:arrivate|venute)' };
const FAILED: L = {
  fr: 'echecs?|(?<!pas )echoue\\w*|(?<!pas )rate(?:e|es)?(?! (?:ma|mon|une|la|le|l) ?(?:piqure|injection|dose|prise|rendez|heure|appel))|foiree?|(?:pas|rien) (?:marche|pris|fonctionne|tenu|accroche)',
  en: '(?<!(?:not|t|never) )failed(?! to)|(?:didn t|did not|hasn t|has not) (?:work\\w*|tak(?:e|en)|stick|stuck|implant\\w*)|unsuccessful', es: 'fracas\\w*|fallad[ao]s?|(?<!no )ha fallado|fallo|no (?:ha |me ha |nos ha )?(?:funcion\\w*|salido (?:bien|adelante)|prendido|cuajado|agarro|pego|resulto|implantado)',
  pt: '(?<!nao )falhou|falhad[ao]|(?<!nao )fracass\\w*|nao (?:deu certo|funcionou|pegou|vingou|implantou)|deu errado', de: 'fehlgeschlagen|gescheitert|nicht (?:geklappt|funktioniert|eingenistet)|erfolglos\\w*|misslungen|fehlversuch', it: '(?<!non e )fallit[ao]|non (?:e andat[ao] (?:a buon fine|bene)|ha funzionato|ha attecchito|si e impiantato)|andat[ao] male',
};
const NEGRES = /(?<![a-z])(?:negativ\w*|negati(?:f|fs|ve|ves)|bfn|a zero)(?![a-z])/, BETA = /(?<![a-z])(?:beta\w*|b?hcg|bhcg)(?![a-z])/, TESTW = /(?<![a-z])(?:tests?|prise de sang|blood|resultats?|results?|resultados?|prueba|exame|\w*test|ergebnis|analisi|risultato|fiv|ivf|fivet|transfer\w*|inseminat\w*|inseminac\w*|insemination|iui|fet)(?![a-z])/, OTHERTEST = /(?<![a-z])(?:hpv|vih|hiv|covid|serolog\w*|ovulat\w*|lh|frottis|smear|chlamyd\w*|streptoc\w*|genet\w*|pgt)(?![a-z])/;
/** Une crainte, une supposition, une statistique, une autre fois : pas un échec d'aujourd'hui. */
const MAYFAIL: L = { fr: 'si|peur|crains|risques?|chances?|taux|statist\\w*|20\\d\\d|il y a|ans|avant', en: 'if|afraid|scared|worr\\w*|fear|risk|chances?|rates?|what happens|20\\d\\d|years?|months?|before', es: 'si|miedo|riesgo|probabilidad\\w*|tasa|20\\d\\d|hace|anos?|antes', pt: 'se|medo|risco|chances?|taxa|20\\d\\d|ha|anos?|antes', de: 'wenn|falls|angst|risiko|chancen?|rate|quote|20\\d\\d|jahr\\w*|vor', it: 'se|paura|rischio|probabilita|tasso|20\\d\\d|ann[io]|prima' };
const FEAR: L = { fr: 'peur (?:de|d|que|qu)|risques?|eviter|crains', en: 'afraid|scared|worried (?:about|of)|risks?|avoid', es: 'miedo (?:a|de)|riesgos?|evitar', pt: 'medo de|riscos?|evitar', de: 'angst (?:vor|dass)|risik\\w*|vermeiden', it: 'paura (?:di|che)|rischi\\w*|evitare' };
const NOPE: L = {
  fr: '(?:pas|aucune?|sans|ni|jamais|(?:n ai|n est|suis) plus)(?: (?:de|d|du|eu|trop|tres|vraiment)){0,3} [a-z]+(?: (?:ni|ou)(?: de| d)? [a-z]+)*', en: '(?:no|not|without|never|don t have|haven t had|didn t have)(?: (?:any|a|very|really|much|have|had)){0,3} [a-z]+(?: (?:or|nor) [a-z]+)*',
  es: '(?:no (?:tengo|he tenido|hay|me)|no|sin|ni|nunca)(?: (?:nada de|mucha|mucho|muy)){0,2} [a-z]+(?: (?:ni|o) [a-z]+)*', pt: '(?:nao (?:tenho|tive|estou com|estou)|nao|sem|nem|nunca|nenhum\\w*)(?: (?:nada de|muita|muito)){0,2} [a-z]+(?: (?:nem|ou) [a-z]+)*',
  de: '(?:kein\\w*|nicht|ohne|nie|weder)(?: (?:sehr|so|mehr)){0,2} [a-z]+(?: (?:oder|noch|und kein\\w*) [a-z]+)*', it: '(?:non (?:ho|ho avuto|c e)|non|senza|niente|nessun\\w*|ne|mai)(?: (?:piu|molta|molto)){0,2} [a-z]+(?: (?:ne|o) [a-z]+)*',
};
/** Un test positif ou une grossesse dits d'aujourd'hui : l'échec est celui d'une autre fois. « Pas enceinte », « rester positive », « le test était positif » n'y sont pas. */
const YES: L = {
  fr: '(?:tests?|beta|hcg|resultats?|prise de sang)(?: (?:est|sont|de grossesse|hcg|enfin|bien|ce matin|aujourd hui|du jour)){0,3} positi\\w*|(?:suis|^ ?)(?: (?:enfin|bien|maintenant|a nouveau|de nouveau|tombee))* ?enceinte',
  en: 'positive (?:pregnancy |hcg |beta |blood )?(?:test|result|beta)|(?:tests?|beta|hcg|result)(?: (?:is|are|came back|finally|hcg|today)){0,3} positive|tested positive|bfp|(?:i m|i am|^ ?)(?: (?:now|finally|actually|pregnant))* ?pregnant',
  es: '(?:tests?|pruebas?|beta|resultado)(?: (?:es|ha salido|me ha salido|salio|dio|de embarazo|hcg|hoy)){0,3} positiv\\w*|(?:(?<!no )estoy|^ ?)(?: (?:por fin|ahora))* ?embarazada',
  pt: '(?:testes?|exame|beta|resultado)(?: (?:e|deu|esta|de gravidez|hcg|hoje)){0,3} positiv\\w*|(?:(?<!nao )(?:estou|to|tou)|^ ?)(?: (?:finalmente|agora))* ?gravida',
  de: 'positive[rsn]? (?:schwangerschafts)?test|\\w*test(?: (?:ist|war heute|heute|endlich)){0,2} positiv|positiv getestet|(?:ich bin|bin ich|^ ?)(?: (?:jetzt|endlich|wieder))* ?schwanger',
  it: '(?:test|beta|risultato|esame)(?: (?:e|di gravidanza|hcg|oggi|finalmente|risultato)){0,3} positiv\\w*|(?:(?<!non )sono|^ ?)(?: (?:finalmente|ora|di nuovo))* ?incinta',
};
/** Quelqu'un d'autre, sans rien dit de soi. */
const HERS = /(?<![a-z])(?:(?:ma|ta|sa|une|mon|my|a|mi|una|minha|uma|meine[rn]?|eine|mia|un) (?:petite |grande |meilleure |belle |best )?(?:soeur|mere|fille|copine|amie|femme|cousine|tante|collegue|sister|friend|wife|daughter|mother|mum|mom|cousin|girlfriend|colleague|hermana|amiga|mujer|esposa|hija|prima|companera|irma|filha|namorada|colega|schwester|freundin|frau|tochter|cousine|kollegin|sorella|amica|moglie|figlia|cugina|collega)|elle|she|ella|ela|lei)(?![a-z])/, SELF = /(?<![a-z])(?:j|je|m|i|me|tengo|estoy|he|yo|estou|tenho|to|eu|ich|mir|ho|sono|mi (?:fa|sento|sono))(?![a-z])/;
const THEN = /(?<![a-z])(?:il y a (?:\w+ )?(?:ans?|mois|annees?)|l an dernier|l annee derniere|(?:years?|months?) ago|last year|hace (?:\w+ )?(?:anos?|mes|meses)|ano passado|ha (?:\w+ )?(?:anos?|mes|meses)|vor (?:\w+ )?(?:jahre?n?|monate?n?)|letztes jahr|(?:ann[io]|mes[ei]) fa|anno scorso|20[012]\d)(?![a-z])/;

export type Ivf = { /** Épaule, un seul côté : la carte d'urgence. */ urgent: boolean; sign: boolean; /** Uriner très peu. */ pee: boolean; ohss: boolean; bleed: boolean; fail: boolean };
const NO: Ivf = { urgent: false, sign: false, pee: false, ohss: false, bleed: false, fail: false };
export function ivfSaid(q: string): Ivf {
  const f = plainQ(q), on = ctx(f), ohss = OHSS.test(f), mode = S.state.profile.mode, beta = mode === 'conception' && BETA.test(f);
  if ((!on && !beta) || THEN.test(f) || (HERS.test(f) && !SELF.test(f))) return NO;
  const cut = (l: L, x: string) => { const m = rx(of(l)).exec(x); return m ? x.slice(0, m.index) + ' ' : x; };
  const parts = q.split(/[.,;:!?\n…]+/).map((x) => cut(FEAR, plainQ(x))), left = parts.map((x) => x.replace(new RegExp(rx(of(NOPE)).source, 'g'), ' ').replace(/ +/g, ' ')), any = (l: L, xs: string[]) => xs.some((x) => has(l, x));
  const hurts = left.some((x) => ACHE.test(x));
  const urgent = on && any(SHOULDER, left) && hurts, bleed = on && has(MOVED, f) && any(BLOODY, left);
  const pee = on && any(PEE, parts), sign = on && (any(SIGN, left) || pee || (any(HURT, left) && !/[?¿]/.test(q)) || has(BR, f) || bareB(q, f) || looseB(q, f));
  const lost = (l: string) => has(FAILED, l) || (NEGRES.test(l) && (BETA.test(l) || TESTW.test(l)) && !OTHERTEST.test(f));
  const fail = !/[?¿]/.test(q) && parts.some((x) => lost(x) && !has(MAYFAIL, x)) && (OTHERTEST.test(f) || !parts.some((x) => has(YES, x)));
  return { urgent, sign: sign || (ohss && !fail), pee, ohss, bleed: bleed && !fail, fail };
}
const art = (page: string) => (articleTitle(page) ? `<button class="link" data-a="art-open" data-page="${page}">${articleTitle(page)}</button>` : '');
const card = (cls: string, title: string, text: string, more: string) => `<section class="card glass alert ${cls} say-care" data-say><h3>${title}</h3><p class="muted" style="margin:0 0 10px">${text}</p>${more}</section>`;
/** La carte d'urgence ouverte ici (souffle, épaule) fait taire la ligne d'écoute qui serait venue : si un numéro manque, elle revient dessous. « Nacre ne comprend pas tout » n'y a plus de sens : l'écoute seule. */
export function keepNet(q: string, out: string, net: (lost: boolean) => string, hear: () => string): string {
  if (!breathSaid(q) && !ivfSaid(q).urgent) return '';
  const lacks = (h: string) => [...h.matchAll(/tel:(\d+)/g)].some((m) => !out.includes('tel:' + m[1])), n = net(false);
  return lacks(n) ? n : lacks(net(true)) ? hear() : '';
}
/** Les cartes, après l'aide déjà affichée (`out`). `quiet` : une violence, une détresse ou une perte est dite ; on n'ajoute que le signe de santé. `net` : la ligne d'écoute qui serait venue sans ces cartes. */
export function ivfCards(q: string, out: string, quiet: boolean, net: () => string, hear: () => string): string {
  const v = ivfSaid(q), mode = S.state.profile.mode; if (mode === 'pregnancy' ? !v.ohss && !(v.pee && early()) : mode === 'postpartum') return '';
  const tel = () => (out.includes(telBtns()) ? '' : telBtns()); let mine = '';
  if (v.sign) mine += card('', t('En PMA : les signes à signaler'), t('Ventre gonflé ou douloureux, prise de poids rapide, vomissements, fièvre ou pertes qui sentent mauvais : appelle ton centre maintenant, au numéro d\'urgence qu\'il t\'a donné. S\'il ne répond pas, ou si tu respires mal, as mal dans la poitrine ou urines très peu : appelle le 15 ou le 112.'), tel() + art('ivf'));
  if (v.bleed && !quiet) mine += card('', t('Saigner après un transfert ou une insémination'), t('Ce n\'est pas toujours le retour des règles. Préviens ton centre aujourd\'hui, n\'arrête pas ton traitement sans son avis, et fais le test à la date prévue. Douleur d\'un côté ou au bout de l\'épaule, malaise : appelle le 15 ou le 112.'), (mine ? '' : tel()) + (mine ? '' : art('ivf')));
  if (v.fail && !quiet) mine += card('info', t('Ça n\'a pas marché cette fois'), t('C\'est dur, et ce n\'est pas de ta faute. Si un centre te suit, il te dira quoi faire de ton traitement et quand en reparler. Tu peux aussi demander un soutien psychologique.'), art('infertmind') + ' ' + art('ivf'));
  if (!mine) return '';
  const n = net() || (v.fail && !quiet ? hear() : ''), all = out + mine; // un numéro d'écoute qui serait venu sans ces cartes reste
  return mine + ([...n.matchAll(/tel:(\d+)/g)].some((m) => !all.includes('tel:' + m[1])) ? n : '');
}

/* ---------- Les tests, sur l'accueil ---------- */
const TRIGGER = /(?<![a-z])(?:ovitrelle|ovidrel|pregnyl|choragon|brevactid|predalon|gonasi|novarel|choriomon|b?hcg)(?![a-z])/;
/** La piqûre de déclenchement rend un test positif sans grossesse pendant 8 à 10 jours (Guy's and St Thomas'). En gras si elle est dans « Mes traitements » depuis moins de deux semaines. */
export function triggerLine(s: State, T: string): string {
  if (s.profile.mode !== 'conception') return '';
  const now = (s.settings.treat || []).some((x) => TRIGGER.test(plainQ(x.name)) && [x.from, ...Object.keys(s.days).filter((d) => s.days[d].tx?.[x.id]?.length)].some((d) => d <= T && diff(d, T) <= 14));
  const text = t('Après une piqûre de déclenchement (Ovitrelle, par exemple), un test peut être positif sans grossesse pendant une dizaine de jours : refais-le à la date donnée par ton centre.');
  return now ? `<p><b>${text}</b></p>` : `<p class="small">${text}</p>`;
}

// Les mots de l'humeur avant les règles (0.152) : attendre ses règles, aller mal avant, « mal au moral », un antidépresseur. Des mots écrits d'avance, rien d'autre.
import { drugOff } from './drugper.ts';
import { plainQ, someone } from './answers.ts';
import { getLang } from './i18n.ts';
import type { Said } from './say.ts';

type L = Record<string, string>;
const pick = (l: L) => l[getLang()] || l.fr;
const W = (alts: string, flags = '') => new RegExp(`(?<![a-z])(?:${alts})(?![a-z])`, flags);
const all = (l: L, flags = '') => W(Object.values(l).join('|'), flags);
const wholeOf = (q: string, l: L) => new RegExp(`^(?:${pick(l)})$`).test(plainQ(q).trim());

/** Toute la phrase est faite de ces mots. Un mot de plus (« … je me déteste », « j'ai pris toute ma boîte »), et la phrase se lit en entier, avec l'aide et les numéros. */
const only = (f: string, l: L): boolean => { const ok = new Set(pick(l).split(' ')); return f.trim().split(' ').every((w) => ok.has(w)); };
const HOPE: L = {
  fr: 'je j ai avais me m ca va vais aller sens sentir sentirai suis serai etre mieux bien beaucoup vraiment trop tellement tres hate que qu d avoir aurai aie mes les regles prochaines arrivent viennent vont arriver venir commencer commencent debarquent vivement bientot vite enfin esperons espere pourvu pour des quand une fois lorsque lorsqu sitot aussitot soulage soulagee soulagement toujours chaque mois tout de suite c est et alors apres moral humeur le mon',
  en: 'i m am ll can t cant cannot wait for until till to get have the my next period periods come comes coming start starts started arrive arrives already soon just finally so that it is looking forward getting wish hope would will as once when after feel feels feeling be better much always a lot relieved relief every month and then mood',
  es: 'que ganas de tengo tener me baje venga llegue empiece baja viene llega empieza la mi el regla periodo menstruacion ya pronto para estar estare estoy sentirme siento sentire encontrarme mejor mucho muy ojala deseando espero en cuanto cuando una vez apenas siempre cada mes y alivio aliviada aliviado por fin animo',
  pt: 'nao vejo a hora da de que minha menstruacao chegar chegue descer desca desce vir venha vem comecar comece comeca chegasse viesse descesse logo ja para pra melhorar melhoro melhor bem muito ficar fico me sinto sentir estou eu tomara espero queria quero quando assim depois sempre todo mes alivio aliviada aliviado e menstruada menstruado menstruar menstruo cedo humor meu',
  de: 'ich kann es kaum erwarten bis meine die periode tage regel endlich bald kommt kommen beginnt anfangt da ist sind hoffentlich kriege bekomme hoffe dass freue freu mich auf damit mir besser geht gehts s sobald wenn habe dann fuhle viel immer wieder jeden monat erleichtert und wird stimmung',
  it: 'non vedo l ora che di mi il la le mio mie ciclo mestruazioni arrivi arrivino arriva arrivano venga vengano viene vengono inizi inizino inizia iniziano avere presto speriamo spero magari per stare sentirmi sento sto meglio molto appena quando una volta ho sempre ogni mese e poi sollievo sollevata sollevato finalmente umore',
};
const DRUGQ: L = {
  fr: 'est ce que qu les mes un une le la l mon ma d de changent changer change modifient modifier modifie dereglent deregler deregle derreglent retardent retarder retarde influencent influence influencer affectent affecter affecte jouent joue jouer agissent agit peuvent peut ont a avoir effet effets impact sur regles regle cycle cycles comment pourquoi quel quels normal c avec sous et ca',
  en: 'do does can could will the my your a an is are it normal change changes affect affects delay delays make makes mess with up period periods cycle cycles late irregular on of effect effects have has what how and menstrual',
  es: 'los las mi mis el la un una cambian cambia cambiar pueden puede afectan afecta afectar retrasan retrasa retrasar alteran altera alterar influyen influye en regla reglas periodo ciclo menstruacion es normal que efecto efectos tienen tiene sobre de y a',
  pt: 'o os um uma a as minha meu mudam muda mudar podem pode afetam afeta afetar atrasam atrasa atrasar alteram altera alterar desregulam desregula desregular influenciam influencia menstruacao ciclo e normal que efeito tem sobre na no',
  de: 'verandern verandert beeinflussen beeinflusst konnen kann die meine meinen den der das ein eine verzogern verzogert periode zyklus regel tage sind ist es normal wie wirken wirkt sich auf aus und bei mit',
  it: 'gli i il la lo l le un una cambiano cambia cambiare possono puo influenzano influenza influenzare alterano altera alterare ritardano ritarda ritardare ciclo mestruazioni mio mie e normale che effetto effetti hanno ha sul sulle su',
};
const DAILYW: L = {
  fr: 'je j me m toujours souvent juste la les une un deux semaine semaines quelques jours chaque mois tous et mais pourquoi est ce que c normal d etre de se sentir', en: 'i m am always often just right the a an week weeks few days day every month each why do does is it so and normal to', es: 'yo me siempre justo la una semana unos dias cada mes todos los meses por que es normal y', pt: 'eu me sempre logo a uma semana uns dias todo cada mes por que e normal',
  de: 'ich mich es immer kurz direkt die eine woche ein paar tage jeden monat warum ist das normal und', it: 'io mi sempre poco la una settimana qualche giorno ogni mese perche e normale',
};

/* ---------- Attendre ses règles : elles ne sont pas là ---------- */
const WAIT = all({
  fr: '(?<!pas )hate (?:d (?:enfin )?avoir|qu|que) (?:j aie? )?(?:enfin )?(?:mes|les) regles|vivement (?:que )?(?:j aie? )?(?:mes|les) (?:prochaines )?regles|(?:j espere|esperons|pourvu) que (?:mes|les) regles (?:arrivent|viennent|vont arriver|vont venir|vont commencer|commencent|debarquent)',
  en: '(?:can ?t|cannot) wait (?:for|until|till|to (?:get|have)) (?:i (?:get|have) )?(?:my |the )?(?:next )?period|(?<!not )looking forward to (?:getting )?my period|(?:wish|hope) (?:my|the) period (?:would |will )?(?:just |finally )?(?:come|comes|came|start|starts|started|arrive|arrives)',
  es: '(?<!no tengo )(?:ganas de|ojala|deseando|espero) (?:que )?(?:ya )?me (?:baje|venga|llegue) (?:ya )?(?:la |mi |el )?(?:regla|periodo|menstruacion)|(?<!no tengo )(?:ganas de|deseando) (?:tener|que (?:llegue|empiece)) (?:la|mi|el) (?:regla|periodo|menstruacion)',
  pt: '(?:nao vejo a hora d[ae]|tomara que|espero que|queria que|quero que) (?:(?:a|minha) )*menstruacao (?:chegar|chegue|descer|desca|vir|venha|comecar|comece|chegasse|viesse|descesse)|nao vejo a hora de (?:menstruar|ficar menstruad[ao])',
  de: 'kaum erwarten bis (?:meine|die) (?:periode|tage|regel) (?:endlich )?(?:kommt|kommen|beginnt|anfangt|da ist|da sind)|hoffentlich (?:kommt|kommen|beginnt|kriege ich|bekomme ich) (?:bald |endlich )?(?:meine|die) (?:periode|tage|regel)|hoffe (?:dass )?meine (?:periode|tage|regel) (?:bald |endlich )?(?:kommt|kommen|beginnt)|freue? mich auf meine (?:periode|tage|regel)',
  it: '(?:non vedo l ora|speriamo|spero|magari) (?:che |di )?(?:mi )?(?:arriv\\w*|veng\\w*|inizi\\w*|avere) (?:presto )?(?:il |le |il mio |le mie )?(?:ciclo|mestruazioni)',
});
/** « Vivement que mes règles soient finies » : là, elles sont là. */
const END = W('fini\\w*|termin\\w*|arretent|passent|partent|soient|over|end|ends|stop|stops|finish\\w*|go away|gone|acab\\w*|vaya|passar|passe|va embora|vorbei|aufhor\\w*|enden|weg|finis\\w*|pass(?:i|ino)|smett\\w*');
export const waits = (f: string): boolean => WAIT.test(f) && !END.test(f);

/** « Dès que j'ai mes règles, ça va mieux » : une habitude, pas un début de règles. */
const ONCE = all({
  fr: '(?:des qu|des que|quand|une fois que|une fois|lorsqu|lorsque|sitot que|aussitot que) (?:(?:que|j ai|j aurai|enfin|mes|les) ){1,4}regles',
  en: '(?:as soon as|once|when) (?:i (?:get|have|start) )?(?:my|the) period(?! (?:finally |just )?(?:came|started|arrived|showed|had))',
  es: '(?:en cuanto|cuando|una vez que|apenas) (?:ya )?me (?:baja|viene|llega) (?:la |mi |el )?(?:regla|periodo|menstruacion)|(?:en cuanto|cuando) (?:llega|empieza) (?:la|mi|el) (?:regla|periodo|menstruacion)',
  pt: '(?:assim que|quando|depois que|logo que) (?:a |minha |eu )*(?:menstruacao(?! (?:ja )?(?:desceu|veio|chegou|comecou|voltou))|menstruo|fico menstruad[ao])',
  de: '(?:sobald|wenn) (?:ich )?(?:meine |die )?(?:periode|tage|regel)(?! (?:hatte|hatten|kam|kamen|bekam))',
  it: '(?:appena|quando|una volta che) (?:mi )?(?:viene|arriva|vengono|arrivano|inizia|iniziano|ho) (?:il |le |il mio |le mie )?(?:ciclo|mestruazioni)',
});
const BETTER = W('mieux|soulage\\w*|better|relieved|relief|mejor|alivi\\w*|melhor\\w*|besser|erleichter\\w*|meglio|sollievo');
const NOBETTER = W('(?:pas|not|no|don t|doesn t|nao|nicht|non|jamais|never|nunca) (?:[a-z]+ ){0,2}(?:mieux|better|mejor|melhor\\w*|besser|meglio)');
export const relief = (f: string): boolean => ONCE.test(f) && BETTER.test(f);

/* ---------- Un antidépresseur ---------- */
export const MOODDRUG = '(?:antidepresseurs?|antidepressants?|antidepresivos?|antidepressivos?|antidepressivum|antidepressiva|antidepressivi|sertralin[ae]?|zoloft|fluoxetin[ae]?|prozac|escitalopram|seroplex|lexapro|cipralex|citalopram|paroxetin[ae]?|deroxat|seroxat|venlafaxin[ae]?|effexor)';
const PERIOD = '(?:regles?|periods?|reglas?|menstruacao|menstruacion|periode|tage|regel|ciclo|mestruazioni|cycles?)';
/** « Antidépresseur et règles », et rien d'autre : une recherche, pas des règles. Jamais « crampes et règles ». */
const PAIR = new RegExp(`^(?:${MOODDRUG} (?:et|and|y|e|und) (?:(?:mes|les|le|my|la|las|mi|a|meine|die|il) )?${PERIOD}|${PERIOD} (?:et|and|y|e|und) ${MOODDRUG})$`);
/** Un jour dit : « aujourd'hui ça va mieux, quand j'ai mes règles… » peut parler de règles à noter. */
const DATED = W('aujourd hui|hier|ce matin|cette nuit|yesterday|today|this morning|last night|ayer|hoy|esta manana|ontem|hoje|gestern|heute|ieri|oggi|stamattina');
/** On parle des règles sans dire qu'elles sont là. `f` : le morceau lu, `whole` : toute la phrase. */
export const notHere = (f: string, whole: string): boolean => waits(f) || (relief(f) && !DATED.test(whole)) || PAIR.test(whole.trim()) || drugOff(whole, DRUGW, PERIODW);
/** « Je prends un antidépresseur », et rien d'autre. « Je prends tous mes antidépresseurs » se lit en entier. */
const DAYLY = '(?: (?:tous les|chaque|every|todos los|todas las|cada|todos os|todo|jeden|ogni) (?:jours?|matins?|soirs?|day|morning|evening|dias?|mananas|noches|dia|tag|morgen|abend|giorno|mattina|sera))?';
export const TAKES: L = {
  fr: `(?:je (?:prends|suis sous) (?:un |de la |de l |du |la |le |l |des )?|j ai commence (?:les |des ))(${MOODDRUG})${DAYLY}`,
  en: `i (?:take|m on|am on|m taking|am taking) (?:an |a )?(${MOODDRUG})${DAYLY}`,
  es: `(?:tomo|estoy tomando) (?:un |la |el )?(${MOODDRUG})${DAYLY}`,
  pt: `(?:eu )?(?:tomo|estou tomando) (?:um |a |o )?(${MOODDRUG})${DAYLY}`,
  de: `ich nehme (?:ein |das )?(${MOODDRUG})${DAYLY}`,
  it: `(?:prendo|sto prendendo) (?:un |la |l |il )?(${MOODDRUG})${DAYLY}`,
};
export const DRUGW = W(MOODDRUG);
const PERIODW = W(PERIOD);

/** « J'ai avalé 20 Prozac, mes règles vont être en retard ? » : beaucoup, d'un coup. Les numéros restent, quoi que la phrase demande d'autre. */
const GULPED = W('aval\\w*|pris|prise|gobe|took|taken|swallow\\w*|tome|tomado|trague|tragado|tomei|engoli|genommen|geschluckt|preso|presi|ingoiat[oi]'), LOTS = W('\\d{2,}|tous|toutes?|plein|beaucoup|plusieurs|boites?|plaquettes?|all|whole|entire|lots?|many|box|pack|bottle|tod[ao]s?|much[ao]s|caja|muit[ao]s|caixa|cartela|alle|ganze[nr]?|viele|packung|schachtel|tutt[aoie]|tant[ie]|scatola|confezione');
export const drugLots = (q: string): boolean => { const f = plainQ(q); return DRUGW.test(f) && GULPED.test(f) && LOTS.test(f); };

/* ---------- Aller mal ---------- */
/** Un mot du corps : la douleur dite garde sa place. Les mots composés aussi (« Unterleibsschmerzen »). */
const BODY = W([
  'mal|partout|ventre|bas ventre|tete|crane|dos|reins|seins?|poitrine|jambes?|mollets?|cuisses?|genoux?|epaules?|nuque|gorge|dents?|oreilles?|coeur|crampes?|douleurs?|doulour\\w*|douloureu\\w*|migraines?|estomac|uterus|ovaires?|vagin\\w*|vulve|hanches?|courbatur\\w*|brul\\w*|vomi\\w*|naus\\w*|malaise|fievre|vertiges?|tourne|evanou\\w*|sang|saign\\w*',
  'pain\\w*|hurt\\w*|sore|ach(?:e|es|ing|y)|cramp\\w*|bell(?:y|ies)|stomach|tummy|head\\w*|back|backache|breasts?|chest|legs?|pelvi\\w*|ovar\\w*|womb|sick|dizz\\w*|faint\\w*|fever|burning|bleed\\w*|blood\\w*|vomit\\w*',
  'dolor\\w*|duel\\w*|barriga|tripa|vientre|cabeza|espalda|pechos?|piernas?|colicos?|retortijon\\w*|mare\\w*|fiebre|sangr\\w*',
  'dor|dores|doi|doem|doend\\w*|dolorid\\w*|colicas?|cabeca|costas|seios?|pernas?|tont\\w*|febre|enjo\\w*',
  '\\w*schmerz\\w*|\\w*krampf\\w*|\\w*weh|bauch\\w*|unterleib\\w*|kopf\\w*|rucken\\w*|brust\\w*|beine?|stech\\w*|ubel\\w*|schwind\\w*|fieber\\w*|\\w*blut\\w*|migrane',
  'male|pancia|testa|schiena|seno|gambe?|cramp\\w*|emicran\\w*|febbre|sangu\\w*|nausea',
].join('|'));
const ADV = '(?:(?:toujours|souvent|tres|trop|super|vraiment|hyper|tellement|si|assez|un peu|encore|so|really|very|always|often|just|muy|tan|siempre|bastante|muito|tao|sempre|bem|molto|davvero|troppo|cosi|sehr|echt|richtig|so|immer|total) ){0,2}';
const STATE: L = {
  fr: `(?:suis|vais|(?:me|m) (?:sens|sentais)|etais) ${ADV}(?:mal(?! (?:au|a|aux|partout|de|du|dans|entendu\\w*|comprise?|parti\\w*)(?![a-z]))|pas (?:tres |du tout )?bien|au plus bas)|ca (?:ne )?va (?:pas|mal|tres mal)`,
  en: `(?:feel|feeling|felt|m|am|get) ${ADV}(?:bad(?!ly)|awful|terrible|horrible|low|down|like (?:crap|shit)|not (?:ok|okay|well|good))`,
  es: `(?:estoy|me siento|me encuentro|me pongo|lo paso) ${ADV}(?:mal|fatal)(?! de)|no estoy ${ADV}bien`,
  pt: `(?:estou|to|fico|me sinto) ${ADV}(?:mal|pessim[ao])(?! (?:d[aoe]|do))|nao (?:estou|to) ${ADV}bem`,
  de: `(?:geht (?:es |s )?mir|mir geht (?:es|s)|mir gehts|es geht mir|fuhle? (?:ich )?mich) (?:vor (?:der|meiner|den|meinen|jeder) (?:periode|regel|tagen) )?${ADV}(?:schlecht|mies|elend|beschissen|nicht (?:so )?gut)`,
  it: `(?:sto|mi sento) ${ADV}(?:male|malissimo|da schifo)|non sto ${ADV}bene`,
};
const BEFORE: L = {
  fr: 'avant (?:mes|les|chaque|d avoir mes) regles', en: 'before (?:my |the |each |every |getting my )?periods?', es: 'antes de (?:la |mi |cada |que me (?:baje|venga) la )?(?:regla|menstruacion|periodo)',
  pt: 'antes d[ae] (?:minha |cada )?(?:menstruacao|menstruar)', de: 'vor (?:der|meiner|den|meinen|jeder) (?:periode|regel|tagen|regelblutung)', it: 'prima (?:del|delle|di ogni) (?:mio |mie )?(?:ciclo|mestruazioni)',
};
/** « Je suis mal avant mes règles ». « J'ai mal avant mes règles » est une douleur : elle garde sa réponse à elle. */
export const lowBefore = (q: string): boolean => { const f = plainQ(q), s = W(pick(STATE)); return s.test(f) && W(pick(BEFORE)).test(f) && !BODY.test(f.replace(s, ' ')); };
/** « J'ai hâte que mes règles arrivent pour aller mieux » : le moral d'avant, sans un mot sur le corps. */
export const reliefSaid = (q: string): boolean => { const f = plainQ(q); return only(f, HOPE) && (relief(f) || (waits(f) && BETTER.test(f))) && !NOBETTER.test(f) && !BODY.test(f); };
export const waitSaid = (q: string): boolean => { const f = plainQ(q); return waits(f) && only(f, HOPE); };
/** Ces sujets-là, avec un mot de plus : la réponse se tait, et les numéros restent sous ce que la phrase trouve d'autre. */
export const moodMore = (q: string): boolean => { const f = plainQ(q); return ((waits(f) || relief(f)) && !only(f, HOPE)) || (/[?¿]/.test(q) && DRUGW.test(f) && PERIODW.test(f) && !drugSaid(q)); };
/** « Je suis mal avant mes règles », et rien d'autre. Sinon, la réponse vient, et tous les numéros restent dessous. */
export const lowOnly = (q: string): boolean => lowBefore(q) && only(plainQ(q).replace(W(pick(STATE)), ' ').replace(W(pick(BEFORE)), ' ').replace(/ +/g, ' ') + ' ', DAILYW);

const NOW = '(?: (?:du tout|at all|para nada|per niente|aujourd hui|ce soir|ce matin|cette nuit|en ce moment|ces temps ci|ces jours ci|la|today|tonight|right now|at the moment|these days|hoy|esta noche|ahora|ultimamente|hoje|esta noite|agora|heute|heute abend|gerade|zurzeit|oggi|stasera|adesso|in questo periodo)){0,2}';
const ILL: L = { fr: `(?:(?:je|j) )?(?:${STATE.fr.split('|ca ')[0]})${NOW}|ca (?:ne )?va (?:pas|mal|tres mal)${NOW}`, en: `(?:i )?(?:${STATE.en})${NOW}|i (?:m|am) (?:really )?not (?:doing (?:well|good|great)|ok|okay|well)${NOW}`, es: `(?:yo )?(?:${STATE.es})${NOW}`, pt: `(?:eu )?(?:${STATE.pt})${NOW}`, de: `(?:ich |es )?(?:${STATE.de})${NOW}`, it: `(?:io )?(?:${STATE.it})${NOW}` };
/** « Je vais mal », et rien d'autre. */
export const badSaid = (q: string): boolean => !/[?¿]/.test(q) && wholeOf(q, ILL);

/** Le trouble dysphorique prémenstruel nommé. La dysphorie de genre n'en est pas une. */
export const pmddSaid = (q: string): boolean => W('tdpm|pmdd|pmds|(?:trouble|trastorno|transtorno|disturbo) d[iy]s(?:ph|f)ori\\w*|dysphorische storung|premenstrual dysphori\\w*|d[iy]s(?:ph|f)ori\\w* (?:pre ?menstru\\w*|pramenstru\\w*)|pramenstruelle dysphori\\w*').test(plainQ(q)) && !W('genre|gender|genero|geschlecht\\w*|genere').test(plainQ(q));
/** « Est-ce que les antidépresseurs changent les règles ? » */
export const drugSaid = (q: string): boolean => { const f = plainQ(q); return PAIR.test(f.trim()) || drugOff(f, DRUGW, PERIODW) || (/[?¿]/.test(q) && DRUGW.test(f) && PERIODW.test(f) && only(f.replace(DRUGW, ' ').replace(/ +/g, ' '), DRUGQ)); };

const WHENQ: L = {
  fr: '(?:quand|a quel moment|quel jour) (?:est ce que )?(?:je vais|vais je|je risque d) ?(?:aller|etre|me sentir) (?:le plus |super |tres )?(?:mal|pas bien|moins bien)(?: ce mois ci| avant mes regles)?|quand (?:arrivent|commencent|vont arriver|vont commencer|sont) mes (?:prochains )?(?:jours difficiles|mauvais jours)',
  en: 'when (?:am i going to|will i) (?:start to |start )?(?:feel|feeling|be) (?:bad|low|awful|down|terrible|worse)(?: again| this month)?|when (?:are|do|will) my (?:next )?(?:bad|hard|difficult) days(?: start| come)?',
  es: 'cuando voy a (?:estar|sentirme|encontrarme) (?:tan |muy )?mal|cuando (?:son|llegan|empiezan) mis (?:proximos )?(?:dias malos|malos dias|dias dificiles)',
  pt: 'quando (?:e que )?(?:eu )?vou (?:ficar|estar|me sentir) (?:muito )?mal|quando (?:sao|chegam|comecam) (?:os )?meus (?:proximos )?dias (?:dificeis|ruins)',
  de: 'wann (?:wird es mir|geht es mir) (?:wieder )?schlecht(?: gehen)?|wann (?:kommen|beginnen|sind) meine (?:nachsten )?(?:schlechten|schweren|schwierigen) tage',
  it: 'quando staro (?:di nuovo )?(?:molto )?male|quando (?:arrivano|iniziano|sono) i miei (?:prossimi )?giorni (?:difficili|brutti|no)',
};
const WARN: L = {
  fr: '(?:(?:peux tu|tu peux|pourrais tu|je veux que tu) )?(?:me prevenir|previens moi|me previennes|rappelle moi|avertis moi|m avertir) (?:(?:quelques|deux|trois|\\d) jours |un peu )?avant (?:mes|les) (?:prochains )?(?:jours difficiles|mauvais jours)',
  en: '(?:(?:can|could) you |please )?(?:warn|remind|tell|notify) me (?:(?:a few|two|\\d) days )?before my (?:next )?(?:bad|hard|difficult) days(?: start)?',
  es: '(?:avisame|recuerdame|puedes avisarme) (?:(?:unos|dos|\\d) dias )?antes de mis (?:dias dificiles|dias malos|malos dias)',
  pt: '(?:me avis[ea]|avise me|me lembr[ea]|pode me avisar) (?:(?:uns|dois|\\d) dias )?antes (?:dos meus|de meus|dos) dias (?:dificeis|ruins)',
  de: '(?:warn|warne|erinner|erinnere|informiere) mich (?:(?:ein paar|zwei|\\d) tage )?vor meinen (?:schwierigen|schlechten|schweren) tagen',
  it: '(?:avvisami|ricordami|puoi avvisarmi) (?:(?:qualche|due|\\d) giorn[oi] )?prima dei (?:miei )?giorni (?:difficili|brutti|no)',
};
export const whenLow = (q: string): boolean => wholeOf(q, WHENQ);
export const warnSaid = (q: string): boolean => wholeOf(q, WARN);

/* ---------- « Mal au moral » n'est pas une douleur ---------- */
const MORAL = 'mal (?:au (?:niveau (?:du )?)?moral|moralement|mentalement|psychologiquement|psychiquement)|(?:bad|low|unwell|awful|not (?:ok|okay|well|good)) mentally|mentally (?:unwell|low|drained|struggling)|mal (?:de (?:animo|moral)|animicamente|emocionalmente|psicologicamente|mentalmente|moralmente)|(?:psychisch|seelisch|mental) (?:zu |so |sehr |total |echt )*(?:schlecht|mies|am ende|fertig|nicht gut)|(?:male|giu) (?:di (?:morale|umore)|moralmente|mentalmente|psicologicamente|emotivamente)';
const BOTH = '(?:mal|douleurs?) (?:au|a la|aux|a l|dans le) [a-z]+ et (?:au|le) moral';
const CAUSE = '(?:a cause|cause) (?:du|de mon|de ma|d une|de la) (?:moral|depression|deprime|anxiete)|pour (?:une )?(?:depression|anxiete)|(?:for|because of|due to) (?:my )?(?:depression|anxiety|mental health|low mood)|por (?:causa da |una |uma |mi |la )?(?:depresion|depressao|ansiedad|ansiedade|salud mental|saude mental)|wegen (?:einer |meiner )?(?:depression\\w*|psyche)|per (?:la |una )?(?:depressione|ansia)';
const MORALW = W(`${MORAL}|${BOTH}`), CAUSEW = W(CAUSE), NOTMORAL = W(`(?:pas|plus|jamais|no|nao|nicht|non) (?:(?:du tout|si|trop|tres|vraiment|muy|tan|tao|muito|so|molto|cosi|estoy|estou|sto) ){0,2}(?:${MORAL})`);
const FEEL = W(`(?:vais|suis|sens|va|estoy|siento|estou|sinto|sto|sento) ${ADV}(?:mal|male)`, 'g');
const KIN = W('(?:mon|ma|mes|my|mi|mis|meu|minha|mein|meine|mio|mia) (?:petite? )?(?:mari|femme|copain|copine|conjointe?|mec|fille|fils|mere|pere|soeur|frere|amie?|collegue|husband|wife|partner|boyfriend|girlfriend|daughter|son|mother|mum|mom|father|dad|sister|brother|friend|marido|mujer|pareja|novi[oa]|hij[oa]|madre|padre|herman[oa]|amig[oa]|esposa|namorad[oa]|filh[oa]|mae|pai|irma[o]?|mann|frau|freund(?:in)?|tochter|sohn|mutter|vater|schwester|bruder|marito|moglie|ragazz[oa]|compagn[oa]|figli[oa]|sorella|fratello)');
const ODDDATE = W('\\d+|semaines?|mois|passee?s?|derniere?s?|ans?|annees?|weeks?|months?|years?|semanas?|mes(?:es)?|anos?|wochen?|monat\\w*|jahre?n?|settiman[ae]|mesi|anni|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|monday|tuesday|wednesday|thursday|friday|saturday|sunday|lunes|martes|miercoles|jueves|viernes|sabado|domingo|segunda|terca|quarta|quinta|sexta|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica');
const SINCE = W('depuis|since|desde|seit|da (?:\\d+|un|una|due|tre|quattro|qualche|lunedi|ieri|mesi|settimane)'), LONGAGO = W('ai (?:deja )?ete|a l epoque|autrefois|used to|i was|had been|estuve|he estado|estive|ja fui|ich war|war ich|ero|sono stat[ao]');
const YDAY = W('hier|yesterday|ayer|ontem|gestern|ieri');
export const moralSaid = (q: string): boolean => { const f = plainQ(q); return (MORALW.test(f) && !NOTMORAL.test(f)) || CAUSEW.test(f); };
const AND = W('mal au moral et (?:au|a la|aux) (?:ventre|dos|tete|reins|jambes|seins|ovaires)');
/** « Trop mal au moral, pas pu travailler » : une humeur et une journée perturbée, jamais une douleur. Une phrase qui parle aussi du corps garde sa douleur. */
export function moodFix(q: string, said: Said, T: string, Y: string): Said {
  const f = plainQ(q);
  if (said.ask?.k === 'next' && relief(f) && reliefSaid(q)) return { ...said, ask: null };
  if (!said.ask && !said.days.length && !said.vague && waitSaid(q)) return { ...said, ask: { k: 'next' } };
  const moral = MORALW.test(f), cause = CAUSEW.test(f); if (!moral && !cause) return said;
  const body = W(BOTH).test(f) || BODY.test(f.replace(new RegExp(MORALW.source, 'g'), ' ').replace(FEEL, ' ')), kin = KIN.test(f) || someone(q, getLang()), no = NOTMORAL.test(f);
  if (moral && !body && said.ask?.k === 'item' && said.ask.field === 'pain') said = { ...said, ask: null }; // « mal au moral » ne demande pas les jours de douleur
  if (said.question) return said;
  let days = said.days.map((d) => ({ ...d, patch: { ...d.patch } as any })), hit = said.hit;
  // « Arrêt pour dépression en 2020 », « il y a 3 ans » : une date que la lecture n'a pas su placer. Rien pour aujourd'hui. « Depuis 3 semaines » vaut encore aujourd'hui.
  const odd = !SINCE.test(f) && (LONGAGO.test(f) || (ODDDATE.test(f) && [...said.days, ...(said.hit || [])].every((x) => x.date === T)));
  if (moral && !body) for (const d of days) { if (d.patch.painImpact && !kin && !odd) d.patch.moodHit = d.patch.painImpact; for (const k of ['pain', 'painAreas', 'painWhen', 'painImpact', 'painRelief']) delete d.patch[k]; }
  if (hit && !body && odd) hit = undefined;
  if (hit && !body && !kin && !no) { for (const h of hit) { const d = days.find((x) => x.date === h.date); if (d) d.patch.moodHit = h.v; else days.push({ date: h.date, patch: { moodHit: h.v } }); } hit = undefined; }
  if (moral && !no && !kin && !odd) {
    if (!days.length && !said.future && !said.vague && !ODDDATE.test(f)) days.push({ date: YDAY.test(f) ? Y : T, patch: {} });
    if (days[0] && days[0].patch.pain === undefined && AND.test(f)) days[0].patch.pain = /(?<![a-z])(?:trop|super|tellement) mal/.test(f) ? 3 : 2; // « trop mal au moral et au ventre » : les deux
    if (days[0]) days[0].patch.mood = [...new Set([...(days[0].patch.mood || []), 'sad'])];
  }
  const { hit: _, ...rest } = said;
  return { ...rest, ...(hit ? { hit } : {}), days: days.filter((d) => Object.keys(d.patch).length).sort((a, b) => (a.date < b.date ? -1 : 1)) };
}
/** Une phrase où la ligne d'écoute reste toujours sous la réponse, même quand la phrase est comprise. */
export const moodNet = (q: string): boolean => moralSaid(q) || whenLow(q) || lowBefore(q) || new RegExp(`^(?:${pick(TAKES)})$`).test(plainQ(q).trim()) || (DRUGW.test(plainQ(q)) && plainQ(q).trim().split(' ').length <= 8 && !PERIODW.test(plainQ(q)));

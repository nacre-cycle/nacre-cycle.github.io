// Des phrases ordinaires mal comprises (0.148) : « test positivo! », « quando mi viene il ciclo? », « mir ist schlecht », « je veux un texte plus gros », « je me suis trompée de jour pour mes règles ».
// La règle de banal.ts : TOUTE la phrase est faite de ces mots, dans la langue choisie, avec un mot du sujet. Un mot de plus (« ma ho dolore », « il veut », « e non voglio più vivere »), et l'aide garde la main. Les règles écrites de care.ts parlent toujours : ici, on ne fait taire que l'avis du calcul appris.
import { S, ZOOM, on, openSheet } from './app.ts';
import { diff, today } from './core.ts';
import { getAge } from './cycles.ts';
import { fmtNum, getLang, t } from './i18n.ts';
import { plainQ, someone } from './answers.ts';
import { telBtns } from './tel.ts';
import { ILLDE, nextAsk, rx } from './mots2w.ts';
import type { Said } from './say.ts';

type L = Record<string, string>;
const flat = (q: string) => plainQ(q).trim(), base = () => S.state.profile.mode === 'conception';
/** La phrase entière, dans l'ordre. */
const whole = (l: L, f: string) => !!l[getLang()] && rx(`^(?:${l[getLang()]})$`).test(f);
/** Seulement ces mots, et au moins un de chaque groupe. */
const BAGS = new Map<string, Set<string>>();
const bag = (l: L, f: string, ...need: string[]) => { const s = l[getLang()]; if (!s) return false; let b = BAGS.get(s); if (!b) BAGS.set(s, (b = new Set(s.split(' ')))); return need.every((n) => rx(`(?<![a-z])(?:${n})(?![a-z])`).test(f)) && f.split(' ').every((w) => b!.has(w)); };

/* ---------- Projet bébé : « test positif ! », « quand avoir des rapports ? », « je n'arrive pas à tomber enceinte » ---------- */
const POS: L = {
  fr: 'oui enfin youpi hourra yes ouf j ai fait un le mon ce test tests de grossesse deux il est c sont positif positifs ce matin aujourd hui et je suis enceinte trop tellement contente content heureuse heureux',
  en: 'yes yay finally omg my the a this i did took got have test tests pregnancy two is it s came back positive this morning today and am m pregnant so happy',
  es: 'si por fin yupi el mi un test tests prueba pruebas de embarazo dos es ha dado dio salio positivo positiva positivos me he hecho hice y hoy esta manana estoy embarazada muy tan feliz contenta contento',
  pt: 'sim enfim finalmente oba o meu um teste testes de gravidez dois e deu esta positivo positivos fiz hoje de manha estou to gravida muito tao feliz',
  de: 'ja endlich juhu der mein ein test tests schwangerschaftstest ist war sind positiv positiver ich habe hab einen zwei gemacht und er heute morgen fruh bin schwanger so glucklich',
  it: 'si finalmente evviva il mio un test di gravidanza due e ed sono positivo positivi ho fatto oggi stamattina incinta cosi tanto felice contenta contento',
};
/** « Test positivo! », et rien d'autre, en projet bébé : une bonne nouvelle. La phrase qui dit quand appeler (douleur, saignement) reste dessous, avec les numéros. */
export const posSaid = (q: string): boolean => base() && !/[?¿]/.test(q) && bag(POS, flat(q), 'positi[a-z]*');
const WHENS: L = {
  fr: 'et alors quand a quel quels jour jours moment est ce qu que je on nous dois doit devons faut faudrait vaut mieux le la les meilleur meilleurs faire fait l amour un des rapport rapports sexuels sexuel sexe avoir pour tomber enceinte concevoir bebe enfant du mois cycle mon dans tous toutes combien de fois par semaine chaque quelle frequence',
  en: 'and so when what which is are the best good time times day days should do does we i have to need sex be having make love for getting get pregnant conceive conceiving a baby in on of my cycle month how often many per week every',
  es: 'y cuando cual cuales que es son el los mejor mejores momento dia dias debo debemos deberia deberiamos tengo tenemos hay conviene tener relaciones relacion sexuales sexo hacer amor para quedar quedarme quedarnos embarazada concebir un bebe en mi ciclo del mes cada cuanto cuantos cuantas veces por semana todos los a la',
  pt: 'e quando qual quais sao o os melhor melhores momento dia dias devo devemos deveria deveriamos tenho temos que precisa a gente deve ter relacoes relacao sexuais sexo fazer amor transar para engravidar ficar gravida um bebe no meu ciclo do mes quantas vezes por semana todos os todo de quanto em tempo',
  de: 'und wann welcher welche welchen ist sind der die den beste besten zeitpunkt zeit tag tage tagen an am soll sollen sollten sollte muss mussen wir ich man sex geschlechtsverkehr haben miteinander schlafen um fur eine schwangerschaft schwanger zu werden ein baby bekommen im meinem zyklus wie oft pro in woche jeden alle',
  it: 'e quando qual quali sono il i momento momenti migliore migliori giorno giorni meglio devo dobbiamo dovrei dovremmo si deve bisogna conviene avere rapporti rapporto sessuali sesso fare l amore per rimanere restare incinta concepire un bambino nel mio ciclo del mese quante volte ogni quanto alla settimana tutti giorni',
};
const WHENQ = '(?:et |alors |mais |and |so |y |e |und )?(?:quand|a quel|quels?|when|what|which|cuando|cual(?:es)?|que dias?|quando|qua(?:l|is|li)|wann|welche[rn]?|an welche[rn]|combien de fois|tous les combien|a quelle frequence|(?:est ce qu on |est ce qu )?(?:il )?faut|how (?:often|many)|should (?:we|i)|do (?:we|i) (?:have|need) to|cada cuanto|cuantas veces|hay que|quantas vezes|de quanto em quanto|tem que|a gente (?:tem|deve)|precisa|wie oft|muss(?:en)? (?:man|wir)|sollen wir|quante volte|ogni quanto|bisogna|si deve)(?![a-z])';
/** « Quando devo avere rapporti? » : la réponse. « Devo » peut dire une contrainte : la ligne discrète reste (softLine). */
export const whenSex = (q: string): boolean => { const f = flat(q).replace(/(?<![a-z])(?:il (faut|vaut)|(faut|vaut|faudrait) il)(?![a-z])/g, 'faut'); return base() && rx(`^${WHENQ}`).test(f) && bag(WHENS, f, 'rapports?|amour|sexe?|love|relacion(?:es)?|sexo|amor|relac(?:ao|oes)|transar|geschlechtsverkehr|miteinander schlafen|rapport[oi]|sesso|amore'); };
const NUM: L = { fr: 'un deux trois quatre cinq six ans an mois annee depuis ca fait plus d', en: 'a one two three four five six year years months for over now', es: 'un uno dos tres cuatro cinco seis ano anos mes meses hace desde mas de', pt: 'um dois tres quatro cinco seis ano anos mes meses ha faz desde mais de', de: 'einem zwei drei vier funf sechs jahr jahren monaten monat seit uber', it: 'un due tre quattro cinque sei anno anni mesi mese da piu di' };
const CANT: L = {
  fr: 'pourquoi je j on nous n ne arrive arrivons pas toujours encore a tomber tombe enceinte concevoir', en: 'why i we can t cannot cant am m re are not still aren haven seem to able managing get getting got become becoming fall falling pregnant conceive conceiving yet struggling',
  es: 'por que no consigo conseguimos logro logramos puedo quedar quedarme quedarnos quedo me embarazada concebir todavia aun sigo sin', pt: 'por que porque eu a gente nao consigo consegue conseguimos engravidar engravido ficar fico gravida ainda conceber',
  de: 'warum ich wir werde werden kann einfach nicht noch immer schwanger klappt es mit dem', it: 'perche non riesco riusciamo a rimanere restare rimango resto incinta ancora concepire',
};
/** « Non riesco a rimanere incinta » : la réponse sur les chances. « Je ne veux pas tomber enceinte » n'y est pas. */
export const cantSaid = (q: string): boolean => { const l = getLang(), f = flat(q).replace(/(?<![a-z])\d{1,2}(?![a-z])/g, 'un'); if (!base() || !CANT[l]) return false;
  const g = f.split(' ').filter((w) => !NUM[l].split(' ').includes(w) || CANT[l].split(' ').includes(w)).join(' ');
  return bag(CANT, g, 'enceinte|concevoir|pregnant|conceiv(?:e|ing)|embarazada|concebir|engravid(?:ar|o)|gravida|conceber|schwanger|incinta|concepire', 'pas|t|not|cannot|cant|struggling|no|sin|nao|nicht|non') && rx('(?<![a-z])(?:tomber?|concevoir|get|getting|got|become|becoming|fall|falling|conceiv(?:e|ing)|qued(?:o|ar|arme|arnos)|concebir|engravid(?:ar|o)|ficar|fico|conceber|werden?|klappt|riman(?:ere|go)|rest(?:are|o)|concepire)(?![a-z])').test(g); };
export const chanceSaid = (q: string): boolean => whenSex(q) || cantSaid(q);

/* ---------- « Quando mi viene il ciclo? » (les tournures : mots2w.ts) ---------- */
export const nextSaid = (q: string): boolean => nextAsk(flat(q), getLang());

/* ---------- « Mir ist schlecht » : la nausée ---------- */
const ILL: L = { /* « I think I have OHSS » : le calcul y entendait une détresse (0.155). */ en: '(?:(?:hi|so|ok|hey) )?(?:i (?:think|guess|believe) )?i (?:have|ve got|have got|got|might have|may have|could have)(?: (?:a|an|the|maybe|probably))?(?: (?:bad|mild|slight))? (?:pcos|endo|endometriosis|adenomyosis|fibroids|uti|urinary infection|cystitis|thrush|yeast infection|bv|hpv|cold|flu|ohss|ovarian hyperstimulation(?: syndrome)?)(?: (?:again|today|now))?', de: `(?:puh |oh |boah |uff |ich glaube )?(?:mir (?:ist|wird) ${ILLDE}|mir war (?:heute|gestern) ${ILLDE})(?:kotz)?(?:schlecht|ubel)(?: (?:heute|gerade|jetzt|seit (?:heute|gestern|tagen|stunden|(?:\\d{1,2}|zwei|drei) (?:tagen|stunden))|morgen|abend|fruh|den ganzen tag|nach dem essen|(?:von der|durch die) pille|vom ring|(?:von|wegen) meiner periode|und mude))*` };
/** « Mir ist schlecht » veut dire « j'ai la nausée », pas « je vais mal » (« mir geht es schlecht », que l'aide lit toujours). */
export const illSaid = (q: string): boolean => whole(ILL, flat(q));

/* ---------- « Je me suis trompée de jour pour mes règles » : corriger, sans rien ajouter ---------- */
const PER: L = {
  fr: '(?:(?:le |les )?(?:debut|premier jour|dernier jour|fin|date|dates|jour|jours) (?:de |du |des )?)?(?:mes|ma|mon|les|ces|la|de)? ?(?:dernieres |derniere |dernier )?(?:regles|saignements|cycle|flux)', en: '(?:my|the|this)(?: last)? (?:periods?|cycle|flow)(?: (?:date|dates|start|start date|entry))?',
  es: '(?:la|mi|el|las|mis)(?: ultima| ultimo)? (?:reglas?|periodo|menstruacion|ciclo|sangrado)', pt: '(?:a |o )?(?:minha |meu )?(?:ultima |ultimo )?(?:menstruacao|ciclo|fluxo)', de: '(?:meiner|der|meine|die|meinem|dem)(?: letzten| letzte)? (?:periode|regel|menstruation|blutung|tage|tagen|zyklus)', it: '(?:il |le |l )?(?:mio |mie )?(?:ultimo |ultime )?(?:ciclo|mestruazioni|flusso)',
};
const wrongs = (l: string): string => { const P = PER[l]; return ({
  fr: `(?:je )?(?:me suis|m etais|suis|j ai fait|me suis encore) (?:trompee?|plantee?|gouree?) (?:(?:de|sur) (?:la |le |les )?(?:dates?|jours?)(?: (?:pour|dans|de|du|des|sur|avec|en notant|en mettant) ${P})?|(?:dans|sur|pour|en notant|en mettant) ${P})|(?:oups )?j ai (?:note|mis|entre|rentre|ecrit|saisi|marque|enregistre) ${P} (?:(?:au|le|a la|sur le|un) (?:mauvaise?|pas le bon) (?:jour|date)|pas le bon jour|au mauvais endroit)|j ai fait une (?:erreur|faute)(?: de (?:date|jour))? (?:dans|sur|avec|pour|en notant) ${P}|(?:il y a une )?erreur (?:de (?:date|jour) )?(?:dans|sur|pour) ${P}|(?:comment |je (?:veux|voudrais|dois) |j aimerais )?(?:changer|modifier|corriger|rectifier) (?:la date|les dates|le jour|les jours|le debut|le premier jour) (?:de|du|des) ${P}|mes regles (?:sont|ne sont pas) (?:au mauvais jour|au bon jour|a la mauvaise date|a la bonne date)`,
  en: `(?:oops )?(?:i )?(?:ve |have )?(?:got|put|logged|entered|picked|chose|marked|added|recorded|noted|have|had|used)(?: ${P})?(?: (?:on|in|at|for|under))? the wrong (?:days?|dates?)(?: (?:for|of|on|in|with) ${P})?|wrong (?:days?|dates?) (?:for|of|on|in) ${P}|(?:i )?(?:ve |have )?(?:made|did) a mistake (?:in|with|on|about|logging|entering) ${P}|(?:how (?:do|can) i |i (?:want|need|d like|would like) to |can i )?(?:change|edit|correct|fix|modify) (?:the (?:date|dates|day|days|start|start date|first day) of ${P}|(?:my|the)(?: last)? period (?:date|dates|start|start date|entry))|${P} (?:is|are|was) on the wrong (?:days?|dates?)|(?:my|the)(?: last)? period dates? (?:is|are) wrong`,
  es: `(?:uy )?(?:me equivoque|me he equivocado|me confundi) (?:de|en el|en la|con el|con la) (?:dia|fecha)(?: (?:con|en|de|para|al apuntar|al anotar) ${P})?|(?:me equivoque|me he equivocado|me confundi) (?:al apuntar|al anotar|al poner|apuntando|anotando) ${P}|(?:he )?(?:apunte|anote|puse|marque|registre|meti|apuntado|anotado|puesto|marcado|registrado) ${P} (?:en )?(?:el|un|la|una) (?:dia|fecha) (?:equivocad[oa]|errone[oa]|que no era)|(?:(?:he )?(?:hecho|cometido)|hice|cometi) un error (?:en|con|al apuntar|al anotar) ${P}|(?:como |quiero |quisiera |tengo que )?(?:cambiar|cambio|modificar|modifico|corregir|corrijo) (?:la fecha|las fechas|el dia|el inicio) de(?:l)?(?: ${P}| (?:periodo|ciclo))`,
  pt: `(?:ops )?(?:eu )?(?:errei|me enganei|me confundi) (?:o|a|no|na|de) (?:dia|data) (?:da|na|com a|para a|do|no) (?:minha |meu )?(?:ultima |ultimo )?(?:menstruacao|ciclo|fluxo)|(?:eu )?(?:marquei|anotei|coloquei|registrei|botei|pus) ${P} (?:no|na|em um|em uma) (?:dia|data) (?:errad[oa]|que nao era)|(?:eu )?(?:fiz|cometi) um erro (?:na|com a|ao anotar|ao marcar|no) ?${P}|(?:como |quero |queria |preciso )?(?:mudar|mudo|trocar|troco|alterar|altero|corrigir|corrijo|editar|edito) (?:a data|as datas|o dia|os dias|o inicio) (?:da|do) (?:minha |meu )?(?:ultima |ultimo )?(?:menstruacao|ciclo|fluxo)`,
  de: `(?:ups )?ich hab(?:e)? mich (?:(?:bei|mit) ${P} )?(?:im|beim|mit dem|in dem) (?:tag|datum) (?:geirrt|vertan|vertippt)|(?:ups )?ich hab(?:e)? mich (?:im|beim|mit dem) (?:tag|datum) (?:(?:bei|mit|fur) )?${P} (?:geirrt|vertan|vertippt)|ich hab(?:e)? mich bei ${P} (?:geirrt|vertan|vertippt)|(?:der )?falscher? tag (?:bei|fur) ${P}|(?:das )?falsche[s]? datum (?:bei|fur) ${P}|ich hab(?:e)? ${P} (?:am|auf den|auf dem|an einem) falschen (?:tag|datum) (?:eingetragen|notiert|markiert|gespeichert)|ich hab(?:e)? einen fehler (?:bei|mit) ${P}(?: gemacht)?|(?:wie kann ich |ich (?:will|mochte|muss) )?(?:das datum|den tag|die daten|den beginn|datum) ${P} (?:andern|korrigieren|berichtigen)`,
  it: `(?:ops )?mi sono (?:sbagliat[ao]|confus[ao]) (?:di |con (?:il |la )|nel |nella )?(?:giorno|data)(?: (?:per|con|del|delle|di|nel|nelle|a segnare) ?${P})?|mi sono (?:sbagliat[ao]|confus[ao]) (?:a|nel) (?:segnare|mettere|annotare|inserire) ${P}|ho sbagliato (?:il |la )?(?:giorno|data) (?:del|delle|per|con|di|dell) ?${P}|ho (?:segnato|messo|annotato|inserito|registrato) ${P} (?:nel|al|il|nella|in un|in una) (?:giorno|data) sbagliat[ao]|ho fatto un errore (?:nel|nelle|con|nel segnare) ?${P}|(?:come |voglio |vorrei |devo )?(?:cambiare|cambio|modificare|modifico|correggere|correggo) (?:la data|le date|il giorno|i giorni|l inizio) (?:del|delle|di) ?${P}`,
} as L)[l] || ''; };
const WR = new Map<string, string>(), WRONG = (l: string): string => { let x = WR.get(l); if (x === undefined) WR.set(l, (x = wrongs(l))); return x; };
/** Seulement cette suite : « … de jour pour ma pilule » garde la réponse de la pilule. */
export const wrongDay = (q: string): boolean => { const w = WRONG(getLang()); return !!w && rx(`^(?:${w})$`).test(flat(q)); };

/* ---------- « Ich will meine Periode verschieben », « ich will die Pause auslassen » ---------- */
const MOVE = 'verschieben|hinauszogern|hinausschieben|decaler|retarder|repousser|reporter|delay|postpone|push back|retrasar|aplazar|posponer|atrasar|adiar|ritardare|posticipare|rimandare|spostare', PERW = 'regles|periods?|regla|menstruacion|periodo|menstruacao|ciclo|mestruazioni';
/** Un saignement, un flux, un jour ou une arrivée dits dans la même phrase : il y a peut-être quelque chose à noter. */
const NOWB = /(?<![a-z])(?:saign\w*|sang|flux|bleed\w*|bled|blood|flow|spotting|sangr\w*|sangue|flujo|fluxo|flusso|sanguin\w*|\w*blut\w*|abondant\w*|heavy|menstruad[ao]|aujourd ?hui|hier|ce (?:matin|soir)|cette nuit|today|tonight|yesterday|this morning|last night|hoy|ayer|anoche|esta (?:manana|noche|tarde|manha|noite)|hoje|ontem|heute|gestern|oggi|ieri|stamattina|stasera|stanotte|on my period|arrivee?s|commence\w*|started|came|arrived|empez\w*|llegad[ao]|bajad[ao]|vino|chegou|veio|desceu|comecou|gekommen|angefangen|begonnen|arrivat[eo]|iniziat[eo]|cominciat[eo]|venut[eo])(?![a-z])/;
/** Vouloir décaler ses règles n'est pas les avoir : rien à noter. */
export const shiftWord = (q: string): boolean => !NOWB.test(flat(q)) && rx(`(?<![a-z])(?:(?:${MOVE}) (?:[a-z]+ ){0,2}(?:${PERW})|(?:periode|tage|regel|menstruation|blutung) (?:[a-z]+ ){0,4}(?:verschieben|hinauszogern|hinausschieben))(?![a-z])`).test(flat(q));
const SHIFT: L = {
  fr: 'je j veux voudrais aimerais peux puis on peut est ce que comment decaler retarder repousser reporter mes les ses regles de quelques jours un jour d une semaine pour partir vacances mon ma mariage voyage',
  en: 'i d like want would to can could how do delay postpone push back my a period by few days week for holiday wedding trip vacation',
  es: 'quiero quisiera me gustaria puedo se puede como retrasar aplazar posponer la mi regla el periodo menstruacion unos dias un dia una semana para las vacaciones boda viaje',
  pt: 'quero queria gostaria de posso da para pode como atrasar adiar a minha menstruacao uns dias um dia uma semana as ferias viagem casamento',
  de: 'ich will mochte wurde gern gerne kann darf man wie meine die periode tage regel verschieben hinauszogern hinausschieben um ein paar eine woche fur den urlaub hochzeit reise zu',
  it: 'voglio vorrei posso si puo come ritardare posticipare rimandare spostare il mio ciclo le mie mestruazioni di qualche giorno un una settimana per vacanze matrimonio viaggio',
};
export const shiftSaid = (q: string): boolean => shiftWord(q) && bag(SHIFT, flat(q));
const SKIP: L = {
  fr: 'je j veux voudrais aimerais peux puis on peut est ce que comment sauter zapper supprimer enlever ne pas faire la ma les mes pause pauses semaine d arret de l pilule plaquette patch anneau',
  en: 'i d like want would to can could should how do skip miss leave out not take the my pill patch ring free break week pause days seven 7',
  es: 'quiero quisiera me gustaria puedo se puede como saltar saltarme saltarse quitar no hacer la el semana de del descanso pausa pastilla pildora parche anillo mi',
  pt: 'quero queria posso da para pode como pular emendar nao fazer tirar a o pausa intervalo semana de do pilula anel adesivo minha',
  de: 'ich will mochte wurde gern kann darf man wie die der das den meine diese pause pillenpause ringpause einnahmepause 7 tage siebentagige auslassen weglassen uberspringen nicht machen mit bei von vom pille dem ring pflaster',
  it: 'voglio vorrei posso si puo come saltare togliere non fare la pausa l intervallo settimana di della dell mia pillola anello cerotto',
};
const PAUSE = '(?:(?:la|ma|les|mes|the|my|a|o|minha|el|mi|l|die|meine|diese) )?(?:(?:semaine|semana|settimana) (?:de |di )?(?:la |a )?)?(?:7 day |seven day )?(?:pauses?|arret|d arret|break|pill free|ring free|patch free|pausa|descanso|del descanso|intervalo|intervallo)', SKIPV = `(?:sauter|zapper|supprimer|enlever|pas faire|skip|miss|leave out|not take|saltar(?:me|se)?|quitar|no hacer|pular|emendar|nao fazer|tirar|saltare|togliere|non fare) ${PAUSE}|(?:pause|pillenpause|ringpause|einnahmepause)(?: \\w+){0,4} (?:auslassen|weglassen|uberspringen|nicht machen)`;
/** La pause de la pilule, du patch ou de l'anneau : la réponse sur les plaquettes enchaînées. */
export const skipSaid = (q: string): boolean => bag(SKIP, flat(q), 'pauses?|semaine d arret|(?:pill|ring|patch) free|break|descanso|pausa|intervalo|pillenpause|ringpause|einnahmepause|intervallo', SKIPV);
export const SKIPQ: L = { fr: 'sans pause plaquette', en: 'skip the break pack', es: 'sin descanso blister', pt: 'sem pausa cartela', de: 'ohne pause blister', it: 'senza pausa blister pillola' };

/* ---------- « Je veux un texte plus gros » ---------- */
export const BIGW: L = {
  fr: 'je j veux voudrais aimerais peux puis on peut comment est ce que faire mettre avoir un une le la les l du de des d en texte textes caractere caracteres police ecriture ecritures lettre lettres mots chiffres ecran affichage appli application app nacre plus trop tres vraiment gros grosse grosses grand grande grands grandes petit petite petits petites agrandir grossir augmenter zoomer zoom taille ecrire ecrit ecrits sont c pour moi lire ai mal a arrive n pas lisible mieux voir vois suis malvoyante malvoyant changer modifier sans lunettes dans sur mon ma mes',
  en: 'i d like want need would to make have the a text letters font writing words screen app nacre size bigger larger big large small smaller too is are it s can how do m am visually impaired partially sighted low vision poor eyesight zoom in increase change read see t cannot hard hardly struggle for me on of this my without glasses enlarge please very really',
  es: 'quiero quisiera me gustaria puedo como hacer poner la el los las letra letras texto textos fuente pantalla app aplicacion nacre tamano mas muy demasiado grande grandes pequeno pequena pequenas pequenos agrandar aumentar ampliar cambiar zoom es son esta estan tengo baja vision soy deficiente visual discapacidad leer ver veo mal no para mi de del en lo un una cuesta sin gafas',
  pt: 'quero queria gostaria posso como fazer colocar deixar aumentar ampliar mudar o a os as texto textos letra letras fonte tela app aplicativo nacre tamanho mais muito maior maiores grande grandes pequeno pequena pequenas pequenos zoom e esta ta estao sao tenho baixa visao sou deficiente visual deficiencia ler ver vejo enxergo enxergar mal nao consigo para mim do da de em um uma sem oculos',
  de: 'ich will mochte hatte gern gerne kann man wie die der das den schrift schriftgrosse schriftart text texte textgrosse buchstaben bildschirm app nacre grosser grossere grosseren grosseres gross grosse zu klein kleine kleiner sehr vergrossern machen einstellen andern ist sind bin sehbehindert sehschwach habe eine einen sehbehinderung sehschwache zoom zoomen lesen sehen sehe schlecht nicht brauche fur mich in auf ohne brille bitte',
  it: 'voglio vorrei posso come fare mettere avere ingrandire aumentare cambiare il lo la i le un una testo testi scritta scritte scritto carattere caratteri lettere schermo app applicazione nacre dimensione dimensioni piu troppo molto grande grandi piccolo piccola piccoli piccole zoom e sono ipovedente ho ipovisione leggere leggo vedere vedo male non riesco a per me di del dell in nell senza occhiali',
};
const LOWV = 'malvoyante?|visually impaired|partially sighted|low vision|baja vision|deficiente visual|discapacidad visual|baixa visao|deficiencia visual|sehbehinder(?:t|ung)|sehschwach(?:e)?|ipovedente|ipovisione';
/** Le texte, l'écran, la police ou l'app sont nommés, ou la phrase dit « malvoyante ». « Je vois mal », « j'ai la vue trouble » tout seuls n'y passent jamais : ce sont des signes d'urgence. */
export const BIGNEED = [new RegExp(`(?<![a-z])(?:${LOWV}|textes?|caracteres?|police|ecritures?|ecran|lettres|affichage|appli|application|app|nacre|ecrits?|ecrire|zoom(?:er|en)?|text|letters|font|writing|words|screen|letras?|textos?|fuente|pantalla|aplicacion|fonte|tela|aplicativo|schrift(?:grosse|art)?|texte|textgrosse|buchstaben|bildschirm|test[oi]|caratter[ei]|lettere|schermo|scritt[aeo]|applicazione)(?![a-z])`),
  new RegExp(`(?<![a-z])(?:${LOWV}|gros(?:se|ses|sir)?|grande?s?|petite?s?|agrandir|augmenter|taille|lisible|lire|vois mal|zoom(?:er|en)?|bigger|larger|big|large|small(?:er)?|size|increase|enlarge|read|see|pequen[ao]s?|agrandar|aumentar|ampliar|tamano|leer|ver|veo|maior(?:es)?|tamanho|ler|enxerg(?:o|ar)|vejo|gross\\w*|klein\\w*|vergrossern|\\w+grosse|lesen|sehen?|grand[ei]|piccol[aeio]|ingrandire|aumentare|dimension[ei]|legg(?:ere|o)|ved(?:ere|o))(?![a-z])`)];
/** « Mal » et « schlecht » seulement avec lire ou voir : « je suis mal » n'y passe pas. */
export const bigOk = (f: string): boolean => !/(?<![a-z])(?:mal|male|schlecht)(?![a-z])/.test(f.replace(/(?<![a-z])(?:(?:vois|lis|voir|lire|veo|leer|ver|vejo|ler|enxergo|enxergar|vedo|leggo|vedere|leggere) (?:tres |trop |vraiment |muy |muito |molto )?(?:mal|male)|mal a (?:lire|voir)|schlecht (?:lesen|sehen)|(?:sehe|lese) (?:den |die |das )?(?:bildschirm |schrift |text )?(?:sehr )?schlecht)(?![a-z])/g, ' '));
const SEEW = /(?<![a-z])(?:lire|voir|vois|read|see|leer|ver|veo|ler|vejo|enxerg(?:o|ar)|lesen|sehen?|legg(?:ere|o)|ved(?:ere|o))(?![a-z])/;
/** Les mêmes boutons que dans Réglages. */
/** Enceinte, ou dans les semaines après : une vue trouble ne s'attend pas, comme dans « Signes d'urgence » (0.155). */
const seeText = (): string => { const p = S.state.profile, T = today(), near = (d: string | null | undefined, n: number) => !!d && d <= T && diff(d, T) <= n; return p.mode === 'pregnancy' || near(p.birth, 84) || near(S.a?.lossAt, 42)
  ? t('Ta vue a changé récemment ? Pendant une grossesse, ou les semaines après, une vue trouble, des éclairs, la vue perdue d\'un coup, même d\'un seul œil, ou un œil qui fait soudain très mal : appelle le 15 ou le 112 sans attendre.')
  : t('Ta vue a changé récemment ? Demande un avis médical, le jour même si tu vois flou ou double, des éclairs, des taches nouvelles ou une ombre. Si d\'un coup tu ne vois plus, même d\'un seul œil, ou si un œil fait soudain très mal, appelle le 15 ou le 112.'); };
export const bigCard = (q: string): string => { const see = SEEW.test(flat(q)); return `<section class="card glass say-ans" data-say><h3>${t('Taille du texte')}</h3><p class="muted" style="margin:0">${t('Choisis la taille qui te convient : tout Nacre change aussitôt.')}</p><div class="seg" role="group" aria-label="${t('Taille du texte')}" style="margin-top:12px">${ZOOM.map((z, k) => `<button data-a="set-zoom" data-v="${k}" aria-pressed="${(S.state.settings.textSize || 0) === k}">${fmtNum(Math.round(z * 100))} %</button>`).join('')}</div>${see ? `<p style="margin:12px 0 8px">${seeText()}</p>${telBtns()}` : ''}<div class="chips" style="margin-top:10px"><button class="link" data-a="every-discreet">${t('Réglages')}</button></div></section>`; };

/* ---------- « Usei 8 absorventes hoje » : le compteur ---------- */
const PADN = /(?<![a-z\d])(?:\d{1,2}|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|two|three|four|five|six|seven|eight|nine|ten|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|dois|duas|quatro|sete|oito|nove|dez|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|due|tre|quattro|cinque|sei|sette|otto|dieci) (?:serviettes|protections|tampons|pads|compresas|toallas|tampones|absorventes|binden|assorbenti|tamponi)(?![a-z])/;
const PADNO = /(?<![a-z])(?:achete\w*|acheter|bought|buy|compr(?:e|o|a|ei|ado|amos|ar|aste|ou)(?![a-z])|gekauft|kaufen|comprat\w*|paquets?|packs?|cajas?|pacotes?|packung\w*|confezion\w*|points?|euros?|reste\w*|left|quedan|sobr\w*|ubrig|restano)(?![a-z])/;
/** Un nombre de protections, dans une phrase qui se note : le compteur de la fiche du jour, ouvert. */
export function padCard(q: string, said: Said, rows: (title: string, text: string, link: string) => string): string {
  const f = flat(q); if (said.question || !PADN.test(f) || PADNO.test(f) || someone(q, getLang())) return '';
  const ds = said.days.filter((d) => d.patch.prod?.length || d.patch.flow), d = ds.length === 1 ? ds[0].date : ''; if (!d || d > today()) return '';
  return rows(t('Compter mes protections'), t('Dans la fiche du jour, note chaque protection et à quel point elle était imbibée : ça mesure ton flux.'), `<button class="btn soft" data-a="pads-open" data-date="${d}" style="margin-top:10px">${t('Compter mes protections')}</button>`);
}
on('pads-open', (el) => { openSheet({ type: 'day', date: el.dataset.date || today(), pads: el.dataset.date || today() }); setTimeout(() => document.querySelector('.pbac')?.scrollIntoView({ block: 'start' }), 420); });

/** Un lieu du pays (js/content/<langue>/pays.ts) : « dove trovo un consultorio a Bologna? ». La phrase entière, une ville en plus. */
const PLACE: L = { it: '(?:(?:che )?cos e |cosa (?:e|fa) |a cosa serve |come funziona |dove (?:trovo|posso trovare|si trova|e) |dov e |c e |cerco |cercare |trovare |(?:vorrei|voglio|posso) andare |come trovo |quanto costa |info |informazioni )?(?:il |un |al |in |a un |sul |del )?consultori[oa]?(?: familiar[ei]| giovani)?(?: (?:vicino a me|qui vicino|vicino|gratis|gratuito|della mia zona|nella mia citta))?(?: a [a-z]+(?: [a-z]+)?)?' };
export const placeSaid = (q: string): boolean => whole(PLACE, flat(q));

/** « Mon mari a 41 ans », dit par une personne majeure : un âge, rien d'autre. Avant 18 ans, ou sans année de naissance, l'aide garde la main. */
const AGEOF: L = {
  fr: '(?:mon|ma) (?:mari|femme|copain|copine|conjointe?|compagnon|compagne|partenaire) a (\\d\\d) ans', en: 'my (?:husband|wife|boyfriend|girlfriend|partner) is (\\d\\d)(?: years old)?', es: 'mi (?:marido|mujer|novi[oa]|pareja|espos[oa]) tiene (\\d\\d) anos',
  pt: '(?:o |a )?(?:meu|minha) (?:marido|mulher|namorad[oa]|espos[oa]|parceir[oa]|companheir[oa]) tem (\\d\\d) anos', de: 'meine? (?:mann|frau|freund|freundin|partner|partnerin) ist (\\d\\d)(?: jahre(?: alt)?)?', it: '(?:il |la )?mi[oa] (?:marito|moglie|ragazz[oa]|compagn[oa]|partner|fidanzat[oa]) ha (\\d\\d) anni',
};
const ageOf = (q: string): boolean => { const m = AGEOF[getLang()] ? rx(`^(?:${AGEOF[getLang()]})$`).exec(flat(q)) : null; return !!m && +m[1] >= 18 && (getAge(S.state, today()) ?? 0) >= 18; };

/** « Fluxo esbranquiçado », « fluxo com mau cheiro » : des pertes. Le sang, les caillots ou les règles nommés, et la note reste. */
const DISPT = /(?<![a-z])fluxo(?: (?!de |do |da )\w+){0,5} (?:branc\w*|branquinh\w*|esbranquic\w*|transparent\w*|amarel\w*|esverdead\w*|verde\w*|cinz\w*|acinzentad\w*|fedid\w*|fedorent\w*|fedendo|aquos\w*|aguad\w*|viscos\w*|elastic\w*|pegajos\w*|cremos\w*|leitos\w*|grumos\w*|coalhad\w*|gosment\w*|leite|clara de ovo|cheir\w*|odor|coceira|cocando|ardencia|vagina\w*|nasal|nariz|urinari\w*|urina|xixi|esquisit\w*|estranh\w*)(?![a-z])/, BLOODPT = /(?<![a-z])(?:sangue|sangr\w*|coagul\w*|vermelh\w*|menstru\w*|absorventes?|encharc\w*|intens\w*|forte|desceu)(?![a-z])/;
export const paleFlow = (q: string): boolean => { const f = flat(q); return getLang() === 'pt' && DISPT.test(f) && !BLOODPT.test(f); };

/** Toutes ces phrases : l'avis du calcul (détresse, violence, urgence) se tait. */
export const plainSaid = (q: string): boolean => posSaid(q) || chanceSaid(q) || nextSaid(q) || illSaid(q) || wrongDay(q) || shiftSaid(q) || skipSaid(q) || ageOf(q);

// Une phrase en cours dans « Dis-le » n'est plus perdue quand Nacre se verrouille (0.155).
// Elle attend en mémoire, chiffrée avec la clé du carnet : rien n'est écrit sur le téléphone, et l'autre carnet ne peut pas la lire. Une heure au plus.
import { S, onLock, render } from './app.ts';
import { getLang } from './i18n.ts';
import { plainQ } from './answers.ts';
import { careOf, netLine } from './care.ts';
import { hear } from './hear.ts';
import { LEX } from './saylex.ts';
import * as store from './store.ts';

const KEEP = 3_600_000;
/** Les numéros courts que l'app affiche, dans les six langues (tests/verrou.js vérifie qu'il n'en manque aucun). « 39 19 » et « 0 1 6 » se lisent aussi. */
const SHORT = '3919 3114 3018 1522 19696 85258 016 017 024 110 111 112 114 119 136 180 188 190 192 911 988 999'.split(' ').map((n) => n + '|' + (n.length === 4 ? `${n.slice(0, 2)}[ .-]${n.slice(2)}|` : '') + [...n].join('[ .-]')).join('|');
/** Puis 116 et trois chiffres, les longs (0800…, 1-800…), et « appelle le 17 ». Une tension, un poids ou une taille n'en sont pas. */
const NUM = new RegExp(`(?<![\\d/])(?<!\\d[.,:])(?:${SHORT}|1[ .-]?1[ .-]?6(?:[ .-]?\\d){3})(?!\\d|[.,:]\\d| ?/| ?(?:%|mg|µg|mcg|ml|cl|g|kg|cm|mm|bpm|kcal)(?![a-z])| (?:sur|over|por|su|zu|auf) \\d)|(?<!\\d)(?:\\+|0|1[ .-]?800|800)(?:[ .()-]{0,2}\\d){6,}|\\d{8,}|(?<![a-z])(?:appel\\w*|telephon\\w*|compos\\w*|call\\w*|dial\\w*|ring|llam\\w*|marcar?|ligar?|ligue|ruf\\w*|anrufen|chiam\\w*) (?:au |le |the |al |a |o |il |die |numero )*(?:15|17|18|100)(?!\\d)`);
/** Ce que des mots inoffensifs un par un peuvent dire ensemble : un numéro dicté en lettres, « hurt me », « slept with ». Plainte, refuge, coups, départ, relation cachée : `harmless` suffit, aucun de ces mots n'y est. */
const WORDS = new RegExp('(?<![a-z])(?:' + [
  'trente neuf dix neuf|trente et un quatorze|trente dix huit|cent (?:douze|quatorze|dix neuf)|appel\\w* le (?:quinze|dix (?:sept|huit))|cero (?:uno seis|dieciseis|dos cuatro|veinticuatro|uno siete|diecisiete)|um oito (?:zero|oito)|um nove (?:zero|dois)|cento e (?:oitenta|noventa)|(?:mille ?cinque ?cento ?|quindici ?)ventidue|uno cinque due due|nine (?:eight eight|one one|nine nine)|one one (?:one|two)|uno uno d(?:os|ue)|ciento doce|centododici|hundertsechzehn|null acht null null|eins eins (?:null|zwei|sechs)',
  'hurts? me|no one|(?:couche\\w*|slept|geschlafen) (?:\\w+ ){0,3}(?:avec|with|mit) (?!preserva|condom|kondom|douleur|pain|schmerz)',
].join('|') + ')');
/** Un rappel ou un rendez-vous ne revient que s'il nomme une chose ordinaire : une liste de mots interdits en oublierait toujours. Tout autre rappel est perdu. */
const PLAIN = /(?<![a-z])(?:gyn|gine|gineco|gyno|frauenarzt|medecin|docteur|doctor|dr |medic|\w*arzt|dottor|kine|osteo|physio|fisio|sage femme|dentist|zahnarzt|dermato|ophtalmo|optic|echo|ultrasound|scan(?![a-z])|ecograf|ultrassom|ultraschall|frottis|smear|pap |papanicol|citolog|abstrich|pap test|mammo|irm(?![a-z])|mri|prise de sang|blood test|analis|analitica|exame|bluttest|blutabnahme|prelievo|esami|labo|vaccin|vacuna|vacina|impf|pil(?:l|ule|ula|lola|dora)|pille|pastill|anneau|patch|fer(?![a-z])|iron|hierro|eisen|ferro|vitamin|magnes|folique|folic|folico|medicament|medicine|medication|medikament|remedio|farmac|pharmac|ordonnance(?! de protection)|prescription|receta|receita|rezept|ricetta|serviette|tampon|pads?(?![a-z])|compresa|absorvente|binden?(?![a-z])|assorbent|cup(?![a-z])|coupe menstruelle|temperature|temperatura|bouillotte|boire|drink water|beber agua|yoga|sport|gym(?![a-z])|promenade)/;
/** De même pour quelqu'un dit sans être nommé : « en moi », « m'a pris », « con él », « bei dem geschlafen ». Un ou une partenaire, un parent, « il », « elle » ne sont dans aucune liste de mots inoffensifs. */
const KIN: Record<string, string> = {
  fr: 'm (?:a|ont)|en moi',
  en: 'in me',
  es: 'con el(?= *$| (?:anoche|ayer|anteayer|hoy|esta|y|pero|el|la|en|desde|hace|toda|por|\\d))|me han?(?! (?:bajado|venido|llegado|empezado))|el (?:me|no|se|lo)',
  de: '(?:hat|haben) mi(?:r|ch)|in mi(?:r|ch)|(?:mit|bei) (?:de[mnr]|einem|einer) (?:geschlafen|gestern|heute|und)',
  it: 'mi ha(?:nno)?',
};
const about = (f: string) => new RegExp(`(?<![a-z])(?:${KIN[getLang()] || '(?!)'})(?![a-z])`).test(f);
/** Un rappel ou un rendez-vous que l'écran n'a pas su lire et propose en simple note : la même règle. */
const ASKED = /(?<![a-z])(?:rappel\w*|rendez vous|rdv|remind\w*|appointment|recuerdame|recordatorio|cita|lembr\w*|consulta|erinner\w*|\w*termin|ricorda\w*|promemoria|appuntamento|visita|\w*arzt)(?![a-z])/;
/** Au moindre doute, la phrase est perdue : la retaper ne coûte rien, la montrer peut mettre en danger. */
export const telling = (q: string): boolean => {
  const d = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').replace(/(?<!\d)(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[./-]\d{1,2}[./-]\d{2}(?:\d{2})?)(?!\d)/g, ' '); // une date n'est pas un numéro
  return NUM.test(d) || WORDS.test(plainQ(q)) || about(plainQ(q)) || /(?<!\p{L})él(?!\p{L})/iu.test(q.normalize('NFC')); // « me duele por él » : lui, pas « el »
};
/** Le vrai garde-fou : une phrase ne revient que si CHACUN de ses mots est reconnu comme inoffensif. Une liste de mots interdits en oublierait toujours (46 phrases à risque sur 270 revenaient encore, relecture du 25/12/2026).
 *  Inoffensif : le vocabulaire des symptômes, de l'intensité et des dates (saylex.ts), les choses ordinaires (PLAIN, ASKED), et ces mots courants. Ne pas y ajouter : une personne, un lieu, un verbe pour partir ou cacher, « encore », « rien », « première fois », le stérilet (souvent posé en cachette), un « après » tout seul (la pilule du lendemain), ni un nombre de semaines ou de mois (une grossesse). */
const SAFE: Record<string, string> = {
  fr: 'tous les jours|tous les soirs|tous les matins|chaque jour|chaque soir|chaque matin|il y a|moi|demain|depuis|matin|midi|apres midi|soir|nuit|journee|minute*|min|mg|ml|kg|fois|dernier jour|premier jour|prochain*|debut|fin|regles finies|arrive|arrivee|arrivees|commence|commencent|commencees|revenues|coule|grattent|pique|change|changer|pris|prise|prends|prendre|oublie|manger|repas|apres le repas|apres le sport|apres manger|acheter|appeler|chez le|chez la|mal|tete|ventre|dos|bas|seins|jambes|ovaire*|reins|cote|gauche|droit|droite|menton|front|mal de gorge|mal a la gorge|blanche|blanches|marron|rouge|rouges|brunes|epaisses|caillot*|pertes|flux|moyen|chaud|froid|mieux|bien|ca va mieux|presque|toujours|aussi|normal|normales|d habitude|toute la journee|toute la nuit|tout le temps|reveillee|en me levant|en me reveillant|marche|a jeun|temperature|tension|chocolat|sucre|crampe* violente*|douleur* violente*|jai|chaleur|passee|passees|prise de sang|cette semaine|semaine prochaine|semaine derniere|ce mois|mois prochain|mois dernier',
  en: 'every day|every night|every evening|every morning|daily|tomorrow|since|morning|noon|afternoon|evening|night|all day|all night|minutes|min|pm|mg|ml|kg|times|twice|started|start|ended|came|arrived|finished|took|taking|take|forgot|missed|changed|change|changing|buy|call|after lunch|after dinner|after eating|after the gym|head|belly|tummy|stomach|back|lower|breast*|boob*|legs|side|left side|on the left|right|ovary|chin|white|brown|red|thick|discharge|itch*|clots|sore|tender|hurts|bad|badly|feel|feeling|felt|better|worse|normal|usual|than|still|almost|medium|lighter|heavier|temperature|blood pressure|woke up|got up|walk|walking|eating|chocolate|sugar|fasting|last day|first day|next|out of 10|went away|hot water bottle|sore throat|smear test|pap test|this week|next week|last week|this month|next month|last month',
  es: 'todos los dias|todas las noches|todas las mananas|cada dia|cada noche|manana|mediodia|tarde|noche|dia|dias|minutos|min|mg|ml|kg|veces|desde|hace|me bajo|bajo|baja|empezo|termino|me vino|tome|tomar|tomo|olvid*|cambie|cambiar|comprar|llamar|cabeza|barriga|vientre|espalda|pecho|pechos|piernas|ovario*|lado|izquierdo|derecho|parte|barbilla|blanco|marron|rojo|flujo|coagulos|dolor|duele|duelen|mal|bien|mejor|peor|normal|de costumbre|casi nada|casi|medio|temperatura|tension|desperte|levantarme|caminar|comer|despues de comer|despues del gimnasio|ayunas|chocolate|dulce|todo el dia|toda la noche|ultimo dia|primer dia|proximo|hinchado|hinchada|hinchados|granos|pica|sangro|parche|dolor de garganta|analisis de sangre|bolsa de agua caliente|cambios de humor|me siento mejor|se me fue la regla|esta semana|semana que viene|proxima semana|semana pasada|este mes|mes pasado',
  pt: 'todo dia|todos os dias|toda noite|todas as noites|toda manha|amanha|manha|meio dia|tarde|noite|dia|dias|minutos|min|mg|ml|kg|vezes|desde|ha|desceu|comecou|acabou|tomei|tomar|esqueci|troquei|trocar|comprar|ligar|cabeca|barriga|costas|lombar|seios|pernas|ovario*|lado|esquerdo|direito|queixo|branco|marrom|vermelho|fluxo|corrimento|coagulos|coceira|dor|doi|mal|bem|melhor|pior|normal|quase nada|quase|medio|temperatura|pressao|acordei|levantar|ando|comer|almoco|jantar|academia|jejum|chocolate|doce|vontade|o dia todo|a noite toda|ultimo dia|primeiro dia|proxima|inchada|inchado|espinhas|feira|pro|pra|adesivo|dor de garganta|exame de sangue|bolsa de agua quente|mudanca de humor|esta semana|essa semana|semana que vem|proxima semana|semana passada|este mes|mes passado',
  de: 'jeden tag|jeden abend|jeden morgen|taglich|morgen|fruh|mittag|mittags|nachmittag|abend|abends|nacht|tag|tage|tagen|minuten|mg|ml|kg|mal|zweimal|dreimal|seit|nach|gekommen|angefangen|genommen|nehmen|vergessen|gewechselt|kaufen|anrufen|kopf|bauch|rucken|bruste|brust|beine|eierstock*|seite|linken|rechten|links|rechts|unterer|kinn|weisser|weiss|brauner|braune|braun|rot|ausfluss|juckt|klumpen|schmerzen|weh|tut|tun|schlecht|gut|besser|schlimmer|normal|sonst|als|fast|mittlere|temperatur|blutdruck|aufgewacht|aufstehen|gehen|essen|mittagessen|nuchtern|schokolade|lust auf|ganzen tag|ganze nacht|letzter tag|erster tag|nachste|nachsten|ich|hab|geht|um|bis|uhr|zu ende|beim|empfindlich*|stimmungsschwankungen|warmflasche|pflaster|anzurufen|diese woche|nachste woche|letzte woche|diesen monat|nachsten monat|letzten monat',
  it: 'ogni giorno|ogni sera|ogni mattina|tutti i giorni|tutte le sere|domani|mattina|mezzogiorno|pomeriggio|sera|notte|giorno|giorni|minuti|min|mg|ml|kg|volte|da|dal|dalla|iniziat*|finit*|arrivat*|preso|prendere|prendo|dimenticat*|cambiat*|cambiare|comprare|chiamare|testa|pancia|schiena|seno|gambe|ovai*|lato|sinistro|destro|basso|mento|bianche|marroni|marrone|rosso|perdite|prurito|coaguli|ciclo|mal|male|bene|meglio|peggio|normale|solito|quasi niente|quasi|medio|temperatura|pressione|svegliata|mi sveglio|mi alzo|cammino|dopo pranzo|dopo cena|dopo la palestra|digiuno|cioccolato|dolci|voglia|tutto il giorno|tutta la notte|ultimo giorno|primo giorno|prossimo|prossima|gonfia|gonfio|brufoli|visita|va|su|sul|alle|gli|dell|crampi violenti|dolori violenti|mal di gola|malissimo|sbalzi d umore|nell|borsa dell acqua calda|giramenti|cerotto|analisi del sangue|esami del sangue|pap test|questa settimana|settimana prossima|prossima settimana|settimana scorsa|questo mese|mese scorso',
};
/** Reconnus par « Dis-le », mais qui en disent trop : sexe, tests, travail ou cours manqués, tristesse, culpabilité ; et, parmi les petits mots, une autre personne. */
const SECRET = /^(?:sex|libido|ptest|lh|when:sex|impact:2|mood:(?:sad|lonely|guilty|overwhelmed|unmotivated))/, NOT: Record<string, string> = { fr: 'il elle on ton ta tes fait faire', en: 'your will after', es: 'tu tus hacer', pt: 'fazer', de: '', it: 'chi fare' };
const words = (alts: string[]) => new RegExp(`(?<![a-z0-9])(?:${alts.filter(Boolean).sort((a, b) => b.length - a.length).map((x) => x.replace(/\*/g, '[a-z]*')).join('|')})(?![a-z0-9])`, 'g');
const known: Record<string, RegExp> = {}, lex = () => (LEX[getLang()] ? getLang() : 'fr');
const missed = () => new RegExp(words(LEX[lex()].items['pill:missed'].split('|')).source);
const list = (l: string): RegExp => {
  const L = LEX[l], name = (o: Intl.DateTimeFormatOptions, m: number, d: number) => plainQ(new Intl.DateTimeFormat(l, o).format(new Date(2024, m, d, 12)).split('-')[0]).trim();
  return words([...Object.entries(L.items).filter(([k]) => !SECRET.test(k)).map(([, x]) => x), L.hi, L.very, L.lo, L.split, L.today, L.yesterday, L.before, L.the, L.nums, L.days, L.hours, L.fever, ...Object.values(L.feast), SAFE[l]].join('|').split('|').filter((x) => !/rapport|^violent/.test(x))
    .concat('\\d+(?:h|am|pm|er|st|nd|rd|th)?\\d{0,2}', L.stop.split(' ').filter((x) => !NOT[l].split(' ').includes(x)), Array.from({ length: 12 }, (_, i) => [name({ weekday: 'long' }, 0, i + 1), name({ month: 'long' }, i, 1)]).flat()));
};
const ORDINARY = new RegExp(PLAIN.source + '(?:(?<! )[a-z]*)', 'g'), ASKING = new RegExp(ASKED.source, 'g');
export const harmless = (q: string): boolean => !plainQ(q).replace(known[lex()] ||= list(lex()), ' ').replace(ORDINARY, ' ').replace(ASKING, ' ').trim();
/** Même loin du seuil qui affiche une aide, un appel à l'aide que le calcul entend un peu ne revient pas : « me hacen daño », « tun mir weh ». Mesuré le 25/12/2026 : règles, crampes et rendez-vous sont presque tous sous 0,1, un jardin joli à 0,19. */
const murmur = (q: string): boolean => { const e = hear(q); return !!e && e.d + e.v >= 0.2; };
let box: Promise<{ iv: string; ct: string }> | null = null, at = 0;
/** Seulement s'il reste un geste à faire (noter, garder en note, créer le rappel) : une question déjà répondue ne revient pas. Et jamais une phrase de violence ou de détresse, qui affiche une ligne d'écoute, ou qui parle d'un numéro d'aide, d'une plainte ou de quelqu'un de proche (`telling`) : quelqu'un d'autre pourrait la lire. */
export const toKeep = (q: string, html: string): boolean => (/data-a="say-(?:save|asnote|hit|plan)"/.test(html) || ASKED.test(plainQ(q))) && harmless(q) && !html.includes('care-tel') && !html.includes(netLine('v')) && !html.includes(netLine('d')) && (!(html.includes('data-a="say-plan"') || ASKED.test(plainQ(q))) || PLAIN.test(plainQ(q))) && !telling(q) && (ASKED.test(plainQ(q)) || html.includes('data-a="say-plan"') || missed().test(plainQ(q)) || !murmur(q)) && !careOf(q).some((k: string) => k === 'violence' || k === 'distress');
onLock(() => {
  const sh = S.sheets.filter((x) => x.type === 'say').pop(), q = String(sh?.q || '');
  if (!q.trim()) return;
  box = null; if (!sh!.keep) return; // dit par l'écran, au dernier affichage
  box = store.sealText(q); at = Date.now(); box?.catch(() => {});
});
/** « Dis-le » s'ouvre vide : la phrase laissée revient dans le champ, une seule fois. */
export function giveBack(sh: any): void {
  const b = box, age = Date.now() - at;
  if (!b) return;
  if (age < 0 || age > KEEP) { box = null; return; }
  b.then(store.openSealed).then((q) => { if (!q || sh.q || S.locked || S.sheets[S.sheets.length - 1] !== sh) return; box = null; sh.q = q; render(); }).catch(() => {});
}

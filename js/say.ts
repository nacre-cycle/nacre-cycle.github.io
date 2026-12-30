// « Dis-le à Nacre » (0.72) : comprend une phrase ordinaire, sur le téléphone, sans IA ni connexion.
// Pur et testé (tests/say.js). Deux sorties : ce qu'on peut noter (par jour), ou la question posée.
import { nextAsk } from './mots2w.ts';
import { notHere } from './moodw.ts';
import { addDays, diff, isIso, parse as toDate } from './core.ts';
import { LEX, REAL, type Lex } from './saylex.ts';
import type { Day, Flow } from './model.ts';

export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe');
const LOCALE: Record<string, string> = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', it: 'it-IT' };

/** Ce qu'une phrase dit d'une journée : champs simples, et listes à ajouter. */
export type Patch = Partial<Pick<Day, 'hot' | 'flow' | 'pain' | 'sleep' | 'sleepH' | 'energy' | 'stress' | 'libido' | 'temp' | 'weight' | 'water' | 'sex' | 'pill' | 'painWhen' | 'painImpact' | 'lh' | 'ptest' | 'mucus' | 'dis' | 'night' | 'painAreas' | 'sym' | 'symHi' | 'mood' | 'act' | 'meds' | 'prod' | 'tags'>>;
export type Ask =
  | { k: 'next' | 'last' | 'late' | 'fertile' | 'length' | 'day' }
  | { k: 'on'; date: string; to?: string }
  | { k: 'item'; field: 'sym' | 'mood' | 'pain' | 'sex' | 'meds' | 'act'; v: string };
export interface Said { /** Une journée perturbée, dite sans douleur : à demander, pas à deviner. */ hit?: { date: string; v: number }[]; days: { date: string; patch: Patch }[]; ask: Ask | null; question: boolean; future: boolean; vague: boolean; words: string[] }

const TOMORROW = 'demain|apres demain|tomorrow|manana|pasado manana|amanha|depois de amanha|morgen|ubermorgen|domani|dopodomani';
const src = (alts: string) => alts.split('|').filter(Boolean).sort((a, b) => b.length - a.length).map((x) => x.replace(/\*/g, '[a-z]*')).join('|');
const re = (alts: string, flags = '') => new RegExp(alts ? `(?<![a-z0-9])(?:${src(alts)})(?![a-z0-9])` : '(?!)', flags);
const byLen = (o: object) => Object.keys(o).sort((a, b) => b.length - a.length);

function compile(L: Lex, lang: string) {
  const loc = LOCALE[lang];
  const months: Record<string, number> = {}, wds: Record<string, number> = {};
  for (let m = 0; m < 12; m++) for (const f of ['long', 'short'] as const) {
    const w = new Intl.DateTimeFormat(loc, { month: f, day: 'numeric' }).formatToParts(new Date(2024, m, 5, 12)).find((x) => x.type === 'month')!.value;
    months[fold(w).replace(/\./g, '')] = m + 1;
  }
  for (let d = 0; d < 7; d++) wds[fold(new Intl.DateTimeFormat(loc, { weekday: 'long' }).format(new Date(2024, 0, 7 + d, 12))).split('-')[0]] = d;
  const nums = L.nums.split('|');
  const N = `(\\d{1,2}|${nums.slice(1).join('|')}|une|one|a|uma|una|eine|einem|einer)`;
  const M = `(?:${byLen(months).join('|')})`, W = `(?:${byLen(wds).join('|')})(?: feira)?`, O = '(?:er|st|nd|rd|th|\\.)?';
  // Une date, sous toutes ses formes ; toujours relue par readDate().
  const D = [
    `(?:${W} )?(?:(?:${L.the}) )?\\d{1,2}${O} (?:de |of )?${M}(?: (?:de )?\\d{4})?`,
    `(?:${W} )?${M} \\d{1,2}(?:st|nd|rd|th)?`,
    // « 7/10 » est une note, « 5.2 » une distance : une date en chiffres a un article, une année ou un point final.
    `(?:${L.the}) \\d{1,2}[/.]\\d{1,2}(?:[/.]\\d{2,4})?\\.?(?!\\d)`, `\\d{1,2}[/.]\\d{1,2}[/.]\\d{2,4}(?!\\d)`, `\\d{1,2}\\.\\d{1,2}\\.(?!\\d)`,
    `(?:${L.the}) \\d{1,2}${O}(?! ?(?:${L.hours}|${L.days})(?![a-z]))(?![.,/]?\\d)`,
    `(?:(?:${L.the}) )?${W}`, src([L.before, L.yesterday, L.today, TOMORROW, ...Object.values(L.feast)].join('|')),
  ].map((x) => `(?:${x})`).join('|');
  const loose = `${D}|\\d{1,2}[/.]\\d{1,2}\\.?|\\d{1,2}${O}`; // dans « du 3 au 7 décembre », le premier jour n'a pas de mois
  const mk = (tpl: string, d: string) => tpl.split(/\|(?![^(]*\))/).sort((a, b) => b.length - a.length).map((x) => new RegExp(`(?<![a-z0-9])${x.replace(/\{n\}/g, N).replace(/\{d\}/g, `(${d})`)}(?![a-z0-9])`));
  const items = Object.entries(L.items).flatMap(([k, v]) => v.split('|').map((x) => ({ k, x })));
  const r = (k: 'hi' | 'very' | 'lo' | 'neg' | 'notneg' | 'pos' | 'negat' | 'next' | 'last' | 'late' | 'fertile' | 'cycle' | 'length' | 'where' | 'count') => re(L[k]);
  return {
    lang, L, months, wds, nums, D: new RegExp(`(?<![a-z0-9])(?:${D})(?![a-z0-9])`),
    ago: mk(L.ago, D), agoW: mk(L.agoW, D), vague: mk(L.vague, D), future: mk(L.future, D), since: mk(L.since, D), range: mk(L.range, loose),
    items: items.sort((a, b) => b.x.length - a.x.length).map(({ k, x }) => ({ k, r: re(x) })),
    single: items.filter(({ x }) => !x.includes(' ') && x.replace('*', '').length >= 7).map(({ k, x }) => ({ k, x: x.replace('*', ''), open: x.endsWith('*') })),
    split: new RegExp(`[,;.!?]+(?=\\s|$)|(?<![a-z0-9])(?:${src(L.split)})(?![a-z0-9])`, 'g'),
    qStart: new RegExp(`^(?:${src(L.q)})(?![a-z0-9])`), stop: new Set(L.stop.split(' ')),
    hi: r('hi'), very: r('very'), lo: r('lo'), neg: r('neg'), notneg: r('notneg'), pos: r('pos'), negat: r('negat'), next: r('next'), last: r('last'), late: r('late'),
    fertile: r('fertile'), cycle: r('cycle'), length: r('length'), where: r('where'), count: r('count'),
    over: re(L.over), family: re(L.family), fever: re(L.fever), nose: re(L.nose), almost: re(L.almost), drink: new RegExp(`(?:${L.drink})(?![a-z])`),
    before: re(L.before), yesterday: re(L.yesterday), today: re(L.today), slept: re(L.items.slept),
    hours: new RegExp(`(?<![\\d.,])(?<!(?<![a-z])(?:${L.upto}) )(\\d{1,2}) ?(?:${L.hours})(?![a-z])(?: ?\\d{2})?`),
  };
}
type C = ReturnType<typeof compile>;
const cache: Record<string, C> = {};
const get = (lang: string): C => (cache[lang] ||= compile(LEX[lang] || LEX.fr, LEX[lang] ? lang : 'fr'));

const num = (c: C, x: string) => (/^\d+$/.test(x) ? Number(x) : Math.max(1, c.nums.indexOf(x)));
const mkDate = (y: number, m: number, d: number) => { const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return isIso(s) ? s : null; };

/** Lit une date. `future` : la phrase est une question sur l'avenir ; sinon on prend la date passée la plus proche. */
function readDate(c: C, x: string, today: string, future: boolean, near?: string): string | null {
  if (c.before.test(x)) return addDays(today, -2);
  if (c.today.test(x)) return today;
  if (c.yesterday.test(x)) return addDays(today, -1);
  if (re(TOMORROW).test(x)) return addDays(today, 1);
  const [y, m] = today.split('-').map(Number);
  const pick = (mm: number, dd: number) => {
    const a = mkDate(y, mm, dd);
    if (future) return a && a >= today ? a : mkDate(y + 1, mm, dd);
    return a && a <= today ? a : mkDate(y - 1, mm, dd);
  };
  for (const [md, w] of Object.entries(c.L.feast)) if (re(w).test(x)) { const [a, b] = md.split('-').map(Number), soon = mkDate(y, a, b); if (!future && soon && soon > today && diff(today, soon) <= 21) return soon; /* « juste pour Noël », la veille */ return pick(a, b); }
  const yr = /(?<!\d)(\d{4})(?!\d)/.exec(x)?.[1];
  const mon = byLen(c.months).find((k) => new RegExp(`(?<![a-z])${k}(?![a-z])`).test(x));
  const dn = /(?<!\d)(\d{1,2})(?!\d)/.exec(x)?.[1];
  if (mon && dn) return yr ? mkDate(Number(yr), c.months[mon], Number(dn)) : pick(c.months[mon], Number(dn));
  const nu = /(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?/.exec(x);
  if (nu) return nu[3] ? mkDate(Number(nu[3].length === 2 ? '20' + nu[3] : nu[3]), Number(nu[2]), Number(nu[1])) : pick(Number(nu[2]), Number(nu[1]));
  if (dn) {
    const prev = (a: number, b: number) => mkDate(b === 1 ? a - 1 : a, b === 1 ? 12 : b - 1, Number(dn));
    // Jour seul : même mois que l'autre borne (« du 3 au 7 décembre »), sinon le mois le plus proche.
    if (near) { const [ny, nm] = near.split('-').map(Number); const a = mkDate(ny, nm, Number(dn)); return a && a <= near ? a : prev(ny, nm); }
    const a = mkDate(y, m, Number(dn));
    if (future) return a && a >= today ? a : mkDate(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, Number(dn));
    return a && a <= today ? a : prev(y, m);
  }
  const wd = byLen(c.wds).find((k) => new RegExp(`(?<![a-z])${k}(?![a-z])`).test(x));
  if (wd) { const cur = toDate(today).getDay(); return addDays(today, future ? (c.wds[wd] - cur + 7) % 7 || 7 : -((cur - c.wds[wd] + 7) % 7 || 7)); }
  return null;
}

/** Les règles comme repère (« avant mes », « entre les », « j'attends mes ») ou celles de quelqu'un d'autre, dans les 6 langues. */
const ABOUTP = /(?<![a-z])(?:(?:avant|apres) (?:mes|les|d avoir (?:mes|les)|l arrivee de mes|mes prochaines) regles|attend\w* (?:toujours |encore |que )?(?:mes|les) regles|entre (?:mes|les|deux|2|chaque|mes deux) regles|(?:leurs|ses) regles|(?:before|after|between) (?:my |the |two |each |getting my )?(?:next )?periods?|waiting (?:for|on) (?:my |the )?period|(?:their|her) periods?|(?:antes|despues) de (?:que me (?:baje|venga) )?(?:la |mi |tener la )?(?:regla|periodo|menstruacion)|entre (?:las |mis |dos )?(?:reglas|periodos|menstruaciones)|esper\w* (?:la |mi |a que me baje la )?(?:regla|menstruacion)|sus? reglas?|(?:antes|depois) d[ae] (?:minha )?menstruacao|antes de menstruar|entre (?:as |duas )?menstruacoes|esper\w* a (?:minha )?menstruacao|menstruacao del[ae]s?|(?:vor|nach) (?:der|meiner|den|meinen) (?:periode|regel|tagen|regelblutung)|zwischen (?:den |zwei )?(?:perioden|regelblutungen)|wart\w* auf (?:meine |die )?(?:periode|tage|regel)|(?:ihre|ihrer) (?:periode|tage|regel)|(?:prima|dopo) (?:delle |le |del |il )?(?:mie |mio )?(?:mestruazioni|ciclo)|tra (?:le |due )?mestruazioni|aspett\w* (?:le |il )?(?:mie |mio )?(?:mestruazioni|ciclo)|(?:loro|sue) mestruazioni)(?![a-z])/;
/** La phrase entière, posée par la lecture : « j'attendais mes règles et elles sont arrivées » se lit en deux morceaux, et c'est le deuxième qui le dit. */
let whole0 = '', whole = '', dated = false;
const CAMEW = /(?<![a-z])(?:ca y est|c est arrive|elles? (?:sont|est|ont|a) (?:enfin |bien )?(?:arrivee?s?|venues?|la|debarquee?s?|commencee?)|(?:it|they) (?:finally |just )?(?:came|started|arrived|showed up)|(?:me )?(?:ha |han )?(?:venido|llegado|bajado)|me (?:vino|llego|bajo)|desceu|veio hoje|chegou|(?:sie )?(?:ist|sind) (?:endlich |jetzt |heute |gestern )?(?:da|gekommen)|(?:sono|e) (?:finalmente )?(?:arrivat[aoei]|venut[aoei]))(?![a-z])/;
/** Un autre mot de règles dans le reste de la phrase (« j'attendais mes règles et elles sont arrivées ») : là, on les note. */
const COMEW = /(?<![a-z])(?:regles?|ragnagnas|periods?|reglas?|menstru\w*|periode|regel|tage|mestruazioni|ciclo)(?![a-z])/;
const BLOODW = /(?<![a-z])(?:saign\w*|seign\w*|spottings?|caillots?|hemorr\w*|haemorr\w*|clots?|coagul\w*|goteo|escapes|\w*blutung(?:en)?|klumpen|grumi|coaguli|emorrag\w*|sang|pertes?|perds?|traces?|taches?|spotting|marrons?|bruns?|ros(?:e|ee|es|ees)|rosad[ao]s?|rosat[aeio]|blutig\w*|bloody|bleed\w*|bled|blood\w*|stain\w*|discharge|brown|pink|sangr\w*|manch\w*|flujo|marron|sangue|escape|corrimento|borra|blut(?:e|et|en|ete|ig)?|blutung(?:en)?|schmierblut\w*|ausfluss|braun\w*|sanguin\w*|perdite|macchi\w*|flux|flow|abondantes?|legeres?)(?![a-z])/;

/** Une lettre de différence au plus (faute de frappe, lettres inversées). */
function near1(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const A = (k: number) => a.slice(k), B = (k: number) => b.slice(k);
  return A(i + 1) === B(i + 1) || A(i) === B(i + 1) || A(i + 1) === B(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && A(i + 2) === B(i + 2));
}

const OUTSIDE = /(?<![a-z])(?:dehors|exterieur|meteo|outside|weather|afuera|fuera|la fora|draussen|fuori)(?![a-z])/;
const GOING = /(?<![a-z])(?:vais (?:prendre|faire|aller|essayer)|va falloir|i ll|i will|going to|gonna|voy a|vou (?:tomar|fazer)|werde|sto per)(?![a-z])/;
/** « J'ai envie de rester au lit » : une envie, pas une journée perdue. */
/** Des vacances, une autre personne, « quand j'étais ado » : pas une journée perdue aujourd'hui. */
const NOTMYDAY = /(?<![a-z])(?:vacances|conges?|feries?|week ?end|dimanche|retraite|holidays?|vacation|day off|vacaciones|festivo|ferias|feriado|folga|urlaub|feiertag|wochenende|ferie|festivo|quand j etais|quand je travaillais|when i was|as a (?:kid|teen\w*|child)|cuando era|de adolescente|quando eu era|na adolescencia|als kind|als ich|als jugendliche|da piccol[ao]|quando ero|da adolescente|adolescente|chaque mois|tous les mois|every month|cada mes|todo mes|jeden monat|ogni mese|souvent|often|toujours|always|presque|failli|almost|nearly|casi|quase|fast|quasi|muss ich nicht|ich muss nicht|(?:don|didn) t have to|no tengo que|no tuve que|nao preciso|non devo)(?![a-z])/, THIRD: Record<string, RegExp> = { fr: /(?<![a-z])(?:elles?|ils?)(?![a-z])/, en: /(?<![a-z])(?:she|he|they)(?![a-z])/, es: /(?<![a-z])(?:ellas?|ellos|(?<!(?:en|por|a|para|con|de) )el (?:ha|falto|no))(?![a-z])/, pt: /(?<![a-z])(?:elas?|eles?)(?![a-z])/, de: /(?<![a-z])(?:er|sie)(?![a-z])/, it: /(?<![a-z])(?:lei|lui|loro)(?![a-z])/ };
const KIDS = /(?<![a-z])(?:enfants?|gosses?|kids?|children|hijos|ninos|filhos|criancas|kinder|figli|bambini)(?![a-z])/;
let ownDay = true; // la journée perdue est la sienne, et c'est aujourd'hui ou le jour dit
const WISH = /(?<![a-z])(?:envie|voudrais|veux|aimerais|want|wish|would like|quiero|quisiera|ganas|quero|queria|vontade|will|mochte|voglio|vorrei|voglia)(?![a-z])/;
const SLIGHT = /(?<![a-z])(?:pas (?:trop|tres|si)|not (?:too|very|so|that))(?![a-z])/;
const ME = /(?<![a-z])(?:j|je|moi|i|im|me|yo|tengo|estoy|eu|tenho|estou|ich|habe|bin|io|ho|sono)(?![a-z])/;
const WHENQ = /(?<![a-z])(?:quand|date|avant mes|il reste|prochain|prevu|attendu|jour du cycle|when|due|until|left|cuando|falta|proxim|quando|falta[m]?|wann|noch bis|nachst|mancano|prossim|en (?:janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre))/;
const DENIED = /(?<![a-z])(?:pas (?:mes|les|des|de vraies|vraiment (?:mes|des)) (?:vraies )?(?:regles|ragnagnas)|not (?:my |a |really my )?(?:real )?period|no (?:es|son|era|eran) (?:la |mi |mis )?reglas?|nao (?:e|era|sao) (?:a |minha )?menstruacao|nicht (?:meine |die )?(?:periode|regel|tage)|non (?:e|sono|era|erano) (?:il |le |il mio )?(?:ciclo|mestruazioni))(?![a-z])(?! (?:normales?|comme|habituel|normal|wie|como|come))/;
const UNWANTED = /(?<![a-z])(?:(?:ne )?plus (?:jamais )?avoir (?:mes |de |des |les )?regles|veux (?:plus|pas) (?:avoir |de |mes |d avoir )*(?:mes |de |des )?regles|(?:deteste|hais|marre de|arreter|stopper|supprimer|sauter|decaler|eviter) (?:d avoir )?(?:mes|les|des) regles|(?:hate|(?<!non )stop|skip|delay|sick of|don t want|never want) (?:having |getting |to have |to get )?(?:my |any )?periods?|(?:odio|quitar|parar|evitar|no quiero) (?:tener )?(?:la |mi )?regla|(?:odeio|parar|nao quero) (?:de )?(?:menstruar|a menstruacao|minha menstruacao)|(?:hasse|will keine|nie wieder) (?:meine )?(?:periode|tage|regel)|(?:odio|non voglio|fermare|saltare) (?:avere )?(?:il |il mio |le )?(?:ciclo|mestruazioni))(?![a-z])/;
const PERIODW = /(?<![a-z])(?:regle|ragnagna|menstru|period|regla|ciclo|periode|tage(?![a-z])|mestruaz)/, BLEEDW = /(?<![a-z])(?:fluxo|saign|bleed|sangr|blut|sanguin)/;
interface Found { k: string; neg: boolean; slight?: boolean; lvl: number } // lvl : 0 légère · 1 normale · 2 forte · 3 très forte
interface Part { found: Found[]; nums: Partial<Record<'temp' | 'weight' | 'sleepH' | 'water', number>>; test: '' | 'pos' | 'neg' }

/** « J'ai oublié de noter mes règles » : elles sont passées. Sans date, rien à noter aujourd'hui (0.137). */
const FORGOTLOG = /(?<![a-z])(?:(?:oublie|pas pu|pas) (?:de )?(?:noter|note)|forgot(?:ten)? to (?:log|add|note|enter|track|put)|(?:didn t|did not|haven t) (?:log|logged|track|tracked)|olvid\w* (?:de )?(?:anotar|apuntar|registrar)|no (?:he )?(?:anote|anotado|apunte|apuntado)|esqueci de (?:anotar|registrar|marcar)|nao (?:anotei|registrei)|vergessen (?:.{0,30} )?(?:einzutragen|zu notieren|aufzuschreiben)|nicht eingetragen|dimentic\w* di (?:annotare|segnare|registrare)|non ho (?:annotato|segnato)) ?/;
/** Rien d'autre que des mots sans poids autour de ce qui est reconnu (0.179) : « 1 litro de água sanitária », « corrí 3 km para escapar de él » disent autre chose, on ne coche rien et l'aide garde la main. */
const FILL: Record<string, Set<string>> = Object.fromEntries(Object.entries({
  fr: 'je j ai suis me sens c est d de du des un une le la les l au aux en a et ce cet cette mon ma mes ete tres trop bien plutot assez juste quelques petites petite encore aujourd hui hier matin soir midi nuit apres journee toute depuis vers environ presque deja fait',
  en: 'i ve have had am m my the of on in at for and this just some a about around almost today yesterday morning evening afternoon tonight noon day so far already again all was is it s f',
  es: 'he yo hoy ayer esta este manana tarde noche por el la los las unos unas casi ya dia todo mi mis a al de del y con hice de en',
  pt: 'eu hoje ontem o a os as uns umas esta manha tarde noite quase ja no na do da de meu minha e fiz dia todo a em',
  de: 'ich bin habe hab heute gestern morgen fruh abend mittag etwa fast schon am den der das im ganzen tag ein eine einen und',
  it: 'ho sono oggi ieri mattina stamattina sera stasera pomeriggio il la lo gli le circa quasi gia di mio mia nel tutto giorno fatto ieri a e',
}).map(([l, w]) => [l, new Set(w.split(' '))]));
/** Un pictogramme peut tout changer (« bu 2 litres d'eau 💊💊💊 ») : dans le doute, rien. */
export const onlyThis = (s: string, core: RegExp, lang: string): boolean => !/\p{Extended_Pictographic}/u.test(s) && ` ${fold(s)} `.replace(new RegExp(core.source, 'g'), ' ').replace(/\d{1,2} ?(?:h|am|pm|uhr)?(?: ?\d{2})?(?![a-z0-9])/g, ' ').split(/[^a-z0-9]+/).every((w) => !w || (FILL[lang] || FILL.fr).has(w));
const WATERED = /(?<![\d.,])\d(?:[.,]\d{1,2})? ?(?:l|litres?|liters?|litros?|litr[oi]) (?:(?:d|de|of|di)['’ ]? ?)?(?:eau|water|agua|acqua|wasser)(?![a-z])/;
/** « Pleuré sans raison » : le « sans » ne dit pas qu'on n'a pas pleuré (0.179). */
export const NOREASON = /(?<![a-z])(?:for no (?:good |particular |real )?reason|without (?:any )?reason|sans (?:aucune )?raison|sin (?:ningun )?motivo|sin razon|sem (?:nenhum )?motivo|sem razao|senza (?:alcun )?motivo|senza ragione|ohne (?:jeden )?grund|grundlos)(?![a-z])/g;
const ALONE: [RegExp, string][] = [[/(?<![a-z])humeur (?:massacrante|de merde)(?![a-z])/, 'mood:irritable'], [/(?<![a-z])(?:(?:petites? )?traces (?:marrons?|brunes?|roses?)|pertes roses?)(?: (?:sur (?:le |mon )?(?:papier(?: toilette)?|protege slip)|(?:en|quand je) m ?.?essu(?:yant|ie)|dans ma culotte))?(?![a-z])/, 'spot'], [/(?<![a-z])(?:breaking out|breakouts?)(?: (?:on|along) my (?:chin|face|jaw(?:line)?|forehead|cheeks?|back))?(?![a-z])/, 'sym:acne'],
  [/(?<![a-z])(?:journee|semaine) (?:tres |super |hyper )?stressante(?: (?:au (?:boulot|travail|bureau)|en cours|a l ecole))?(?![a-z])/, 'stress:3'], [/(?<![a-z])(?:mis|utilise|porte) une cup(?![a-z])/, 'prod:cup'],
  [/(?<![a-z])ciclo (?:(?:molto|poco|piu) )?(?:abbondante|scarso|leggero)(?![a-z])/, 'flow']];
const DRANK = /(?<![a-z])(?:bu|boire|drank|drunk|bebi|bebido|tome|tomei|getrunken|bevuto)(?![a-z])/;
/** Une course dite avec sa distance : « couru 5 km », « ran 5k ». */
const RAN = /(?<![a-z])(?:couru|ran|run|jogged|corri|corrido|gelaufen|gejoggt|gerannt|ho corso)(?![a-z])/, KM = /(?<![\d.,])\d{1,2}(?:[.,]\d{1,2})? ?(?:k|km|kms|kilometres?|kilometers?|kilometros?|quilometros?|kilometer|chilometri|miles?|mi)(?![a-z])/;
/** « Des règles de 9 jours, c'est normal ? » : une durée et une question, pas un saignement d'aujourd'hui. */
const NORMALQ = /(?<![a-z])(?:a?normal\w*|abnormal|ok|okay|grave|too long|trop long\w*|demasiado|zu lang|troppo)(?![a-z])/, LASTING = /(?<![a-z])(?:regles?|periods?|reglas?|menstruac\w+|periode|ciclo|mestruazion\w)(?: [a-z]+){0,3} \d{1,2} ?(?:jours?|days?|dias?|tagen?|tage|giorni)(?![a-z])|(?<!\d)\d{1,2}[ -]?(?:days?|tagige) (?:long )?(?:period|periode|menstruation)(?![a-z])/;
function readPart(c: C, text: string, custom: { k: string; r: RegExp }[], question: boolean): Part {
  let x = ` ${text} `.replace(NOREASON, ' ');
  const keys: string[] = [];
  const nums: Part['nums'] = {};
  const take = (r: RegExp) => { const m = r.exec(x); if (m) x = x.slice(0, m.index) + ' ' + x.slice(m.index + m[0].length); return m; };
  const val = (s: string) => Number(s.replace(',', '.'));
  let m = /(?<!\d)(\d{2,3}(?:[.,]\d)?) ?(?:kg|kilos?)(?![a-z])/.exec(x);
  if (m && val(m[1]) >= 25 && val(m[1]) <= 300 && !/(?<![a-z])(?:port|soulev|charg|valise|halter|lift|carr|squat|bench|dumbbell|levant|heb|gehob|sollev)/.test(x)) { nums.weight = val(m[1]); x = x.replace(m[0], ' '); }
  if (c.slept.test(x) && (m = c.hours.exec(x)) && Number(m[1]) <= 16) { nums.sleepH = Math.max(5, Math.min(9, Number(m[1]))); x = x.replace(m[0], ' '); }
  // « 1,5 litre d'eau » bu : en verres de 25 cl. « Temp 97.9 » : en °F, converti comme dans la fiche du jour (0.179).
  m = /(?<![\d.,])(\d(?:[.,]\d{1,2})?) ?(?:l|litres?|liters?|litros?|litr[oi]) (?:(?:d|de|of|di) )?(?:eau|water|agua|acqua|wasser)(?![a-z])/.exec(x.replace(/['’]/g, ' '));
  if (m && !question && !c.neg.test(x) && DRANK.test(x) && onlyThis(whole0, new RegExp(`${WATERED.source}|${DRANK.source}`), c.lang) && val(m[1]) > 0 && val(m[1]) <= 4) nums.water = Math.max(1, Math.min(20, Math.round(val(m[1]) * 4)));
  m = /(?<![\d.,])(9[5-9][.,]\d{1,2})(?!\d)/.exec(x);
  if (m && !question && /(?<![a-z])(?:temp|temperature|bbt|basal)(?![a-z])/.test(x) && c.lang === 'en' && onlyThis(whole0, /(?<![a-z])(?:temp|temperature|bbt|basal|body|waking|reading|degrees|fahrenheit|9[5-9][.,]\d{1,2})(?![a-z])/, 'en') && val(m[1]) <= 99.6 && !c.fever.test(x) && !OUTSIDE.test(x)) { nums.temp = Math.round(((val(m[1]) - 32) * 5 / 9) * 100) / 100; x = x.replace(m[0], ' '); }
  m = /(?<!\d)(3[5-8][.,]\d{1,2})(?!\d)/.exec(x);
  if (m && c.fever.test(x)) x = x.replace(m[0], ' '); // une fièvre n'est pas une température au réveil
  else if (m && val(m[1]) >= 35 && val(m[1]) <= 37.6 && !OUTSIDE.test(x)) { /* au-delà, c'est une fièvre */ nums.temp = val(m[1]); x = x.replace(m[0], ' '); }
  m = /(?<!\d)(\d{1,2}) (?:verres?|glass|glasses|vasos?|copos?|glas|glaser|bicchier[ei])(?![a-z])/.exec(x);
  if (m && !c.drink.test(x)) { nums.water = Math.min(20, Number(m[1])); x = x.replace(m[0], ' '); }
  // Une autre personne, ou « j'ai plus mal » (davantage ? ou plus du tout ?) : on ne devine pas.
  if ((!question && GOING.test(x)) || c.family.test(x) || (!question && /(?<!n ai )(?<![a-z])plus mal(?![a-z])/.test(x))) return { found: [], nums: {}, test: '' }; // il s'agit d'une autre personne
  const x0 = x.replace(/[^a-z0-9]+/g, ' '), about = (notHere(x0, whole) && !BLOODW.test(x0) && !CAMEW.test(whole)) || ABOUTP.test(x0) && !BLOODW.test(x0) && !COMEW.test(x0.replace(new RegExp(ABOUTP.source, 'g'), ' ')) && !CAMEW.test(whole); // lu avant que les mots reconnus ne soient retirés de la phrase
  const lots = !!take(c.notneg);
  const over = (!question && c.over.test(x)) || (FORGOTLOG.test(x0) && !dated), nose = c.nose.test(x), almost = c.almost.test(x);
  const denied = new Set<string>(); // « je n'ai pas raté le travail » : le « pas » juste devant ; « restée au lit sans bouger » reste une journée au lit (0.145)
  for (const it of [...custom, ...c.items]) for (let m1 = take(it.r); m1; m1 = take(it.r)) { if (!keys.includes(it.k)) keys.push(it.k); if (it.k.startsWith('impact:') && (new RegExp(c.neg.source + '(?: (?:he|ha|has|ho|have|had|habe|hab|encore|vraiment|du tout|really|even|aun|d|de|un|eu d|eu un|eu de|sono|sono stat[ao]|been|tenido|tive))? *$').test(x.slice(0, m1.index)) || KIDS.test(x0))) denied.add(it.k); }
  // « J'ai trop mal », « trop mal pour aller travailler » : une douleur. « Trop mal » tout seul peut parler du moral (0.145).
  if (/^ ?(?:(?:beaucoup|tellement) )?(?:j (?:ai|avais) (?:(?:beaucoup|tellement) )?trop mal|trop mal pour (?:travailler|aller|marcher|bouger|me lever|sortir|manger)(?: [a-z]+){0,3}) ?$/.test(x0)) keys.push('pain:strong');
  else if (/(?<!(?:sens|sentais) )(?<![a-z])trop mal ?$/.test(x0) && keys.some((k) => k.startsWith('impact:'))) keys.push('pain:strong');
  if (c.fever.test(x)) keys.push('sym:fever');
  if (!question && onlyThis(whole0, new RegExp(`${RAN.source}|${KM.source}`), c.lang) && RAN.test(x0) && KM.test(` ${text} `) && !keys.includes('act:run') && !c.neg.test(x)) keys.push('act:run');
  // Ces mots-là ne se notent que dits seuls : « il est d'une humeur massacrante », « traces roses sur mon test » parlent d'autre chose (0.179).
  if (!question && !keys.length && !c.neg.test(x)) for (const [r, k] of ALONE) if (r.test(x0) && onlyThis(whole0, r, c.lang)) keys.push(k);
  // « Règles finies », « en retard », « saignement de nez », « failli oublier ma pilule » : rien à noter.
  const smell = /(?<![a-z])(?:sent(?:ent)? (?:tres |trop )?(?:fort|mauvais)|odeur|smell|odou?r|huele|olor|cheir|riech|geruch|puzza|odore)/.test(x);
  // « Des boutons avant mes règles », « 50 jours entre les règles », « mes copines ont leurs règles » : on parle des règles, on ne les note pas. Sauf si la phrase dit un saignement (0.130).
  const drop = (k: string) => nose || ((k === 'flow' || k === 'spot') && about) || (k === 'flow' && smell) || (k === 'flow' && NORMALQ.test(whole || x0) && LASTING.test(whole || x0)) || ((k === 'flow' || k === 'spot') && over) || (k === 'pill:missed' && almost);
  if (keys.some(drop)) { const keep = keys.filter((k) => !drop(k)); keys.length = 0; keys.push(...keep); if (!keys.length) return { found: [], nums, test: '' }; }
  // Fautes de frappe : seulement si rien n'a été reconnu dans ce morceau.
  if (!keys.length) for (const w of x.split(/[^a-z]+/)) {
    if (w.length < 7 || REAL.includes(w)) continue;
    const h = c.single.find((s) => near1(w, s.x));
    if (h) { keys.push(h.k); x = x.replace(w, ' '); break; }
  }
  const neg = c.neg.test(x), hi = lots || c.hi.test(x), very = c.very.test(x), lo = c.lo.test(x);
  const lvl = very && !lo ? (hi ? 3 : 2) : hi && !lo ? 2 : lo ? 0 : 1; // « très léger » reste léger
  const slight = SLIGHT.test(text); // « pas trop mal » : un peu, pas rien
  return { found: keys.filter((k) => !denied.has(k)).map((k) => ({ k, neg: k.startsWith('impact:') ? false : neg, slight, lvl })), nums, test: c.negat.test(x) ? 'neg' : c.pos.test(x) && !neg ? 'pos' : '' };
}

const FLOW_LV: Flow[] = ['light', 'medium', 'heavy', 'xheavy'];
function toPatch(parts: Part[], test: string): Patch {
  const p: any = {}, near: string[] = [];
  const add = (f: string, v: string) => { p[f] = p[f] || []; if (!p[f].includes(v)) p[f].push(v); };
  for (const part of parts) {
    Object.assign(p, part.nums);
    for (const { k, neg, slight, lvl } of part.found) {
      const i = k.indexOf(':'), f = i < 0 ? k : k.slice(0, i), v = i < 0 ? '' : k.slice(i + 1);
      if (k === 'nopain') p.pain ??= 0;
      else if (k === 'pain:strong') { if (!neg) p.pain = Math.max(p.pain || 0, lvl === 0 ? 2 : 3); }
      else if (f === 'area') near.push(v);
      else if (f === 'relief') p.painRelief = Number(v);
      else if (f === 'when') { p.pain ??= 2; add('painWhen', v); }
      else if (f === 'impact') p.painImpact = Math.max(p.painImpact || 0, Number(v));
      else if (f === 'pain') {
        if (neg) { p.pain = Math.max(p.pain || 0, slight ? 1 : 0); if (slight && v) add('painAreas', v); }
        else { p.pain = Math.max(p.pain || 0, lvl >= 2 ? 3 : lvl === 0 ? 1 : 2); if (v) add('painAreas', v); }
      } else if (f === 'lh' || f === 'ptest') { const r = part.test || test; if (r) p[f] = r; }
      else if (neg || f === 'slept') continue;
      else if (f === 'flow') p.flow = FLOW_LV[lvl];
      else if (f === 'spot') p.flow ??= 'spotting';
      else if (f === 'stress' && lvl === 0) p.stress = 1;
      else if (['sleep', 'energy', 'stress', 'libido'].includes(f)) p[f] = Number(v);
      else if (f === 'night') p.night = true;
      else if (['sex', 'pill', 'mucus', 'dis'].includes(f)) p[f] = v;
      else { add(f, v); if (f === 'sym' && lvl >= 2) add('symHi', v); }
    }
  }
  if (p.pain) for (const v of near) add('painAreas', v); // « douleur dans le bas du ventre et le dos » : l'endroit ne compte qu'avec une douleur
  if (p.painImpact && !p.pain && ownDay && (p.sym || []).includes('cramps')) p.pain = 2; // « pas pu travailler à cause des crampes » (0.145)
  if (!p.pain) { delete p.painRelief; delete p.painImpact; delete p.painAreas; delete p.painWhen; } // précisions sans douleur : invisibles ailleurs
  return p;
}

/** Comprend `text`. `own` : symptômes, humeurs et étiquettes créés par la personne. */
/** « Premier jour du cycle », dit seul (0.175) : c'est le début des règles, lu comme tel. Une question ou une phrase plus longue reste comme elle est. */
const DAY1: Record<string, [RegExp, string]> = {
  fr: [/^(?:(?:c est|aujourd hui|je suis au?|on est au?) )*(?:le |mon )?(?:premier|1er|1) jour (?:du|de mon|d un nouveau) (?:nouveau )?cycle(?: aujourd hui)?$/, 'premier jour de mes règles'],
  en: [/^(?:(?:it s|its|it is|today|today s|today is|i m on|is) )*(?:the |my )?(?:first|1st) day of (?:my|the|a new) (?:new )?cycle(?: today)?$/, 'first day of my period'],
  es: [/^(?:(?:hoy|es|estoy en) )*(?:el |mi )?(?:primer|1er?|1) dia (?:del|de mi) (?:nuevo )?ciclo(?: hoy)?$/, 'primer día de regla'],
  pt: [/^(?:(?:hoje|e|estou no) )*(?:o |meu )?(?:primeiro|1o?) dia (?:do|do meu) (?:novo )?ciclo(?: hoje)?$/, 'primeiro dia da menstruação'],
  de: [/^(?:(?:heute|ist|es ist) )*(?:der |mein )?(?:erster?|1) (?:zyklustag|tag (?:meines|des|vom) zyklus)(?: heute)?$/, 'erster tag meiner periode'],
  it: [/^(?:(?:oggi|e|sono al) )*(?:il |mio )?(?:primo|1o?) giorno (?:di|del|del mio) ciclo(?: oggi)?$/, 'primo giorno di mestruazioni'],
};
export const day1 = (s: string, l: string): string => { const d = DAY1[l]; return d && !s.includes('?') && d[0].test(fold(s).replace(/[^a-z0-9]+/g, ' ').trim()) ? d[1] : s; };
export function understand(text: string, lang: string, today: string, own: { sym?: string[]; mood?: string[]; tags?: string[]; flare?: boolean; trying?: boolean } = {}): Said {
  // « Ciclo dal 3 all'8 » : quelques jours, ce sont les règles ; plus long, c'est peut-être tout le cycle (0.179).
  if (lang === 'it' && onlyThis(text, /(?<![a-z])(?:avuto|avevo|dal|al|all|ciclo|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?![a-z])/, 'it')) text = text.replace(/(?<![a-zà-ù])ciclo (?=dal (\d{1,2})(?: [a-z]+)? al(?:l['’])? ?(\d{1,2})(?!\d))/i, (m, a, b) => ((Number(b) - Number(a) + 31) % 31 >= 1 && (Number(b) - Number(a) + 31) % 31 <= 9 ? 'mestruazioni ' : m));
  const c = get(lang);
  const clean = (s: string) => fold(s).replace(/[’'\-–—_()"«»“”:¿¡]/g, ' ').replace(/\s+/g, ' ').trim();
  const flat = clean(text.slice(0, 600));
  whole0 = flat; whole = flat.replace(/[^a-z0-9]+/g, ' ');
  const question = /[?¿]/.test(text) || c.qStart.test(flat) || /^(?:prepar|quoi (?:dire|demander|faire|prendre)|que (?:dire|demander)|what (?:to|should)|que preguntar|o que perguntar|was fragen|cosa chiedere|est ce qu|peut on|on peut|puis je|y a t il|faut il|dois je|ou (?:est|sont|trouver)|a quoi sert|can i|can you|is it|does|do i|should i|where is|se puede|es normal|donde|pode se|da para|e normal|onde|darf (?:ich|man)|kann (?:ich|man)|ist es|soll ich|muss ich|wo ist|si puo|dove)(?![a-z])/.test(flat);
  const custom = (['sym', 'mood', 'tags'] as const).flatMap((f) => (own[f] || []).filter((v) => clean(v).length >= 2)
    .map((v) => ({ k: `${f}:${v}`, r: new RegExp(`(?<![a-z0-9])${clean(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`) })));
  // Endométriose déclarée : « crise » tout court parle de douleur. Projet bébé : « on a fait l'amour » est un rapport à noter, pour « Mes essais ».
  if (!/(?<![a-z])(?:peur (?:d|de) (?:une |la |faire une )?crise|crises? (?:avec|finie|passee|terminee|de couple)|scared of a flare|miedo a (?:una |la )?crisis|medo de (?:uma )?crise|angst vor|paura di)/.test(flat) && (own.flare || /(?<![a-z])(?:douleurs?|pain|dolor|dor(?![a-z])|schmerz[a-z]*|dolore)/.test(flat))) custom.push({ k: 'pain:strong', r: /(?<![a-z])(?:grosse |petite )?(?:crises?|flares?|crisis|brotes?|schub|schube|crisi)(?! (?:d|de|du|des|of|di|da) )(?![a-z])/ });
  const covered = /(?<![a-z])(?:preserv|capote|proteg|condom|protect|condon|camisinha|kondom|verhut|geschutzt|protett)/.test(flat);
  if (own.trying) custom.push({ k: covered ? 'sex:protected' : 'sex:unprotected', r: /(?<![a-z])(?:fait l amour|rapports? sexuels?|couche ensemble|made love|had sex|hicimos el amor|hecho el amor|tuvimos relaciones|fizemos amor|tivemos relacao|sex gehabt|miteinander geschlafen|fatto l amore|avuto rapporti)(?! (?:proteg|avec preserv|avec capote|protected|with a condom|con condon|con preserv|com camisinha|mit kondom|protett))(?![a-z])/ });
  if (!/(?<![a-z])(?:soir|night|noche|noite|abend|nacht|sera|notte|a \d{1,2} ?h|h\d{2})(?![a-z])/.test(flat) && /(?<![a-z])(?:crises?|flares?|brotes?|crisis|schub|crisi|attack|forte|horrible|atroce|insupportable|severe|awful|terrible|fuerte|stark|schlimm)/.test(flat)) custom.push({ k: 'impact:3', r: /(?<![a-z])(?:au lit|in bed|en (?:la )?cama|na cama|im bett|a letto)(?![a-z])/ });
  const words = [...new Set(flat.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !c.stop.has(w)))];

  // « Moins de crampes qu'hier » : hier sert à comparer, la phrase parle d'aujourd'hui.
  const plain = flat.replace(/(?<![a-z])(?:qu hier|than yesterday|que ayer|(?:do )?que ontem|als gestern|di ieri)(?![a-z])/g, ' ');

  // 1. Les dates : chacune est remplacée par une balise, pour garder sa place dans la phrase.
  const marks: string[][] = [], spans = new Map<string[], string>();
  let x = plain;
  const mark = (m: RegExpExecArray, ds: (string | null)[]) => {
    const ok = ds.filter((d): d is string => !!d);
    if (ok.length) { marks.push(ok); const e = spans.get(ds as string[]); if (e) spans.set(ok, e); }
    x = x.slice(0, m.index) + (ok.length ? ` §${marks.length - 1}§ ` : ' ') + x.slice(m.index + m[0].length);
  };
  const span = (a: string | null, b: string | null) => {
    if (!a || !b) return [a || b];
    const n = diff(a, b);
    if (n > 14 && n <= 60 && a > today) { const r = [a, b]; spans.set(r, b); return r; } // des vacances de trois semaines
    return n < 0 || n > 14 ? [b] : Array.from({ length: n + 1 }, (_, i) => addDays(a, i));
  };
  const first1 = (rs: RegExp[], f: (m: RegExpExecArray) => (string | null)[]) => { for (const r of rs) { const m = r.exec(x); if (m) { mark(m, f(m)); return; } } };
  // La température d'abord (« 36.7 » n'est pas une date), puis l'avenir et les périodes trop floues (« la semaine dernière »).
  const temps: string[] = [];
  x = x.replace(/(?<![\d/.])3[5-8][.,]\d{1,2}(?![\d/.])/g, (v) => { temps.push(v.replace('.', ',')); return ` ¤${temps.length - 1}¤ `; });
  for (const r of c.future) { const m = r.exec(x); if (m) { mark(m, [addDays(today, 1)]); break; } }
  // « Mes règles sont revenues après 4 mois » : c'est aujourd'hui, et « 4 mois » n'est pas une date (0.131).
  if (/(?<![a-z])(?:revenue?s?|de retour|came back|are back|is back|ha vuelto|han vuelto|volvio|volvieron|voltou|voltaram|zuruck|wieder da|tornat[aoei])(?![a-z])/.test(x)) x = x.replace(/(?<![a-z])(?:apres|au bout de|after|despues de|depois de|nach|dopo) (?:presque |plus de |almost |casi |quase |fast |quasi )?(?:[1-9]|1[01]|un|une|deux|trois|quatre|cinq|six|two|three|four|five|six|dos|tres|cuatro|cinco|seis|dois|quatro|zwei|drei|vier|funf|sechs|due|tre|quattro|cinque|sei) (?:mois|months?|mese?s?|meses|monate?n?|mes[ei]|semaines?|weeks?|semanas?|wochen|settimane)(?: sans (?:regles|rien))?(?![a-z])/, ' ');
  let vague = false;
  for (const r of c.vague) if (r.test(x)) { vague = true; break; }
  // « hier et aujourd'hui » : deux dates pour la même idée.
  x = x.replace(/¤(\d+)¤/g, (_, i) => temps[Number(i)]);
  const g = (m: RegExpExecArray) => m.slice(1).filter((s): s is string => s !== undefined);
  first1(c.range, (m) => { const [a, b] = g(m); const to = readDate(c, b, today, question); return span(readDate(c, a, today, question, to || undefined), to); });
  first1(c.since, (m) => { const s = g(m)[0]; return span(/^\d+$/.test(s) || c.nums.includes(s) ? addDays(today, 1 - num(c, s)) : readDate(c, s, today, false), today); });
  first1(c.agoW, (m) => [addDays(today, -7 * num(c, g(m)[0]))]);
  first1(c.ago, (m) => [addDays(today, -num(c, g(m)[0]))]);
  for (let i = 0; i < 8; i++) { const m = c.D.exec(x); if (!m) break; mark(m, [readDate(c, m[0], today, question)]); }

  const pair = new RegExp(`§(\\d+)§ *(?:,|(?<![a-z])(?:${src(c.L.split)})(?![a-z])) *§(\\d+)§`);
  for (let m = pair.exec(x); m; m = pair.exec(x)) { marks.push([...new Set([...marks[Number(m[1])], ...marks[Number(m[2])]])].sort()); x = x.slice(0, m.index) + ` §${marks.length - 1}§ ` + x.slice(m.index + m[0].length); }

  // 2. Les idées : la phrase est découpée, chaque morceau garde sa date, sinon celle d'avant, sinon la première d'après.
  const chunks = x.replace(c.split, '\u0001').split('\u0001').map((s) => s.trim()).filter(Boolean);
  // Un morceau qui ne dit que l'intensité (« règles depuis samedi, très abondantes ») complète le précédent.
  const bare = (s: string) => { const p = readPart(c, s, custom, question); return !/(?<![a-z])(?:suis|sens|am|feel|estoy|siento|estou|sinto|bin|fuhle|sono|sento)(?![a-z])/.test(s) && !p.found.length && !Object.keys(p.nums).length && !/§/.test(s) && (c.hi.test(` ${s} `) || c.very.test(` ${s} `) || c.lo.test(` ${s} `)); };
  for (let i = chunks.length - 1; i > 0; i--) if (bare(chunks[i])) chunks.splice(i - 1, 2, chunks[i - 1] + ' ' + chunks[i]);
  // « Mon fils a de la fièvre et mal à la tête » : la suite parle encore de l'autre personne, jusqu'à « je ».
  let other = false;
  for (let i = 0; i < chunks.length; i++) { if (c.family.test(` ${chunks[i]} `)) other = !/(?<![a-z])(?:m (?:a|as|ont|avait) (?!dit|raconte|explique|appris|ecrit|demande|annonce|parle|montre)|avec (?:mon|ma|mes)|chez|(?:made|brought|gave|cooked) me|with my|at my|me (?:hizo|trajo|preparo|ha hecho|ha traido)|con (?:mi|mis) |en casa de|me (?:fez|trouxe|preparou)|com (?:meu|minha|meus|minhas)|na casa d|hat mir (?!gesagt|erzahlt|geschrieben)|mit mein|bei mein|mi ha (?!detto|raccontato|scritto)|con (?:mio|mia|i miei)|da (?:mio|mia))/.test(chunks[i] + ' '); else if (other) { if (ME.test(chunks[i])) other = false; else chunks[i] = chunks[i].replace(/[^§\d ]+/g, ' '); } }
  dated = marks.length > 0; // une date lue dans la phrase
  ownDay = !WISH.test(flat) && !NOTMYDAY.test(flat) && !(THIRD[lang]?.test(flat) && !ME.test(flat));
  const BAD = /^(?:(?:beaucoup|tellement) )?trop mal$/;
  const parts = chunks.map((s) => ({ dates: [...s.matchAll(/§(\d+)§/g)].flatMap((m) => marks[Number(m[1])]), ...readPart(c, s.replace(/§\d+§/g, ' '), custom, question) }));
  // « Trop mal, restée au lit » : la journée perdue dit que c'est une douleur.
  if (parts.some((p) => p.found.some((f) => f.k.startsWith('impact:') && !f.neg))) chunks.forEach((s, i) => { if (BAD.test(s.replace(/§\d+§/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim())) parts[i].found.push({ k: 'pain:strong', neg: false, lvl: 1 }); });
  // « J'ai saigné mais ce ne sont pas mes règles » : des traces, si le saignement était léger. « J'aimerais ne plus avoir mes règles », « je déteste mes règles » : rien à noter. Morceau par morceau : « hier non, elles ont commencé ce matin » garde ce matin.
  chunks.forEach((s, i) => {
    const f = parts[i].found; if (UNWANTED.test(s)) { parts[i].found = f.filter((x) => x.k !== 'flow'); return; }
    if (!DENIED.test(s)) return;
    const before = parts[i - 1]?.found.some((x) => x.k === 'flow' && !x.neg) ? parts[i - 1] : null;
    for (const p of [parts[i], before]) for (const x of p?.found || []) if (x.k === 'flow' && x.lvl < 2 && !(p === parts[i] && x.neg)) { x.k = 'spot'; x.neg = false; }
  });
  const first = parts.find((p) => p.dates.some((d) => d <= today))?.dates || [today];
  const test = parts.map((p) => p.test).find(Boolean) || '';
  const by: Record<string, Part[]> = {};
  let last: string[] = first, future = false;
  for (const p of parts) {
    if (p.dates.length && p.dates.every((d) => d > today)) { future = true; continue; }
    if (p.dates.length) last = p.dates;
    for (const d of last) if (d > today) future = true; else (by[d] ||= []).push(p);
  }
  let days = question || vague ? [] : Object.entries(by).map(([date, ps]) => ({ date, patch: toPatch(ps, test) })).filter((d) => Object.keys(d.patch).length).sort((a, b) => (a.date < b.date ? -1 : 1));

  let hit: Said['hit']; if (!question && !vague && ownDay) for (const [date, ps] of Object.entries(by)) { const v = Math.max(0, ...ps.flatMap((p) => p.found).filter((f) => !f.neg && f.k.startsWith('impact:')).map((f) => Number(f.k.slice(7)))); if (v && !days.find((d) => d.date === date)?.patch.pain) (hit ||= []).push({ date, v }); }
  // 3. La question, s'il y en a une (ou quelques mots seulement : « prochaines règles », « crampes »).
  let ask: Ask | null = null;
  if (question || words.length <= 3) {
    const all = parts.flatMap((p) => p.found);
    const flow = all.some((f) => f.k === 'flow');
    const items = all.filter((f) => !f.neg && /^(sym|mood|sex|meds|act|pain)(:|$)/.test(f.k));
    const item = question || (words.length <= 2 && all.length === 1 && !marks.length) ? items[0] : undefined;
    // « du 19 au 26 décembre » : toute la période, pas seulement son premier jour (0.118).
    const mk = marks.find((x) => x.some((d) => d > today)), when = mk?.find((d) => d >= today), till = spans.get(mk!) || (mk && mk.length > 1 && diff(mk[0], mk[mk.length - 1]) === mk.length - 1 ? mk[mk.length - 1] : undefined);
    // « Combien de jours de douleur forte » : la force demandée compte.
    const strong = !!item && item.k.startsWith('pain') && (item.lvl >= 2 || item.k === 'pain:strong');
    if (item) { const [f, ...v] = item.k.split(':'); ask = { k: 'item', field: f as any, v: strong ? 'strong' : v.join(':') }; }
    else if (flow && when) ask = { k: 'on', date: when, ...(till && till > when ? { to: till } : {}) };
    else if (c.fertile.test(flat)) ask = { k: 'fertile' };
    else if (c.late.test(flat)) ask = { k: 'late' };
    else if (flow && c.last.test(flat)) ask = { k: 'last' };
    else if (c.where.test(flat)) ask = { k: 'day' };
    else if (c.cycle.test(flat) && c.length.test(flat)) ask = { k: 'length' };
    // « Je saigne encore, c'est normal ? » parle d'un saignement en cours, pas des prochaines règles.
    else if (flow && (c.next.test(flat) || (question && (WHENQ.test(flat) || words.length <= 1))) && (PERIODW.test(flat) || !BLEEDW.test(flat))) ask = { k: 'next' };
    // « ¿Cuándo me baja? » : la question des prochaines règles, sans le mot règles (0.147). Avec une suite (« cuando me viene la regla me duele »), la phrase garde son sens.
    if (!ask && lang === 'es' && /^(?:y )?cuando me (?:baja|bajara|viene|vendra|toca|tiene que bajar|va a bajar|deberia bajar)(?: la regla)?$/.test(whole.trim())) ask = { k: 'next' };
    // « Dernières règles », « prochaines règles » : une question, pas une saisie. « Test d'ovulation positif » : une saisie.
    if (ask && (ask.k === 'last' || ask.k === 'next')) days = [];
    else if (ask && ask.k !== 'item' && days.length) ask = null;
  }
  if (nextAsk(whole, lang)) { ask = { k: 'next' }; days = []; } // « quando mi viene il ciclo? », la phrase entière (0.148)
  return { ...(hit ? { hit } : {}), days, ask, question, future, vague: vague && !question, words };
}

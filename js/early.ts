// « Dis-le » (0.155) : avant 37 semaines, des douleurs « comme des règles » ou un mal de dos inhabituel ; tout vomir, ne plus uriner ; la jambe gonflée après une naissance.
// Repères : NHS, « Premature labour and birth », « Vomiting and morning sickness », « DVT (deep vein thrombosis) ».
import { S } from './app.ts';
import { getLang } from './i18n.ts';
import { plainQ, someone } from './answers.ts';
import { lostIn } from './nurse.ts';

interface Early { pain: string; like: string; back: string; odd: string; no: string; flow: string; wk: string }
const EARLY: Record<string, Early> = {
  fr: { pain: 'mal|douleurs?|douloureu\\w*|crampes?|tiraill\\w*|tire(?:nt)?|lance\\w*|contractions?|sensations?|pesanteur|lourdeurs?',
    like: 'comme (?:(?:si|quand|pour|pendant|avant|avec|celles?|dans|mon|le|ventre|bas|du|de|des|mes|les|j|ai|avais|allais|avoir|debut|douleurs?|crampes?|petites?) )*regles|(?:type|genre) (?:de )?regles|(?:mal|douleurs?|crampes?|tiraillements?) (?:de|des|du type) regles|(?:douleurs?|crampes?) menstruelles?',
    back: 'dos|lombaires?|reins', odd: 'inhabituel\\w*|(?:pas|plus) (?:comme )?(?:d |l |a mon |mes )*habitudes?|pas habituel\\w*|jamais eu|que d habitude|anormal\\w*|bizarres?|par vagues?|(?:va|vient|vont) et (?:vient|viennent|va)|toutes les (?:\\w+ ){0,2}min\\w*',
    no: 'pas|plus|aucune?|sans|ni', flow: 'regles|saign\\w*|sang|pertes?|coul\\w*|flux|taches?', wk: 'semaines?|sem|sa' },
  en: { pain: 'pains?|painful|cramp\\w*|ach\\w*|\\w+ache|hurt\\w*|tighten\\w*|twinges?|sore|feels?|feeling|sensations?|pressure',
    like: '(?:like|similar to|as if) (?:(?:i|m|am|was|were|having|getting|on|about|to|get|have|my|a|the|bad|mild|light|dull|usual|normal|strong) )*(?:periods?|menstrual)|period (?:type |like |style )?(?:pains?|cramp\\w*|ache\\w*)|menstrual (?:type |like )?(?:pains?|cramp\\w*)',
    back: 'backache|back ?pain|(?:my|lower|low|the) back|back (?:is|ache\\w*|hurt\\w*)', odd: 'unusual|(?:not|isn t|never|doesn t|don t) (?:(?:feel|like|my|the|it|s|as|a) )*(?:usual|normal)|never had|than usual|different|strange|weird|in waves|comes and goes|every (?:\\w+ ){0,2}min\\w*',
    no: 'no|not|without|don t have|never|isn t|haven t', flow: 'periods?|bleed\\w*|blood\\w*|bled|spotting|discharge|flow|stains?', wk: 'weeks?|wks?' },
  es: { pain: 'dolor\\w*|duele\\w*|colicos?|calambres?|molest\\w*|tiron\\w*|pinchaz\\w*|punzad\\w*|siento|contraccion\\w*|presion',
    like: 'como (?:(?:si|me|fuera|a|bajar|bajarme|venir|venirme|bajara|viniera|cuando|baja|viene|tengo|tuviera|de|la|el|los|las|mi|un|una|dolor|dolores|colicos) )*(?:regla|menstruacion|periodo|menstrual\\w*)|(?:dolor\\w*|colicos?|calambres?|molestias?) (?:(?:de|tipo|la|del) )*(?:regla|menstruacion|periodo|menstrual\\w*)',
    back: 'espalda|lumbar\\w*|rinones|cintura', odd: 'inusual\\w*|no (?:(?:es|me|duele) )*(?:como )?(?:(?:lo|el|la|de) )*(?:siempre|normal|habitual|costumbre)|nunca (?:\\w+ )?(?:tenido|tuve)|que de costumbre|rar[oa]|extran[oa]|diferente|distint[oa]|va y viene|en oleadas|cada (?:\\w+ ){0,2}min\\w*',
    no: 'no tengo|sin|ningun|ni', flow: 'regla|menstruacion|periodo|sangr\\w*|flujo|manch\\w*', wk: 'semanas?|sem' },
  pt: { pain: 'dor|dores|doi|doendo|dolorid[ao]|colicas?|pontadas?|fisgadas?|incomodos?|sinto|repux\\w*|contrac\\w*|pressao',
    like: 'como (?:(?:se|fosse|estivesse|quando|vou|vai|vem|descer|a|as|o|de|da|na|minha|uma|colicas?|dor|dores) )*menstru\\w*|parece (?:que (?:vou|vai) )?(?:(?:descer|a|de|colica|dor|minha) )*menstru\\w*|(?:dor|dores|colicas?|incomodo) (?:(?:de|tipo|da) )*menstru\\w*',
    back: 'costas|lombar\\w*|rins|coluna', odd: 'incomum|fora do (?:normal|comum|habitual)|nao (?:(?:e|esta|doi) )*(?:como )?(?:(?:o|a|de|do) )*(?:sempre|normal|habitual|costume)|nunca (?:tive|senti)|que o normal|estranh[ao]|diferente|vai e vem|em ondas|cada (?:\\w+ ){0,2}min\\w*',
    no: 'nao tenho|nao estou com|sem|nenhuma?|nem', flow: 'menstruacao|menstruada|sangr\\w*|corrimento|fluxo|manch\\w*|escape', wk: 'semanas?|sem' },
  de: { pain: '\\w*schmerz\\w*|weh|\\w*zieh\\w*|\\w*krampf\\w*|druck|gefuhl|fuhlt|wehen',
    like: 'wie (?:(?:bei|beim|wahrend|vor|meine|meiner|meinen|der|die|eine|einer|den|zu|leichte|starke|ob|ich) )*(?:periode|regel|tage|tagen|mens|menstruation|regelschmerz\\w*|periodenschmerz\\w*|menstruationsschmerz\\w*)|(?:regel|perioden|menstruations?|mens)(?:schmerz\\w*|krampf\\w*|ziehen|artig\\w*|ahnlich\\w*)',
    back: 'rucken\\w*|kreuz\\w*', odd: 'ungewohn\\w*|nicht (?:wie )?(?:sonst|ublich|normal|gewohnt|immer)|als sonst|anders|noch nie|komisch\\w*|seltsam\\w*|in wellen|wellenartig\\w*|kommt und geht|kommen und gehen|alle (?:\\w+ ){1,2}min\\w*',
    no: 'keine?|ohne|nicht', flow: 'periode|regel|tage|mens|menstruation|blut\\w*|schmierblut\\w*|ausfluss', wk: 'wochen?|ssw' },
  it: { pain: 'dolor\\w*|mal|male|crampi|fitte|tira\\w*|sento|contrazion\\w*|fastidi\\w*|pressione',
    like: 'come (?:(?:se|quando|mi|stesse|stessero|sta|stanno|per|arriva|arrivano|arrivare|venire|ho|avessi|avere|da|di|del|delle|dei|le|il|i|quelli|dolori|crampi) )*(?:ciclo|mestrua\\w*)|(?:dolor\\w+|crampi|fitte) (?:(?:da|del|di|tipo|simili|al|alle) )*(?:ciclo|mestrua\\w*)',
    back: 'schiena|lombar\\w*|reni', odd: 'insolit\\w*|non (?:e )?(?:(?:il|come|al|di) )*(?:solito|normale|sempre)|mai avuto|del solito|stran[oa]|divers[oa]|a ondate|va e viene|ogni (?:\\w+ ){1,2}min\\w*',
    no: 'non ho|senza|nessun|ne', flow: 'ciclo|mestrua\\w*|sangu\\w*|perdit\\w*|flusso|macchi\\w*', wk: 'settiman[ae]|sett' },
};
const w = (r: string, g = '') => new RegExp(`(?<![a-z0-9])(?:${r})(?![a-z0-9])`, g);
/** « Pas de saignement », « je ne saigne pas » : retirés avant de chercher un saignement. « Pas de saignement abondant », « je ne saigne plus » restent. */
const DRY: Record<string, string> = {
  fr: '(?:pas|aucune?|sans|ni) (?:avoir )?(?:de |d |du |mes |la moindre |le moindre )?(?:saignements?|sang|pertes?(?: de sang)?|regles)|(?:je )?(?:ne )?saigne pas|pas saigne',
  en: '(?:no|not|without|zero|don t have|haven t|didn t|don t|isn t|never) (?:any |been |had |having |a )?(?:bleeding|bleed|bled|blood|spotting|discharge|period)(?: (?:or|nor) (?:bleeding|blood|spotting|discharge))*',
  es: '(?:no|sin|ningun|nada de|ni) (?:tengo |hay |he |estoy |me |ha habido )?(?:perdidas? de )?(?:sangrad\\w*|sangr[oe]|sangrando|sangre|manchado|mancho|flujo)',
  pt: '(?:nao|sem|nenhum|nada de|nem) (?:tenho |ha |estou |tive |esta )?(?:perdas? de )?(?:sangramentos?|sangr[oa]|sangrei|sangrando|sangue|corrimento|escape)',
  de: '(?:keine?|ohne|nicht) (?:blut|blutung(?:en)?|schmierblutung(?:en)?|ausfluss)|(?:ich )?blute nicht',
  it: '(?:non|senza|nessuna?|niente|ne) (?:ho |c e |sto |ci sono |alcuna? )?(?:sangu\\w*|sanguin\\w*|perdit[ae](?: di sangue)?)',
};
const LOTW = '(?! (?:beaucoup|trop|enorm\\w*|abondant\\w*|fort\\w*|important\\w*|tellement|plus|que|depuis|aujourd|much|a lot|heav\\w*|that|too|since|today|anymore|mucho|abundante|tanto|desde|hoy|mas|muito|intenso|hoje|mais|viel|stark\\w*|so|seit|heute|mehr|molto|tanto|da|oggi|piu)(?![a-z]))';
export const dry = (f: string): string => f.replace(w(`(?:${DRY[getLang()] || DRY.fr})(?![a-z0-9])${LOTW}`, 'g'), ' ');
/** « Rien d'inhabituel » : le contraire d'un signe. */
const NOODD = w('(?:rien d|pas|nothing|not|nada|nada de|no es|nao e|nichts|nicht|niente di|non e) ?(?:inhabituel\\w*|anormal\\w*|bizarres?|unusual|strange|weird|different|inusual|rar[oa]|extran[oa]|distint[oa]|incomum|estranh[oa]|diferente|fora do (?:normal|comum|habitual)|ungewohn\\w*|komisch\\w*|seltsam\\w*|anderes|insolit\\w*|stran[oa]|divers[oa])', 'g');
/** La phrase parle d'une autre personne, et rien n'y dit « je ». */
const ME: Record<string, string> = { fr: 'j|je|me|m|moi|mon (?:dos|ventre|mal)|ma douleur|mes (?:douleurs|reins)', en: 'i|me|my (?:\\w+ )?(?:back|backache|belly|tummy|stomach|pains?|cramps)', es: 'yo|me|tengo|siento|estoy|he|mi (?:espalda|vientre|barriga|dolor)', pt: 'eu|me|tenho|estou|to|sinto|minhas costas|minha (?:barriga|lombar|dor)', de: 'ich|mir|mich|mein\\w* (?:rucken\\w*|bauch|unterleib|schmerz\\w*)', it: 'io|ho|sento|sono|mi|la mia schiena|la mia pancia|il mio (?:mal|dolore)' };
const KINW = w('(?:mon|ma|mes|my|our|mi|mis|meu|minha|mein|meine|mio|mia) (?:petite? |little |kleine[rs]? )?(?:fils|filles?|bebe|enfants?|chien|chienne|chat|chatte|son|daughter|baby|kids?|child|dog|cat|hij[oa]s?|perr[oa]|gat[oa]|filh[oa]s?|cachorr[oa]|sohn|tochter|kind|baby|hund|katze|figli[oa]|bimb[oa]|cane|gatto)');
export const away = (q: string): boolean => (other(q) || KINW.test(plainQ(q))) && !w(ME[getLang()] || ME.fr).test(plainQ(q));
const PREGW = w('enceinte|grossesse|pregnan\\w*|embaraz\\w*|gravid\\w*|schwanger\\w*|incint\\w*');
/** Une perte dite maintenant : ni une peur, ni une question, ni une perte d'avant. Dans le doute, non : la carte de la grossesse reste. */
const MAYBE = w('peur|crain\\w*|risques?|si|est ce|peut etre|deja|encore|nouveau|enceinte|(?:an|annee) derniere?|ans|mois|years?|months?|already|before|again|afraid|scared|fear|risk|if|maybe|could|pregnant|miedo|temo|riesgo|quiza\\w*|ya|otra vez|embarazada|anos?|meses|medo|risco|talvez|ja|de novo|gravida|angst|risiko|ob|vielleicht|schon|wieder|schwanger|jahr\\w*|monat\\w*|paura|rischio|forse|gia|di nuovo|incinta|ann[oi]|mes[ei]');
const MISC = w('fausses? couches?|miscarr\\w*|abort\\w*|fehlgeburt\\w*|deuil|duelo|luto|lutto|grie\\w*|trauer\\w*'), NOW = w('hier|aujourd hui|ce matin|cette nuit|yesterday|today|this morning|last night|ayer|hoy|anoche|ontem|hoje|gestern|heute|ieri|oggi');
export const lostSaid = (q: string): boolean => { const f = plainQ(q); return lostIn(q) && !/[?¿]/.test(q) && !MAYBE.test(f) && (!MISC.test(f) || NOW.test(f)); };
/** Avant 37 semaines : `cramp`, une douleur comme des règles, sans règles ni saignement dits à côté ; `back`, un mal de dos qui n'est pas celui d'habitude. À n'appeler que pour une grossesse. */
export function earlySaid(q: string): 'cramp' | 'back' | '' {
  const x = EARLY[getLang()] || EARLY.fr, f = plainQ(q).replace(NOODD, ' ').trim(), said = new RegExp(`(?<![a-z0-9])(\\d{1,2})(?:e|eme|th|\\.)? ?(?:${x.wk})(?![a-z])`).exec(f), wk = said ? Number(said[1]) : S.state.profile.mode === 'pregnancy' ? S.a?.pregnancyWeek || 0 : 0;
  if (wk >= 37 || w(`(?:${x.no}) (?:(?:de|d|du|any|la|el|a|mas|mais|mehr|more) )?(?:${x.pain})`).test(f)) return '';
  if (away(q) && !said && !PREGW.test(f)) return '';
  const rest = f.replace(w(x.like, 'g'), ' ');
  if (rest !== f && !w(`(?:${x.no}) (?:${x.like})`).test(f) && w(x.pain).test(f) && !w(x.flow).test(dry(rest))) return 'cramp';
  return w(x.back).test(f) && w(x.pain).test(f) && w(x.odd).test(f) ? 'back' : '';
}

/** Tout vomir, sans « le temps » ni « à l'heure » après. */
const ALLUP = w('vomi\\w* (?:absolument )?tout(?= (?:depuis|ce|et|mais|quand|meme|cela|ca)(?![a-z])| *$)|(?:throw\\w*|threw|vomit\\w*|bring\\w*) (?:up )?everything(?: up)?|vomit\\w* todo|vomit\\w* tudo|(?:erbrech\\w*|kotz\\w*) alles|alles (?:wieder )?(?:erbroch\\w*|ausgekotzt)|vomit\\w* tutto');
const DARK = w('(?:urines?|pipi)(?: \\w+){0,4} (?:foncee?s?|marron)|dark(?: \\w+)? (?:urine|pee)|(?:urine|pee)(?: \\w+){0,3} dark|(?:orina|pis)(?: \\w+){0,3} oscur[ao]|(?:urina|xixi)(?: \\w+){0,3} escur[ao]|urin(?: \\w+){0,3} dunkel\\w*|dunkle\\w* urin|(?:urina|pipi)(?: \\w+){0,3} scur[ao]');
const MID = '(?: (?!(?:mal|sang|douleurs?|brul\\w*|pain|blood|burn\\w*|dolor|sangre|duele|dor|sangue|schmerz\\w*|blut|male|dolore|bruciore)(?![a-z]))\\w+){0,3} ';
const NOPEE: Record<string, string> = {
  fr: `(?:pas|plus|rien|sans)${MID}(?:urine|uriner|pipi|pisse|pisser)(?! de sang)`, en: `(?:not|without|haven t|hasn t|can t|cannot|couldn t|no)${MID}(?:pee|peed|peeing|wee|weed|urinate|urinated|urine)(?! (?:any )?blood)`,
  es: `(?:no|sin)${MID}(?:orin[aeo]\\w*|pis|pipi)(?! sangre)`, pt: `(?:nao|sem)${MID}(?:urin[aeo]\\w*|xixi)(?! sangue)`, de: `(?:nicht|kein|keinen|nichts)${MID.replace('0,3', '0,2')}(?:pinkeln|gepinkelt|pipi|urin|uriniert|wasser gelassen)|nicht (?:auf (?:der |die )?toilette|pinkeln|gepinkelt)`, it: `(?:non|senza)${MID}(?:urin[aio]\\w*|pipi)(?! sangue)`,
};
/** Quelqu'un d'autre ? « Hace 9 horas », « ça fait 9 heures » ne parlent de personne. */
export const other = (q: string): boolean => someone(q.replace(/(?<!\p{L})(?:(?:hace|faz) (?=(?:ma?[aá]?i?s de )?(?:\d|un|una|dos|tres|cuatro|cinco)(?!\p{L}))|[cç]a fait (?=(?:plus de )?(?:\d|une?|deux|trois|quatre|cinq)(?!\p{L}))|(?<=(?:ore|giorn[oi]) )fa(?!\p{L})|fait (?=pipi))/giu, ' '), getLang());
/** Aucune urine depuis 8 heures ou plus (« depuis 9 heures », « depuis hier »). */
export function noPee(q: string): boolean {
  const f = plainQ(q).trim(), l = NOPEE[getLang()] ? getLang() : 'fr'; if (!w(NOPEE[l]).test(f)) return false;
  const h = /(?<![a-z0-9])(?:depuis|fait|for|in|over|hace|llevo|en|ha|em|faz|seit|da|plus de|mas de|mais de|piu di|uber|more than|mehr als) (\d{1,2}) ?(?:h|heures?|hours?|hrs?|horas?|stunden|ore)(?![a-z])/.exec(f);
  return h ? Number(h[1]) >= 8 : /(?<![a-z])(?:depuis hier|since (?:yesterday|last night)|desde (?:ayer|anoche|ontem)|seit gestern|da ieri)(?![a-z])/.test(f);
}
/** Vomir sans rien garder, sans uriner, ou avec une urine très foncée. */
export const badVomit = (q: string, f: string): boolean => ALLUP.test(f) || DARK.test(f) || noPee(q);

/** La carte de la jambe, avec celle d'après l'accouchement (toujours la dernière de `out`) : au-dessus, sauf si la phrase dit aussi un autre signe. */
export const legIn = (out: string, leg: string, other: boolean): string => { const i = out.lastIndexOf('<section'); return other || i < 0 || !out.slice(i).includes('data-page="afterbirth"') ? out + leg : out.slice(0, i) + leg + out.slice(i); };
/** S'évanouir : passe avant la jambe. */
export const FAINTW = /(?<![a-z])(?:evanou|dans les pommes|perdu connaissance|pass(?:ed|ing)? out|black(?:ed|ing)? out|collaps|desma[yi]|ohnm|bewusstlos|umgekippt|sven)/;
/** Ce qui gonfle : la jambe, déjà dite. Le reste est un autre signe. */
export const noSwell = (f: string): string => f.replace(/(?<![a-z])(?:gonfl|enfl|swoll|hinch|inch|geschwoll|gonfi)[a-z]*/g, ' ');

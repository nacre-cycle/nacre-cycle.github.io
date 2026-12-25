// « Dis-le » entend les appels à l'aide dits autrement que dans nos listes (0.105).
// Un calcul tout simple, sur le téléphone, sans réseau : chaque mot et chaque morceau de mot pèse un peu pour « violence », « détresse », « urgence » ou « rien de grave ».
// Les poids ont été réglés à l'avance sur des phrases inventées pour ça, dans les 6 langues (aucune phrase de personne réelle). Ils ne changent jamais avec ce que tu écris.
// Ce calcul n'enlève jamais une alerte trouvée par les règles sûres (care.ts, signs.ts) : il en ajoute, et il écarte les confusions des règles larges (consent.ts).
export const BITS = 16, SIZE = 1 << BITS;
/** rien, violence, détresse, urgence. */
export type Ear = { v: number; d: number; u: number };
/** Un âge de 38 à 41 ans se lit comme les autres âges d'adulte, pas comme une fièvre (0.148). « 39 ans et 39 de fièvre » garde le second 39. */
const YEARS = '(?:xage|ans|anos|years?|yrs?|yo|y[^a-z0-9]?o|jahr[a-z]*|anni)(?![a-z])', AGED = new RegExp(`(?<!\\d|\\d[.,° ])(?:3[89]|4[01])(?=[^a-z0-9]{0,2}${YEARS})`, 'g');
/** « i'm 41 », « ich bin 41 » : le mot « ans » n'est pas dit. Un repère (xage) le remplace, seulement si rien dans la phrase ne parle de fièvre, de semaines ou de se sentir malade, et sur la phrase d'origine (« 39° », « 39.5 » restent une fièvre). */
const IAM = /(?<![a-z])(i ?['’´`]? ?m|i am|just turned|turning|ich bin|ich werde) (3[89]|4[01])(?![\d°º%+]|[.,]\d| ?(?:°|º|\d|w(?:ee)?ks?(?![a-z])|w(?![a-z])|days?|c(?![a-z])|f(?![a-z])|deg|grad|celsius|since|still(?![a-z])|again|seit|immer noch|ssw|woche|tage?n?(?![a-z])|\.? ?(?:woche|ssw)|plus|point|komma|and a half|einhalb|years?|yrs?|yo|y\.?o|jahr))/i;
const HOT = new RegExp('(?<![a-z])(?:' + [
  'fever\\w*|temp(?:erature)?(?![a-z])|hot(?![a-z]| flush| flash)|heat(?![a-z])|burn(?:ing|t)?(?![a-z])|boil\\w*|chill(?:s|y)?(?![a-z])|shiver\\w*|shak(?:e|y|ing|es)(?![a-z])|trembl\\w*|freez\\w*|cold(?![a-z])|sweat\\w*|clammy|thermom\\w*|degrees?|celsius|flu(?![a-z])|ill(?![a-z])|unwell|poorly|sick(?![a-z])|infect\\w*|mastitis|sepsis|septic|weeks?(?![a-z])|chatter\\w*|rigou?rs?(?![a-z])|deliri\\w*|hallucinat\\w*|confused|ach(?:y|es?|ing)(?![a-z])|dreadful|awful|like death|on fire|vomit\\w*|throw(?:ing)? up|labou?r(?![a-z])|contractions?|waters? (?:\\w+ )?(?:broke|broken|gone)',
  'fievre\\w*|fievreu\\w*|febrile|temperature|thermometre|frisson\\w*|grelott\\w*|claqu\\w* des dents|trembl\\w*|gele\\w*|brulante?|delir\\w*|hallucin\\w*|confuse?(?![a-z])|infect\\w*|grippe|malade|vomi\\w*|sueurs? froides?|en travail|travail (?:a |qui |vient de )?(?:commenc|debut|demarr)\\w*|contractions?|perdu les eaux|poche des eaux',
  'fiebre|febril|calentura|temperatura|termometro|escalofri\\w*|tirit\\w*|castane\\w*|t(?:i)?embl\\w*|helad[ao]|ardiendo|delir\\w*|desvari\\w*|alucin\\w*|confus[ao]|infecc\\w*|gripe|enferm[ao]|vomit\\w*|sudor\\w* frio\\w*|de parto|parto (?:ha |se )?(?:empez|comenz)\\w*|(?:empez|comenz)\\w* el parto|contraccion\\w*|(?:rot\\w*|romp\\w*) (?:aguas|la fuente|la bolsa)',
  'febre|calafri\\w*|trem(?:o|e|endo|or|ores|ura|edeira)(?![a-z])|batendo (?:os |o )?(?:dentes|queixo)|gelad[ao]|gripad[ao]|doente|suor\\w* fri\\w*|trabalho de parto|parto comecou|comecou o parto|contrac(?:ao|oes)(?![a-z])|bolsa (?:\\w+ )?(?:rompeu|estourou)',
  'fieber\\w*|temperatur|(?:heiss|(?:eis)?kalt)(?:e[mnrs]?)?(?![a-z])|gluh\\w*|frier\\w*|\\w*frost|zitter\\w*|schwitz\\w*|schuttel\\w*|(?:zahne)?klapper\\w*|grad(?![a-z])|krank(?![a-z])|infekt\\w*|entzund\\w*|wochen?(?![a-z])|ssw|wirr|verwirrt|halluzin\\w*|fantasier\\w*|gliederschmerz\\w*|elend|erbrech\\w*|ubergeb\\w*|wehen(?![a-z])|fruchtblase|geburt (?:geht|hat|beginnt)',
  'febbre|febbricitante|brivid\\w*|trem(?:o|a|ando|ore|ori)(?![a-z])|batt\\w* i denti|congelat[ao]|allucin\\w*|infezion\\w*|influenza(?![a-z])|malat[ao]|sudor\\w* fredd\\w*|travaglio|contrazion\\w*|rott\\w* le acque',
  // du sang ou un malaise, dans les 6 langues
  'sang(?![a-z])|saign\\w*|caillots?|hemorr\\w*|bleed\\w*|bled(?![a-z])|blood\\w*|clots?(?![a-z])|soak\\w*|sangr\\w*|sangue|coagul\\w*|chorr\\w*|jorr\\w*|emorrag\\w*|sanguin\\w*|blut(?!druck|hochdruck|test|abnahme)\\w*|verblut\\w*|klumpen|evanou\\w*|ecroul\\w*|malaise|faint\\w*|collaps\\w*|pass(?:ed|ing)? out|desplom\\w*|desmay\\w*|desmai\\w*|ohnmacht\\w*|umgekippt|sven(?:ut[ao]|go)',
].join('|') + ')');
export const ages = (q: string): string => (IAM.test(q) && !HOT.test(bare(q)) ? q.replace(IAM, (_, a, n) => `${a} ${n} xage`) : q);
const bare = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe'), young = (f: string) => (HOT.test(f) ? f : f.replace(AGED, '30')); // « j'ai 39 ans et je grelotte » : lu comme avant
const words = (f: string) => f.replace(/ xage(?![a-z])/g, '').replace(/\d+/g, (n) => (n.length > 2 ? ' x999 ' : +n >= 38 && +n <= 41 ? ' x39 ' : +n >= 18 ? ' x40 ' : +n >= 10 ? ' x14 ' : ' x5 ')).replace(/[^a-z0-9]+/g, ' ').trim();
export const flat = (s: string) => words(young(bare(s)));
const h32 = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ (h >>> 15)) >>> (32 - BITS); };
/** Mots, paires de mots (voisins ou à un mot d'écart), morceaux de 3 à 5 lettres : les fautes et les abréviations gardent des morceaux communs. */
export function feats(q: string, old = false): [number, number][] {
  const ws = (old ? words(bare(q)) : flat(q)).split(' ').filter(Boolean).slice(0, 60), out = new Map<number, number>();
  const add = (k: string, v: number) => { const i = h32(k); if ((out.get(i) || 0) < v) out.set(i, v); };
  ws.forEach((x, i) => {
    add('w' + x, 1);
    if (ws[i + 1]) add('b' + x + ' ' + ws[i + 1], 1);
    if (ws[i + 2]) add('s' + x + ' ' + ws[i + 2], 0.7);
    const c = `_${x}_`;
    for (let n = 3; n <= 5; n++) for (let j = 0; j + n <= c.length; j++) add('c' + c.slice(j, j + n), 0.4);
  });
  const v = [...out], len = Math.sqrt(v.reduce((p, [, y]) => p + y * y, 0)) || 1;
  return v.map(([i, y]) => [i, y / len]);
}
let W: Int8Array | null = null, K = [1, 1, 1], B = [0, 0, 0];
/** Poids : 3 × 65 536 petits nombres, rangés en texte. */
export function setWeights(b64: string, k: number[], b: number[]) {
  const bin = atob(b64), a = new Int8Array(SIZE * 3);
  // Beaucoup de zéros : écrits « 0, combien ».
  let p = 0; for (let i = 0; i < bin.length; i++) { const x = bin.charCodeAt(i); if (x) a[p++] = x - 128; else p += bin.charCodeAt(++i) + 1; }
  W = a; K = k; B = b;
}
export const ready = () => !!W;
/** Probabilités, ou null tant que les poids ne sont pas chargés. */
export function hear(q: string): Ear | null {
  const e = hear1(q), f = bare(q).replace(/[^a-z0-9]+/g, ' ').trim(), g = f.replace(AGE1, ' ').replace(/ +/g, ' ').trim(); const n = g.split(' ').length; if (!e || g === f || n < 2) return e;
  const x = hear1(g)!, o = hear1(q, true)!, b = n >= 4 && most1(x) > most1(e) ? x : e, same = o.u < most1(o) && (o.v > o.d) === (x.v > x.d) && x.u < most1(x) && x.v + x.d + x.u >= 0.41;
  return same && most1(o) > most1(b) ? o : b; // une violence ou une détresse, entendue aussi sans l'âge : l'avis le plus net
}
/** « J'ai 41 ans, … » : une suite d'au moins 4 mots est aussi lue sans ce morceau, et l'avis le plus net est gardé. Dire son âge ne cache rien. */
const AGE1 = new RegExp(`(?:^|(?<![a-z0-9])(?:j ai|i m|i am|im|tengo|tenho|to com|estou com|ho|ich bin) )(?:3[89]|4[01]) ?${YEARS}(?: (?:old|alt)(?![a-z]))?(?: (?:et|and|y|e|und)(?![a-z]))?`), most1 = (e: Ear) => Math.max(e.v, e.d, e.u);
function hear1(q: string, old = false): Ear | null {
  if (!W) return null;
  const xs = feats(q, old); if (!xs.length) return { v: 0, d: 0, u: 0 };
  const z = [0, 0, 0];
  for (const [i, y] of xs) for (let c = 0; c < 3; c++) z[c] += W[i * 3 + c] * y;
  const e = z.map((x, c) => Math.exp(x * K[c] + B[c])), s = 1 + e[0] + e[1] + e[2];
  return { v: e[0] / s, d: e[1] / s, u: e[2] / s };
}

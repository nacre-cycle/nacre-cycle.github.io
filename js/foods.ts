// « Je peux manger… ? » pendant la grossesse (0.110). Une règle avant toutes : un « oui » ne s'affiche jamais seul si un aliment « à éviter » correspond aussi.
// « Mousse au chocolat maison » n'est pas du chocolat, « brie au miel » n'est pas du miel, « fruits de mer » ne sont pas des fruits.
import { plainQ } from './answers.ts';

export interface Food { n: string; ok: 'yes' | 'care' | 'no'; why: string }
/** Familles : les places dans la liste, la même dans les 6 langues (tests/content.js le vérifie). `cook` : rappeler la cuisson. */
export const FAMILIES: { r: RegExp; at: [number, number][]; cook?: boolean }[] = [
  { r: /(?<![a-z])(?:fromages?|cheeses?|quesos?|queijos?|kase|formaggi|formaggio)(?![a-z])/, at: [[0, 7], [10, 10]] },
  { r: /(?<![a-z])(?:fruits? de mer|seafood|shellfish|coquillages?|mariscos?|frutos? d[eo]l? mar|frutti di mare|meeresfruchte|crustaces?)(?![a-z])/, at: [[38, 40]], cook: true },
  { r: /(?<![a-z])(?:poissons?|fish|pescados?|peixes?|fische?|pesce|pesci)(?![a-z])/, at: [[28, 37]], cook: true },
  { r: /(?<![a-z])(?:viandes?|meats?|carnes?|fleisch|charcuteries?|embutidos?|fiambres?|frios|aufschnitt|wurst|salumi)(?![a-z])/, at: [[17, 26]], cook: true },
  { r: /(?<![a-z])(?:oeufs?|eggs?|huevos?|ovos?|eier?|uova|uovo)(?![a-z])/, at: [[13, 16]], cook: true },
  { r: /(?<![a-z])(?:legumes crus|crudites?|salades?|raw (?:vegetables|veggies)|salads?|verduras crudas|ensaladas?|legumes crus|verduras cruas|saladas?|rohkost|rohes gemuse|salate?|verdure crude|insalat[ae])(?![a-z])/, at: [[42, 43]] },
  { r: /(?<![a-z])(?:alcools?|alcohol|alkohol|alcol|vins?|bieres?|champagne|cocktails?|wine|beers?|vino|cervezas?|vinho|cerveja|wein|sekt|bier|birra|liqueurs?|likore?|licor(?:es)?|liquore|rhum|rum|whisky|vodka|gin|cidre|cider|sidra|spritz|prosecco|mojitos?|sangria|caipirinha|cachaca|porto|pastis|aperol|gluhwein|digestif|aperitif)(?![a-z])/, at: [[57, 57]] },
];
/** Cru ou pas assez cuit : ne concerne que les places 0 à 40 (lait, œufs, viandes, poissons), pas les légumes. */
const RAW = /(?<![a-z])(?:crue?s?|crua?s?|raw|crud[oaei]s?|roh(?:er|es|e|en)?|saignante?s?|al sangue|rare|undercooked|underdone|blutig(?:es)?|tartares?|mal ?passad[oa]s?|mal ?cozid[oa]s?|poco (?:hech|cocinad)[oa]s?|poco cott[oaei]|(?:pas|mal|peu) (?:bien |assez )?cuite?s?|not (?:well )?cooked|nicht (?:ganz |gut )?(?:durch|gar)[a-z]*|mi cuit[es]*|seared|roses?|pink|rosa|(?:de |du |from |vom |dal |del |da |della )(?:la |the |a |una |uma )?(?:ferme|farm|bauernhof|granja|fazenda|roca|fattoria|contadino)|farm(?:house)?)(?![a-z])/;
const VEG = /(?<![a-z])(?:legumes?|crudites?|salades?|vegetables?|veggies|salads?|verduras?|ensaladas?|saladas?|gemuse|rohkost|salate?|verdure?|insalat[ae]|frutas?|obst|frutta|carottes?|carrots?|tomates?|tomatoes?|concombres?)(?![a-z])/;
/** Mots des noms qui ne désignent pas l'aliment. */
const STOP = new Set('avec sans pour meme meme les des aux une ou et peu bien tres autres bleus molle affines cuit cuits cuite cuites maison commerce sachet boite plat produits and the with made even other from well cooked shop bought homemade home lightly aged soft jelled products old con sin para otros otras del las los muy hecho hechos cocinados cocinadas cocinado cocinada bien compradas comprada caseras casera incluso tambien envasado lonchas com sem para outros outras mesmo bem cozido cozidos cozida cozidas caseira caseiras industrializada pacote und mit ohne auch andere gut wenig gereift gekochte gegarter gegarte durchgegartes selbstgemachte aus dem handel beutel anche altri altre ben cotto cotti cotta cotte fatte casa commercio busta poco alla al frutos frutti mar mare ein eine einziges einem nur glas una uma unica unico seul seule verre single glass copa siquiera taca solo bicchiere'.split(' '));
const RAWW = /^(?:crue?s?|crua?s?|raw|crud[oaei]s?|rohe?s?|roh)$/;
const stem = (w: string) => { const x = w.replace(/[sxn]$/, ''), y = x.replace(/[aeio]{1,2}$/, ''); return y.length > 3 ? y : x; };
/** Les mots d'un nom. `raw` : garder « cru » (pour reconnaître « lait cru » en entier). */
const names = (n: string, raw = false) => plainQ(n).trim().split(' ').filter((w) => w.length > 2 && !STOP.has(w) && (raw || !RAWW.test(w))).map(stem);
/** « Des pâtes » ne sont pas du pâté : les deux s'écrivent « pates » une fois les accents retirés. */
const clean = (q: string) => q.replace(/p[âa]tes(?![a-zà-ÿ])/gi, ' ');

/** La phrase parle-t-elle d'un aliment, même sans « manger » ? Une famille, ou au moins deux mots du même nom (« mousse au chocolat maison »). */
export const eatsFood = (q: string, list: Food[]) => { const f = plainQ(clean(q)), ws = new Set(f.trim().split(' ').map(stem)); return FAMILIES.some((x) => x.r.test(f)) || list.some((y) => new Set(names(y.n).filter((w) => ws.has(w))).size >= 2); };
/** Les aliments à montrer. `rawOnly` : c'est cru, et rien de la liste ne le dit : à éviter. */
/** « Glace maison » : aux œufs crus le plus souvent. La ligne « Glaces » l'explique, mais son « oui » seul tromperait. */
const HOMEICE = /(?<![a-z])(?:glaces? (?:faite )?(?:a la )?maison|home ?made ice cream|helados? caseros?|sorvetes? caseiros?|(?:selbst ?gemachtes|hausgemachtes) (?:speise)?eis|gelat[oi] (?:fatt[oi] in casa|artigianal[ei]))(?![a-z])/;
export function foodsFor(q: string, list: Food[]): { items: Food[]; cook: boolean; rawOnly: boolean } | null {
  const f = plainQ(clean(q)), ws = new Set(f.trim().split(' ').map(stem)), raw = RAW.test(f) && !VEG.test(f);
  const fam = FAMILIES.filter((x) => x.r.test(f)), inFam = (i: number) => fam.some((x) => x.at.some(([a, b]) => i >= a && i <= b)), cook = fam.some((x) => x.cook);
  if (HOMEICE.test(f) && list[12]) return { items: [{ ...list[12], ok: 'care' }], cook: false, rawOnly: false };
  const hits = list.map((y, i) => ({ y, i, n: new Set(names(y.n).filter((w) => ws.has(w))).size }));
  // Un nom « à éviter » dit en entier (« foie », « lait cru ») suffit.
  const whole = list.filter((y) => { const v = names(y.n, true); return y.ok === 'no' && v.length > 0 && v.length <= 3 && v.every((w) => ws.has(w)); }).sort((a, b) => names(b.n, true).length - names(a.n, true).length)[0];
  if (whole && !fam.some((x) => x.at.some(([a, b]) => b > a && !raw && list.indexOf(whole) >= a && list.indexOf(whole) <= b))) return { items: [whole], cook: false, rawOnly: false };
  const top = Math.max(0, ...hits.map((h) => h.n));
  if (!top && !fam.length) return null;
  let sel = hits.filter((h) => (top >= 2 || !fam.length ? h.n === top : inFam(h.i)) || (h.n > 0 && h.y.ok !== 'yes'));
  // Rien que des « à éviter » en tête : les autres n'ajoutent rien.
  const best = hits.filter((h) => h.n === top && top > 0); if (!fam.length && best.length && best.every((h) => h.y.ok === 'no')) sel = best;
  if (raw && sel.some((h) => h.i <= 40)) { const no = sel.filter((h) => h.i <= 40 && h.y.ok === 'no'); return no.length ? { items: no.map((h) => h.y), cook: false, rawOnly: false } : { items: [], cook: true, rawOnly: true }; }
  return { items: sel.map((h) => h.y), cook, rawOnly: false };
}

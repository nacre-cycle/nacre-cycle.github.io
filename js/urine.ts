// « Dis-le » : « je n'arrive plus à uriner » (0.155). Une rétention d'urine se traite tout de suite (NIDDK, Cleveland Clinic).
// La carte s'ajoute après l'aide déjà là. Seulement à la première personne, et au présent.
import { getLang, t } from './i18n.ts';
import { plainQ } from './answers.ts';
import { telBtns } from './tel.ts';

const PEE: Record<string, string> = {
  fr: '(?:(?:j|je|je n|j n|et n|^n|^) ?(?:arrive|parviens)(?: toujours| meme)? (?:plus|pas)(?: du tout| meme)? a|(?:je (?:ne |n )?|^)(?:peux|peu)(?: meme)? (?:plus|pas)(?: du tout| meme)?|impossible (?:de |d )?) ?(?:uriner?|faire pipi|pisser)|j ai une retention (?:d urines?|urinaire)',
  en: '(?:(?:i |^)(?:still )?(?:can t|cant|cannot|can not|can no longer|can barely|can hardly)(?: even)?(?: seem to)?|(?:i |^)(?:still )?(?:haven t|havent|have not|ve not) been able to|(?:i m |i am |^)(?:unable|not able) to) (?:pee|urinate|wee|pass (?:any )?(?:urine|water|wee))|i have (?:a )?urin(?:ary|e) retention',
  es: '(?:(?:ya )?no (?:puedo|consigo|logro|soy capaz de)|(?:me es |es |^)imposible)(?: ni)? (?:orinar|mear|hacer (?:pis|pipi))|no me sale (?:el |la |nada de )?(?:pis|pipi|orina)|tengo (?:una )?retencion (?:de orina|urinaria)',
  pt: '(?:eu )?nao (?:consigo|estou conseguindo|to conseguindo)(?: mais)? (?:urinar|fazer xixi|mijar)|(?:o )?xixi nao (?:sai|esta saindo)|estou com retencao (?:de urina|urinaria)',
  de: '(?:ich kann (?:[a-z]+ ){0,4}|(?<=[a-z] )kann ich (?:[a-z]+ ){0,4}|^kann (?:(?:seit|heute|leider|einfach) (?:[a-z]+ ){0,3})?)(?:(?:nicht|kaum)(?: mehr)?(?: richtig)? (?:pinkeln|urinieren|wasser ?lassen|pipi machen|pieseln)|kein wasser(?: mehr)? ?lassen)|ich (?:[a-z]+ ){0,4}nicht(?: mehr)? (?:pinkeln|urinieren|wasser ?lassen|pipi machen) kann|ich habe? (?:einen )?harnverhalt',
  it: '(?:non riesco|non posso|non sto riuscendo)(?: piu| proprio)*(?: a)? (?:urinare|orinare|fare (?:la )?pipi|pisciare)|ho (?:una )?ritenzione (?:urinaria|di urina)',
};
/** Juste après le verbe : « … pipi sur le test », « … sans douleur », « … debout » : autre chose. « Un test positif » ou « accouché sans douleur », ailleurs dans la phrase, ne changent rien. */
const AFTER = /^ (?:(?:(?:sur|dans|pour|on|in|into|for|en|sobre|para|em|sul|sullo|sulla|nel|su|per|auf) (?:[a-z]+ ){0,2}|no (?:meu )?)(?:tests?|testes?|teststreifen|streifen)|sans (?:mal|avoir|douleur|bruler)|without (?:pain|it|hurting)|sin (?:dolor|que)|sem (?:dor|que)|ohne (?:schmerz\w*|dass)|senza (?:dolore|che)|debout|standing|de pie|em pe|in piedi|im stehen|en public|in public|en publico|em publico|in pubblico)(?![a-z])/;
/** En allemand, ces mots viennent avant le verbe. */
const INSIDE = / (?:auf (?:[a-z]+ ){1,2}(?:test|teststreifen|streifen)|ohne (?:schmerz\w*|dass)|im stehen) /;
export function peeSaid(q: string): boolean { const f = plainQ(q).trim(); return [...f.matchAll(new RegExp(`(?<![a-z])(?:${PEE[getLang()] || PEE.fr})(?![a-z])`, 'g'))].some((m) => !AFTER.test(f.slice(m.index + m[0].length)) && !INSIDE.test(m[0])); }

const NUM = /href="tel:(?:15|112|192|999)"/;
/** `out` : ce qui s'affiche déjà ; `below` : les numéros viendront juste dessous ; `net` : la ligne d'aide qui serait venue sans cette carte, gardée telle quelle. */
export function peeCard(out: string, below: boolean, net: string): string {
  return `<section class="card glass alert say-care" data-say><h3>${t('Ne plus arriver à uriner')}</h3><p class="muted" style="margin:0 0 10px">${t('Si rien ne sort, ou presque, alors que tu as envie d\'uriner : va aux urgences, ou appelle le 15 ou le 112. Si ça vient, mais avec difficulté : demande un avis aujourd\'hui.')}</p>${below || NUM.test(out) || NUM.test(net) ? '' : telBtns()}</section>${net}`;
}

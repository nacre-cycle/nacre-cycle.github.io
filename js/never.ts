// Pas encore de premières règles : une vraie réponse à la première ouverture, à l'accueil et dans « Dis-le ».
import { S } from './app.ts';
import { today } from './core.ts';
import { getAge } from './cycles.ts';
import { getLang, t } from './i18n.ts';
import { plainQ } from './answers.ts';
import type { State } from './model.ts';

/** À la première ouverture : la réponse n'est proposée qu'avant 20 ans, ou sans année donnée, et sans grossesse ni projet bébé. */
export const neverFits = (d: any): boolean => (!d.mode || d.mode === 'standard' || d.mode === 'hormone') && (!d.birthYear || Number(today().slice(0, 4)) - d.birthYear < 20);
/** Choisie, et toujours vraie : une date donnée ensuite, ou une autre situation, l'emporte. */
export const neverSaid = (d: any): boolean => !!d.never && d.lastStart === null && neverFits(d);
/** Aucun saignement noté : le drapeau s'efface de lui-même le jour où les règles arrivent, et revient si ce jour est annulé. */
const nothing = (s: State): boolean => !s.profile.lastStart && !Object.values(s.days).some((d) => d.flow && d.flow !== 'spotting'); // quelques traces ne démarrent pas de cycle
export const notYet = (s: State = S.state): boolean => !!s.profile.notYet && nothing(s);
/** À 15 ans ou plus, « Mes premières règles » s'ouvre sur « J'en parle » (« Pas encore de règles à 15 ans »), pas sur « C'est normal ». */
export const talkTab = (y = getAge(S.state, today())): string => (y !== null && y >= 15 ? ' data-tab="talk"' : '');
/** … et l'accueil le dit aussi. Pas avec un traitement hormonal, où l'absence de règles peut être attendue. */
export const talk15 = (): string => { const y = getAge(S.state, today()); return notYet() && S.state.profile.mode === 'standard' && (y === null || y >= 15) ? `<p class="small center" style="margin:8px 0">${t('Si tu as 15 ans ou plus, parles-en à un ou une médecin. Le plus souvent, ce n\'est pas grave, mais ça se vérifie.')}</p>` : ''; };

/* ---------- « J'ai pas encore mes règles » ---------- */
// Phrases entières, écrites d'avance : un mot de plus (« et j'ai mal », « il »), et la lecture habituelle garde la main.
// ONE : jamais eu, sans doute possible. YET : « pas encore » peut vouloir dire « en retard », donc seulement avant 16 ans ou si c'est déjà dit.
interface L { pre: string; end: string; one: string; yet: string }
const FR = '(?:mes |les |de |mes premieres |les premieres )(?:regles|ragnagnas|menstruations)', ES = '(?:la |mi |el )?(?:regla|menstruacion|periodo)', PT = '(?:a |minha |a minha )?', DE = '(?:tage|periode|regel|regelblutung|menstruation)', IT = '(?:le |il |la |le mie |il mio )?(?:mestruazioni|ciclo|mestruazione)';
const W: Record<string, L> = {
  fr: { pre: '(?:moi )?(?:j ai \\d{1,2} ans (?:et |mais )?)?(?:moi )?', end: 'c est |est ce |que |normal|grave|a mon age|pour mon age|a \\d{1,2} ans|pourquoi|et ',
    one: `(?:je )?(?:n ai|j ai|ai) (?:encore |toujours )?jamais (?:encore )?eu ${FR}|(?:je )?(?:n ai|j ai|ai) (?:pas encore|toujours pas|encore pas) (?:eu )?(?:mes|les) premieres (?:regles|menstruations)`,
    yet: `(?:je )?(?:n ai|j ai|ai) (?:pas encore|toujours pas|encore pas) (?:eu )?${FR}|(?:je )?(?:n ai|j ai|ai) pas (?:eu )?(?:mes|les) regles encore` },
  en: { pre: '(?:(?:i m|i am|im) \\d{1,2} (?:and |but )?)?', end: 'is (?:it|this|that) |it s |normal|ok|okay|bad|a problem|at my age|for my age|at \\d{1,2}|why|and ',
    one: 'i (?:ve |have )?never (?:had|got|gotten|started) (?:a |my |any )?(?:first )?periods?(?: yet| before)?|i (?:still )?(?:haven t|havent|have not|didn t|didnt) (?:had|have|got|gotten|get|started) my first period(?: yet)?',
    yet: 'i (?:still )?(?:haven t|havent|have not|didn t|didnt|don t|dont) (?:had|have|got|gotten|get|started) (?:my |a )?periods? yet|i still (?:haven t|havent|have not|don t|dont) (?:had|have|got|gotten|started) (?:my |a )?periods?|my period (?:hasn t|hasnt|has not) (?:come|started|arrived) yet' },
  es: { pre: '(?:yo )?(?:tengo \\d{1,2} anos (?:y |pero )?)?(?:yo )?', end: 'es |normal|grave|a mi edad|para mi edad|con \\d{1,2} anos|por que|y ',
    one: `(?:nunca|jamas) (?:he tenido|tuve|me ha (?:venido|bajado|llegado)|me (?:vino|bajo)) ${ES}|no he tenido nunca ${ES}|(?:todavia|aun) no (?:he tenido|tengo|me ha (?:venido|bajado|llegado)|me (?:vino|bajo|viene|baja)) (?:la |mi )?primera (?:regla|menstruacion)`,
    yet: `(?:todavia|aun) no (?:he tenido|tengo|me ha (?:venido|bajado|llegado)|me (?:vino|bajo|viene|baja)) ${ES}|no (?:he tenido|tengo|me ha (?:venido|bajado|llegado)|me (?:viene|baja)) (?:(?:todavia|aun) ${ES}|${ES} (?:todavia|aun))` },
  pt: { pre: '(?:eu )?(?:tenho \\d{1,2} anos (?:e |mas )?)?(?:eu )?', end: 'e |normal|grave|isso |na minha idade|para a minha idade|com \\d{1,2} anos|por que ',
    one: `nunca (?:menstruei|fiquei menstruada|tive ${PT}(?:primeira )?menstruacao)(?: ainda)?|ainda nao tive ${PT}primeira menstruacao|minha primeira menstruacao ainda nao (?:veio|desceu|chegou)`,
    yet: `ainda nao (?:menstruei|fiquei menstruada|tive ${PT}menstruacao|desceu (?:pra|para) mim)|(?:a )?minha menstruacao ainda nao (?:veio|desceu|chegou)|nao menstruei ainda` },
  de: { pre: '(?:ich bin \\d{1,2} (?:jahre alt )?(?:und |aber )?)?', end: 'ist das |normal|schlimm|in meinem alter|mit \\d{1,2}|warum|und ',
    one: `(?:ich )?(?:hatte|habe|hab) (?:noch nie|nie|niemals) (?:meine |die |eine )?${DE}(?: gehabt| bekommen)?|(?:ich )?(?:hatte|habe|hab) meine (?:erste|ersten) ${DE} noch nicht(?: gehabt| bekommen)?`,
    yet: `(?:ich )?(?:hatte|habe|hab) (?:in meinem alter )?(?:immer )?noch keine ${DE}(?: gehabt| bekommen)?|(?:ich )?(?:hatte|habe|hab) (?:meine |die )?${DE} (?:immer )?noch nicht(?: gehabt| bekommen)?|meine ${DE} (?:ist|sind) (?:immer )?noch nicht (?:da|gekommen)` },
  it: { pre: '(?:io )?(?:ho \\d{1,2} anni (?:e |ma )?)?(?:io )?', end: 'e |normale|grave|alla mia eta|per la mia eta|a \\d{1,2} anni|perche ',
    one: `non ho (?:ancora )?mai avuto ${IT}|non mi (?:sono|e) mai (?:venut[eo]|arrivat[eo]) ${IT}|non ho ancora avuto (?:le |il )?(?:mie |mio )?(?:prime mestruazioni|primo ciclo)`,
    yet: `non ho ancora (?:avuto )?${IT}|non mi (?:sono|e) ancora (?:venut[eo]|arrivat[eo]) ${IT}` },
};
// « à mon âge » : ce n'est plus un simple retard, quel que soit l'âge du profil.
const AGE = /(?:a|pour) mon age|(?:at|for) my age|(?:a|para) mi edad|(?:na|para a) minha idade|in meinem alter|(?:alla|per la) mia eta/;
const HI = '(?:bonjour |salut |coucou |hello |hi |hey |hola |oi |ola |hallo |ciao )?', re = new Map<string, RegExp[]>();
/** « Je n'ai jamais eu mes règles », et rien d'autre, sans aucun saignement noté. */
export function neverAsked(q: string, s: State = S.state): boolean {
  if (!nothing(s) || ['pregnancy', 'postpartum'].includes(s.profile.mode)) return false;
  const l = W[getLang()] ? getLang() : 'fr', x = W[l], f = plainQ(q).trim(), y = getAge(s, today());
  if (!re.has(l)) re.set(l, [x.one, x.yet].map((c) => new RegExp(`^${HI}${x.pre}(?:${c})(?: (?:${x.end.split('|').map((e) => e.trim()).join('|')}))*$`)));
  const [one, yet] = re.get(l)!;
  return one.test(f) || (yet.test(f) && (!!s.profile.notYet || (y !== null && y < 16) || AGE.test(f)));
}
/** La réponse qui existe déjà : « Je n'ai toujours pas mes règles à mon âge ». */
export const neverRep = <R extends { art: string; k: string[] }>(xs: R[]): R | undefined => xs.find((r) => r.art === 'amenorrhea' && r.k.some((g) => /(?:^|\|)13/.test(g)));
/** À l'âge adulte (dans le profil ou dans la phrase), sans la première phrase (« chaque corps a son rythme »), qui rassurerait à tort. */
export const neverAdult = (q: string): boolean => (getAge(S.state, today()) ?? 0) >= 20 || /\b[2-9]\d\b/.test(plainQ(q));
export const straight = <R extends { a: string }>(r: R): R => ({ ...r, a: r.a.replace(/^[^.]*\. /, '') });

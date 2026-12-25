// Les réponses de « Dis-le » sur l'anneau (0.155). Sources : RCP et notice de NuvaRing, ANSM, 03/06/2026 (base-donnees-publique.medicaments.gouv.fr/medicament/62148867/extrait) ; Brook ; NHS ; notice d'Annovera (DailyMed).
import { getLang, t } from './i18n.ts';

type L = Record<string, string>;
/** « Je ne sais pas depuis quand ». « Je ne sais pas quand le remettre » n'en est pas : la durée n'est pas en cause. */
const UNK: L = {
  fr: '(?:sais|sait|idee|ignore|rappelle|souviens)(?: [a-z]+){0,3} depuis (?:quand|combien)|(?:sais|sait|idee|ignore|rappelle|souviens)(?: (?:pas|plus|de|du|tout))* (?:quand|combien de temps)(?= (?:l anneau )?(?:est |s est |a )?(?:sorti|tombe|dehors|reste|glisse)|$)',
  en: '(?:know|idea|sure|remember)(?: (?:of|for|exactly))* (?:how long(?! (?:i|it|the ring|my ring)? ?(?:can|may|should|to)(?![a-z]))|since when|when (?:it|the ring|my ring) (?:fell|came|slipped|popped))|(?:fell|came|slipped|popped) out(?: [a-z]+){0,6} (?:know|idea|sure|remember)(?: exactly)? when(?= *$)',
  es: '(?:se|idea|recuerdo|acuerdo)(?: de)? (?:desde (?:cuando|hace cuanto)|hace cuanto|cuanto(?: tiempo)? (?:lleva|llevaba|hace|ha estado|estuvo)|cuando (?:se )?(?:me )?(?:salio|cayo|ha salido|ha caido))',
  pt: '(?:sei|ideia|lembro)(?: de)? (?:desde quando|ha quanto|faz quanto|quanto tempo (?:faz|ele ficou|ficou|esta|esteve)|quando (?:ele )?(?:saiu|caiu))',
  de: '(?:weiss|ahnung)(?: (?:aber|ich|gar|leider|es|nicht|mehr))* (?:seit wann|wie lange(?! (?:darf|kann|muss|soll|ich))|wann (?:er )?(?:raus|heraus))',
  it: '(?:so|idea|ricordo)(?: (?:di|proprio))? (?:da quando|da quanto|quanto(?: tempo)? (?:e|sia) (?:stato|rimasto)|quando (?:e|sia|mi e) (?:uscito|caduto))',
};
export const sinceUnknown = (f: string): boolean => new RegExp(`(?<![a-z])(?:${UNK[getLang()] || UNK.fr})(?![a-z])`).test(f);
/** Les mots de cette phrase-là, en plus de ceux de ring.ts. */
export const UNKWORDS = 'ne n ago sais sait pas plus du tout aucune idee ignore rappelle souviens but i don dont t know no not sure have remember exactly pero no se tengo ni idea recuerdo lleva llevaba desde hace mas nao sei ideia faz tenho quanto weiss nicht mehr keine ahnung aber seit non so ho idea ricordo proprio sia'.split(' ');
/** L'anneau d'un an vendu aux États-Unis : d'autres délais. */
const ANNO = /(?<![a-z])annovera(?![a-z])/;
/** Une durée dite (« 5 heures », « 2 jours ») : la ligne « tu ne sais pas du tout » ne sert à rien. */
const LASTED = /(?<![a-z])(?:\d+|une?|deux|trois|quatre|cinq|six|one|an?|two|three|four|five|six|una?|dos|tres|cuatro|cinco|seis|uma?|dois|duas|quatro|eine[nr]?|zwei|drei|vier|funf|sechs|due|tre|quattro|cinque|sei) ?(?:h|heures?|hours?|horas?|stunden?|or[ae]|minutes?|minutos?|minuten?|minuti|min|jours?|days?|dias?|tagen?|tage|giorn[oi])(?![a-z])/;

const now = () => t('S\'il y a eu un rapport, demande vite en pharmacie si une contraception d\'urgence est utile.');
const tell = () => t('Dis que tu utilises un anneau : ça peut changer le choix.');
const month = () => t('Pour un anneau changé chaque mois, comme NuvaRing :');
/** Le texte de la réponse, une idée par ligne. `f` : la phrase lue. */
export function ringText(k: 'out' | 'long' | 'late' | 'sex', f: string): string {
  const leaf = t('Suis la notice de ton anneau : celui qui sert un an a des délais plus courts.'), sex = now() + ' ' + tell(), lines = (...x: string[]) => x.filter(Boolean).join('<br>');
  if (ANNO.test(f)) return k === 'out' ? lines(t('Annovera : 2 heures dehors au plus, en additionnant toutes les sorties. Lave-le à l\'eau tiède et au savon doux, et remets-le tout de suite.'), t('Plus de 2 heures en tout, ou si tu ne sais pas : préservatif jusqu\'à ce qu\'il soit resté en place 7 jours de suite.'), sex)
    : lines(t('Annovera a ses propres délais : suis sa notice, ou demande en pharmacie. En attendant, préservatif.'), k === 'sex' ? '' : sex);
  if (k === 'out') return lines(month(), t('Moins de 3 heures dehors : la protection reste. Rince-le à l\'eau froide ou tiède et remets-le tout de suite.'), t('Plus de 3 heures, ou si tu ne sais pas : préservatif pendant 7 jours. Les deux premières semaines, remets le même. La troisième, jette-le et demande en pharmacie quand mettre le nouveau.'),
    LASTED.test(f) && !sinceUnknown(f) ? '' : t('Tu ne sais pas du tout depuis quand il est dehors ? Fais aussi un test de grossesse, et demande un avis en pharmacie ou en consultation avant de mettre un nouvel anneau.'), sex, leaf);
  if (k === 'long') return lines(month(), t('Retire-le maintenant. Jusqu\'à 4 semaines en tout, la protection reste : fais ta pause, 7 jours au plus, puis mets le nouveau.'), t('Au-delà de 4 semaines, elle peut baisser : fais un test de grossesse et demande un avis en pharmacie ou en consultation avant de mettre le nouveau. Préservatif jusqu\'à ce qu\'il soit en place depuis 7 jours.'), sex, leaf);
  if (k === 'late') return lines(t('Mets-le dès que tu y penses. Après plus de 7 jours sans anneau, la protection a baissé : préservatif pendant 7 jours.'), t('S\'il y a eu un rapport pendant ces jours sans anneau, une grossesse est possible. Demande vite en pharmacie si une contraception d\'urgence est utile, en disant que tu utilises un anneau. Fais un test de grossesse 3 semaines après le rapport.'), leaf);
  return lines(t('Ce n\'est pas nécessaire. Si tu l\'enlèves, rince-le à l\'eau froide ou tiède et remets-le dans les 3 heures. Au-delà, préservatif pendant 7 jours.'), leaf);
}

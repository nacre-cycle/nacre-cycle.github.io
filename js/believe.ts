// « Mon médecin ne me croit pas », « on m'a dit que c'est dans ma tête » (0.145). Seulement si un soignant est nommé : « personne ne me croit » peut parler d'une violence, l'aide habituelle garde la main.
import { getLang } from './i18n.ts';

const CARER: Record<string, string> = {
  fr: 'medecins?|docteur\\w*|toubib|gyneco\\w*|generaliste|urgences|sage femme|specialiste|infirmier\\w*|soignants?|hopital', en: 'doctors?|gp|dr|gyn\\w*|obgyn|nurse|specialist|emergency room|a e|midwife',
  es: 'medic[oa]s?|doctor\\w*|ginecolog\\w*|urgencias|matrona|especialista', pt: 'medic[oa]s?|doutor\\w*|ginecolog\\w*|pronto socorro|enfermeir\\w*|especialista', de: 'arzt|arztin|arzte|arzten|gynakolog\\w*|frauenarzt\\w*|notaufnahme|hebamme', it: 'medic[oaih]\\w*|dottor\\w*|ginecolog\\w*|pronto soccorso|specialista|ostetrica',
};
const DENY: Record<string, string> = {
  fr: '(?:me|m) (?:croi\\w*|ecout\\w*|pren\\w*) pas|pas au serieux|(?:pas|jamais) (?:ete )?(?:cru|crue|ecoutee?|entendue?|prise? au serieux)|dans ma tete|minimis\\w*|que j exagere|(?:me|m) (?:dit|a dit|disent|repond) que c (?:est|etait) (?:normal|psychologique|psychosomatique|rien|le stress)|m envoie balader',
  en: '(?:doesn t|don t|won t|didn t|never|not) (?:believe|believing|listen|listening|hear|take me serious\\w*|taking me serious\\w*)(?: to)?(?: me)?|not (?:being )?(?:believed|heard|taken serious\\w*)|dismiss\\w*|brush\\w* me off|(?:all )?in my head|(?:says?|said|told me) (?:it s|it is|it was|that s) (?:normal|just stress|nothing|anxiety)|gaslight\\w*',
  es: 'no me (?:cree\\w*|escucha\\w*|toma\\w* en serio|hace\\w* caso)|(?:dice\\w*|dijo|dijeron) que (?:es|era) (?:normal|psicologico|estres|ansiedad)|en mi cabeza|exagero',
  pt: 'nao (?:me )?(?:acredita\\w*|escuta\\w*|ouve\\w*|leva\\w* a serio)|(?:diz|dizem|disse|disseram) que (?:e|era) (?:normal|psicologico|frescura|estresse|ansiedade)|da minha cabeca|na minha cabeca|exagero',
  de: '(?:glaub\\w*|hor\\w*) mir nicht|nimmt mich nicht ernst|nehmen mich nicht ernst|nicht ernst genommen|(?:sagt|sagte|sagen) (?:es|das) (?:ist|sei|ware) (?:normal|psychisch|stress)|einbild\\w*|ubertreib\\w*',
  it: 'non mi (?:cred\\w*|ascolt\\w*|prend\\w* sul serio)|(?:dice|dicono|ha detto) che e (?:normale|psicologico|stress|ansia)|nella mia testa|esager\\w*',
};
/** f : la phrase sans accents. */
export function notBelieved(f: string): boolean {
  const l = getLang(), w = (r: string) => new RegExp(`(?<![a-z])(?:${r})(?![a-z])`); return w(CARER[l] || CARER.fr).test(f) && w(DENY[l] || DENY.fr).test(f);
}

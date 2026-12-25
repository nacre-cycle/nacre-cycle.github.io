// « Je prends un antidépresseur et mes règles sont déréglées » (0.155) : la même réponse que la question, et aucun flux proposé.
import { getLang } from './i18n.ts';

type L = Record<string, string>;
const OFF = /(?<![a-z])(?:deregle\w*|irregul\w*|decalee?s?|retard|detraquee?s?|chamboulee?s?|bizarres?|irregular\w*|late|delayed|messed up|all over the place|weird|unpredictable|retras\w*|desajustad\w*|descontrolad\w*|alterad\w*|atras(?:ad\w*|ou|o)|desregulad\w*|baguncad\w*|unregelmassig\w*|verspatet|zu spat|durcheinander|verschoben|irregolar\w*|ritardo|sballat\w*|sregolat\w*|scombussolat\w*)(?![a-z])/;
/** Toute la phrase est faite de ces mots. Un de plus, et elle se lit en entier. */
const WORDS: L = {
  fr: 'je j ai prends prend suis sous depuis que un une le la l les de du des et mon ma mes regles cycle cycles sont est deviennent devenues commence nouvel nouveau en retard tres completement toujours tout irregulier irreguliers irreguliere irregulieres deregle deregles dereglee dereglees dereglent decale decales decalee decalees detraque detraquees chamboulees bizarre bizarres avec sur effet',
  en: 'i m am ve been on take taking started since a an the my and is are has have period periods cycle cycles irregular late delayed messed up all over the place weird unpredictable very so really always now with new made makes gets got',
  es: 'yo tomo estoy tomando desde que empece empezado he con un una el la las mi mis y regla reglas periodo ciclo menstruacion es son esta estan tengo se me ha irregular irregulares retrasa retrasado retrasada desajustado desajustada descontrolado descontrolada alterado alterada muy siempre',
  pt: 'eu tomo estou tomando desde que comecei com um uma o a as minha meu e menstruacao ciclo esta estao ta ficou tenho irregular irregulares atrasada atrasado atrasou atraso desregulada desregulado baguncada baguncado muito sempre',
  de: 'ich nehme nimm habe hab seit seitdem mit angefangen ein eine das die der meine mein und periode regel tage zyklus ist sind kommt kommen unregelmassig unregelmassige unregelmassiger verspatet zu spat durcheinander verschoben sehr immer total',
  it: 'io prendo sto prendendo da quando ho iniziato con un una l il lo la le i mio mie e ciclo mestruazioni sono irregolare irregolari in ritardo sballato sballate sballati sregolato sregolate scombussolato molto sempre',
};
/** `f` : la phrase entière. `drug`, `per` : un antidépresseur, les règles (moodw.ts). */
export function drugOff(f: string, drug: RegExp, per: RegExp): boolean {
  if (!drug.test(f) || !per.test(f) || !OFF.test(f)) return false;
  const ok = new Set((WORDS[getLang()] || WORDS.fr).split(' ')); return f.replace(drug, ' ').trim().split(/ +/).every((w) => ok.has(w));
}

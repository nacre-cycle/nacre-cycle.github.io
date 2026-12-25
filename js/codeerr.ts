// Code refusé : trop d'essais (le code peut être juste), ou code faux. Une seule façon de le dire partout (0.155).
import { t } from './i18n.ts';
import * as store from './store.ts';

/** Au-delà d'une minute et demie, en minutes : personne ne lit « 3599 s » comme une heure. */
export const waitText = (n = store.lockedFor()) => (n > 90 ? t('Trop d\'essais. Réessaie dans {n} min.', { n: Math.ceil(n / 60) }) : t('Trop d\'essais. Réessaie dans {n} s.', { n }));
export const codeErr = () => (store.lockedFor() > 0 ? waitText() : t('Code incorrect.'));

// Températures au réveil : lesquelles comptent, et lesquelles sont assez proches pour dater une ovulation (essai du 25/12/2026). Sans affichage.
import { diff } from './core.ts';
import type { Day } from './model.ts';

const FEVER = (d: Day) => !!d.sym?.includes('fever');
/** Mesure laissée de côté : d'un toucher, ou d'office un jour où la fièvre est notée. `tempOut: false` : la personne l'a remise. */
export const tempOff = (d: Day | undefined): boolean => !!d && (d.tempOut ?? FEVER(d));
/** Laissée de côté sans que la personne ait rien touché : l'écran le dit et propose de la remettre. */
export const tempAuto = (d: Day | undefined): boolean => !!d && d.tempOut === undefined && FEVER(d);
/** « Ne pas compter », puis l'inverse. Une mesure remise un jour de fièvre se retient ; sinon il n'y a rien à garder. */
export function flipTemp(d: Day) { if (!tempOff(d)) d.tempOut = true; else if (FEVER(d)) d.tempOut = false; else delete d.tempOut; }
/** Dernière basse, première haute, troisième haute : 4 jours au plus à chaque fois (trois matins manqués). Au-delà, la date serait inventée ; plus strict, on perd des dates justes (essai aléatoire : essais-2026-12-25c.md, U2). */
export const near = (low: string, first: string, third: string) => diff(low, first) <= 4 && diff(first, third) <= 4;

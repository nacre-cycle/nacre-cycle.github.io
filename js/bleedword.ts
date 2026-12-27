// « Règles » ou « Saignement », et quand se taire sur les prochaines règles : une seule règle pour l'accueil, le mois, l'année et « À venir » (0.158.1).
import { oddBleed } from './alerts.ts';
import { noCyc, noCycSince } from './bleeds.ts';
import { addDays, diff, today } from './core.ts';
import { LOCHIA, inLochia, inLoss, type Analysis } from './cycles.ts';
import type { State } from './model.ts';
import { afterWomb, noWomb } from './womb.ts';

/** Un saignement noté n'est pas toujours « des règles » : grossesse, naissance, perte, sans cycle, sans utérus, testostérone, ou après un an sans règles. */
export function notPeriod(s: State, a: Analysis, d: string): boolean {
  const p = s.profile;
  if (p.mode === 'pregnancy' && (!a.pregRef || d > addDays(a.pregRef, 10))) return true; // même repère que l'alerte A13
  if (p.birth) { // les suites de couches (même si une nouvelle grossesse a commencé), et la grossesse d'avant
    if (d >= p.birth && diff(p.birth, d) <= LOCHIA) return true;
    // Début connu : même repère que pendant la grossesse. Sinon 150 jours seulement : une naissance peut être très prématurée, et les règles d'avant restent des règles.
    const from = p.pregStart && p.pregStart < p.birth && diff(p.pregStart, p.birth) < 300 ? addDays(p.pregStart, 10) : addDays(p.birth, -150);
    if (d < p.birth && d > from) return true;
  }
  return inLoss(s, a, d) || afterWomb(p, d) || (noCyc(s, a) && d >= noCycSince(p)) || p.mode === 'hormone' || (!!a.lastStart && d >= a.lastStart && oddBleed(s, a));
}
/** Aujourd'hui, en plein saignement mais rien de noté : il est en cours, pas « prévu ». */
export const ongoing = (s: State, a: Analysis, d: string) => d === today() && a.kind === 'normal' && a.inPeriod && !s.days[d]?.flow;
/** Aucune date à venir : après un saignement qui n'est pas des règles, et sous testostérone une fois la date passée. */
export const noNext = (s: State, a: Analysis) => a.kind === 'normal' && (oddBleed(s, a) || (s.profile.mode === 'hormone' && a.late > 0));
/** Jours où des règles ne s'annoncent pas, ni en mots ni en couleur. */
export const noForecast = (s: State, a: Analysis, d: string) => !ongoing(s, a, d) && (noNext(s, a) || (a.kind === 'normal' && s.profile.mode === 'hormone' && a.inPeriod && !!a.next && d < a.next.from));
/** La légende : « Saignement noté » quand ce qui est noté peut ne pas être des règles. */
export const bleedKey = (s: State, a: Analysis) => noCyc(s, a) || a.kind === 'postpartum' || a.kind === 'pregnancy' || noWomb(s.profile) || s.profile.mode === 'hormone' || inLochia(s, today()) || oddBleed(s, a);

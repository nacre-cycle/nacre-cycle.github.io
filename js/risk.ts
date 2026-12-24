// Un rapport non protégé noté : quoi en faire, et quand un test est fiable (0.118). La même règle pour l'accueil, « Dis-le » et les prévisions.
import { addDays, diff } from './core.ts';
import { getAge, type Analysis } from './cycles.ts';
import type { State } from './model.ts';

/** Une grossesse est-elle possible aujourd'hui dans l'app ? Pas enceinte, pas en projet bébé, pas après la ménopause. */
const open = (s: State, a: Analysis): boolean => {
  const p = s.profile; if (['conception', 'pregnancy'].includes(p.mode) || a.kind === 'pregnancy' || a.ptest) return false;
  const y = getAge(s, a.today) ?? 0, gone = a.lastStart ? diff(a.lastStart, a.today) >= 365 : y >= 55;
  return !(gone && y >= 45 && !p.birth);
};
/** Ce rapport-là était-il couvert ? Avant l'arrêt d'une contraception, oui. Sous une contraception, oui aussi, sauf s'il était déjà signalé quand la méthode a été choisie (`riskOpen`) :
 *  la pilule commencée aujourd'hui ne couvre pas le rapport d'hier. Une pose ou une plaquette plus ancienne que lui le couvre toujours. On ne déduit rien d'autre : l'app ne sait pas depuis quand une méthode est prise. */
function covered(s: State, d: string): boolean {
  const p = s.profile, known = !!s.settings.riskOpen && d <= s.settings.riskOpen; if (p.contraStop && d < p.contraStop && !known) return true;
  if (['none', 'condom', 'other_nh'].includes(p.contra)) return false;
  // Un comprimé oublié et noté, dans les 7 jours d'avant ou les 5 jours d'après : la protection de ce rapport n'est plus sûre.
  if (p.contra === 'pill' && Array.from({ length: 13 }, (_, i) => i - 7).some((i) => s.days[addDays(d, i)]?.pill === 'missed')) return false;
  return [p.contraDate, p.packStart, p.packPrev].some((x) => !!x && x < d) || !known;
}
/** Fin d'une grossesse (naissance ou perte) : les rapports d'avant ne comptent plus, et un test peut rester positif plusieurs semaines. */
const ended = (s: State, a: Analysis) => [s.profile.birth, s.profile.pregEnd, a.lossAt, s.profile.loss].filter((d): d is string => typeof d === 'string' && d <= a.today).sort().pop() || '';
const HCG = 42; // six semaines sans parler de test après une grossesse
/** Rapports notés « non protégé », du plus récent au plus ancien, sans règles commencées depuis. */
function risks(s: State, a: Analysis, span = 60): string[] {
  if (!open(s, a)) return [];
  const T = a.today, end = ended(s, a), out: string[] = [];
  for (let i = 0; i <= span; i++) { const d = addDays(T, -i); if (d <= end || (a.lastStart && a.lastStart > d)) break; if (s.days[d]?.sex === 'unprotected' && !covered(s, d)) out.push(d); }
  return out;
}
/** Les 5 premiers jours : une contraception d'urgence est possible. Pas avant le 21e jour après une naissance, où elle n'est pas nécessaire. */
export function urgentRisk(s: State, a: Analysis): string | null {
  const d = risks(s, a, 5)[0]; if (!d) return null;
  const e = ended(s, a); // après une perte ou une IVG, elle n'est pas nécessaire les 5 premiers jours (FSRH)
  return (s.profile.birth && diff(s.profile.birth, d) < 21) || (e && diff(e, d) < 5) ? null : d;
}
/** Trois semaines après le rapport : la date à partir de laquelle un test négatif rassure. */
export const testFrom = (d: string) => addDays(d, 21);
const tested = (s: State, from: string, T: string) => Object.keys(s.days).some((d) => d >= from && d <= T && !!s.days[d].ptest);
const recentEnd = (s: State, a: Analysis) => { const e = ended(s, a); return !!e && diff(e, a.today) < HCG; };
/** Un test est fiable maintenant pour ce rapport, et aucun n'a été noté depuis cette date. `more` : des rapports plus récents, pas encore couverts. */
export function testRisk(s: State, a: Analysis): { d: string; more: boolean } | null {
  if (recentEnd(s, a)) return null;
  const all = risks(s, a), d = all.find((x) => testFrom(x) <= a.today);
  return d && !tested(s, testFrom(d), a.today) ? { d, more: all[0] !== d } : null;
}
/** Pour « suis-je enceinte ? » et les prévisions : le dernier rapport qui compte. */
export function lastRisk(s: State, a: Analysis): string | null {
  if (recentEnd(s, a)) return null;
  const d = risks(s, a)[0]; return d && !tested(s, testFrom(d), a.today) ? d : null;
}
/** Le test négatif noté ce jour-là vient-il assez tard pour rassurer ? */
export const testLate = (s: State, a: Analysis, at: string) => { return risks(s, a).some((d) => testFrom(d) <= at); };
/** Un rapport de moins de trois semaines, que le test d'aujourd'hui ne couvre pas. */
export const newerRisk = (s: State, a: Analysis): boolean => risks(s, a).some((d) => testFrom(d) > a.today);

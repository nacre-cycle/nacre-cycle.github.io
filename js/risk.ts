// Un rapport non protégé noté : quoi en faire, et quand un test est fiable (0.118). La même règle pour l'accueil, « Dis-le » et les prévisions.
import { noWomb } from './womb.ts';
import { addDays, diff } from './core.ts';
import { injCover } from './when.ts';
import { getAge, varies, type Analysis } from './cycles.ts';
import type { State } from './model.ts';

/** Une grossesse est-elle possible aujourd'hui dans l'app ? Pas enceinte, pas en projet bébé, pas après la ménopause. */
const open = (s: State, a: Analysis): boolean => {
  const p = s.profile; if (noWomb(p) || ['conception', 'pregnancy'].includes(p.mode) || a.kind === 'pregnancy' || a.ptest) return false;
  const y = getAge(s, a.today) ?? 0, gone = a.lastStart || a.drySince ? diff([a.lastStart || '', a.drySince || ''].sort()[1], a.today) >= 365 : y >= 55;
  return !(gone && !a.dry && y >= 45 && !p.birth);
};
/** Ce rapport-là était-il couvert ? Avant l'arrêt d'une contraception, oui. Sous une contraception, oui aussi, sauf s'il était déjà signalé quand la méthode a été choisie (`riskOpen`) :
 *  la pilule commencée aujourd'hui ne couvre pas le rapport d'hier. Une pose ou une plaquette plus ancienne que lui le couvre toujours. On ne déduit rien d'autre : l'app ne sait pas depuis quand une méthode est prise. */
function covered(s: State, d: string): boolean {
  const p = s.profile, known = !!s.settings.riskOpen && d <= s.settings.riskOpen && !(s.settings.riskFrom && d < s.settings.riskFrom); 
  const shot = (p.before || []).filter((x) => x.m === 'injection' && x.last && x.w && x.last <= d).at(-1), end = shot ? addDays(shot.last!, shot.w! * 7 + 7) : ''; // la dernière injection notée avant ce rapport, et la fin de sa protection
  if (shot && d <= end && !known) return true;
  if (p.contraStop && d < p.contraStop && !known) return !(p.contraPrev === 'injection' && shot && d > end) || (!!p.contraDate && p.contraDate < d); // injection finie : l'arrêt noté plus tard n'y change rien (0.146)
  if (['none', 'condom', 'other_nh'].includes(p.contra)) return false;
  { const from = [p.contraFrom, p.contraDate, p.packStart, p.packPrev].filter((x): x is string => !!x).sort()[0]; if (p.contraStop && d >= p.contraStop && from && d < from) return false; } // pilule arrêtée le 20, stérilet choisi le 31 (0.143)
  // Un comprimé oublié et noté, dans les 7 jours d'avant ou les 5 jours d'après : la protection de ce rapport n'est plus sûre.
  if (p.contra === 'pill' && Array.from({ length: 13 }, (_, i) => i - 7).some((i) => s.days[addDays(d, i)]?.pill === 'missed')) return false;
  // Anneau ou patch posé en retard : « préservatif pendant 7 jours », dit l'app. Un rapport noté non protégé ces jours-là n'est pas couvert (0.132).
  if (['ring', 'patch'].includes(p.contra) && [...(s.settings.lates || []), s.settings.gestLate].some((x) => !!x && d >= x && diff(x, d) < 7)) return false;
  // Injection : la liste des dates dit tout (0.132).
  const inj = injCover(p, d); if (inj !== null) return inj;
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
/** Avant un changement de méthode : ce qui restait à suivre le reste, et ce qui était couvert aussi. */
export function keepRisk(s: State, a: Analysis) { const open = lastRisk(s, a) || urgentRisk(s, a); if (!open) return; s.settings.riskOpen = open; if (s.profile.contra !== 'injection') delete s.settings.riskFrom; /* une date de rapport corrigée ensuite reste à suivre */ else s.settings.riskFrom = risks(s, a).filter((d) => d <= open).pop() || open; }
/** Le test négatif noté ce jour-là vient-il assez tard pour rassurer ? */
export const testLate = (s: State, a: Analysis, at: string) => { return risks(s, a).some((d) => testFrom(d) <= at); };
/** Un test négatif noté ces 3 derniers jours, dit avec ce qu'il vaut (0.129) : `early` avant la date attendue des règles ; `late` après elle ; `again` : le deuxième après elle, ou une semaine de retard ; `sure` : plus de 3 semaines après le rapport noté. */
export function negSaid(s: State, a: Analysis): 'early' | 'late' | 'again' | 'sure' | 'unsure' | null {
  if (a.kind !== 'normal' || a.inPeriod || a.ptest) return null;
  const T = a.today, at = [0, 1, 2].map((n) => addDays(T, -n)).find((d) => s.days[d]?.ptest === 'neg'); if (!at) return null;
  if ([0, 1, 2].some((n) => s.days[addDays(T, -n)]?.ptest === 'neg' && testLate(s, a, addDays(T, -n)))) return 'sure';
  // Cycles très variables : la date attendue ne dit pas si le test est trop tôt. C'est le temps depuis le dernier rapport qui compte (0.140).
  const due = a.next?.to; if (!due || at <= due) return s.profile.mode !== 'conception' && (a.wide || varies(s)) && !!a.lastStart && diff(a.lastStart, at) >= 28 && !newerRisk(s, a) ? 'unsure' : 'early';
  // Ovulation repérée tard dans ce cycle : le test est encore trop tôt, même « en retard » sur la date prévue.
  const lh = Object.keys(s.days).filter((d) => d <= at && (!a.lastStart || d > a.lastStart) && s.days[d].lh === 'pos').sort().pop(), ovu = [a.ovuConfirmed, lh].filter((d): d is string => !!d).sort().pop();
  if (ovu && diff(ovu, at) < 15) return 'early';
  const before = Object.keys(s.days).some((d) => d > due && diff(d, at) >= 2 && d < at && s.days[d].ptest === 'neg');
  return before || diff(due, at) >= 7 ? 'again' : 'late';
}
/** Un test négatif noté ces 3 derniers jours, après la date attendue : sa carte dit déjà quoi faire, « Retard » n'en propose pas un autre. */
export const testedSince = (s: State, a: Analysis): boolean => { const n = negSaid(s, a); return !!n && n !== 'early' && n !== 'unsure'; };
/** Un rapport de moins de trois semaines, que le test d'aujourd'hui ne couvre pas. */
export const newerRisk = (s: State, a: Analysis): boolean => risks(s, a).some((d) => testFrom(d) > a.today);

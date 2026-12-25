// Contraception sans cycle (stérilet hormonal, implant, injection, pilule en continu) : des saignements, pas des cycles (0.123).
import { noWomb } from './womb.ts';
import type { Analysis, Cycle, Period } from './cycles.ts';
import { periods } from './cycles.ts';
import { addDays } from './core.ts';
import type { State } from './model.ts';

/** Vrai avec une contraception sous laquelle il n'y a pas de cycle à calculer. Le traitement hormonal (testostérone) garde ses propres mots. */
export const noCyc = (s: State, a: Analysis): boolean => a.kind === 'suppressed' && !a.dry && s.profile.mode !== 'hormone';
/** Pour les mots de la saisie : on note un saignement, pas des règles. Sous un traitement qui arrête les règles aussi, mais l'historique et le rapport gardent ses cycles. */
export const justBleed = (s: State, a: Analysis): boolean => noCyc(s, a) || !!a.dry || noWomb(s.profile);
/** Depuis quand : la pose, ou le jour où la méthode a été choisie. Vide : depuis toujours, pour l'app. */
export const noCycSince = (p: State['profile']): string => { if (!p.contraSince && p.contraFrom) return ''; /* une autre contraception hormonale avant celle-ci, de début inconnu : rien n'est sûrement « avant » */ const put = ['hiud', 'implant'].includes(p.contra) ? p.contraDate : ''; return [p.contraSince, put].filter((x): x is string => !!x).sort()[0] || ''; };
/** Cycles entièrement vécus avant cette contraception : eux seuls restent des cycles. */
export const natural = (s: State, a: Analysis): Cycle[] => { const from = noCycSince(s.profile); return from ? a.cycles.filter((c) => c.next <= from) : []; };
/** L'analyse réduite à ce qui précède la contraception : les cycles, et leurs règles. */
export const beforeOnly = (s: State, a: Analysis): Analysis => { const cycles = natural(s, a), on = new Set(cycles.map((c) => c.start)); return { ...a, cycles, periods: a.periods.filter((p) => on.has(p.start)) }; };
/** Épisodes de saignement, traces comprises, du plus récent au plus ancien. */
export function bleeds(s: State, from: string, to: string): Period[] {
  const days: State['days'] = {};
  for (const d in s.days) if (s.days[d].flow && d >= from && d <= to) days[d] = { flow: s.days[d].flow === 'spotting' ? 'light' : s.days[d].flow, end: s.days[d].end };
  return periods(days, true).reverse(); // strict : deux traces à 5 jours d'écart ne font pas « 6 jours »
}
/** Jours de saignement par mois, mois en cours compris. */
export function byMonth(s: State, T: string, n = 6): { m: string; n: number }[] {
  const out: { m: string; n: number }[] = [];
  for (let i = 0, y = Number(T.slice(0, 4)), m = Number(T.slice(5, 7)); i < n; i++) { const k = `${y}-${String(m).padStart(2, '0')}`; out.unshift({ m: k + '-01', n: Object.keys(s.days).filter((d) => d.startsWith(k) && d <= T && s.days[d].flow).length }); if (--m === 0) { m = 12; y--; } }
  return out;
}
export const bleedDays = (s: State, T: string, back = 91) => Object.keys(s.days).filter((d) => d > addDays(T, -back) && d <= T && s.days[d].flow).length;

// « Avant mes règles » (0.78) : la semaine avant les règles comparée à la semaine d'après. Calcul pur, testé.
// Principe des carnets de suivi du syndrome prémenstruel : ce qui compte n'est pas d'avoir des symptômes avant les règles,
// mais qu'ils disparaissent après. S'ils restent toute l'année, la cause est ailleurs et mérite aussi d'être cherchée.
import { addDays } from './core.ts';
import { fisher } from './stat.ts';
import type { Analysis } from './cycles.ts';
import type { Day, State } from './model.ts';

export const HARD_MOODS = ['irritable', 'anxious', 'sad', 'sensitive', 'low', 'angry', 'swings', 'overwhelmed', 'restless', 'lonely', 'guilty', 'unmotivated', 'dark'];
export interface Side { days: number; hard: number; count: Record<string, number> } // jours notés, jours difficiles, par signe
export interface PmsCycle { start: string; pre: Side; post: Side }
export type Verdict = 'few' | 'pre' | 'more' | 'always' | 'after' | 'none';
export interface Pms { cycles: PmsCycle[]; verdict: Verdict; items: { k: string; pre: number; post: number }[]; clear: number }

const logged = (x: Day | undefined) => !!x && !!(x.mood?.length || x.sym?.length || x.energy || x.stress || x.sleep || x.pain !== undefined || x.note);
const signs = (x: Day): string[] => [...(x.mood || []).filter((m) => HARD_MOODS.includes(m)).map((m) => 'm:' + m), ...(x.sym || []).map((k) => 's:' + k)];
/** Jour difficile : au moins une humeur difficile, un stress élevé, ou trois symptômes. */
export const hard = (x: Day) => !!x.mood?.some((m) => HARD_MOODS.includes(m)) || (x.stress || 0) >= 3 || (x.sym?.length || 0) >= 3;

function side(s: State, from: string, n: number): Side {
  const o: Side = { days: 0, hard: 0, count: {} };
  for (let i = 0; i < n; i++) {
    const x = s.days[addDays(from, i)];
    if (!logged(x)) continue;
    o.days++;
    if (hard(x!)) o.hard++;
    for (const k of signs(x!)) o.count[k] = (o.count[k] || 0) + 1;
  }
  return o;
}
export function pmsSummary(s: State, a: Analysis): Pms {
  // Les 7 jours avant les règles, et 7 jours après la fin des saignements habituels (jours 6 à 12 du cycle).
  const cycles = a.cycles.filter((c) => !c.excluded && !c.flagged && c.length >= 21).slice(-6)
    .map((c) => ({ start: c.next, pre: side(s, addDays(c.next, -7), 7), post: side(s, addDays(c.next, 5), 7) }))
    .filter((c) => c.pre.days >= 3 && c.post.days >= 3);
  const sum = (w: 'pre' | 'post', f: (x: Side) => number) => cycles.reduce((p, c) => p + f(c[w]), 0);
  const nPre = sum('pre', (x) => x.days), nPost = sum('post', (x) => x.days);
  const keys = [...new Set(cycles.flatMap((c) => [...Object.keys(c.pre.count), ...Object.keys(c.post.count)]))];
  const items = keys.map((k) => ({ k, pre: sum('pre', (x) => x.count[k] || 0) / (nPre || 1), post: sum('post', (x) => x.count[k] || 0) / (nPost || 1) }))
    .filter((x) => Math.max(x.pre, x.post) >= 0.2).sort((x, y) => y.pre - y.post - (x.pre - x.post)).slice(0, 6);
  const share = (x: Side) => x.hard / x.days;
  const clear = cycles.filter((c) => c.pre.hard >= 2 && share(c.pre) >= 2 * share(c.post)).length;
  /** Écart trop net pour être dû au hasard. */
  const more = (x: 'pre' | 'post', y: 'pre' | 'post') => fisher(sum(x, (z) => z.hard), sum(x, (z) => z.days), sum(y, (z) => z.hard), sum(y, (z) => z.days)) < 0.02;
  let verdict: Verdict = 'few';
  if (cycles.length >= 2) {
    const p = sum('pre', (x) => x.hard) / nPre, q = sum('post', (x) => x.hard) / nPost;
    verdict = clear >= 2 && clear >= cycles.length * 0.6 ? 'pre' : q - p >= 0.2 && more('post', 'pre') ? 'after' : p - q >= 0.2 && p >= 0.4 && more('pre', 'post') ? 'more' : q >= 0.4 && p >= 0.4 ? 'always' : 'none';
  }
  return { cycles, verdict, items, clear };
}

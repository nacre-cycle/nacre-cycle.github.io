// « Ce qui a changé » (0.107) : les 6 derniers cycles contre ceux d'avant. Calcul pur, testé avec des carnets écrits au hasard (tests/changes.js).
// On ne dit un changement que si le hasard l'explique mal, et seulement si la personne notait autant avant que maintenant :
// sinon « nouveau symptôme » voudrait dire « nouveau, depuis que tu le notes ».
import { addDays, diff } from './core.ts';
import { painTold, type Analysis, type Cycle } from './cycles.ts';
import { FLOW_RANK, HORMONAL, shownMood, type State } from './model.ts';
import { fisher, welch } from './stat.ts';

export interface Change {
  k: 'len' | 'plen' | 'pain' | 'flow' | 'sym' | 'vary';
  up: boolean;
  a: number; b: number; // maintenant, avant : moyenne en jours, ou nombre de cycles
  na: number; nb: number; // sur combien de cycles
  id?: string; // 's:crampes' ou 'm:triste'
  c?: number; d?: number; // « vary » : le plus court et le plus long, avant
  w: number; // plus c'est grand, plus c'est net
}
export const NOW = 6, MIN = 10;
/** Cycles comparables : ni exclus, ni sous hormones, ni d'avant une naissance, et assez récents. */
export function comparable(s: State, a: Analysis): Cycle[] {
  if (HORMONAL.includes(s.profile.contra) || a.kind === 'pregnancy' || a.ptest || (a.lossAt && diff(a.lossAt, a.today) <= 60)) return [];
  const b = s.profile.birth, cs = a.cycles.filter((c) => !c.excluded && !c.flagged && !c.horm && (!b || c.start > b));
  return cs.length && diff(cs[cs.length - 1].next, a.today) <= 120 ? cs.slice(-(NOW + 12)) : [];
}
const mean = (v: number[]) => v.reduce((p, c) => p + c, 0) / v.length;
export function changes(s: State, a: Analysis): { list: Change[]; enough: boolean; before: number } {
  const cs = comparable(s, a), now = cs.slice(-NOW), old = cs.slice(0, -NOW);
  const real = (c: Cycle) => c.period.days.some((d) => { const x = s.days[d]; return !!x && ((!!x.flow && x.flow !== 'medium') || x.pain !== undefined || !!x.end); });
  if (cs.length < MIN) return { list: [], enough: false, before: old.length };
  const out: Change[] = [];
  const num = (k: 'len' | 'plen', f: (c: Cycle) => number, gap: number) => {
    const x = now.map(f), y = old.map(f), z = welch(x, y, 4), d = mean(x) - mean(y);
    if (Math.abs(z) >= 3.4 && Math.abs(d) >= gap) out.push({ k, up: d > 0, a: mean(x), b: mean(y), na: now.length, nb: old.length, w: Math.abs(z) });
  };
  num('len', (c) => c.length, 2);
  // La durée varie plus (ou moins) qu'avant : rapport des écarts, exigeant, et un écart qui se voit vraiment en jours.
  { const x = now.map((c) => c.length), y = old.map((c) => c.length), sd = (v: number[]) => Math.sqrt(v.reduce((p, c) => p + (c - mean(v)) ** 2, 0) / (v.length - 1)), sx = Math.max(1.5, sd(x)), sy = Math.max(1.5, sd(y)), rx = Math.max(...x) - Math.min(...x), ry = Math.max(...y) - Math.min(...y);
    if (!out.length && y.length >= 5) { const up = sx > sy, f = up ? (sx / sy) ** 2 : (sy / sx) ** 2; // Un seul cycle à part (fatigue, voyage) ne suffit pas : l'écart doit tenir sans lui.
      const trim = (v: number[]) => { const m = mean(v), k = v.reduce((p, c, i) => (Math.abs(c - m) > Math.abs(v[p] - m) ? i : p), 0); return v.filter((_, i) => i !== k); }, tx = Math.max(1.5, sd(up ? trim(x) : x)), ty = Math.max(1.5, sd(up ? y : trim(y))), hold = (up ? tx / ty : ty / tx) ** 2 >= 3;
      if (f >= 7 && hold && Math.abs(rx - ry) >= 6 && Math.max(rx, ry) >= 9) out.push({ k: 'vary', up, a: Math.min(...x), b: Math.max(...x), na: now.length, nb: old.length, w: 3.5, c: Math.min(...y), d: Math.max(...y) }); } }
  // Un jour de règles noté seul, sans la suite, ne dit rien de leur durée.
  const long = (c: Cycle) => c.period.len > 1;
  if (now.every((c) => long(c) && real(c)) && old.every((c) => long(c) && real(c))) num('plen', (c) => c.period.len, 1);
  // Oui ou non à chaque cycle : combien de fois maintenant, combien de fois avant. Plus on essaie de signes, plus on est exigeant.
  const tests: { k: Change['k']; id?: string; hit: (c: Cycle) => boolean; ok?: (c: Cycle) => boolean }[] = [];
  const days = (c: Cycle) => { const o: string[] = []; for (let d = addDays(c.start, -3); d < addDays(c.next, -3); d = addDays(d, 1)) if (s.days[d]) o.push(d); return o; };
  const memo = new Map(cs.map((c) => [c, days(c)]));
  const inPer = (d: string, c: Cycle) => d >= addDays(c.start, -1) && d <= c.period.end;
  tests.push({ k: 'pain', ok: (c) => painTold(s.days, addDays(c.start, -1), c.period.end), hit: (c) => memo.get(c)!.some((d) => inPer(d, c) && (s.days[d].pain || 0) >= 3) });
  tests.push({ k: 'flow', ok: real, hit: (c) => c.period.days.filter((d) => FLOW_RANK[s.days[d]?.flow || 'light'] >= FLOW_RANK.heavy).length >= 2 });
  // Autant de jours racontés avant que maintenant ? Sinon, pas de comparaison des signes.
  const told = (c: Cycle) => memo.get(c)!.filter((d) => { const x = s.days[d]; return !!x.sym?.length || !!x.mood?.length; }).length; // la douleur notée seule ne dit rien des autres signes
  const ta = mean(now.map(told)), tb = mean(old.map(told)), same = Math.min(ta, tb) >= 3 && Math.min(ta, tb) / Math.max(ta, tb) >= 0.7;
  if (same) {
    const n: Record<string, number> = {};
    for (const c of cs) for (const k of new Set(memo.get(c)!.flatMap((d) => [...(s.days[d].sym || []).map((x) => 's:' + x), ...shownMood(s.days[d].mood).map((x) => 'm:' + x)]))) n[k] = (n[k] || 0) + 1;
    for (const k of Object.keys(n)) if (n[k] >= 3) tests.push({ k: 'sym', id: k, hit: (c) => memo.get(c)!.some((d) => (k[0] === 's' ? s.days[d].sym : s.days[d].mood)?.includes(k.slice(2))) });
  }
  for (const x of tests) {
    const A = now.filter((c) => !x.ok || x.ok(c)), B = old.filter((c) => !x.ok || x.ok(c));
    if (A.length < 5 || B.length < 4) continue;
    const p = A.filter(x.hit).length, q = B.filter(x.hit).length, up = p / A.length > q / B.length;
    if (Math.abs(p / A.length - q / B.length) < 0.5) continue;
    const pv = up ? fisher(p, A.length, q, B.length) : fisher(q, B.length, p, A.length), need = x.k === 'sym' ? 0.05 / Math.max(3, tests.length - 2) : 0.02;
    if (pv < need) out.push({ k: x.k, id: x.id, up, a: p, b: q, na: A.length, nb: B.length, w: -Math.log10(pv) + (x.k === 'sym' ? 0 : 2) });
  }
  return { list: out.sort((x, y) => y.w - x.w).slice(0, 4), enough: true, before: old.length };
}

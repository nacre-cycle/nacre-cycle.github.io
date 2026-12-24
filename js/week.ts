// « Ta semaine à venir » (0.77) : pour chacun des 7 prochains jours, les chances de retrouver ce que la personne note d'habitude.
// On aligne chaque cycle passé sur son début (première moitié) ou sur les règles suivantes (seconde moitié), et on fait la moyenne
// sur toutes les dates possibles des prochaines règles (js/predict.ts). Calcul pur, testé.
import { addDays, diff } from './core.ts';
import type { Analysis, Cycle } from './cycles.ts';
import { symsOf, BLEED, shownMood, type State } from './model.ts';

export interface Row { k: string; p: number[]; max: number } // k : 's:crampes', 'm:humeur', 'pain' ou 'flow'
export function weekAhead(s: State, a: Analysis, days = 7): Row[] {
  if (a.kind !== 'normal' || !a.dist || !a.lastStart || a.wide) return [];
  // Seulement les cycles où quelque chose a été noté en plus des règles : un cycle vide ne dit pas « aucun symptôme ».
  const cs = a.cycles.filter((c) => !c.excluded && !c.flagged && !c.horm).slice(-8).filter((c) => { for (let d = c.start; d < c.next; d = addDays(d, 1)) { const x = s.days[d]; if (x?.sym?.length || x?.mood?.length || x?.pain) return true; } return false; });
  if (cs.length < 2) return [];
  const has = (d: string): string[] => { const x = s.days[d]; if (!x) return []; return [...symsOf(x).map((v) => 's:' + v), ...shownMood(x.mood).map((v) => 'm:' + v), ...((x.pain || 0) >= 2 ? ['pain'] : []), ...(x.flow && BLEED.includes(x.flow) ? ['flow'] : [])]; };
  // Pour chaque cycle : ce qui est noté au jour i depuis le début, et au jour j avant les règles suivantes (± 1 jour, à moitié).
  const len = (c: Cycle) => c.length;
  const table = cs.map((c) => { const m: Record<string, Set<number>> = {}; for (let i = 0; i < len(c); i++) for (const k of has(addDays(c.start, i))) (m[k] ||= new Set()).add(i); return { L: len(c), m }; });
  const keys = [...new Set(table.flatMap((x) => Object.keys(x.m)))];
  const at = (set: Set<number> | undefined, i: number) => (!set ? 0 : set.has(i) ? 1 : set.has(i - 1) || set.has(i + 1) ? 0.4 : 0);
  const memo: Record<string, number> = {};
  const rate = (k: string, i: number, back: boolean) => (memo[`${k}|${i}|${back}`] ??= table.reduce((p, c) => p + at(c.m[k], back ? c.L - i : i), 0) / (table.length + 0.5));
  const g = diff(a.lastStart, a.today);
  // Règles en cours : les jours déjà notés de ce cycle comptent, la date de fin suit l'habitude (alignement sur le début).
  const rows = keys.map((k) => {
    const p = Array.from({ length: days }, (_, n) => {
      const i = g + n;
      let sum = 0;
      a.dist!.forEach((w, L) => { if (w > 0.0005) sum += w * (i >= L ? rate(k, i - L, false) : k === 'flow' && !a.inPeriod && i <= L / 2 ? 0 : i <= L / 2 ? rate(k, i, false) : rate(k, L - i, true)); });
      return sum;
    });
    return { k, p, max: Math.max(...p) };
  });
  const order = (r: Row) => (r.k === 'flow' ? 2 : 0) + r.max;
  // Un signe noté au hasard toute l'année n'est pas une prévision : il faut nettement plus que d'habitude, un jour précis ou sur la semaine.
  const told = table.reduce((n, c) => n + c.L, 0), usual = (k: string) => table.reduce((n, c) => n + (c.m[k]?.size || 0), 0) / Math.max(1, told);
  const clear = (r: Row) => { const u = usual(r.k), wk = 1 - r.p.reduce((q, x) => q * (1 - x), 1), base = 1 - (1 - u) ** days; return (r.max >= 0.5 && r.max >= 1.8 * u) || (r.max >= 0.25 && wk >= 0.5 && wk >= base + 0.25); };
  return rows.filter((r) => (r.k === 'flow' ? a.inPeriod && r.max >= 0.2 : clear(r))).sort((x, y) => order(y) - order(x)).slice(0, 4);
}
/** 0 rien · 1 possible (20 %) · 2 probable (50 %) · 3 presque à chaque cycle (75 %). */
export const level = (p: number) => (p >= 0.75 ? 3 : p >= 0.5 ? 2 : p >= 0.2 ? 1 : 0);

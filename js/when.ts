// Calculs de dates purs (sans affichage), testés par tests/run.js : rappels personnalisés, prévisions à 12 cycles, moments.
import { addDays, diff } from './core.ts';
import type { Analysis } from './cycles.ts';

/** Fenêtres des 12 prochaines règles : centre + n × durée, marge qui s'élargit (2 jours par cycle, plafonnée à 10). */
export function forecast(a: Analysis, n = 12) {
  if (!a.center || a.kind !== 'normal') return [];
  const out: { k: number; from: string; to: string; center: string }[] = [];
  for (let k = 0; k < n; k++) {
    const c = addDays(a.center, k * a.len);
    const h = Math.min(10, a.half + 2 * k);
    out.push({ k, from: addDays(c, -h), to: addDays(c, h), center: c });
  }
  return out;
}


export type RemRep = 'none' | 'week' | 'month' | 'cycle';
export interface MyRem { id: string; label: string; rep: RemRep; date: string; cd?: number; done?: string[] }

const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate();

/** Le rappel tombe-t-il ce jour-là ? */
export function occursOn(r: MyRem, d: string, a: Analysis | null): boolean {
  if (r.rep === 'cycle') {
    if (!a || a.kind !== 'normal' || !a.lastStart || !r.cd || d < a.lastStart) return false;
    const len = Math.max(15, Math.round(a.len || 28));
    return (diff(a.lastStart, d) % len) + 1 === r.cd;
  }
  if (d < r.date) return false;
  if (r.rep === 'none') return d === r.date;
  if (r.rep === 'week') return diff(r.date, d) % 7 === 0;
  // Chaque mois, le même jour (ou le dernier jour du mois s'il est plus court).
  const [, , dd] = r.date.split('-').map(Number);
  const [y, m, x] = d.split('-').map(Number);
  return x === Math.min(dd, daysIn(y, m));
}


export interface Moment { id: string; label: string; from: string; to: string }
export type Level = 'high' | 'mid' | 'low' | 'none' | 'unknown';

/** Probabilité (0 à 1) que des règles touchent l'événement, et la fenêtre concernée. */
export function momentRisk(m: Moment, a: Analysis): { p: number; win: { from: string; to: string } | null } {
  const fc = forecast(a, 14);
  if (!fc.length) return { p: -1, win: null };
  const L = Math.max(2, Math.round(a.periodLen || 5));
  let best = 0, win: { from: string; to: string } | null = null;
  for (const w of fc) {
    const h = diff(w.from, w.center);
    let tot = 0, hit = 0;
    for (let s = w.from; s <= w.to; s = addDays(s, 1)) {
      const wt = h + 1 - Math.abs(diff(w.center, s));
      tot += wt;
      const e = addDays(s, L - 1);
      if (s <= m.to && e >= m.from) hit += wt;
    }
    const p = tot ? hit / tot : 0;
    if (p > best) { best = p; win = { from: w.from, to: addDays(w.to, L - 1) }; }
  }
  return { p: best, win };
}


/** Jour du cycle d'une date (passée : depuis les dernières règles ; future : cycles estimés). */
export function cycleDay(a: Analysis, d: string, today: string): number | null {
  const starts = a.periods.map((p) => p.start).filter((x) => x <= d);
  if (!starts.length) return null;
  const n = diff(starts[starts.length - 1], d) + 1;
  if (d <= today || a.kind !== 'normal') return n;
  const len = Math.max(15, Math.round(a.len || 28));
  return ((n - 1) % len) + 1;
}

// Calculs de dates purs (sans affichage), testés par tests/run.js : rappels personnalisés, prévisions à 12 cycles, moments.
import { addDays, diff } from './core.ts';
import { later, type Analysis, type Cycle, painTold } from './cycles.ts';
import type { Day, State } from './model.ts';

/** 0.70.27 : peut-on situer une phase (folliculaire, lutéale…) hors règles ? Non en périménopause, sous testostérone,
 * avec des cycles très variables ou pendant un retard : l'ovulation n'y est pas estimable, la phase serait inventée.
 * Une montée de température confirmée reste une vraie information. */
export const phaseKnown = (s: State, a: Analysis) => !a.ptest && (!!a.ovuConfirmed || !(s.profile.mode === 'perimenopause' || s.profile.mode === 'hormone' || a.wide || a.late >= 5));

/** Fenêtres des 12 prochaines règles : l'incertitude s'accumule d'un cycle à l'autre (0.71). */
export function forecast(a: Analysis, n = 12) {
  if (!a.center || a.kind !== 'normal') return [];
  const out: { k: number; from: string; to: string; center: string; sd: number }[] = [];
  for (let k = 0; k < n; k++) out.push(k ? { k, ...later(a, k) } : { k, from: a.next!.from, to: a.next!.to, center: a.center, sd: a.half / 1.15 });
  return out;
}


/** Chance (0 à 1) d'avoir ses règles un jour à venir : dates possibles × durée habituelle (0.81). */
const bleedMemo = new WeakMap<Analysis, { m: Map<string, number>; fc: ReturnType<typeof forecast> }>();
export function bleedChance(a: Analysis, d: string): number {
  if (a.kind !== 'normal' || !a.lastStart || !a.center || !a.dist || d < a.today) return 0; // sans estimation du jour, rien pour la suite non plus
  let memo = bleedMemo.get(a);
  if (!memo) bleedMemo.set(a, memo = { m: new Map(), fc: forecast(a, 14).slice(1) });
  const { m, fc } = memo;
  const hit = m.get(d);
  if (hit !== undefined) return hit;
  const L = Math.max(2, Math.round(a.periodLen || 5)), i = diff(a.lastStart, d);
  let p = a.inPeriod && i < L ? 0.9 : 0;
  if (a.dist) for (let k = Math.max(0, i - L + 1); k <= i && k < a.dist.length; k++) p += a.dist[k];
  // Cycles suivants : autour de chaque centre, de plus en plus étalé.
  for (const w of fc) {
    const off = diff(w.center, d);
    if (off < -4 * w.sd || off > 4 * w.sd + L) continue;
    for (let k = 0; k < L; k++) p += Math.exp(-(((off - k) / w.sd) ** 2) / 2) / (w.sd * 2.5066);
  }
  p = Math.min(1, p);
  m.set(d, p);
  return p;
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
  // Règles en cours : les jours qui restent d'après la durée habituelle.
  if (a.inPeriod && a.lastStart && m.from <= addDays(a.lastStart, L - 1) && m.to >= a.today) { best = 0.9; win = { from: a.lastStart, to: addDays(a.lastStart, L - 1) }; }
  for (const w of fc) {
    // Prochaines règles : les chances du jour (mises à jour en cas de retard), pas la fourchette figée.
    if (w.k === 0 && a.dist && a.lastStart) {
      let p = 0;
      a.dist.forEach((x, i) => { if (x > 1e-6) { const s = addDays(a.lastStart!, i); if (s <= m.to && addDays(s, L - 1) >= m.from) p += x; } });
      if (p > best) { best = p; win = { from: w.from, to: addDays(w.to, L - 1) }; }
      continue;
    }
    let tot = 0, hit = 0;
    for (let s = w.from; s <= w.to; s = addDays(s, 1)) {
      const wt = Math.exp(-((diff(w.center, s) / w.sd) ** 2) / 2);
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

/** Avant / après une date (Nacre+, 0.57) : moyennes des cycles complets commencés avant et après. */
/** `told` : cycles où l'on a noté au moins un symptôme, une humeur ou une douleur : seuls ceux-là disent quelque chose des symptômes. */
export interface Side { n: number; told: number; len: number | null; plen: number | null; pain: number | null; painDays: number | null; heavy: number | null; sym: Record<string, number> }
export function beforeAfter(cycles: Cycle[], days: Record<string, Day>, date: string): { before: Side; after: Side } {
  const side = (cs: Cycle[]): Side => {
    const avg = (f: (c: Cycle) => number, on = cs) => (on.length ? Math.round((on.reduce((t, c) => t + f(c), 0) / on.length) * 10) / 10 : null);
    const sym: Record<string, number> = {};
    const spoke = cs.filter((c) => { for (let d = c.start; d < c.next; d = addDays(d, 1)) { const x = days[d]; if (x && (x.sym?.length || x.mood?.length || x.pain !== undefined)) return true; } return false; });
    const hurt = cs.filter((c) => painTold(days, c.period.start, addDays(c.period.end, 1)));
    for (const c of cs) {
      const seen = new Set<string>();
      for (let d = c.start; d < c.next; d = addDays(d, 1)) for (const k of days[d]?.sym || []) seen.add(k);
      for (const k of seen) sym[k] = (sym[k] || 0) + 1;
    }
    const inPeriod = (c: Cycle, f: (x: Day) => boolean) => { let n = 0; for (let d = c.period.start; d <= c.period.end; d = addDays(d, 1)) if (days[d] && f(days[d])) n++; return n; };
    return {
      n: cs.length,
      told: spoke.length,
      len: avg((c) => c.length),
      plen: avg((c) => c.period.len),
      pain: avg((c) => { let m = 0; for (let d = c.period.start; d <= addDays(c.period.end, 1); d = addDays(d, 1)) m = Math.max(m, days[d]?.pain || 0); return m; }, hurt),
      painDays: avg((c) => inPeriod(c, (x) => (x.pain || 0) >= 2), hurt),
      heavy: avg((c) => inPeriod(c, (x) => x.flow === 'heavy' || x.flow === 'xheavy')),
      sym,
    };
  };
  const ok = cycles.filter((c) => !c.excluded && !c.flagged);
  return { before: side(ok.filter((c) => c.next <= date).slice(-6)), after: side(ok.filter((c) => c.start >= date).slice(0, 6)) };
}

/* ---------- Stock de plaquettes (0.65) ---------- */
// Plaquettes de 28 jours. Renvoie ce qu'il reste aujourd'hui (celle en cours comprise) et le dernier comprimé actif.
export function pillLeft(stock: { n: number; from: string }, active: number, today: string): { left: number; lastPill: string } {
  const used = Math.floor(diff(stock.from, today) / 28);
  return { left: stock.n - Math.max(0, used), lastPill: addDays(stock.from, (stock.n - 1) * 28 + active - 1) };
}
/** Plaquette de 28 jours en cours : comprimés actifs (21, 24 ou 28 en continu) et jour dans la plaquette. */
export function packInfo(regimen: string | undefined, packStart: string | undefined, today: string): { active: number; day: number } | null {
  if (!packStart || diff(packStart, today) < 0) return null;
  const active = regimen === '24_4' ? 24 : regimen === 'cont' ? 28 : 21;
  return { active, day: (diff(packStart, today) % 28) + 1 };
}

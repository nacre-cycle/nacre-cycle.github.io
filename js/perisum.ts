// Périménopause (0.80) : mois sans règles et évolution des signes. Calcul pur, testé.
import { diff } from './core.ts';
import type { Analysis } from './cycles.ts';
import { HARD_MOODS } from './pmssum.ts';
import type { State } from './model.ts';

export interface PeriMonth { m: string; hot: number; night: number; sleep: number; mood: number; logged: number } // jours par mois
export interface Peri { days: number | null; months: number; full: boolean; back: boolean; jump: number; gaps: number[]; rows: PeriMonth[] }

/** Mois entiers écoulés entre deux dates (15 janvier → 14 février : 0 ; → 15 février : 1). */
export function monthsBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number);
  return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0));
}
export function periSummary(s: State, a: Analysis, n = 6): Peri {
  const bled = a.periods.length ? a.periods[a.periods.length - 1].end : a.lastStart, lastEnd = a.drySince && (!bled || bled < a.drySince) ? a.drySince : bled; // un traitement les arrêtait : les mois se comptent depuis sa fin
  const end = a.lossAt && (!lastEnd || lastEnd < a.lossAt) ? a.lossAt : lastEnd; // les mois de grossesse ne sont pas des mois sans règles
  const rows: PeriMonth[] = [];
  const [y, m] = a.today.split('-').map(Number);
  for (let i = n - 1; i >= 0; i--) { const t = y * 12 + (m - 1) - i; rows.push({ m: `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`, hot: 0, night: 0, sleep: 0, mood: 0, logged: 0 }); }
  const at = Object.fromEntries(rows.map((r) => [r.m, r]));
  for (const d in s.days) {
    const r = at[d.slice(0, 7)];
    if (!r || d > a.today) continue;
    const x = s.days[d];
    if (x.flow || x.hot || x.night || x.sleep || x.sym?.length || x.mood?.length) r.logged++; // une tension seule n'est pas un jour de suivi des signes
    if (x.hot || x.sym?.includes('hotflash')) r.hot++;
    if (x.night) r.night++;
    if (x.sleep === 1 || x.sym?.includes('insomnia')) r.sleep++;
    if (x.mood?.some((k) => k !== 'dark' && HARD_MOODS.includes(k))) r.mood++;
  }
  const months = end ? monthsBetween(end, a.today) : 0;
  const gaps = a.cycles.filter((c) => !c.excluded).slice(-6).map((c) => c.length);
  // Un saignement après 12 mois sans règles n'est pas un simple « retour » : à signaler (NHS, saignement après la ménopause).
  const ps = a.periods, back = ps.length >= 2 && months < 12 && diff(ps[ps.length - 2].end, ps[ps.length - 1].start) >= 365;
  return { back, jump: Math.max(0, ...gaps.slice(1).map((g, i) => Math.abs(g - gaps[i]))), days: end ? diff(end, a.today) : null, months, full: months >= 12, gaps, rows };
}

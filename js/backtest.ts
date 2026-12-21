// « Tes prévisions passées » (0.62) : pour chacune de tes dernières règles, ce que Nacre aurait prévu la veille,
// avec seulement les données d'avant. Calcul pur (testé) : on ne montre jamais une précision qu'on n'a pas mesurée.
import { addDays, diff } from './core.ts';
import { analyze, type Analysis } from './cycles.ts';
import type { State } from './model.ts';

export interface Check { start: string; from: string; to: string; off: number } // off : 0 dans la fourchette, sinon jours d'écart (+ en retard, − en avance)

export function backtest(s: State, a: Analysis, max = 8): Check[] {
  const out: Check[] = [];
  for (const p of a.periods.slice(-max - 1).slice(1)) {
    const prev = addDays(p.start, -1);
    const ls = s.profile.lastStart && s.profile.lastStart < p.start ? s.profile.lastStart : undefined;
    const b = analyze({ ...s, profile: { ...s.profile, lastStart: ls } }, prev);
    if (b.kind !== 'normal' || !b.next || b.basis !== 'history') continue;
    const off = p.start < b.next.from ? -diff(p.start, b.next.from) : p.start > b.next.to ? diff(b.next.to, p.start) : 0;
    out.push({ start: p.start, from: b.next.from, to: b.next.to, off });
  }
  return out;
}

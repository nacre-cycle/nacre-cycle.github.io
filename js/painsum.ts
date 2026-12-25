// Synthèse de la douleur sur une période (0.73). Calcul pur, testé par tests/run.js.
import { addDays } from './core.ts';
import { lochiaEnd, type Analysis } from './cycles.ts';
import type { State } from './model.ts';

export interface PainSum {
  days: number; strong: number; // jours avec douleur, dont forte
  told: number; // jours où la gêne a été précisée (sinon, on ne sait pas)
  meds: number; // jours avec antidouleur ou anti-inflammatoire, douleur notée ou non
  stopped: number; // jours où des activités ont été annulées, ou au lit
  apart: number; // les mêmes, enceinte ou après une naissance ou une perte : « hors des règles » ne voudrait rien dire
  outside: number; // jours de douleur moyenne ou forte en dehors des règles (et de la veille)
  zones: Record<string, number>; kind: Record<string, number>; when: Record<string, number>;
  relief: [number, number, number, number]; // [–, non, un peu, oui]
  byCycle: { start: string; days: number; strong: number }[];
}
export function painSummary(s: State, a: Analysis, from: string, to: string): PainSum {
  const p: PainSum = { days: 0, strong: 0, told: 0, meds: 0, stopped: 0, apart: 0, outside: 0, zones: {}, kind: {}, when: {}, relief: [0, 0, 0, 0], byCycle: [] };
  const inc = (o: Record<string, number>, ks?: string[]) => { for (const k of ks || []) o[k] = (o[k] || 0) + 1; };
  const starts = a.periods.map((x) => x.start).filter((x) => x <= to);
  const by: Record<string, { start: string; days: number; strong: number }> = {};
  for (const st of starts) if (st >= from) by[st] = { start: st, days: 0, strong: 0 };
  const spans = a.periods.filter((q) => q.end >= addDays(from, -1)).map((q) => ({ from: addDays(q.start, -1), to: q.end, start: q.start }));
  // Enceinte, dans les semaines qui suivent une naissance ou une perte : la douleur n'est pas « en dehors des règles », elle a d'autres causes.
  const b = s.profile.birth, le = lochiaEnd(s), preg = a.kind === 'pregnancy' ? a.pregRef || '0' : '';
  const apart = (d: string) => (!!b && d >= addDays(b, -280) && d <= (le || addDays(b, 42))) || (!!preg && d >= preg) || (!!a.lossAt && d >= addDays(a.lossAt, -7) && d <= addDays(a.lossAt, 21));
  for (const d of Object.keys(s.days).sort()) {
    if (d < from || d > to) continue;
    const x = s.days[d];
    if (x.meds?.some((m) => m === 'painkiller' || m === 'antiinflam')) p.meds++;
    if (!((x.pain || 0) > 0)) continue;
    p.days++;
    if (x.pain! >= 3) p.strong++;
    if (x.painImpact !== undefined) p.told++;
    if ((x.painImpact || 0) >= 2) p.stopped++;
    if (x.pain! >= 2 && apart(d)) p.apart++;
    if (x.pain! >= 2 && !apart(d) && !spans.some((q) => d >= q.from && d <= q.to)) p.outside++;
    inc(p.zones, x.painAreas); inc(p.kind, x.painKind); inc(p.when, x.painWhen);
    if (x.painRelief && x.painRelief >= 1 && x.painRelief <= 3) p.relief[x.painRelief]++;
    let st = ''; for (const q of spans) { if (q.from > d) break; st = q.start; }
    if (st && by[st]) { by[st].days++; if (x.pain! >= 3) by[st].strong++; }
  }
  p.byCycle = Object.values(by).slice(-12);
  return p;
}

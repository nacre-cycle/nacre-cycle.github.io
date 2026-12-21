// Calcul des cycles et des prévisions (cahier des charges §5 et §6). Fonctions pures, testées dans tests/run.js.
import { addDays, clamp, diff, median } from './core.ts';
import { BLEED, FLOW_RANK, HORMONAL, type Day, type State } from './model.ts';

export interface Period { start: string; end: string; len: number; days: string[] }
export interface Cycle {
  start: string;
  next: string;
  length: number;
  period: Period;
  flagged: boolean; // durée inhabituelle (« saisie oubliée ? »)
  excluded: boolean; // exclu du calcul (confirmé par l'utilisatrice)
}
export type Confidence = 'high' | 'mid' | 'low';
export type Kind = 'none' | 'normal' | 'pack' | 'suppressed' | 'pregnancy' | 'postpartum';

export interface Window { from: string; to: string }
export interface Analysis {
  today: string;
  periods: Period[];
  cycles: Cycle[]; // cycles complets, du plus ancien au plus récent
  used: Cycle[]; // cycles utilisés pour la prévision
  lastStart: string | null;
  cycleDay: number | null;
  inPeriod: boolean;
  periodDay: number | null;
  kind: Kind;
  len: number; // durée de cycle retenue
  periodLen: number;
  half: number; // demi-fourchette (jours)
  wide: boolean; // cycles très variables
  confidence: Confidence;
  basis: 'history' | 'declared' | 'default';
  next: Window | null; // prochaines règles
  center: string | null;
  late: number; // jours après la fin de la fourchette
  upcoming: Window[]; // 3 cycles suivants (calendrier)
  fertile: Window | null;
  ovulation: Window | null;
  fertileReason: string | null; // pourquoi la fenêtre est masquée
  fertileProvisional: boolean; // moins de 2 cycles complets : marge élargie, « provisoire »
  ovuConfirmed: string | null; // conception : montée de température détectée
  lhPositive: string | null;
  pack: { day: number; active: number; breakStart: string; breakEnd: string; inBreak: boolean } | null;
  pregnancyWeek: number | null;
  daysSinceLast: number | null;
  recentStop: boolean;
}

const isBleed = (d: Day | undefined) => !!d?.flow && BLEED.includes(d.flow);

/** Regroupe les jours de saignement en règles (un jour sans saignement au milieu est toléré). */
export function periods(days: Record<string, Day>): Period[] {
  const ds = Object.keys(days).filter((k) => isBleed(days[k])).sort();
  const out: Period[] = [];
  for (const d of ds) {
    const last = out[out.length - 1];
    if (last && diff(last.end, d) <= 2) {
      last.end = d;
      last.days.push(d);
    } else out.push({ start: d, end: d, len: 1, days: [d] });
  }
  for (const p of out) p.len = diff(p.start, p.end) + 1;
  return out;
}

export function cycles(ps: Period[], excluded: string[] = [], kept: string[] = []): Cycle[] {
  const cs: Cycle[] = [];
  for (let i = 0; i + 1 < ps.length; i++) {
    cs.push({ start: ps[i].start, next: ps[i + 1].start, length: diff(ps[i].start, ps[i + 1].start), period: ps[i], flagged: false, excluded: false });
  }
  const med = median(cs.slice(-12).map((c) => c.length));
  for (const c of cs) {
    c.flagged = !kept.includes(c.start) && (c.length < 0.5 * med || c.length > 1.7 * med);
    c.excluded = excluded.includes(c.start);
  }
  return cs;
}

/** Médiane pondérée : les 3 derniers cycles comptent double. */
export function weightedMedian(lengths: number[]) {
  const xs = [...lengths, ...lengths.slice(-3)];
  return median(xs);
}

/** Écart absolu médian. */
export const mad = (xs: number[]) => {
  const m = median(xs);
  return median(xs.map((x) => Math.abs(x - m)));
};

const age = (s: State, today: string) => (s.profile.birthYear ? Number(today.slice(0, 4)) - s.profile.birthYear : null);
export const isTeen = (s: State, today: string) => {
  const a = age(s, today);
  return a !== null && a < 18;
};
export const getAge = age;

/** Montée de température (règle des 3 au-dessus des 6) : premier jour haut, ou null. */
export function tempShift(days: Record<string, Day>, from: string, to: string): string | null {
  const pts: { d: string; t: number }[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) if (typeof days[d]?.temp === 'number' && !days[d].tempOut) pts.push({ d, t: days[d].temp! });
  for (let i = 6; i + 2 < pts.length; i++) {
    const base = Math.max(...pts.slice(i - 6, i).map((p) => p.t));
    const three = pts.slice(i, i + 3);
    if (three.every((p) => p.t > base) && three[2].t >= base + 0.2) return pts[i].d;
  }
  return null;
}

export function analyze(s: State, today: string): Analysis {
  const p = s.profile;
  // Un saignement daté après aujourd'hui (import, horloge, fuseau horaire) ne compte pas.
  const past: Record<string, Day> = {};
  for (const k in s.days) if (k <= today) past[k] = s.days[k];
  const ps = periods(past);
  const all = cycles(ps, s.cycles.excluded, s.cycles.kept);
  // Après un accouchement, seuls les cycles qui suivent comptent.
  const after = p.mode === 'postpartum' && p.birth ? p.birth : null;
  // Les saignements des 6 semaines qui suivent l'accouchement ne sont pas des règles.
  const relevant = all.filter((c) => !after || c.start > addDays(after, 42));
  // Un cycle inhabituel (règles oubliées ?) ne compte que si l'utilisatrice l'a confirmé.
  const used = relevant.filter((c) => !c.excluded && !c.flagged).slice(-12);
  const lastP = ps.length ? ps[ps.length - 1] : null;
  let lastStart = lastP?.start ?? null;
  // Date déclarée au premier lancement : seulement tant qu'aucune règle n'est notée.
  if (p.lastStart && !lastStart && p.lastStart <= today) lastStart = p.lastStart;

  const a: Analysis = {
    today, periods: ps, cycles: all, used, lastStart,
    cycleDay: lastStart ? diff(lastStart, today) + 1 : null,
    inPeriod: false, periodDay: null,
    kind: 'normal', len: 28, periodLen: 5, half: 5, wide: false, confidence: 'low', basis: 'default',
    next: null, center: null, late: 0, upcoming: [], fertile: null, ovulation: null, fertileReason: null, fertileProvisional: false,
    ovuConfirmed: null, lhPositive: null, pack: null, pregnancyWeek: null,
    daysSinceLast: lastStart ? diff(lastStart, today) : null, recentStop: false,
  };

  // Durée des règles : médiane des 6 dernières (règles terminées), sinon la durée déclarée.
  const donePeriods = ps.filter((x) => diff(x.end, today) >= 2).slice(-6);
  a.periodLen = donePeriods.length ? Math.round(median(donePeriods.map((x) => x.len))) : p.periodLen || 5;
  // Règles en cours : saignement noté hier ou aujourd'hui, ou encore dans la durée habituelle (tant que ce n'est pas déclaré fini).
  if (lastP && s.periodDone !== lastP.start) {
    const since = diff(lastP.start, today);
    if (since >= 0 && since < 15 && (diff(lastP.end, today) <= 1 || since < Math.max(3, a.periodLen))) {
      a.inPeriod = true;
      a.periodDay = since + 1;
    }
  }

  if (p.mode === 'pregnancy') {
    a.kind = 'pregnancy';
    const ref = p.pregStart || lastStart;
    a.pregnancyWeek = ref ? Math.floor(diff(ref, today) / 7) : null;
    return a;
  }
  if (p.mode === 'postpartum' && after && !ps.some((x) => x.start > addDays(after, 42))) {
    // Pas encore de retour de règles (les saignements des 6 premières semaines ne comptent pas comme des règles).
    a.kind = 'postpartum';
    return a;
  }

  // Traitement hormonal (testostérone par exemple) : sans saignement depuis 90 jours, pas de prévision ;
  // sinon prévisions larges, et jamais de fenêtre fertile (l'ovulation reste possible mais n'est pas estimable).
  if (p.mode === 'hormone' && (!lastStart || diff(lastStart, today) > 90)) {
    a.kind = 'suppressed';
    a.fertileReason = 'hormone';
    return a;
  }
  const hormonal = HORMONAL.includes(p.contra);
  const cyclic = (p.contra === 'pill' || p.contra === 'ring' || p.contra === 'patch') && p.regimen && p.regimen !== 'cont';
  if (hormonal && !cyclic) {
    a.kind = 'suppressed';
    a.fertileReason = 'hormonal';
    return a;
  }
  if (cyclic) {
    a.kind = 'pack';
    a.fertileReason = 'hormonal';
    if (p.packStart) {
      const active = p.regimen === '24_4' ? 24 : 21;
      const k = Math.floor(diff(p.packStart, today) / 28);
      const start = addDays(p.packStart, Math.max(0, k) * 28);
      const day = diff(start, today) + 1;
      const breakStart = addDays(start, active);
      const breakEnd = addDays(start, 27);
      a.pack = { day, active, breakStart, breakEnd, inBreak: day > active };
      // Saignement de privation : en général 1 à 4 jours après le début de la pause.
      const bs = day > active + 4 ? addDays(breakStart, 28) : breakStart;
      a.next = { from: addDays(bs, 1), to: addDays(bs, 4) };
      a.center = addDays(bs, 2);
      a.confidence = 'mid';
    }
    return a;
  }

  if (!lastStart) {
    a.kind = 'none';
    return a;
  }

  // Durée retenue et fourchette.
  const lengths = used.map((c) => c.length);
  if (lengths.length >= 2) {
    a.basis = 'history';
    a.len = Math.round(weightedMedian(lengths));
    const spread = 1.5 * mad(lengths);
    a.wide = spread > 10;
    a.half = clamp(Math.round(spread), 2, 10);
    a.confidence = lengths.length >= 4 && a.half <= 3 ? 'high' : a.half <= 6 ? 'mid' : 'low';
  } else {
    a.basis = p.cycleLen ? 'declared' : 'default';
    a.len = lengths.length === 1 ? Math.round((lengths[0] + (p.cycleLen || lengths[0])) / 2) : p.cycleLen || 28;
    a.half = p.variable || p.irregular || p.mode === 'hormone' ? 7 : 5;
    a.confidence = 'low';
  }
  // Traitement hormonal : les cycles d'avant ne disent pas grand-chose de la suite, fourchette large et confiance faible.
  if (p.mode === 'hormone') { a.half = Math.max(a.half, 7); a.confidence = 'low'; }
  // Arrêt récent d'une contraception hormonale : confiance faible pendant 3 cycles.
  if (p.contraStop && diff(p.contraStop, today) >= 0) {
    const since = all.filter((c) => c.start >= p.contraStop!).length;
    if (since < 3) {
      a.recentStop = true;
      a.confidence = 'low';
    }
  }
  if (after && relevant.length < 3) a.confidence = 'low';

  a.center = addDays(lastStart, a.len);
  a.next = { from: addDays(a.center, -a.half), to: addDays(a.center, a.half) };
  a.late = Math.max(0, diff(a.next.to, today));
  for (let k = 1; k <= 3; k++) {
    const c = addDays(a.center, k * a.len);
    const h = Math.min(14, a.half + 2 * k);
    a.upcoming.push({ from: addDays(c, -h), to: addDays(c, h) });
  }

  // Fenêtre fertile et ovulation estimées (jamais de « jours sûrs »).
  const conception = p.mode === 'conception';
  if (!s.settings.fertile) a.fertileReason = 'off';
  else if (p.mode === 'perimenopause') a.fertileReason = 'peri';
  else if (p.mode === 'hormone') a.fertileReason = 'hormone';
  else if (a.wide && !conception) a.fertileReason = 'wide';
  if (!a.fertileReason) {
    // Phase lutéale ≈ 13 jours (Bull 2019) : ovulation ≈ 13 jours avant la date centrale des prochaines règles,
    // avec une marge qui grandit avec l'incertitude des cycles (± 1 jour + la moitié de la fourchette).
    // Moins de 2 cycles complets : fenêtre provisoire (durée déclarée ou 28 jours), marge de 3 jours autour de l'ovulation (1 + 2).
    a.fertileProvisional = lengths.length < 2;
    const m = a.fertileProvisional ? 3 : 1 + Math.round(a.half / 2);
    let ov: Window = { from: addDays(a.center, -13 - m), to: addDays(a.center, -13 + m) };
    const cycleEnd = addDays(a.next.to, 0);
    if (conception) {
      // Test d'ovulation positif : ovulation dans les 1 à 2 jours. Montée de température : ovulation la veille.
      const lh = Object.keys(s.days).filter((d) => d >= lastStart! && d <= today && s.days[d].lh === 'pos').sort();
      if (lh.length) {
        a.lhPositive = lh[lh.length - 1];
        ov = { from: addDays(a.lhPositive, 1), to: addDays(a.lhPositive, 2) };
      }
      const shift = tempShift(s.days, lastStart, today);
      if (shift) {
        a.ovuConfirmed = addDays(shift, -1);
        ov = { from: a.ovuConfirmed, to: a.ovuConfirmed };
      }
    }
    // Cycles courts : la fenêtre peut commencer juste après les règles ; on la raccourcit au lieu de la cacher.
    const floor = addDays(lastStart, 1);
    if (ov.from <= cycleEnd && ov.to > lastStart) {
      if (ov.from < floor) ov = { from: floor, to: ov.to };
      a.ovulation = ov;
      const f = addDays(ov.from, -5);
      a.fertile = { from: f < floor ? floor : f, to: ov.to };
    }
  }
  return a;
}

/** Statistiques simples (onglet Historique). */
export function stats(s: State, a: Analysis) {
  const cs = a.cycles.filter((c) => !c.excluded).slice(-12);
  const lens = cs.map((c) => c.length);
  const pl = a.periods.filter((x) => diff(x.end, a.today) >= 2).slice(-12).map((x) => x.len);
  const count: Record<string, number> = {};
  const since = cs.length ? cs[0].start : '0000';
  for (const d in s.days) if (d >= since) for (const k of s.days[d].sym || []) count[k] = (count[k] || 0) + 1;
  const top = Object.entries(count).sort((x, y) => y[1] - x[1]).slice(0, 5);
  return {
    n: lens.length,
    avgCycle: lens.length ? Math.round(lens.reduce((x, y) => x + y, 0) / lens.length) : null,
    avgPeriod: pl.length ? Math.round((pl.reduce((x, y) => x + y, 0) / pl.length) * 10) / 10 : null,
    min: lens.length ? Math.min(...lens) : null,
    max: lens.length ? Math.max(...lens) : null,
    top,
  };
}

/** Le flux le plus fort de règles données. */
export const maxFlow = (s: State, p: Period) => p.days.reduce((m, d) => Math.max(m, FLOW_RANK[s.days[d]?.flow || 'light']), 0);
export const maxPain = (s: State, from: string, to: string) => {
  let m = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) m = Math.max(m, s.days[d]?.pain || 0);
  return m;
};

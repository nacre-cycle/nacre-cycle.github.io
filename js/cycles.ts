// Calcul des cycles et des prévisions (cahier des charges §5 et §6). Fonctions pures, testées dans tests/run.js.
import { afterWomb, noWomb } from './womb.ts';
import { BACK, drySpan } from './dry.ts';
import { addDays, clamp, diff, median } from './core.ts';
import { fit, fromOvulation, given, lengthDist, lutealOf, mass, quantile, shortest, type Dist, type Prior } from './predict.ts';
import { betweenOf } from './between.ts';
import { BLEED, FLOW_RANK, HORMONAL, type Day, type State } from './model.ts';
import { near, tempOff } from './tempera.ts';

export interface Period { start: string; end: string; len: number; days: string[]; run: number; faint?: boolean } // faint : un ou deux jours légers seulement
export interface Cycle {
  start: string;
  next: string;
  length: number;
  period: Period;
  flagged: boolean; // durée inhabituelle (« saisie oubliée ? »)
  excluded: boolean; // exclu du calcul (confirmé par l'utilisatrice)
  mid?: string; // un ou deux jours légers au milieu : saignement entre les règles, pas de nouvelles règles
  horm?: boolean; // sous contraception hormonale depuis arrêtée : ne compte ni dans la prévision ni dans les moyennes
}
export type Confidence = 'high' | 'mid' | 'low';
export type Kind = 'none' | 'normal' | 'pack' | 'suppressed' | 'pregnancy' | 'postpartum';

export interface Window { from: string; to: string }
export interface Analysis {
  today: string;
  periods: Period[];
  between?: Period[]; // saignements entre les règles, sous anneau, patch ou pilule (between.ts) ; absent s'il n'y en a pas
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
  pack: { day: number; active: number; breakStart: string; breakEnd: string; inBreak: boolean; follows: boolean; /** Début de la plaquette d'avant, si une vraie pause les sépare. */ prev: string | null } | null;
  pregnancyWeek: number | null;
  pregRef: string | null; // premier jour des dernières règles avant la grossesse
  daysSinceLast: number | null;
  recentStop: boolean;
  dist: Dist | null; // probabilité de chaque durée de ce cycle, sachant que les règles ne sont pas encore arrivées
  anchor: string | null; // en retard : la date la plus probable maintenant, d'où partent les cycles suivants
  mean: number; // durée moyenne estimée (non arrondie)
  sd1: number; // variation d'un cycle à l'autre (jours)
  sdMean: number; // incertitude sur la durée moyenne (jours)
  signal: { kind: 'temp' | 'lh'; date: string } | null; // ovulation repérée ce cycle : la prévision s'appuie dessus
  paused: string | null; // fin de grossesse ou arrêt de contraception hormonale, sans saignement depuis : pas de prévision
  lossTo: string | null; // dernier saignement de cette grossesse interrompue
  lossAt: string | null; // début d'une grossesse interrompue (premier saignement, ou jour du changement de mode)
  dry?: boolean; // un traitement noté arrête les règles (js/dry.ts) : prévisions en pause, sans être une contraception
  drySince?: string; // dernier jour couvert par ce traitement (aujourd'hui s'il est en cours), si aucun saignement n'est venu depuis : une absence se compte à partir de là
  dryLate?: boolean; // elles manquaient déjà à son début : il ne l'explique pas
  dryEnd?: string; // dernier jour de ce traitement, s'il est terminé et qu'aucun saignement n'est venu depuis
  lost: boolean; // trop longtemps après la date prévue : plus de prévision
  ptest: string | null; // test de grossesse positif encore d'actualité : plus de prévision, plus de « retard »
  luteal: { mean: number; n: number }; // délai ovulation → règles (n cycles mesurés)
}

/** Part de la probabilité contenue dans la fourchette affichée : environ 3 fois sur 4. */
export const COVER = 0.75;
/** Fourchette des règles k cycles après les prochaines : l'incertitude s'accumule. */
export function later(a: Pick<Analysis, 'center' | 'anchor' | 'mean' | 'half' | 'sd1' | 'sdMean'>, k: number) {
  const c = addDays(a.anchor || a.center!, Math.round(k * a.mean));
  const s0 = a.half / 1.15;
  const sd = Math.sqrt(s0 * s0 + k * a.sd1 ** 2 + (k * a.sdMean) ** 2);
  const h = k ? Math.min(14, Math.max(a.half + 1, Math.round(1.15 * sd))) : a.half;
  return { center: c, sd, from: addDays(c, -h), to: addDays(c, h) };
}

const isBleed = (d: Day | undefined) => !!d?.flow && BLEED.includes(d.flow);

/** Regroupe les jours de saignement en règles (un jour sans saignement au milieu est toléré). */
export function periods(days: Record<string, Day>, strict = false): Period[] {
  const ds = Object.keys(days).filter((k) => isBleed(days[k])).sort();
  const out: Period[] = [];
  for (const d of ds) {
    const last = out[out.length - 1];
    // Deux ou trois jours oubliés au milieu (« 1er » puis « 4 ») : les mêmes règles, tant que leur fin n'est pas déclarée.
    if (last && (diff(last.end, d) <= 2 || (!strict && diff(last.start, d) < 7 && !days[last.end]?.end))) {
      last.end = d;
      last.days.push(d);
    } else out.push({ start: d, end: d, len: 1, days: [d], run: 1 });
  }
  for (const p of out) { p.len = diff(p.start, p.end) + 1; for (let i = 0, f = p.days[0]; i < p.days.length; i++) { if (i && diff(p.days[i - 1], p.days[i]) > 2) f = p.days[i]; p.run = Math.max(p.run, diff(f, p.days[i]) + 1); } if (p.len <= 2 && p.days.every((d) => days[d].flow === 'light')) p.faint = true; }
  return out;
}

/** `skip` : cycles qui ne disent rien de ceux d'aujourd'hui (sous hormones, d'avant une naissance) : ils ne servent pas à juger les autres.
 *  `usual` : durée habituelle déclarée, ou false si les cycles sont connus pour varier (peu d'historique : on ne signale alors rien de plus). */
export function cycles(ps: Period[], excluded: string[] = [], kept: string[] = [], usual?: number | false, peri = false, skip: (c: Cycle) => boolean = () => false, teen = false, vary = false): Cycle[] {
  const cs: Cycle[] = [];
  // Un ou deux jours légers au milieu d'un cycle (28 jours coupés en 14 + 14) : un saignement entre les règles. Le cycle reste entier.
  // Des saignements plus longs ou plus forts toutes les deux semaines, eux, comptent : l'alerte « Cycles courts » doit les voir.
  const chosen = (d: string) => kept.includes(d) || excluded.includes(d);
  const mid = (i: number) => !!ps[i]?.faint && !!ps[i - 1] && !!ps[i + 1] && !ps[i - 1].faint && !ps[i + 1].faint && !chosen(ps[i].start) && !chosen(ps[i - 1].start)
    && diff(ps[i - 1].start, ps[i].start) < 21 && diff(ps[i].start, ps[i + 1].start) < 21 && diff(ps[i - 1].start, ps[i + 1].start) >= 21 && diff(ps[i - 1].start, ps[i + 1].start) <= 35;
  for (let i = 0; i + 1 < ps.length; i++) {
    if (mid(i + 1)) { cs.push({ start: ps[i].start, next: ps[i + 2].start, length: diff(ps[i].start, ps[i + 2].start), period: ps[i], flagged: false, excluded: false, mid: ps[i + 1].start }); i++; continue; }
    cs.push({ start: ps[i].start, next: ps[i + 1].start, length: diff(ps[i].start, ps[i + 1].start), period: ps[i], flagged: false, excluded: false });
  }
  // Périménopause : 28 puis 70 jours, c'est courant ; un cycle court d'au moins 21 jours y est un vrai cycle.
  // Un écart de moins de 15 jours n'est pas un cycle (règles coupées en deux par une correction) : il ne fausse pas la médiane.
  const own0 = cs.filter((c) => !skip(c)), own = own0.length >= 3 ? own0 : cs, real = own.filter((c) => c.length >= 15), lens = (real.length ? real : own).slice(-12).map((c) => c.length), starts = new Set(cs.map((c) => c.start)), near = (list: string[], d: string) => list.some((x) => x === d || (!starts.has(x) && Math.abs(diff(x, d)) <= 3));
  const med = median(lens);
  // Avec un ou deux cycles, la médiane ne dit rien : on compare au plus court (28 puis 84 jours : deux règles oubliées), ou à la durée déclarée.
  const few = own.length < 3 && usual !== false ? Math.max(21, usual || 0, Math.min(...lens)) : 0;
  // Les premières années, 22 puis 50 jours est courant : ce sont de vrais cycles, pas un oubli (0.130). De 46 à 60 jours, seulement tant que les autres ne sont pas déjà réguliers.
  const usualTeen = (c: Cycle) => { if (!teen || c.length < 21 || c.length > 60) return false; if (c.length <= 45) return true; const o = own.filter((x) => x !== c && x.length >= 21 && x.length <= 45).map((x) => x.length); return !(o.length >= 4 && Math.max(...o) - Math.min(...o) <= 9); };
  // Cycles connus pour varier (déclarés, ou SOPK) : 75 jours est un vrai cycle, pas une saisie oubliée (0.140). Sauf si la plupart des autres tiennent dans 9 jours : là, un écart double ressemble bien à un oubli.
  const declared = (c: Cycle) => {
    if (!vary || c.length < 21 || c.length > 120) return false;
    const o = own.filter((x) => x !== c && x.length >= 21 && x.length <= 120).map((x) => x.length), within = (w: number) => Math.max(0, ...o.map((v) => o.filter((x) => x >= v && x <= v + w).length)), alike = (n: number, w: number) => within(w) >= n && within(w) * 3 >= o.length * 2;
    return !(alike(4, 9) || alike(3, 4)); // 28, 29, 28 puis 57 : un oubli, même si elle se dit irrégulière
  };
  for (const c of cs) {
    // Et plus de 120 jours ressemble toujours à une longue pause dans les notes.
    c.flagged = !near(kept, c.start) && ((c.length < 0.5 * med && !(peri && c.length >= 21)) || (c.length > 1.7 * med && !(peri && c.length <= 180)) || (own.length < 3 && (c.length > (peri ? 180 : 120) || (few > 0 && c.length > 1.7 * few && !(peri && c.length <= 180)))));
    if (c.flagged && (usualTeen(c) || declared(c))) c.flagged = false;
    c.excluded = near(excluded, c.start); // le début a pu être corrigé d'un jour ou deux
  }
  return cs;
}

/** Cycles que la personne dit variables : « très variable » à la première ouverture, « cycles irréguliers connus », ou SOPK dans « Ma santé, en clair ». */
export const varies = (s: State): boolean => !!s.profile.variable || !!s.profile.irregular || (Array.isArray(s.settings.health) && s.settings.health.includes('pcos'));
const age = (s: State, today: string) => (s.profile.birthYear ? Number(today.slice(0, 4)) - s.profile.birthYear : null);
export const isTeen = (s: State, today: string) => {
  const a = age(s, today);
  return a !== null && a < 18;
};
export const getAge = age;
/** De 15 à 17 ans : les cycles longs comptent (0.130), la fourchette est donc plus large et le « retard » vient plus tard. Le conseil de faire un test, lui, ne doit pas attendre : dès que le plus long cycle ordinaire (45 jours au plus) est dépassé. */
export const teenTest = (s: State, a: Analysis): boolean => { const y = age(s, a.today); if (y === null || y < 15 || y >= 18 || a.kind !== 'normal' || a.inPeriod || a.ptest || a.daysSinceLast === null) return false; const xs = a.cycles.filter((c) => !c.excluded && !c.flagged && c.length <= 45).map((c) => c.length); return a.daysSinceLast > Math.max(35, ...xs); };
/** L'année qui suit une naissance, tant qu'on allaite ou avant trois cycles complets : les cycles se remettent en place, un « retard » n'y a pas le même sens. */
export const afterBirth = (s: State, a: Analysis) => { const b = s.profile.birth, n = b ? diff(b, a.today) : -1; return n >= 0 && n <= 365 && a.kind === 'normal' && (!!s.profile.breastfeeding || a.cycles.filter((c) => c.start > b!).length < 3); };
/** Le dernier jour où un saignement est noté, traces comprises. */
/** Depuis le dernier jour de saignement noté, traces comprises : le même nombre sur l'accueil et dans « Dis-le » (0.155). */
export const bleedFree = (s: State, a: Pick<Analysis, 'today' | 'lastStart'>): { from: string; n: number } | null => { const from = [lastBleed(s, a.today) || '', a.lastStart || ''].sort()[1]; return from ? { from, n: Math.max(0, diff(from, a.today)) } : null; };
export const lastBleed = (s: State, T: string): string | null => Object.keys(s.days).filter((d) => d <= T && s.days[d].flow).sort().pop() || null;
/** Écart entre les cycles, sans se laisser impressionner par un seul long cycle quand il y en a cinq ou plus. */
const spreadOf = (xs: number[]) => { if (xs.length < 3) return 0; const o = [...xs].sort((x, y) => x - y); if (o.length >= 5) o.pop(); return o[o.length - 1] - o[0]; };
/** Un comprimé à prendre aujourd'hui : plaquette commencée, et pas dans sa pause. */
export const pillDue = (p: State['profile'], T: string) => !!p.packStart && p.packStart <= T && (!p.regimen || p.regimen === 'cont' || (diff(p.packStart, T) % 28) + 1 <= (p.regimen === '24_4' ? 24 : 21));
/** Premières années ou retour après une naissance. */
export const settling = (s: State, a: Analysis) => isTeen(s, a.today) || afterBirth(s, a);

/** Montée de température (règle des 3 au-dessus des 6) : premier jour haut, ou null. */
/** `loose` : sans regarder les matins manqués entre les mesures. Pour dire qu'une montée se voit, jamais pour la dater. */
export function tempShift(days: Record<string, Day>, from: string, to: string, loose = false): string | null {
  const pts: { d: string; t: number }[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) if (typeof days[d]?.temp === 'number' && !tempOff(days[d])) pts.push({ d, t: days[d].temp! });
  for (let i = 6; i + 2 < pts.length; i++) {
    const base = Math.max(...pts.slice(i - 6, i).map((p) => p.t));
    const three = pts.slice(i, i + 3);
    if (!(three.every((p) => p.t > base) && three[2].t >= base + 0.2)) continue;
    if (!loose && !near(pts[i - 1].d, pts[i].d, pts[i + 2].d)) continue; // des matins manquent : la date serait inventée
    // La montée doit durer : si les mesures suivantes retombent, ce n'était pas une ovulation (fièvre, mauvaise nuit).
    const after = pts.slice(i + 3, i + 8);
    if (after.length >= 2 && after.filter((p) => p.t <= base).length > after.length / 2) continue;
    return pts[i].d;
  }
  return null;
}

const lhDays = (days: Record<string, Day>, from: string, to: string) => Object.keys(days).filter((d) => d >= from && d <= to && days[d].lh === 'pos').sort();
/** Dernière série de tests positifs (jours qui se suivent) : l'ovulation suit le premier. */
function lhSurge(days: Record<string, Day>, from: string, to: string): { from: string; to: string } | null {
  const ds = lhDays(days, from, to);
  if (!ds.length) return null;
  let i = ds.length - 1;
  while (i > 0 && diff(ds[i - 1], ds[i]) <= 2) i--;
  return { from: ds[i], to: ds[ds.length - 1] };
}
const min = (a: string, b: string) => (a < b ? a : b), max = (a: string, b: string) => (a > b ? a : b);

/** Probabilité que les règles commencent dans les `n` prochains jours, aujourd'hui compris (null si inconnue). */
export function chanceWithin(a: Analysis, n: number): number | null {
  if (!a.dist || !a.lastStart) return null;
  const g = diff(a.lastStart, a.today);
  return mass(a.dist, g, g + n - 1);
}

/** Jours après la naissance pendant lesquels un saignement est compté comme lochies. */
export const LOCHIA = 42;
/** Dans les 6 semaines qui suivent une naissance ? */
export const inLochia = (s: State, d: string) => !!s.profile.birth && s.profile.mode !== 'pregnancy' && d >= s.profile.birth && diff(s.profile.birth, d) <= LOCHIA;
/** Accouchement il y a 12 semaines au plus (ou à une date inconnue, en mode post-partum) : période où certains signes demandent un avis tout de suite. */
export const recentBirth = (s: State, d: string) => {
  const { birth, mode } = s.profile;
  if (mode === 'pregnancy') return false;
  if (!birth || birth > d) return mode === 'postpartum';
  return diff(birth, d) <= 84;
};
/** Dernier jour des saignements d'après naissance (au moins 6 semaines ; plus si le même saignement continue). */
export function lochiaEnd(s: State): string | null {
  const b = s.profile.birth;
  if (!b) return null;
  const lim = addDays(b, LOCHIA), run = periods(s.days, true).filter((x) => x.end >= b && x.start <= lim).pop();
  return run && run.end > lim ? run.end : lim;
}
/** `all` : tous les saignements comptés comme avant, pour les alertes. */
export function analyze(s: State, today: string, all = false): Analysis {
  const a = compute(s, today, all);
  if (a.inPeriod) a.late = 0; // on ne peut pas saigner et être en retard
  positiveTest(s, a);
  // Saignement qui dure plus de deux semaines : l'ovulation n'est pas estimable.
  if (a.inPeriod && a.periodDay! > 14) Object.assign(a, { fertile: null, ovulation: null, fertileReason: 'long' });
  // Plus de 45 jours après la fin de la fourchette : le calcul n'a plus rien à dire. Aucune date, nulle part, jusqu'aux prochaines règles.
  if (a.kind === 'normal' && a.late > 45) Object.assign(a, { lost: true }, NO_DATES);
  return a;
}
/** Test de grossesse positif : tant qu'il est d'actualité, ni prévision, ni retard, ni phase. Il cesse de l'être si un test négatif suit,
 * si on le dit (settings.ptestOff), ou 14 jours après le début de vrais saignements (un nouveau cycle est reparti). */
const NO_DATES = { next: null, center: null, upcoming: [], fertile: null, ovulation: null, dist: null, anchor: null, signal: null };
/** Dernier test de grossesse positif depuis `n` jours, sans test négatif ni accouchement ensuite. */
export function lastPositive(s: State, today: string, n: number): string | null {
  const from = addDays(today, -n); let last = '';
  for (const d in s.days) if (d > last && d >= from && d <= today && s.days[d].ptest) last = d;
  const b = s.profile.birth;
  return last && s.days[last].ptest === 'pos' && !(b && b >= last && b <= today) ? last : null;
}
/** Ce jour fait-il partie des saignements d'une grossesse arrêtée ? Ils ne s'appellent pas « règles ». */
export function inLoss(s: State, a: Analysis, day: string): boolean {
  let d = day; for (let i = 0; i < 60 && (s.days[addDays(d, -1)]?.flow || s.days[addDays(d, -2)]?.flow); i++) d = addDays(d, -1); // le début de ce saignement : un seul, même long, reste celui de la perte
  const between = (x: string, y: string) => d >= x && d <= addDays(y, 21) && !a.periods.some((p) => p.start > x && p.start <= day);
  return (!!a.lossAt && between(a.lossAt, a.lossTo || a.lossAt)) || (s.profile.losses || []).some((l) => between(l.a, l.b));
}
/** Un test positif fait après la fin d'une grossesse, dans les 6 semaines : souvent le même, encore positif. */
export const controlTest = (s: State, a: Analysis, pos: string | null): boolean => !!pos && !!a.lossAt && pos > (s.profile.pregEnd || a.lossAt) && diff(a.lossAt, pos) <= 42;
/** Un test positif récent, pas suivi d'une fin déjà dite : « Ma grossesse s'est arrêtée » a sa place, même après « Ne plus tenir compte de ce test ». */
export const canStop = (s: State, a: Analysis): boolean => { const p = s.profile, pos = lastPositive(s, a.today, 84); return p.mode === 'pregnancy' || (!!pos && p.mode !== 'postpartum' && !(p.pregEnd && p.pregEnd >= pos) && !controlTest(s, a, pos)); };
function positiveTest(s: State, a: Analysis) {
  if (s.profile.mode === 'pregnancy') return;
  const last = lastPositive(s, a.today, 280);
  if (!last || s.settings.ptestOff === last || (noWomb(s.profile) && !afterWomb(s.profile, last))) return;
  const real = Object.keys(s.days).filter((d) => d >= last && d <= a.today && isBleed(s.days[d])).sort()[0];
  if (real && diff(real, a.today) > 14) return;
  Object.assign(a, { ptest: last, late: 0, fertileReason: 'ptest' }, NO_DATES);
}
function compute(s: State, today: string, raw = false, plain = false): Analysis {
  const p = s.profile;
  // Un saignement daté après aujourd'hui (import, horloge, fuseau horaire) ne compte pas.
  const past: Record<string, Day> = {};
  for (const k in s.days) if (k <= today) past[k] = s.days[k];
  // Après une naissance, les saignements commencés dans les 6 semaines (lochies) ne sont pas des règles : ils ne comptent nulle part
  // (cycles, durée des règles, alertes), même une fois revenue à un autre mode. Ce qui sépare les règles d'avant et d'après une
  // grossesse n'est pas un cycle non plus.
  const birth = p.birth && p.birth <= today ? p.birth : null;
  // Grossesse interrompue : le mode a pu être changé quelques jours après le début des saignements ; on part de ce début.
  // Les saignements commencés dans les 3 semaines ne sont pas des règles : ils ne relancent aucune prévision.
  const lossEnd = p.pregEnd && p.pregEnd <= today && p.mode !== 'pregnancy' && !(birth && birth >= p.pregEnd) ? p.pregEnd : null;
  const olds = (p.losses || []).filter((x) => x.end <= today);
  const runs = periods(past, !!birth || !!lossEnd || olds.length > 0);
  let lost0: string | null = lossEnd, lost1: string | null = lossEnd; // premier et dernier saignement de cette perte
  if (lossEnd) {
    // Le mode a pu être changé des semaines après : on remonte à 8 semaines, jamais avant 3 semaines de grossesse.
    const low = [addDays(lossEnd, -56), p.pregStart && p.pregStart < lossEnd ? addDays(p.pregStart, 21) : '', ...olds.map((l) => addDays(l.b, 22))].sort().pop()!; // jamais dans les saignements de la perte d'avant
    const before = runs.filter((x) => x.start >= low && x.start < lossEnd);
    if (before.length) { lost0 = lost1 = before[0].start; for (const x of before) if (diff(lost1, x.start) <= 21) lost1 = x.start;
      // Seulement de petites pertes, bien avant la fin dite : la perte elle-même est à cette date, et les saignements qui la suivent en font partie.
      if (diff(lost1, lossEnd) > 21 && before.every((x) => x.days.every((d) => ['light', 'spotting'].includes(past[d].flow || '')))) lost1 = lossEnd; }
  }
  const ps = runs.filter((x) => !birth || x.end < birth || x.start > addDays(birth, LOCHIA)).filter((x) => !lost0 || x.start < lost0 || x.start > addDays(lost1!, 21)).filter((x) => !olds.some((l) => x.start >= l.a && x.start <= addDays(l.b, 21))).filter((x) => !afterWomb(p, x.start));
  const between = raw ? [] : betweenOf(s, ps, today); for (const x of between) ps.splice(ps.indexOf(x), 1);
  // Sous pilule, patch, anneau…, les saignements suivent la plaquette : après l'arrêt, ces intervalles ne disent rien des cycles à venir.
  // Début inconnu : la première pilule notée, sinon les 6 mois d'avant l'arrêt. Un stérilet hormonal laisse souvent les cycles naturels.
  const stopAt = p.contraStop && p.contraStop <= today && !HORMONAL.includes(p.contra) && p.contraPrev !== 'hiud' ? p.contraStop : null;
  const horm0 = stopAt && (p.hormoStart || Object.keys(past).filter((d) => past[d].pill && d < stopAt).sort()[0] || addDays(stopAt, -183));
  // Contraception hormonale prise plus de deux mois : dès deux cycles naturels après l'arrêt, eux seuls comptent, et eux seuls servent de repère.
  const off0 = stopAt && horm0 && diff(horm0, stopAt) > 60 ? addDays(stopAt, -7) : null, off = off0 && ps.filter((x) => x.start >= off0).length >= 3 ? off0 : null;
  const hormC = (c: Cycle) => !!stopAt && !!horm0 && c.start < stopAt && c.next > horm0;
  const all = cycles(ps, s.cycles.excluded, s.cycles.kept, p.variable || p.irregular || (varies(s) && p.mode !== 'hormone') ? false : p.cycleLen, p.mode === 'perimenopause', (c) => hormC(c) || (!!birth && c.start <= birth) || (!!off && c.start < off), isTeen(s, today), varies(s) && p.mode !== 'hormone')
    .filter((c) => !birth || !(c.start <= birth && c.next > birth))
    .filter((c) => !lost0 || !(c.start < lost0 && c.next > lost0)).filter((c) => !olds.some((l) => c.start < l.a && c.next > l.a));
  // Après un accouchement, seuls les cycles qui suivent comptent : tout de suite en post-partum, dès qu'il y en a deux ensuite.
  const after = birth && (p.mode === 'postpartum' || all.filter((c) => c.start > birth && !c.flagged && !c.excluded).length >= 2) ? birth : null;
  const since = off && all.filter((c) => c.start >= off && !c.flagged && !c.excluded && !c.horm).length >= 2 ? off : null;
  const relevant = all.filter((c) => (!after || c.start > after) && (!since || c.start >= since));
  // Un cycle inhabituel (règles oubliées ?) ne compte que si l'utilisatrice l'a confirmé.
  for (const c of all) if (hormC(c)) c.horm = true;
  const used = relevant.filter((c) => !c.excluded && !c.flagged && !c.horm).slice(-12);
  const lastP = ps.length ? ps[ps.length - 1] : null;
  let lastStart = lastP && (!birth || lastP.start > birth) ? lastP.start : null; // les règles d'avant la grossesse ne disent plus rien d'aujourd'hui
  // Date déclarée au premier lancement : seulement tant qu'aucune règle n'est notée.
  if (p.lastStart && !lastStart && p.lastStart <= today && !(birth && p.lastStart <= addDays(birth, LOCHIA))) lastStart = p.lastStart;
  // Grossesse interrompue, ou contraception hormonale arrêtée : tant qu'aucun saignement n'est revenu, les dernières règles ne disent rien.
  // (Un saignement de pause, jusqu'à 1 semaine avant l'arrêt d'une pilule, compte.)
  // Un traitement qui arrête les règles (js/dry.ts). Elles manquaient déjà à son début ? Il ne l'explique pas : le retard et les 3 mois restent dits, jusqu'à un test négatif noté après la date attendue.
  const span = plain || p.mode === 'hormone' ? null : drySpan(s, today), was = span ? compute(s, span.from, raw, true) : null, drySince = span && !(lastStart && lastStart >= span.to) ? span.to : '';
  const absent = !!was && !was.inPeriod && (was.kind === 'normal' ? was.lastStart === lastStart && was.late > 0 && (p.mode !== 'perimenopause' || was.daysSinceLast! >= 90) : was.kind === 'none' && !!was.paused && diff(was.paused, span!.from) >= 90 && !(lastStart && lastStart >= was.paused));
  const already = absent && !Object.keys(past).some((d) => past[d].ptest === 'neg' && d > (was!.next?.to || was!.paused!));
  let paused: string | null = null, dryEnd = '';
  if (p.mode !== 'pregnancy') {
    const stop = p.mode !== 'perimenopause' && p.mode !== 'hormone' && p.contraStop && p.contraStop <= today && !(birth && birth >= p.contraStop) ? p.contraStop : null;
    if (span && !span.now && !span.late && !already && !HORMONAL.includes(p.contra) && diff(span.from, span.to) >= 28 /* moins de quatre semaines : il n'explique pas une absence */ && drySince && !(birth && birth >= span.to)) dryEnd = span.to;
    for (const [end, slack] of [[lost0, 0], [stop, 7], [dryEnd && diff(dryEnd, today) <= BACK ? dryEnd : null, 0]] as [string | null, number][]) if (end && (!lastStart || lastStart < addDays(end, -slack)) && (!paused || end > paused)) paused = end;
    if (paused) lastStart = null;
  }

  const a: Analysis = {
    today, periods: ps, cycles: all, used, lastStart,
    cycleDay: lastStart ? diff(lastStart, today) + 1 : null,
    inPeriod: false, periodDay: null,
    kind: 'normal', len: 28, periodLen: 5, half: 5, wide: false, confidence: 'low', basis: 'default',
    next: null, center: null, late: 0, upcoming: [], fertile: null, ovulation: null, fertileReason: null, fertileProvisional: false,
    ovuConfirmed: null, lhPositive: null, pack: null, pregnancyWeek: null, pregRef: null,
    daysSinceLast: lastStart ? diff(lastStart, today) : null, recentStop: false,
    dist: null, anchor: null, mean: 28, sd1: 3, sdMean: 2, signal: null, luteal: { mean: 13, n: 0 }, ptest: null, lost: false, ...(dryEnd ? { dryEnd } : {}), ...(drySince ? { drySince } : {}), ...(already ? { dryLate: true } : {}), paused, lossAt: lost0, lossTo: lost1,
  };

  if (between.length) { a.between = between; for (const c of all) c.mid ??= between.find((x) => x.start > c.start && x.start < c.next)?.start; }
  // Durée des règles : médiane des 6 dernières (règles terminées), sinon la durée déclarée.
  // Des règles « de 1 jour » sont presque toujours un début noté sans la suite : durée inconnue, sauf si on les a déclarées finies.
  const endDay = lastP?.days.filter((d) => past[d]?.end).pop();
  const closed = !!lastP && !!s.periodDone && s.periodDone >= addDays(lastP.start, -3) && s.periodDone <= lastP.end
    // Du sang noté après la fin déclarée : elles continuent (sinon l'alerte « Saignement qui dure » se tairait). Et des règles effacées
    // puis recommencées ne sont pas finies d'avance.
    && (endDay ? endDay === lastP.end : isBleed(past[s.periodDone]));
  const donePeriods = ps.filter((x) => diff(x.end, today) >= 2 && (x.len > 1 || past[x.end]?.end || (closed && x === lastP))).slice(-6);
  a.periodLen = donePeriods.length ? Math.round(median(donePeriods.map((x) => x.len))) : p.periodLen || 5;
  // Règles en cours : saignement noté hier ou aujourd'hui, ou encore dans la durée habituelle (tant que ce n'est pas déclaré fini).
  if (lastP && !closed) {
    const since = diff(lastP.start, today);
    // Un saignement qui continue reste le même, même après 16 ou 22 jours : ni nouveau cycle, ni phase, ni fenêtre fertile.
    if (since >= 0 && (diff(lastP.end, today) <= 1 || since < Math.min(15, Math.max(3, a.periodLen)))) {
      a.inPeriod = true;
      a.periodDay = since + 1;
    }
  }

  if (p.mode === 'pregnancy') {
    a.kind = 'pregnancy';
    // Sans date donnée : les dernières règles d'il y a au moins 3 semaines (un saignement récent, pendant la grossesse, n'en est pas le début).
    const ref = p.pregStart || ps.filter((x) => diff(x.start, today) >= 21).pop()?.start || (ps.length ? null : lastStart);
    a.pregRef = ref;
    a.pregnancyWeek = ref ? Math.floor(diff(ref, today) / 7) : null;
    return a;
  }
  // Sans date d'accouchement (ou avec une date future), impossible de distinguer lochies et règles : on la demande, sans rien prévoir.
  if (p.mode === 'postpartum' && (!birth || !ps.some((x) => x.start > birth))) {
    // Pas encore de retour de règles (les saignements des 6 premières semaines ne comptent pas comme des règles).
    a.kind = 'postpartum';
    a.inPeriod = false;
    a.periodDay = null;
    return a;
  }

  // Traitement hormonal (testostérone par exemple) : sans saignement depuis 90 jours, pas de prévision ;
  // sinon prévisions larges, et jamais de fenêtre fertile (l'ovulation reste possible mais n'est pas estimable).
  if (p.mode === 'hormone' && (noWomb(p) || !lastStart || diff(lastStart, today) >= 90)) {
    a.kind = 'suppressed';
    a.fertileReason = 'hormone';
    if (noWomb(p)) Object.assign(a, { lastStart: null, cycleDay: null, daysSinceLast: null, inPeriod: false, periodDay: null }); // plus d'utérus : rien ne se compte depuis les dernières règles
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
      // La plaquette d'avant est connue si celle-ci suit le même rythme (sinon la pause a été sautée, ou la prise vient de commencer).
      const gap = p.packPrev && p.packPrev < p.packStart ? diff(p.packPrev, p.packStart) : 0;
      const prev = k > 0 || (gap && gap % 28 === 0) ? addDays(start, -28) : gap >= active + 4 && gap <= 42 ? p.packPrev! : null; // commencée un ou deux jours plus tôt ou plus tard : la pause a bien eu lieu
      const follows = !!prev;
      a.pack = { day, active, breakStart, breakEnd, inBreak: day > active, follows, prev };
      // Saignement de privation : en général 1 à 4 jours après le début de la pause.
      // Il est déjà fini pour cette pause : la date suivante est celle de la prochaine.
      const over = closed && lastP!.start >= addDays(breakStart, -2);
      const bs = day > active + 4 || over ? addDays(breakStart, 28) : breakStart;
      a.next = { from: addDays(bs, 1), to: addDays(bs, 4) };
      a.center = addDays(bs, 2);
      a.confidence = 'mid';
    }
    return a;
  }

  // Un traitement en cours qui arrête les règles : ni date, ni retard. Terminé ou en retard, tout revient. Après une perte, les mots de la perte gardent leur place.
  if (span?.now && !already && !(lost0 && paused === lost0)) { a.kind = 'suppressed'; a.fertileReason = 'treat'; a.dry = true; return a; }

  if (!lastStart) {
    a.kind = 'none';
    return a;
  }

  // Durée retenue et fourchette (0.71, js/predict.ts) : une probabilité par jour, la plus petite fourchette qui en contient 75 %.
  const lengths = used.map((c) => c.length);
  const loose = p.variable || p.irregular;
  // Cycles vraiment irréguliers, déclarés ou vécus (deux semaines d'écart ou plus sur les derniers) : le repère de 29 jours pèse peu, et la fourchette va jusqu'au plus long cycle récent.
  // Sinon, une personne qui a des cycles de 35 à 75 jours est « en retard » à presque chacun (essai d'usage, 0.115).
  const recent = lengths.slice(-6), pcos = !!p.irregular || (Array.isArray(s.settings.health) && s.settings.health.includes('pcos') && !p.cycleLen && recent.length < 3), uneven = !!loose || pcos || spreadOf(recent) >= 14 || (recent.length > 0 && recent.length < 3 && !p.cycleLen && Math.min(...recent) >= 38);
  a.basis = lengths.length >= 2 ? 'history' : p.cycleLen ? 'declared' : 'default';
  const prior: Prior = { mean: p.cycleLen || (pcos ? 36 : 29) /* SOPK ou autre : des cycles souvent plus longs que la moyenne */, tau: uneven ? 10 : p.cycleLen ? 2.5 : 3.5, sd: p.mode === 'hormone' ? 7 : pcos ? 9 : loose || (lengths.length < 3 && (p.mode === 'perimenopause' || isTeen(s, today))) ? 5 : 2.8 }; // premières années et périménopause : peu de cycles notés, la fourchette reste large
  const f0 = fit(lengths, prior);
  a.mean = lengths.length || p.cycleLen ? f0.mean : 28;
  if (a.basis === 'default' && !lengths.length && !pcos) prior.mean = 28;
  a.sd1 = f0.sd;
  a.sdMean = Math.sqrt(Math.max(0, f0.pred ** 2 - f0.sd ** 2));
  const base = lengthDist(lengths, prior);
  const width = (w: { from: number; to: number }) => w.to - w.from;
  const w0 = shortest(base, COVER);
  a.len = quantile(base, 0.5);
  a.wide = (lengths.length >= 2 && width(w0) > 18) || (varies(s) && lengths.length < 3 && p.mode !== 'hormone' && (!p.cycleLen || !!p.irregular)); // cycles déclarés variables, moins de trois notés : rien ne permet encore d'affirmer une fenêtre (0.140)

  // Phase lutéale mesurée sur les cycles passés (température), puis signe d'ovulation dans le cycle en cours.
  const measured = p.mode === 'hormone' ? [] : used.map((c) => { const x = tempShift(s.days, c.start, addDays(c.next, -1)); return x ? diff(x, c.next) + 1 : 0; });
  const lut = lutealOf(measured);
  a.luteal = { mean: lut.mean, n: lut.n };
  let dist = base, w = w0;
  if (p.mode !== 'hormone') {
    const shift = tempShift(s.days, lastStart, today);
    const lh = lhSurge(s.days, lastStart, today);
    // Un test positif après la fourchette habituelle ne repousse pas la prévision : il peut aussi réagir à une grossesse,
    // et le retard doit rester visible. Une montée de température très en avance sur l'habitude est jugée douteuse.
    const lhOk = lh && lh.from <= addDays(lastStart, w0.to);
    const early = shift && diff(lastStart, shift) - 1 + lut.mean < w0.from - 8;
    const after = shift && lhOk && lh.from > addDays(shift, 1) && diff(shift, lh.from) <= 9 && !lhDays(s.days, addDays(shift, -4), addDays(shift, 1)).length;
    if (shift && !early && !after) a.signal = { kind: 'temp', date: addDays(shift, -1) };
    else if (lhOk) a.signal = { kind: 'lh', date: addDays(lh.from, 1) };
    if (a.signal) {
      // Un test positif annonce l'ovulation sans la prouver (surtout avec des cycles irréguliers) : on garde une part de l'habitude.
      const keep = a.signal.kind === 'temp' ? 0.05 : loose ? 0.3 : 0.12;
      const o = fromOvulation(diff(lastStart, a.signal.date), lut.mean, a.signal.kind === 'temp' ? lut.sd : lut.sd + 0.5);
      dist = base.map((x, i) => keep * x + (1 - keep) * o[i]);
      w = shortest(dist, COVER);
    }
  }
  // Traitement hormonal : les cycles d'avant ne disent pas grand-chose de la suite, au moins ± 7 jours.
  if (p.mode === 'hormone' && width(w) < 14) w = { from: a.len - 7, to: a.len + 7, p: 1 };
  // Un seul cycle, et très loin de 28 jours : peut-être des règles non notées. On élargit au lieu d'y croire au jour près.
  if (a.basis === 'default' && lengths.length === 1 && !a.signal && Math.abs(lengths[0] - 28) > 10 && width(w) < 14) w = { from: a.len - 7, to: a.len + 7, p: 1 };
  const half = uneven ? 22 : 14;
  if (width(w) > 2 * half) { const c = quantile(dist, 0.5); w = { from: c - half, to: c + half, p: COVER }; }
  const far = recent.length ? Math.max(...recent) + 14 : 200;
  if (uneven && !a.signal) w = { ...w, to: Math.min(Math.max(w.from + 56, w.to), Math.max(w.to, lengths.length < 3 ? (pcos ? 60 : 45) : 0, ...recent.map((x) => Math.min(x, 90)))) };
  if (uneven && !a.signal && w.to > far) w = { ...w, to: Math.max(far, w.from + 10) };
  // Les premières années : la fourchette contient toujours les cycles déjà notés (jusqu'à 60 jours). Sinon, un cycle de 41 jours vécu une fois est annoncé « en retard » la fois d'après.
  if (isTeen(s, today) && (lengths.length < 4 || (age(s, today) ?? 18) < 15)) { const seen = lengths.slice(-6).filter((x) => x <= 60); if (seen.length) w = { ...w, from: Math.min(w.from, ...seen), to: Math.max(w.to, ...seen) }; }
  // Au moins ± 2 jours : aucun cycle n'est réglé au jour près.
  while (width(w) < 4) w = dist[w.from - 1] > dist[w.to + 1] ? { ...w, from: w.from - 1 } : { ...w, to: w.to + 1 };
  a.half = Math.ceil(width(w) / 2);
  a.confidence = lengths.length >= 4 && width(w) <= 7 ? 'high' : lengths.length >= 2 && width(w) <= 13 ? 'mid' : 'low';
  // Traitement hormonal : les cycles d'avant ne disent pas grand-chose de la suite, fourchette large et confiance faible.
  if (p.mode === 'hormone') a.confidence = 'low';
  // Arrêt récent d'une contraception hormonale : confiance faible pendant 3 cycles.
  if (p.contraStop && diff(p.contraStop, today) >= 0) {
    const since = all.filter((c) => c.start >= p.contraStop!).length;
    if (since < 3) {
      a.recentStop = true;
      a.confidence = 'low';
    }
  }
  if (after && relevant.length < 3) a.confidence = 'low';
  if (lost0 && all.filter((c) => c.start > lost0!).length < 3) a.confidence = 'low'; // les premiers cycles après une perte varient souvent

  // Une montée se voit sans pouvoir être datée (matins manqués) : elle ne resserre rien, mais elle repousse la fin de la fourchette et de la fenêtre. Sinon, une ovulation tardive pendant un trou donnait un faux retard (0.148).
  const vague = p.mode !== 'hormone' && !a.signal ? tempShift(s.days, lastStart, today, true) : null;
  if (vague) w = { ...w, to: Math.max(w.to, Math.round(diff(lastStart, vague) - 1 + lut.mean + 2)) };
  a.center = addDays(lastStart, clamp(quantile(dist, 0.5), w.from, w.to));
  a.next = { from: addDays(lastStart, w.from), to: addDays(lastStart, w.to) };
  // La fourchette affichée ne bouge pas quand elle est dépassée (le retard est dit) ; la probabilité, elle, se met à jour chaque jour.
  a.late = Math.max(0, diff(a.next.to, today));
  const gone = diff(lastStart, today);
  a.dist = given(dist, gone);
  // Très au-delà de l'habitude : plus rien d'honnête à annoncer jour par jour.
  if (gone > w.to + 60 || mass(a.dist, 0, a.dist.length) < 0.5) a.dist = null;
  if (a.late > 0) a.anchor = a.dist ? addDays(lastStart, quantile(a.dist, 0.5)) : today;
  for (let k = 1; k <= 3; k++) { const x = later(a, k); a.upcoming.push({ from: x.from, to: x.to }); }

  // Fenêtre fertile et ovulation estimées (jamais de « jours sûrs »).
  const conception = p.mode === 'conception';
  if (!s.settings.fertile) a.fertileReason = 'off';
  else if (p.mode === 'perimenopause') a.fertileReason = 'peri';
  else if (p.mode === 'hormone') a.fertileReason = 'hormone';
  else if (a.wide && !conception) a.fertileReason = 'wide';
  // Aucun cycle complet depuis la naissance : 28 jours ne veulent rien dire. Projet bébé : seulement si un test d'ovulation ou la température le montre (0.148).
  if (!a.fertileReason && birth && lastStart > birth && !all.some((c) => c.start > birth && !c.excluded && !c.flagged && !c.horm) && !(conception && a.signal)) a.fertileReason = 'born';
  if (!a.fertileReason) {
    // Phase lutéale ≈ 13 jours (Bull 2019) : ovulation ≈ 13 jours avant la date centrale des prochaines règles,
    // avec une marge qui grandit avec l'incertitude des cycles (± 1 jour + la moitié de la fourchette).
    // Moins de 2 cycles complets : fenêtre provisoire (durée déclarée ou 28 jours), marge de 3 jours autour de l'ovulation (1 + 2).
    a.fertileProvisional = lengths.length < 2;
    const back = Math.round(lut.mean);
    const c0 = addDays(lastStart, a.len), h0 = Math.ceil(width(w0) / 2);
    const m0 = a.fertileProvisional ? (prior.sd >= 5 ? 5 : 3) /* premières années : moins sûr, donc plus large */ : 1 + Math.round(Math.min(h0, 10) / 2);
    let ov: Window = { from: addDays(c0, -back - m0), to: addDays(c0, -back + m0) };
    // Ovulation repérée hors projet de grossesse : la fenêtre s'élargit pour la contenir, elle ne se resserre jamais
    // (la resserrer pourrait faire croire à des « jours sûrs »).
    if (a.signal && !conception) ov = { from: min(ov.from, addDays(a.signal.date, -1)), to: max(ov.to, addDays(a.signal.date, 1)) };
    if (vague) ov = { from: ov.from, to: max(ov.to, vague) };
    const cycleEnd = addDays(a.next.to, 0);
    if (conception) {
      // Test d'ovulation positif : ovulation dans les 1 à 2 jours. Montée de température : ovulation la veille.
      const lh = lhSurge(s.days, lastStart, today);
      if (lh) {
        a.lhPositive = lh.from;
        ov = { from: addDays(lh.from, 1), to: max(addDays(lh.from, 2), addDays(lh.to, 1)) };
      }
      // Une montée suivie, plus d'un jour après, d'un test positif n'était pas l'ovulation (rhume, mauvaise nuit).
      const shift = tempShift(s.days, lastStart, today);
      if (shift && a.signal?.kind === 'temp') { // même décision que la prévision, plus haut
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
  // Mêmes cycles que la prévision : un cycle signalé (saisie oubliée ?) ne compte que si on a choisi de le garder.
  const cs = a.cycles.filter((c) => !c.excluded && !c.flagged && !c.horm).slice(-12);
  const lens = cs.map((c) => c.length);
  const pl = a.periods.filter((x) => diff(x.end, a.today) >= 2 && (x.len > 1 || s.days[x.end]?.end)).slice(-12).map((x) => x.len);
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
/** Douleur notée au moins une fois (« aucune » comprise) : sinon, on ne sait pas, et on ne compare pas. */
export const painTold = (days: Record<string, Day>, from: string, to: string) => { for (let d = from; d <= to; d = addDays(d, 1)) if (days[d]?.pain !== undefined) return true; return false; };
export const maxPain = (s: State, from: string, to: string) => {
  let m = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) m = Math.max(m, s.days[d]?.pain || 0);
  return m;
};

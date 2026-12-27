// Calculs de dates purs (sans affichage), testés par tests/run.js : rappels personnalisés, prévisions à 12 cycles, moments.
import { addDays, diff } from './core.ts';
import { later, type Analysis, type Cycle, painTold } from './cycles.ts';
import { HORMONAL, type Day, type State } from './model.ts';
import { dueDays, getLang } from './i18n.ts';
import { ovuClash } from './tempsay.ts';

/** Date du terme : celle donnée par le suivi, telle quelle (elle ne change pas avec la langue), ou calculée depuis les dernières règles. */
export const dueOf = (p: { dueBy?: string }, ref: string): string => p.dueBy || addDays(ref, dueDays());

/** 0.70.27 : peut-on situer une phase (folliculaire, lutéale…) hors règles ? Non en périménopause, sous testostérone,
 * avec des cycles très variables ou pendant un retard : l'ovulation n'y est pas estimable, la phase serait inventée.
 * Une montée de température confirmée reste une vraie information. */
/** Avant 18 ans, avec moins de quatre cycles notés, elle ne se devine pas non plus : « phase lutéale » au 15e jour d'un cycle de 50 jours est faux (0.130). */
const tooSoon = (s: State, a: Analysis) => !!s.profile.birthYear && Number(a.today.slice(0, 4)) - s.profile.birthYear < 18 && (a.cycles.filter((c) => !c.flagged && !c.excluded && !c.horm && c.length <= 45).length < 4 || (a.cycleDay ?? 0) > a.len); // passé la durée habituelle, « phase lutéale » n'est plus qu'une supposition
export const phaseKnown = (s: State, a: Analysis) => !a.ptest && !ovuClash(s, a) && (!!a.ovuConfirmed || !(tooSoon(s, a) || s.profile.mode === 'perimenopause' || s.profile.mode === 'hormone' || a.wide || a.late >= 5));

/** « Ovulation estimée » ne s'écrit que si l'estimation est assez serrée ; sinon « fenêtre fertile ». La même règle pour le cercle et le calendrier (0.158.1). */
export const ovuTight = (a: Analysis) => !!a.ovuConfirmed || (!!a.ovulation && !a.fertileProvisional && a.used.length > 0 && diff(a.ovulation.from, a.ovulation.to) <= 6);

/** Fenêtres des 12 prochaines règles : l'incertitude s'accumule d'un cycle à l'autre (0.71). */
export function forecast(a: Analysis, n = 12) {
  if (!a.center || a.kind !== 'normal') return [];
  const out: { k: number; from: string; to: string; center: string; sd: number }[] = [];
  for (let k = 0; k < n; k++) out.push(k ? { k, ...later(a, k) } : { k, from: a.next!.from, to: a.next!.to, center: a.center, sd: a.half / 1.15 });
  return out;
}


/** Assez de cycles pour couvrir les 400 jours qu'on peut demander : avec des cycles courts, 14 s'arrêtaient à 10 mois (0.94). */
const far = (a: Analysis) => Math.ceil(400 / Math.max(15, a.mean || a.len || 28)) + 2;

/** L'ovulation de ce cycle passé peut-elle être située ? Seulement avant la première contraception hormonale connue, ou après son arrêt. Dans le doute, non. */
export function ovuKnown(s: State, c: { start: string; next: string }): boolean {
  const p = s.profile;
  if (p.mode === 'hormone') return false;
  if (p.hormoFrom && c.next <= p.hormoFrom) return true;
  return !HORMONAL.includes(p.contra) && (!p.contraStop || c.start >= p.contraStop);
}

/** Chance (0 à 1) d'avoir ses règles un jour à venir : dates possibles × durée habituelle (0.81). */
const bleedMemo = new WeakMap<Analysis, { m: Map<string, number>; fc: ReturnType<typeof forecast> }>();
export function bleedChance(a: Analysis, d: string): number {
  if (a.kind !== 'normal' || !a.lastStart || !a.center || !a.dist || d < a.today) return 0; // sans estimation du jour, rien pour la suite non plus
  let memo = bleedMemo.get(a);
  if (!memo) bleedMemo.set(a, memo = { m: new Map(), fc: forecast(a, far(a)).slice(1) });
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

/** Jour du cycle, à partir des dernières règles : le vrai jusqu'aux prochaines règles attendues (même en retard), estimé ensuite. */
function dayAt(a: Analysis, d: string): number {
  const n = diff(a.lastStart!, d) + 1, next = a.anchor || a.center;
  if (d <= a.today || !next || d < next) return n;
  // Même calcul que les règles prévues plus loin (`later`) : k fois la moyenne, arrondi à la fin, sinon le jour 1 glisse de mois en mois.
  const m = Math.max(15, a.mean || a.len || 28), gone = diff(next, d);
  let k = Math.floor(gone / m); while (Math.round((k + 1) * m) <= gone) k++; while (k > 0 && Math.round(k * m) > gone) k--;
  return gone - Math.round(k * m) + 1;
}

/** Le rappel tombe-t-il ce jour-là ? */
export function occursOn(r: MyRem, d: string, a: Analysis | null): boolean {
  if (r.rep === 'cycle') {
    if (!a || a.kind !== 'normal' || !a.lastStart || !r.cd || d < a.lastStart) return false;
    return dayAt(a, d) === r.cd;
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
  const fc = forecast(a, far(a));
  if (!fc.length) return { p: -1, win: null };
  const L = Math.max(2, Math.round(a.periodLen || 5));
  let best = 0, sum = 0, win: { from: string; to: string } | null = null;
  // Règles en cours : les jours qui restent d'après la durée habituelle.
  if (a.inPeriod && a.lastStart && m.from <= addDays(a.lastStart, L - 1) && m.to >= a.today) { best = 0.9; sum = 0.9; win = { from: a.lastStart, to: addDays(a.lastStart, L - 1) }; }
  for (const w of fc) {
    // Prochaines règles : les chances du jour (mises à jour en cas de retard), pas la fourchette figée.
    if (w.k === 0 && a.dist && a.lastStart) {
      let p = 0;
      a.dist.forEach((x, i) => { if (x > 1e-6) { const s = addDays(a.lastStart!, i); if (s <= m.to && addDays(s, L - 1) >= m.from) p += x; } });
      sum += p;
      if (p > best) { best = p; win = { from: w.from, to: addDays(w.to, L - 1) }; }
      continue;
    }
    // Cycles suivants : toute la courbe, comme le calendrier (bleedChance), pas seulement la fourchette affichée.
    let p = 0;
    for (let i = -Math.ceil(4 * w.sd); i <= 4 * w.sd; i++) {
      const x = addDays(w.center, i);
      if (x <= m.to && addDays(x, L - 1) >= m.from) p += Math.exp(-((i / w.sd) ** 2) / 2) / (w.sd * 2.5066);
    }
    sum += p;
    if (p > best) { best = p; win = { from: w.from, to: addDays(w.to, L - 1) }; }
  }
  return { p: Math.min(1, sum), win }; // un événement long, ou lointain, peut tomber sur l'une ou l'autre de deux règles
}


/** Jour du cycle d'une date (passée : depuis les dernières règles ; future : cycles estimés). */
export function cycleDay(a: Analysis, d: string, today: string): number | null {
  const starts = a.periods.map((p) => p.start).filter((x) => x <= d);
  if (!starts.length) return null;
  const n = diff(starts[starts.length - 1], d) + 1;
  if (d <= today || a.kind !== 'normal') return n;
  return dayAt(a, d);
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
/** Une nouvelle plaquette commence ce jour-là (après la pause, plus tôt, plus tard, ou sans pause). Le stock suit : la date de rupture se calcule depuis cette plaquette-ci. */
export function startPack(p: { packStart?: string; packPrev?: string; regimen?: string; contra?: string; pillStock?: { n: number; from: string; was?: { start: string; n: number; from: string; prev?: string } } }, date: string, today: string): void {
  if (!date || p.packStart === date) return;
  const pk = packInfo(p.regimen, p.packStart, date);
  // La date d'avant remise (appui par erreur) : le stock d'avant revient tel quel.
  const was = p.pillStock?.was; if (was && was.start === date) { p.pillStock = { n: was.n, from: was.from }; p.packStart = date; if (was.prev) p.packPrev = was.prev; else delete p.packPrev; return; }
  if (p.contra === 'pill' && p.pillStock) {
    // Commencée après le dernier comprimé actif : une boîte de plus est entamée. Sinon, c'est la date de la plaquette en cours qui est corrigée.
    const left = pillLeft(p.pillStock, 21, pk ? date : today).left, fresh = !!pk && pk.day > (p.regimen === 'cont' ? 21 : pk.active) && p.pillStock.from <= date; // en continu, une boîte peut n'avoir que 21 comprimés
    p.pillStock = { n: Math.max(1, left - (fresh ? 1 : 0)), from: date, ...(p.packStart ? { was: { start: pk ? addDays(date, 1 - pk.day) : p.packStart, n: p.pillStock.n, from: p.pillStock.from, ...(p.packPrev ? { prev: p.packPrev } : {}) } } : {}) };
  }
  // La plaquette d'avant : celle du bloc de 28 jours, ou le bloc précédent si celle-ci commence à l'heure ou avec quelques jours de retard.
  // Moins de 21 jours d'écart : une date corrigée, la plaquette d'avant ne change pas.
  if (p.packStart && pk && diff(p.packStart, date) >= 21) { const prev = addDays(date, 1 - pk.day - (pk.day <= 7 ? 28 : 0)); p.packPrev = prev < p.packStart ? p.packStart : prev; }
  p.packStart = date;
}
/** Un oubli noté dans les 7 derniers comprimés actifs de la plaquette : il faut enchaîner sans pause (HAS). */
export const lateMiss = (s: { days: Record<string, { pill?: string }> }, breakStart: string): boolean => Array.from({ length: 7 }, (_, i) => addDays(breakStart, -1 - i)).some((d) => s.days[d]?.pill === 'missed');
/** Début de la contraception hormonale, s'il est connu : la date choisie dans Nacre, ou une plaquette commencée avant. Vide : depuis toujours, pour l'app. */
export const hormoSince = (p: { contraSince?: string; packStart?: string; packPrev?: string }): string => (p.contraSince ? [p.contraSince, p.packStart, p.packPrev].filter((x): x is string => !!x).sort()[0] : '');
/** Jour de plaquette d'une date passée ou à venir (1 à 28), quand la plaquette qui la contient est connue. */
export function packDayOf(p: { packStart?: string; packPrev?: string; regimen?: string }, d: string): { day: number; active: number } | null {
  if (!p.packStart || p.regimen === 'cont') return null;
  const from = d >= p.packStart ? p.packStart : p.packPrev && d >= p.packPrev ? p.packPrev : ''; if (!from) return null;
  const n = diff(from, d), day = d >= p.packStart ? (n % 28) + 1 : n + 1, active = p.regimen === '24_4' ? 24 : 21; // la plaquette d'avant : jusqu'au début de celle-ci, même enchaînée
  if (d < p.packStart && diff(from, p.packStart) < active) return null; // trop court pour une plaquette : le début d'avant n'est pas connu
  return { day, active };
}
/** Premier jour de la plaquette en cours : la date notée la première fois, avancée de 28 jours en 28 jours. */
export const packNow = (p: { packStart?: string; regimen?: string }, today: string): string => { const pk = packInfo(p.regimen, p.packStart, today); return pk ? addDays(today, 1 - pk.day) : p.packStart || ''; };
/** Plaquette de 28 jours en cours : comprimés actifs (21, 24 ou 28 en continu) et jour dans la plaquette. */
export function packInfo(regimen: string | undefined, packStart: string | undefined, today: string): { active: number; day: number } | null {
  if (!packStart || diff(packStart, today) < 0) return null;
  const active = regimen === '24_4' ? 24 : regimen === 'cont' ? 28 : 21;
  return { active, day: (diff(packStart, today) % 28) + 1 };
}

/* ---------- Injection contraceptive (0.132) ---------- */
/** Semaines entre deux injections. En portugais, rien par défaut : elle est mensuelle ou trimestrielle. */
export const injGap = (p: { injWeeks?: number }) => p.injWeeks || (getLang() === 'pt' ? 0 : 12);
/** Date prévue de la prochaine, ou vide si on ne peut pas la dire. */
export const injNext = (p: { contra: string; contraDate?: string; injWeeks?: number }): string => (p.contra === 'injection' && p.contraDate && injGap(p) ? addDays(p.contraDate, injGap(p) * 7) : '');
type InjD = { d: string; w: number }; type Inj = { contra: string; contraDate?: string; injWeeks?: number; injs?: InjD[]; birth?: string; pregEnd?: string };
/** Toutes les injections connues, de la plus ancienne à la dernière, chacune avec l'intervalle affiché ce jour-là (0 : inconnu, on lit alors celui d'aujourd'hui). Celles d'avant une grossesse ne disent rien de celles d'après. */
export const injList = (p: Inj): InjD[] => { const end = [p.birth, p.pregEnd].filter((d): d is string => typeof d === 'string').sort().pop() || '', xs = (p.injs || []).filter((x) => x.d >= end), c = p.contraDate; return c ? [...xs.filter((x) => x.d < c), { d: c, w: injGap(p) }] : xs; };
const weeks = (p: Inj, x: InjD) => x.w || injGap(p);
/** Jusqu'où une injection protège : une semaine après la date prévue de la suivante (NHS : préservatif au-delà, et une contraception d'urgence peut être utile). */
const injEnd = (p: Inj, x: InjD) => addDays(x.d, weeks(p, x) * 7 + 7);
/** Les injections faites au-delà : la protection met 7 jours à revenir. */
const injLates = (p: Inj, strict = false): string[] => injList(p).filter((x, i, xs) => i > 0 && !!weeks(p, xs[i - 1]) && (x.d > injEnd(p, xs[i - 1]) || (strict && x.d > addDays(xs[i - 1].d, Math.max(weeks(p, xs[i - 1]), injGap(p)) * 7)))).map((x) => x.d);
/** La dernière injection a été faite en retard : ce jour-là, sinon vide. */
export const injLate = (p: Inj): string => (p.contra === 'injection' && p.contraDate && injLates(p, true).includes(p.contraDate) ? p.contraDate : '');
/** Ce rapport-là était-il couvert par une injection ? `null` : on n'en sait rien (aucune connue avant lui, ou intervalle inconnu). */
export function injCover(p: Inj, d: string): boolean | null {
  if (p.contra !== 'injection') return null;
  const x = injList(p).filter((i) => i.d < d).pop(); if (!x || !weeks(p, x)) return null;
  return d <= injEnd(p, x) && !(injLates(p).includes(x.d) && diff(x.d, d) < 7);
}
/** Presque deux intervalles sans rien, dans les trois derniers mois : une injection a peut-être été faite sans être notée. Le trou le plus ancien d'abord. */
export function injHole(p: Inj, T: string): [InjD, InjD] | null {
  if (p.contra !== 'injection') return null;
  const xs = injList(p); for (let i = 1; i < xs.length; i++) { const g = weeks(p, xs[i - 1]) * 7; if (g && diff(xs[i].d, T) <= 92 && diff(xs[i - 1].d, xs[i].d) >= 2 * g - Math.min(14, g / 4)) return [xs[i - 1], xs[i]]; }
  return null;
}
/** Une date d'injection, à partir de la liste `from` : plus tard, elle s'y ajoute ; plus tôt, ou à moins d'un demi-intervalle, elle corrige. Effacée, les précédentes restent connues. */
export function putInj(p: Inj, from: InjD[], v: string) { p.injs = (v ? from.filter((x) => x.d < v && diff(x.d, v) * 2 >= (weeks(p, x) || 4) * 7) : from).slice(-8); if (!p.injs.length) delete p.injs; if (v) p.contraDate = v; else delete p.contraDate; }
/** Début de la méthode actuelle : le jour où elle a été choisie dans Nacre, ou la pose (la première injection) si elle est plus ancienne. */
export const methodFrom = (p: Inj & { contraFrom?: string; contraSince?: string }): string => (p.contra === 'injection' && !(p.contraFrom ?? p.contraSince) ? '' : [p.contraFrom ?? p.contraSince, ...(['hiud', 'copper', 'implant'].includes(p.contra) ? [p.contraDate] : p.contra === 'injection' ? injList(p).map((x) => x.d) : [])]
  .filter((x): x is string => !!x).sort()[0] || ''); // une injection sans date de choix : la dernière notée n'est pas la première
export interface Span { m: string; from?: string; to?: string; last?: string }
/** Les méthodes l'une après l'autre, la plus ancienne d'abord ; chacune s'arrête au début de la suivante (un implant posé le 1er août et noté en septembre commence le 1er août). */
export const methodSpans = (p: Inj & { contraFrom?: string; contraSince?: string; before?: { m: string; to: string; from?: string; last?: string }[] }): Span[] => {
  const cur = methodFrom(p), xs: Span[] = [...(p.before || []).map((x) => ({ ...x })), ...(p.contra === 'none' ? [] : [{ m: p.contra, ...(cur ? { from: cur } : {}) }])];
  for (let i = 0; i + 1 < xs.length; i++) { const nx = xs[i + 1].from; if (nx && xs[i].to && nx < xs[i].to! && !(xs[i].from && nx <= xs[i].from!)) xs[i].to = nx; }
  return xs;
};

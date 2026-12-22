// Moteur de prévision par probabilités (0.71). Pur, testé (tests/run.js) et comparé à l'ancien calcul (tests/bench.js).
// Au lieu d'une date, une probabilité pour chaque durée de cycle possible :
// 1. le rythme observé, les cycles récents comptant plus, un cycle atypique comptant peu (loi de Student) ;
// 2. un repère de population tant qu'il y a peu de cycles (il s'efface à mesure que les cycles s'ajoutent) ;
// 3. si l'ovulation est repérée (température, test LH), le délai ovulation → règles, propre à la personne quand il est connu ;
// 4. les jours déjà passés sans règles sont retirés : la probabilité se met à jour chaque matin.
export const MIN_LEN = 15, MAX_LEN = 200;
export type Dist = number[]; // index = durée du cycle (jours entre deux premiers jours de règles)

const zero = (): Dist => new Array(MAX_LEN + 1).fill(0);
const norm = (d: Dist): Dist => { const s = d.reduce((x, y) => x + y, 0); return s > 0 ? d.map((x) => x / s) : d; };
/** Densité de Student non normalisée (4 degrés de liberté) : plus tolérante qu'une loi normale aux cycles atypiques. */
const student = (x: number, m: number, s: number, nu = 4) => Math.pow(1 + ((x - m) / s) ** 2 / nu, -(nu + 1) / 2);

export interface Prior { mean: number; tau: number; sd: number } // durée attendue, incertitude dessus, variation d'un cycle à l'autre

/** Rythme estimé : moyenne et variation, en réduisant le poids des cycles anciens et atypiques. */
export function fit(lengths: number[], prior: Prior) {
  const n = lengths.length;
  const age = lengths.map((_, i) => Math.pow(0.9, n - 1 - i));
  let m = prior.mean, s2 = prior.sd ** 2, eff = 0;
  if (n) {
    const o = [...lengths].sort((a, b) => a - b);
    m = o[n >> 1];
    for (let it = 0; it < 12; it++) {
      const w = lengths.map((x, i) => (age[i] * 5) / (4 + (x - m) ** 2 / s2));
      eff = w.reduce((a, b) => a + b, 0);
      // Le repère aussi est robuste : des cycles réguliers de 50 ou 60 jours ne doivent pas être ramenés de force vers 29.
      const k0 = ((s2 / prior.tau ** 2) * 5) / (4 + ((m - prior.mean) / prior.tau) ** 2);
      m = (k0 * prior.mean + w.reduce((a, wi, i) => a + wi * lengths[i], 0)) / (k0 + eff);
      const nu0 = 1.2; // choisi au banc d.essai (tests/bench.js) : bon équilibre entre rythmes réguliers et variables
      s2 = (nu0 * prior.sd ** 2 + w.reduce((a, wi, i) => a + wi * (lengths[i] - m) ** 2, 0)) / (nu0 + age.reduce((a, b) => a + b, 0));
    }
  }
  const varMean = 1 / (1 / prior.tau ** 2 + eff / s2);
  return { mean: m, sd: Math.sqrt(s2), pred: Math.sqrt(s2 + varMean) };
}

/** Probabilité de chaque durée de cycle, d'après les cycles passés. */
export function lengthDist(lengths: number[], prior: Prior): Dist {
  const f = fit(lengths, prior);
  const d = zero();
  for (let L = MIN_LEN; L <= MAX_LEN; L++) d[L] = student(L, f.mean, f.pred);
  const p = norm(d);
  // 3 % pour un cycle inhabituellement long (ovulation retardée) : sans ça, un long retard paraîtrait impossible.
  const tail = zero();
  for (let L = Math.round(f.mean); L <= MAX_LEN; L++) tail[L] = Math.exp(-(L - f.mean) / 12);
  const q = norm(tail);
  return p.map((x, i) => 0.97 * x + 0.03 * q[i]);
}

/** Ovulation repérée au jour `ov` du cycle (0 = premier jour des règles) : le délai jusqu'aux règles varie peu. */
export function fromOvulation(ov: number, luteal: number, sd: number): Dist {
  const d = zero();
  for (let L = Math.max(MIN_LEN, ov + 5); L <= MAX_LEN; L++) d[L] = student(L, ov + luteal, sd, 5);
  return norm(d);
}

/** Phase lutéale (jours de l'ovulation aux règles) : repère de 13 jours, corrigé par les cycles où elle a été mesurée. */
export function lutealOf(measured: number[]) {
  const xs = measured.filter((x) => x >= 7 && x <= 18).slice(-6);
  const mean = (13 * 2 + xs.reduce((a, b) => a + b, 0)) / (2 + xs.length);
  return { mean, sd: xs.length >= 3 ? 1.5 : 2, n: xs.length };
}

/** Retire les durées déjà dépassées (`gone` jours se sont écoulés sans que les règles arrivent). */
export function given(d: Dist, gone: number): Dist {
  const out = d.map((x, i) => (i < gone ? 0 : x));
  const s = out.reduce((a, b) => a + b, 0);
  return s > 1e-9 ? out.map((x) => x / s) : zero();
}

/** Plus petite fourchette qui contient au moins `p` de la probabilité. */
export function shortest(d: Dist, p: number): { from: number; to: number; p: number } {
  let best = { from: 0, to: d.length - 1, p: 1 }, lo = 0, sum = 0;
  for (let hi = 0; hi < d.length; hi++) {
    sum += d[hi];
    while (sum - d[lo] >= p) sum -= d[lo++];
    if (sum >= p && (hi - lo < best.to - best.from || (hi - lo === best.to - best.from && sum > best.p))) best = { from: lo, to: hi, p: sum };
  }
  return best;
}
export const quantile = (d: Dist, p: number) => { let s = 0; for (let i = 0; i < d.length; i++) { s += d[i]; if (s >= p) return i; } return d.length - 1; };
export const mass = (d: Dist, from: number, to: number) => { let s = 0; for (let i = Math.max(0, from); i <= to && i < d.length; i++) s += d[i]; return s; };

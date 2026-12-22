// Garde-fous statistiques (0.90). Pur, testé (tests/truth.js).
// Une app qui compare des dizaines de choses entre elles finit toujours par « trouver » quelque chose : avec des notes écrites au hasard,
// les analyses d'avant la 0.90 montraient un lien chez plus de 4 personnes sur 10. Ici, on n'affirme un lien, un moment ou un maximum
// que si le hasard l'explique mal, en tenant compte du nombre de comparaisons faites (correction de Bonferroni).
const LF: number[] = [0];
const lf = (n: number) => { for (let i = LF.length; i <= n; i++) LF[i] = LF[i - 1] + Math.log(i); return LF[n]; };
const lc = (n: number, k: number) => lf(n) - lf(k) - lf(n - k);

/** Test exact de Fisher, unilatéral : chance d'observer au moins `a` fois sur `na` (contre `b` sur `nb`) sans aucun lien. */
export function fisher(a: number, na: number, b: number, nb: number): number {
  const K = a + b, N = na + nb;
  let p = 0;
  for (let x = a; x <= Math.min(K, na); x++) if (K - x <= nb) p += Math.exp(lc(na, x) + lc(nb, K - x) - lc(N, K));
  return Math.min(1, p);
}
/** Chance d'avoir au moins `k` succès sur `n` avec une probabilité `p` à chaque fois. */
export function binomTail(k: number, n: number, p: number): number {
  if (k <= 0) return 1;
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  let s = 0;
  for (let x = k; x <= n; x++) s += Math.exp(lc(n, x) + x * Math.log(p) + (n - x) * Math.log(1 - p));
  return Math.min(1, s);
}
/** Écart entre deux moyennes, en erreurs types (t de Welch). 0 si l'une des séries est trop courte. */
export function welch(x: number[], y: number[], min = 5): number {
  if (x.length < min || y.length < min) return 0;
  const m = (v: number[]) => v.reduce((p, c) => p + c, 0) / v.length;
  const mx = m(x), my = m(y);
  // Une série parfaitement constante n'a pas une incertitude nulle : au moins celle d'un arrondi.
  const se = (v: number[], mv: number) => Math.max(0.08, v.reduce((p, c) => p + (c - mv) ** 2, 0) / (v.length - 1)) / v.length;
  return (mx - my) / Math.sqrt(se(x, mx) + se(y, my));
}

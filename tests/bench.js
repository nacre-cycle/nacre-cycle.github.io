// Banc d'essai du moteur : `node tests/bench.js`. Compare l'ancien calcul (médiane ± 1,5 MAD) et le nouveau (js/predict.ts)
// sur des historiques SIMULÉS (aucune donnée réelle) : chaque personne a son rythme, sa variation, et parfois une ovulation tardive.
import { lengthDist, shortest, quantile, given } from '../js/predict.ts';
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const med = (xs) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const old = (xs, dec) => {
  if (xs.length < 2) { const c = xs.length ? Math.round((xs[0] + dec) / 2) : dec; return { c, from: c - 5, to: c + 5 }; }
  const m = med(xs), mad = med(xs.map((x) => Math.abs(x - m)));
  const c = Math.round(med([...xs, ...xs.slice(-3)])), h = Math.min(10, Math.max(2, Math.round(1.5 * mad)));
  return { c, from: c - h, to: c + h };
};
const GROUPS = { 'réguliers': [1.3, 0.02], 'ordinaires': [2.6, 0.05], 'variables': [5, 0.12], 'très variables': [9, 0.2] };
const P = Number(process.argv[2] || 0.75);
console.log(`couverture visée ${P}\ngroupe · nb cycles | ancien : couverture, largeur, erreur | nouveau : couverture, largeur, erreur`);
for (const [g, [sd, late]] of Object.entries(GROUPS)) for (const n of [0, 1, 2, 3, 6, 12]) {
  const r = { o: [0, 0, 0], n: [0, 0, 0] }, N = 4000;
  for (let i = 0; i < N; i++) {
    const mu = Math.min(38, Math.max(23, 29 + 3 * gauss()));
    const draw = () => Math.max(16, Math.round(mu + sd * gauss() + (rnd() < late ? 4 + rnd() * 14 : 0)));
    const xs = Array.from({ length: n }, draw), y = draw(), dec = Math.round(mu + 1.5 * gauss());
    const a = old(xs, dec);
    const d = lengthDist(xs, { mean: dec, tau: 2.5, sd: 2.8 }), w = shortest(d, P), c = quantile(d, 0.5);
    for (const [k, f, t, m] of [['o', a.from, a.to, a.c], ['n', w.from, w.to, c]]) { r[k][0] += y >= f && y <= t; r[k][1] += t - f + 1; r[k][2] += Math.abs(y - m); }
  }
  const s = (x) => `${Math.round((100 * x[0]) / N)} %  ${(x[1] / N).toFixed(1)} j  ${(x[2] / N).toFixed(2)}`;
  console.log(`${g.padEnd(15)} ${String(n).padStart(2)} | ${s(r.o)} | ${s(r.n)}`);
}
void given;

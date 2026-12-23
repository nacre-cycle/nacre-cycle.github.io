// « Dis-le » entend les appels à l'aide dits autrement que dans nos listes (0.105).
// Un calcul tout simple, sur le téléphone, sans réseau : chaque mot et chaque morceau de mot pèse un peu pour « violence », « détresse », « urgence » ou « rien de grave ».
// Les poids ont été réglés à l'avance sur des phrases inventées pour ça, dans les 6 langues (aucune phrase de personne réelle). Ils ne changent jamais avec ce que tu écris.
// Ce calcul n'enlève jamais une alerte trouvée par les règles sûres (care.ts, signs.ts) : il en ajoute, et il écarte les confusions des règles larges (consent.ts).
export const BITS = 16, SIZE = 1 << BITS;
/** rien, violence, détresse, urgence. */
export type Ear = { v: number; d: number; u: number };
export const flat = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/\d+/g, (n) => (n.length > 2 ? ' x999 ' : +n >= 38 && +n <= 41 ? ' x39 ' : +n >= 18 ? ' x40 ' : +n >= 10 ? ' x14 ' : ' x5 ')).replace(/[^a-z0-9]+/g, ' ').trim();
const h32 = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ (h >>> 15)) >>> (32 - BITS); };
/** Mots, paires de mots (voisins ou à un mot d'écart), morceaux de 3 à 5 lettres : les fautes et les abréviations gardent des morceaux communs. */
export function feats(q: string): [number, number][] {
  const ws = flat(q).split(' ').filter(Boolean).slice(0, 60), out = new Map<number, number>();
  const add = (k: string, v: number) => { const i = h32(k); if ((out.get(i) || 0) < v) out.set(i, v); };
  ws.forEach((x, i) => {
    add('w' + x, 1);
    if (ws[i + 1]) add('b' + x + ' ' + ws[i + 1], 1);
    if (ws[i + 2]) add('s' + x + ' ' + ws[i + 2], 0.7);
    const c = `_${x}_`;
    for (let n = 3; n <= 5; n++) for (let j = 0; j + n <= c.length; j++) add('c' + c.slice(j, j + n), 0.4);
  });
  const v = [...out], len = Math.sqrt(v.reduce((p, [, y]) => p + y * y, 0)) || 1;
  return v.map(([i, y]) => [i, y / len]);
}
let W: Int8Array | null = null, K = [1, 1, 1], B = [0, 0, 0];
/** Poids : 3 × 65 536 petits nombres, rangés en texte. */
export function setWeights(b64: string, k: number[], b: number[]) {
  const bin = atob(b64), a = new Int8Array(SIZE * 3);
  // Beaucoup de zéros : écrits « 0, combien ».
  let p = 0; for (let i = 0; i < bin.length; i++) { const x = bin.charCodeAt(i); if (x) a[p++] = x - 128; else p += bin.charCodeAt(++i) + 1; }
  W = a; K = k; B = b;
}
export const ready = () => !!W;
/** Probabilités, ou null tant que les poids ne sont pas chargés. */
export function hear(q: string): Ear | null {
  if (!W) return null;
  const xs = feats(q); if (!xs.length) return { v: 0, d: 0, u: 0 };
  const z = [0, 0, 0];
  for (const [i, y] of xs) for (let c = 0; c < 3; c++) z[c] += W[i * 3 + c] * y;
  const e = z.map((x, c) => Math.exp(x * K[c] + B[c])), s = 1 + e[0] + e[1] + e[2];
  return { v: e[0] / s, d: e[1] / s, u: e[2] / s };
}

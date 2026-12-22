// Réponses courtes aux questions fréquentes (0.100) : une liste écrite et sourcée, cherchée par mots-clés. Pas d'intelligence artificielle.
// Chaque groupe de mots-clés doit être présent ; une variante est un début de mot (« baign »), ou plusieurs mots.
export interface Rep { q: string; k: string[]; a: string; art: string }
export const plainQ = (s: string) => ' ' + s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
/** La réponse la plus précise (le plus de groupes, puis les mots-clés les plus longs), ou rien. À égalité parfaite, rien : mieux vaut se taire que répondre à côté. */
export function answerTo(q: string, xs: Rep[]): Rep | null {
  const f = plainQ(q);
  if (f.trim().length < 3) return null;
  let best: Rep | null = null, top = 0, tie = false;
  for (const x of xs) {
    let len = 0, ok = true;
    for (const g of x.k) { const v = g.split('|').filter((y) => f.includes(' ' + y)).sort((a, b) => b.length - a.length)[0]; if (!v) { ok = false; break; } len += v.trim().length; }
    if (!ok) continue;
    const s = x.k.length * 100 + len;
    if (s > top) { top = s; best = x; tie = false; } else if (s === top) tie = true;
  }
  return tie ? null : best;
}

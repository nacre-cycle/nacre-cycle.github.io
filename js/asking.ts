// La demande du téléphone (empreinte, visage) peut cacher la page un instant : ce n'est pas une absence, et le verrou « Immédiatement » refermait le carnet à peine ouvert (0.155).
// Ce drapeau retombe toujours : une minute au plus par demande, deux secondes après la réponse, même si le téléphone ne répond jamais. Ensuite le verrouillage reprend ses droits.
export const MAX = 60_000, AFTER = 2_000;
let from = 0, mono = 0, len = 0, open = 0, timer: any = 0;
let answered = () => {}, over = () => {};
const within = (x: number) => x >= 0 && x < len;
/** Deux horloges, la première qui dépasse suffit : l'une s'arrête quand le téléphone dort, l'autre suit les réglages. */
export const asking = () => within(Date.now() - from) && within(performance.now() - mono);
function set(ms: number) { from = Date.now(); mono = performance.now(); len = ms; clearTimeout(timer); timer = setTimeout(() => { len = 0; over(); }, ms); }
/** `yes` : le téléphone vient de confirmer. `end` : le drapeau est retombé. */
export const onAsk = (yes: () => void, end: () => void) => { answered = yes; over = end; };
export async function whileAsking<T>(ask: () => Promise<T>): Promise<T> {
  open++; set(MAX);
  try { const r = await ask(); if (r) answered(); return r; } finally { open--; if (!open && asking()) set(Math.min(AFTER, len - (Date.now() - from))); }
}

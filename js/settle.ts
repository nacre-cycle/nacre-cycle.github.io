// Ce qui change sur place se range en douceur (0.185). render() redessine tout : sans ceci, une carte qui s'ouvre pousse les autres d'un coup.
// On note où était chaque bloc avant le dessin, puis il glisse vers sa nouvelle place ; un bloc nouveau apparaît en fondu. Seulement `transform` et `opacity`, un quart de seconde, rien si le téléphone demande moins d'animations.
interface Block { key: string; kind: string; txt: string; y: number; el: HTMLElement; kids?: Block[] }
interface Before { sel: string; h: number; blocks: Block[] }
const EASE = 'cubic-bezier(.2, .8, .2, 1)', MS = 240, FAR = 720;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SKIP = '.toast, .backdrop, .top, .parts, canvas, svg, script';

function read(box: HTMLElement, deep: number): Block[] {
  const seen: Record<string, number> = {}, base = box.offsetTop, out: Block[] = [];
  for (const el of box.children as unknown as HTMLElement[]) {
    if (typeof el.offsetTop !== 'number' || el.matches(SKIP)) continue;
    const kind = el.tagName + '.' + (el.classList[0] || ''), head = el.dataset.key || el.dataset.reveal || el.id || (el.matches('h1, h2, h3, button, summary') ? el : el.querySelector('h2, h3, b, summary'))?.textContent?.slice(0, 48) || '';
    let key = kind + '|' + head; seen[key] = (seen[key] || 0) + 1; key += '|' + seen[key];
    out.push({ key, kind, txt: el.textContent || '', y: el.offsetTop - (el.offsetParent === box ? 0 : base), el, kids: deep && el.children.length > 1 && el.children.length < 40 ? read(el, deep - 1) : undefined });
  }
  return out;
}
const host = (root: HTMLElement) => { for (const sel of ['.sheet-body', '#main']) { const el = root.querySelector<HTMLElement>(sel); if (el) return { sel, el }; } return null; };
/** Quelqu'un écrit ou fait glisser un curseur : rien ne bouge sous ses doigts. */
const busy = () => { const f = document.activeElement; return !!f?.matches?.('textarea, input:not([type="checkbox"]):not([type="radio"])'); };

/** Avant le dessin : où est chaque bloc. */
export function before(root: HTMLElement): Before | null {
  try {
    if (!('animate' in Element.prototype) || document.hidden || still() || busy()) return null;
    const h = host(root); if (!h) return null;
    return { sel: h.sel, h: h.el.parentElement?.offsetHeight || 0, blocks: read(h.el, 1) };
  } catch { return null; }
}
function pair(was: Block[], now: Block[], level: number): void {
  const left = new Map(was.map((b) => [b.key, b])), lost: Block[] = [], fresh: Block[] = [];
  const met: [Block, Block, boolean][] = [];
  for (const b of now) { const a = left.get(b.key); if (a) { left.delete(b.key); met.push([a, b, false]); } else fresh.push(b); }
  lost.push(...left.values());
  for (const b of fresh) { const i = lost.findIndex((a) => a.kind === b.kind); if (i >= 0) met.push([lost.splice(i, 1)[0], b, true]); else if (!b.el.classList.contains('reveal')) b.el.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: MS, easing: EASE, composite: 'replace' }); }
  for (const [a, b, changed] of met) {
    const dy = a.y - b.y;
    if (Math.abs(dy) > 1 && Math.abs(dy) < FAR) b.el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: MS, easing: EASE });
    if (changed && a.txt !== b.txt) b.el.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    if (level && a.kids && b.kids) pair(a.kids, b.kids, level - 1);
  }
}
/** Après le dessin, si c'est toujours le même écran. */
export function after(root: HTMLElement, b: Before | null): void {
  if (!b) return;
  try {
    const h = host(root); if (!h || h.sel !== b.sel) return;
    pair(b.blocks, read(h.el, 1), 1);
    height(root, b);
  } catch { /* un décor ne casse jamais un écran */ }
}
/** Une fiche est posée en bas : plus haute, elle monte ; plus basse, elle redescend (le bas est prolongé par .sheet::after). */
export function height(root: HTMLElement, b: Before | null): void {
  if (!b) return;
  try {
    const h = host(root); if (!h || h.sel !== b.sel) return;
    const box = h.el.parentElement!, d = (box.offsetHeight || 0) - b.h;
    if (b.sel === '.sheet-body' && Math.abs(d) > 1) box.animate([{ transform: `translate(-50%, ${d}px)` }, { transform: 'translate(-50%, 0)' }], { duration: MS, easing: EASE });
  } catch { /* un décor ne casse jamais un écran */ }
}

// Mouvements (0.158) : ce qui glisse d'un onglet à l'autre, et la fiche qu'on ferme en la tirant vers le bas. Rien ne bouge si le téléphone demande moins d'animations.
import { S, onRender } from './app.ts';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const TABS = ['today', 'calendar', 'history', 'explore', 'settings'];
/** Où était le bouton choisi, par barre : il part de là pour rejoindre sa nouvelle place. */
const was: Record<string, number> = {};
let tab = '', wasMe = '';
onRender(() => {
  const main = document.querySelector<HTMLElement>('#main');
  if (!main?.querySelectorAll || !S.state?.onboarded || S.locked) { tab = ''; return; }
  let dir = tab && tab !== S.tab ? TABS.indexOf(S.tab) - TABS.indexOf(tab) : 0;
  const same = tab === S.tab;
  // « Moi » : une page s'ouvre vers la droite, le retour revient de la gauche (0.187).
  if (same && S.tab === 'settings' && (S.me || '') !== wasMe) dir = S.me ? 1 : -1;
  wasMe = S.me || '';
  tab = S.tab;
  document.querySelectorAll<HTMLElement>('.parts, .tabbar').forEach((bar) => {
    const el = bar.querySelector<HTMLElement>('[aria-pressed="true"], [aria-current="page"]'), nav = bar.classList.contains('tabbar'), key = nav ? 'nav' : bar.getAttribute('aria-label') || '';
    if (!el) { delete was[key]; return; }
    const x = el.offsetLeft, dx = key in was && (nav || same) ? was[key] - x : 0;
    was[key] = x;
    if (!dx) return;
    el.style.setProperty('--dx', dx + 'px'); el.classList.add('slid');
    if (!nav) dir = -dx;
  });
  if (dir && main.classList.contains('tab-enter')) main.classList.add(dir > 0 ? 'go-l' : 'go-r');
});

/* Fermer une fiche en la tirant vers le bas : depuis la poignée, ou depuis son contenu s'il est déjà tout en haut. */
let g: { el: HTMLElement; x: number; y: number; at: number; dy: number; on: boolean } | null = null;
const reset = (el: HTMLElement) => { el.style.transition = still() ? '' : 'transform .22s var(--ease)'; el.style.transform = ''; setTimeout(() => { el.style.transition = ''; }, 240); };
document.addEventListener('touchstart', (e) => {
  g = null;
  const at = e.target as HTMLElement, el = at.closest?.<HTMLElement>('.sheet');
  if (!el || e.touches.length !== 1 || S.locked) return;
  // Un champ, un curseur ou une zone qui défile en largeur garde son geste.
  if (at.closest('input, textarea, select, [contenteditable], [role="slider"], canvas, #ring, .stage')) return;
  // Fiche où l'on écrit : seulement depuis la poignée, pour ne pas perdre un brouillon sur un geste vif.
  if (!at.closest('.sheet-grip') && ((el.querySelector('.sheet-body')?.scrollTop || 0) > 0 || el.querySelector('input:not([type="range"]):not([type="search"]), textarea, select'))) return;
  g = { el, x: e.touches[0].clientX, y: e.touches[0].clientY, at: Date.now(), dy: 0, on: false };
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  if (!g) return;
  if (e.touches.length !== 1 || !g.el.isConnected) { if (g.on) reset(g.el); g = null; return; }
  const dy = e.touches[0].clientY - g.y, dx = Math.abs(e.touches[0].clientX - g.x);
  if (!g.on) { if (dy < -6 || dx > 12) { g = null; return; } if (dy < 12) return; g.on = true; }
  g.dy = Math.max(0, dy - 12);
  g.el.style.transform = `translate(-50%, ${g.dy}px)`;
}, { passive: true });
const end = (cancel: boolean) => {
  if (!g) return;
  const { el, dy, at, on } = g;
  g = null;
  if (!on) return;
  if (!cancel && (dy > 130 || (dy > 50 && dy / (Date.now() - at) > 0.55))) el.querySelector<HTMLElement>('.sheet-grip')?.click(); // le même chemin que la poignée
  else reset(el);
};
document.addEventListener('touchend', () => end(false), { passive: true });
document.addEventListener('touchcancel', () => end(true), { passive: true });

/* Un mot sous une perle, ou le titre d'un onglet en grand texte (0.164), tient toujours en entier (0.161) : trop long pour sa colonne, il s'écrit un peu plus petit au lieu de perdre sa dernière lettre à la ligne. */
onRender(() => {
  const all = [...document.querySelectorAll<HTMLElement>('.pbtn .pl, .ptop .pl, .top h1, .pearls .disc .k, .cat button > span:not(.sr)')];
  const over = all.map((e) => (e.scrollWidth > e.clientWidth + 1 && e.clientWidth ? e.clientWidth / e.scrollWidth : 1));
  all.forEach((e, i) => { if (over[i] < 1) e.style.fontSize = Math.max(8.6, parseFloat(getComputedStyle(e).fontSize) * over[i] * 0.98) + 'px'; });
});

/* Le fond dérive tant qu'on regarde l'écran, puis se fige vingt secondes après le dernier geste, sous une fiche ou en arrière-plan : la batterie ne paie pas un décor (0.185). */
let restT: ReturnType<typeof setTimeout> | undefined;
const drift = () => {
  const b = document.querySelector<HTMLElement>('.bgfx'); if (!b?.classList) return;
  clearTimeout(restT);
  const off = document.hidden || !!S.sheets?.length;
  b.classList.toggle('rest', off);
  if (!off) restT = setTimeout(() => b.classList.add('rest'), 20000);
};
for (const n of ['pointerdown', 'scroll', 'visibilitychange', 'keydown']) document.addEventListener(n, drift, { passive: true });
onRender(drift);

/* Un écran ou une fiche qui dépasse d'un rien se resserre, au lieu de défiler de quelques pixels (0.185). */
onRender(() => {
  const ob = document.querySelector<HTMLElement>('.ob');
  if (ob?.classList && document.documentElement.scrollHeight > innerHeight) ob.classList.add('snug');
  // Un onglet : le vide laissé sous la barre du bas suffit à rattraper ces quelques pixels (0.186).
  const main = document.querySelector<HTMLElement>('#main'), more = main ? document.documentElement.scrollHeight - innerHeight : 0;
  if (main?.style && more > 0 && more <= 28) main.style.paddingBottom = parseFloat(getComputedStyle(main).paddingBottom) - more + 'px';
  const b = document.querySelector<HTMLElement>('.sheet-body'), over = b ? b.scrollHeight - b.clientHeight : 0;
  if (over > 0 && over <= 44) b!.parentElement?.classList.add('snug');
});

/* Premier démarrage : la question suivante arrive d'un côté, la précédente de l'autre, et la barre se remplit (0.185). */
let obAt = -1;
onRender(() => {
  const at = S.state && !S.state.onboarded && !S.locked && S.ob ? S.ob.step : -1, was = obAt; obAt = at;
  if (at < 0 || was < 0 || at === was) return;
  const b = document.querySelector<HTMLElement>('.ob'); if (!b?.classList) return;
  b.classList.add('ob-go', at > was ? 'go-l' : 'go-r');
});

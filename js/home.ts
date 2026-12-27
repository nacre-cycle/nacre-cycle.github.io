// « Mon accueil » (0.74) : l'ordre des cartes de l'accueil, et celles qu'on ne veut pas voir.
// Le cercle, le bouton des règles, les alertes santé et les rappels restent toujours en haut.
import { S, on, onRender, sheetView, commit } from './app.ts';
import { icon } from './icons.ts';
import { t } from './i18n.ts';
import type { State } from './model.ts';

export const HOME = ['next', 'quick', 'article'];
/** Ce qui peut paraître dans « À savoir » ou dans la fiche Prévisions : montré ou non, sans place à choisir. */
const EXTRA = ['noticed', 'care', 'forecast'];
const label = (k: string) => ({
  next: [t('Prochaines règles'), t('Dates, chances jour par jour')], quick: [t('Comment ça va ?'), t('Douleur, symptômes, humeur en un geste')],
  noticed: [t('Nacre a remarqué'), t('Une phrase sur ce que disent tes notes')], forecast: [t('Ta semaine à venir'), t('Symptômes probables, jour par jour')],
  care: [t('Prendre soin de toi'), t('Une idée douce selon le moment')], article: [t('Pour toi aujourd\'hui'), t('Quatre cartes courtes à lire')],
} as Record<string, string[]>)[k];

/** Ordre choisi, complété par les cartes ajoutées depuis (jamais de carte perdue après une mise à jour). */
export function homeOrder(s: State): string[] {
  const own = (s.settings.home || []).filter((k, i, xs) => HOME.includes(k) && xs.indexOf(k) === i);
  if (!own.length) return HOME;
  for (const k of HOME) if (!own.includes(k)) { const prev = HOME[HOME.indexOf(k) - 1]; own.splice(prev ? own.indexOf(prev) + 1 : 0, 0, k); }
  return own;
}
sheetView('home', () => {
  const s = S.state, order = homeOrder(s), off = s.settings.homeOff || [];
  const row = (k: string, i: number, still = false) => {
    const [name, sub] = label(k), on = !(off.includes(k) || (k === 'article' && s.settings.noDaily));
    return `<div class="li hm${on ? '' : ' hm-off'}">${still ? '' : `<span class="hm-mv"><button data-a="hm-mv" data-k="${k}" data-v="-1" aria-label="${t('Monter : {n}', { n: name })}" ${i ? '' : 'disabled'}>${icon('left', 18)}</button><button data-a="hm-mv" data-k="${k}" data-v="1" aria-label="${t('Descendre : {n}', { n: name })}" ${i < order.length - 1 ? '' : 'disabled'}>${icon('right', 18)}</button></span>`}
      <span class="lt"><b>${name}</b><small>${sub}</small></span><button class="switch" role="switch" aria-checked="${on}" aria-label="${name}" data-a="hm-sw" data-k="${k}"></button></div>`;
  };
  return `<h2>${t('Mon accueil')}</h2><p class="muted">${t('Range les cartes avec les flèches, masque celles qui ne te servent pas. Le cercle, les alertes et tes rappels restent en haut.')}</p>
    <section class="list glass" style="margin-top:12px">${order.map((k, i) => row(k, i)).join('')}</section>
    <p class="section-title" role="heading" aria-level="3">${t('Dans « À savoir » et « Prévisions »')}</p><section class="list glass">${EXTRA.map((k) => row(k, 0, true)).join('')}</section>
    ${s.settings.home || off.length ? `<div class="center"><button class="link" data-a="hm-reset">${t('Revenir à l\'ordre d\'origine')}</button></div>` : ''}
    <button class="btn" data-a="sheet-close">${t('Terminé')}</button>`;
});
let moved = '';
on('hm-mv', (el) => commit((s) => {
  moved = el.dataset.k!;
  const o = [...homeOrder(s)], i = o.indexOf(el.dataset.k!), j = i + Number(el.dataset.v);
  if (i < 0 || j < 0 || j >= o.length) return;
  [o[i], o[j]] = [o[j], o[i]];
  s.settings.home = o;
}));
// Arrivée en haut ou en bas, la flèche touchée se désactive : le focus passe à l'autre flèche de la même carte.
onRender(() => {
  if (S.sheets[S.sheets.length - 1]?.type !== 'home' || document.activeElement !== document.body || !moved) return;
  document.querySelector<HTMLElement>(`[data-a="hm-mv"][data-k="${moved}"]:not([disabled])`)?.focus({ preventScroll: true });
});
on('hm-sw', (el) => commit((s) => {
  const k = el.dataset.k!, off = s.settings.homeOff || [];
  // L'article a déjà son réglage (« Ne plus proposer ») : un seul interrupteur pour les deux.
  if (k === 'article') { const hidden = s.settings.noDaily || off.includes(k); s.settings.noDaily = !hidden; s.settings.homeOff = off.filter((x) => x !== k); }
  else s.settings.homeOff = off.includes(k) ? off.filter((x) => x !== k) : [...off, k];
}));
on('hm-reset', () => commit((s) => { delete s.settings.home; delete s.settings.homeOff; delete s.settings.noDaily; }));

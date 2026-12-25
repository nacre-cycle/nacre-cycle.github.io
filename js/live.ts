// Ce que le lecteur d'écran dit tout haut après un appui (0.148) : une seule zone fixe, #live dans index.html, hors du rendu.
// Une zone recréée à chaque rendu n'est pas lue de façon fiable. Rien ne change à l'écran.
import { colon, tn } from './i18n.ts';

/** Le temps d'entendre un message bref (« C'est noté »). Ensuite la suite se dit, même si « Annuler » reste affiché 45 s : une réponse, ou une urgence, n'attend pas. */
const HEAR = 2500;
let toastAt = -HEAR, timer: any = 0;
const zone = () => document.getElementById('live');
/** Un message bref vient de s'afficher. */
export const toasted = () => { toastAt = performance.now(); };
/** Combien de temps le laisser encore finir. */
export const hold = () => Math.max(0, HEAR - (performance.now() - toastAt));
/** Dit une phrase. La zone est vidée d'abord : la même phrase deux fois de suite s'entend deux fois. À appeler après render(). */
export function tell(msg: string): void {
  if (document.body?.classList?.contains('covered')) return; // page de garde : rien ne se dit par-dessous
  clearTimeout(timer);
  const z = zone(); if (z && !hold()) z.textContent = '';
  const say = () => { if (document.body?.classList?.contains('covered')) return; const w = hold(), x = zone(); if (w) timer = setTimeout(say, w); else if (x) x.textContent = msg; };
  timer = setTimeout(say, 60);
}
/** L'écran a changé avant que la phrase soit dite : elle ne vaut plus (et rien ne se dit sur l'écran du code). */
export const untell = () => clearTimeout(timer);
/** Page de garde posée : ce qui attendait se tait, ce qui vient d'être dit ne reste pas à lire. */
export const hush = () => { untell(); const z = zone(); if (z) z.textContent = ''; };
/** Le nom d'un bouton « moins » ou « plus » : de quoi il s'agit d'abord. */
export const stepName = (what: string, way: string) => `${what}${colon()} ${way}`;
export const daysSaid = (n: number) => tn(n, '{n} jour', '{n} jours');
/** Boutons « moins » et « plus » : la valeur nouvelle est dite, avec son unité (le nom donné à <output>). Le bouton appuyé a été redessiné : on retrouve son jumeau. */
export function tellStep(el: HTMLElement): void {
  if (!el.closest('.stepper')) return;
  const key = JSON.stringify(el.dataset), b = [...document.querySelectorAll<HTMLElement>('.stepper [data-a]')].filter((x) => JSON.stringify(x.dataset) === key).pop();
  const v = b?.closest('.stepper')?.querySelector('output')?.getAttribute('aria-label');
  if (v) tell(v);
}
/** Ce que montrent ces éléments, à la suite. */
export const readOut = (sel: string) => [...document.querySelectorAll(sel)].map((x) => (x.textContent || '').replace(/\s+/g, ' ').trim().replace(/\.$/, '')).filter(Boolean).join('. ');

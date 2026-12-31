// Page de garde (0.112) : en mode discret, l'app s'ouvre sur « Carnet » et rien d'autre. Un appui montre la suite.
// Ce n'est pas un verrou : elle cache aux regards, elle ne protège pas (c'est le rôle du code). Posée par-dessus l'app, elle ne touche à rien de ce qui est en train d'être écrit.
import { S, gone, onBack, onLock, onRender, syncBack } from './app.ts';
import { esc, today } from './core.ts';
import { fmtLong, t } from './i18n.ts';
import { hush } from './live.ts';

let el: HTMLElement | null = null;
const wanted = () => !!S.state?.onboarded && !S.locked && !!S.state.settings.discreet && !!S.state.settings.cover;
export const covered = () => !!el;
export function uncover(): void {
  if (!el) return;
  el.setAttribute('aria-hidden', 'true'); gone(el); el = null; // elle s'efface en douceur, mais se pose toujours d'un coup (0.190)
  document.body.classList.remove('covered');
  document.getElementById('app')?.removeAttribute('inert');
  const h = document.querySelector<HTMLElement>('#app h1, #app h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } // sinon le lecteur d'écran repart du haut de la page, sans rien dire
  syncBack();
}
export function cover(): void {
  if (el || !wanted()) return;
  el = document.createElement('div');
  el.className = 'cover'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('Carnet|discret'));
  el.innerHTML = `<h1>${esc(t('Carnet|discret'))}</h1><p class="muted">${esc(fmtLong(today()))}</p><button class="btn soft" type="button">${esc(t('Ouvrir'))}</button>`;
  const b = el.querySelector('button')!;
  b.addEventListener('click', uncover);
  document.body.append(el);
  document.body.classList.add('covered'); hush();
  document.getElementById('app')?.setAttribute('inert', '');
  b.focus({ preventScroll: true });
}
onLock(uncover); // l'écran du code est déjà neutre
onRender(() => { if (el && !wanted()) uncover(); });
onBack(() => (el ? () => {} : null)); // le bouton retour n'ouvre rien et ne ferme rien dessous

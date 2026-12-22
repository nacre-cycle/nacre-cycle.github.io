// Champ pour taper un code (4 à 6 chiffres) ou une phrase de passe (0.92), selon ce que protège le carnet.
import { on } from './app.ts';
import { icon } from './icons.ts';
import { t } from './i18n.ts';
import * as store from './store.ts';

/** Le carnet est-il protégé par une phrase ? */
export const isPhrase = () => store.getMeta()?.pin?.len === 0;
export const MIN_PHRASE = 10;
export const codeInput = (id: string, label: string, phrase: boolean, extra = '') => phrase
  ? `<div class="codewrap"><input class="field" id="${id}" aria-label="${label}" type="password" maxlength="200" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${extra}><button type="button" class="iconbtn sm" data-a="code-show" data-for="${id}" aria-pressed="false" aria-label="${t('Afficher ce que je tape')}">${icon('eye', 20)}</button></div>`
  : `<input class="field" id="${id}" aria-label="${label}" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" ${extra} style="font-size:22px;letter-spacing:.4em;text-align:center">`;
/** Valeur tapée, ramenée à une seule écriture (apostrophes, tirets, espaces : voir store.norm). */
export const codeValue = (id: string) => store.norm((document.getElementById(id) as HTMLInputElement | null)?.value || '');
const COMMON = /^(motdepasse|azertyuiop|qwertyuiop|password|passwort|contrasen|iloveyou|jetaime|bonjour|qwertzuiop|abcdefgh|nacre)/;
/** Phrase trop courte, seulement des chiffres, trop répétitive ou parmi les plus connues. */
export const weakPhrase = (v: string) => v.length < MIN_PHRASE || new Set(v).size < 5 || /^[\d\s.,/-]+$/.test(v) || (COMMON.test(v.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')) && v.length < 18);
/** Montre ou cache la phrase, sans redessiner l'écran (ce qui est tapé reste). */
on('code-show', (el) => {
  const f = document.getElementById(el.dataset.for!) as HTMLInputElement | null;
  if (!f) return;
  f.type = f.type === 'password' ? 'text' : 'password';
  el.setAttribute('aria-pressed', String(f.type === 'text'));
  f.focus();
});

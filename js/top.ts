// L'en-tête commun à tous les onglets (0.157) : le titre, « Dis-le » et la recherche, puis la perle qui mène à « Moi » (réglages).
import { S, on, onBack, render } from './app.ts';
import { icon } from './icons.ts';
import { t } from './i18n.ts';
import { obj } from './obj.ts';
import * as store from './store.ts';

export const backupDue = () => { const s = S.state, last = Math.max(s.settings.lastExport || 0, s.settings.exportSnooze || 0); return s.settings.remind.export && !s.demo && Object.keys(s.days).length >= 10 && Date.now() - last > 30 * 864e5; };
export const topBar = (title: string, sub = '', swap = '') => {
  const seen = S.state.settings.discreet, due = backupDue();
  return `<header class="top"><div class="tt">${sub ? `<small class="date">${sub}</small>` : ''}<h1>${title}</h1></div>${swap || `<button class="iconbtn glass" data-a="open" data-sheet="say" aria-label="${t('Dis-le à Nacre')}">${icon('search', 20)}</button>`}${store.isProtected() ? `<button class="iconbtn glass" data-a="lock-now" aria-label="${t('Verrouiller maintenant')}">${icon('lock', 20)}</button>` : ''}<button class="iconbtn me${seen ? ' glass' : ''}" data-a="tab" data-tab="settings" aria-label="${t('Moi et réglages')}${due ? ', ' + t('sauvegarde à faire') : ''}">${seen ? icon('user', 20) : obj('perle', 30)}<span class="me-l" aria-hidden="true">${t('Moi')}</span>${due ? '<i class="me-dot" aria-hidden="true"></i>' : ''}</button></header>`;
};
/** Les deux ou trois parties d'un onglet : une seule à la fois, sans longue page. */
export const parts = (key: 'hist' | 'exp' | 'calView', xs: [string, string][], label: string) => `<div class="seg glass parts" role="group" aria-label="${label}">${xs.map(([v, l]) => `<button data-a="${key === 'calView' ? 'cal-view' : 'part'}" data-k="${key}" data-v="${v}" aria-pressed="${S[key] === v}">${l}</button>`).join('')}</div>`;
on('part', (el) => { (S as any)[el.dataset.k!] = el.dataset.v!; if (el.dataset.go) S.tab = el.dataset.go as any; render(); window.scrollTo(0, 0); });
on('me', (el) => { S.tab = 'settings'; S.sheets = []; S.me = el.dataset.v || ''; render(); window.scrollTo(0, 0); });
onBack(() => (S.state?.onboarded && !S.locked && !S.sheets.length && S.tab === 'settings' && S.me ? () => { S.me = ''; render(); window.scrollTo(0, 0); } : null));

// « À savoir en ce moment » (0.157) : l'accueil montre une seule carte utile, la fiche garde les autres. Rien d'urgent ne passe par ici.
import { sheetView } from './app.ts';
import { icon } from './icons.ts';
import { t, tn } from './i18n.ts';
import { tipCards } from './today.ts';
import { noticeShown } from './noticed.ts';

const shown = (xs: string[]) => { if (xs.some((x) => x.includes('glass ntc"'))) noticeShown(); };

export function tips(): string {
  const xs = tipCards(); if (!xs.length) return '';
  shown(xs.slice(0, 1));
  const n = xs.length - 1;
  return `<div class="tips">${xs[0]}${n ? `<div class="center"><button class="link" data-a="open" data-sheet="tips">${tn(n, '{n} autre chose à savoir', '{n} autres choses à savoir')} ${icon('chev', 16)}</button></div>` : ''}</div>`;
}
sheetView('tips', () => {
  const xs = tipCards().slice(1);
  shown(xs);
  return `<h2>${t('À savoir en ce moment')}</h2>${xs.length ? xs.join('') : `<p class="muted">${t('Rien d\'autre pour l\'instant.')}</p>`}<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});

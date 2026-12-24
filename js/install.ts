// Poser Nacre sur l'écran d'accueil (0.108). Sur iPhone et iPad, Safari peut effacer les données d'un site qu'on n'a pas ouvert pendant 7 jours
// d'utilisation de Safari ; une app posée sur l'écran d'accueil n'est pas concernée (webkit.org/tracking-prevention). Il faut donc le dire avant les premières questions.
import { S, on, commit, openSheet, render, sheetView } from './app.ts';
import { today, diff } from './core.ts';
import { icon } from './icons.ts';
import { t } from './i18n.ts';

const nav = () => (typeof navigator === 'undefined' ? ({} as any) : (navigator as any));
export const isIos = () => /iPhone|iPad|iPod/.test(nav().userAgent || '') || (nav().platform === 'MacIntel' && (nav().maxTouchPoints || 0) > 1);
export const installed = () => !!nav().standalone || (typeof matchMedia === 'function' && !!matchMedia('(display-mode: standalone)')?.matches);
/** Safari sur iPhone, sans installation : les notes peuvent disparaître. */
export const atRisk = () => isIos() && !installed();
const share = '<svg class="ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 14.500V3.500M8 7l4-3.500L16 7"/><path d="M8.500 10H6.500A1.500 1.500 0 0 0 5 11.500v7.500a1.500 1.500 0 0 0 1.500 1.500h11a1.500 1.500 0 0 0 1.500-1.500v-7.500a1.500 1.500 0 0 0-1.500-1.500h-2"/></svg>';
const steps = () => (isIos()
  ? [[share, t('Touche <b>Partager</b>, en bas ou en haut de Safari.')], [icon('plus'), t('Choisis <b>Sur l\'écran d\'accueil</b>, puis <b>Ajouter</b>.')], ['<span class="pearl"></span>', t('Ouvre Nacre depuis son icône, et commence là.')]]
  : [[icon('settings'), t('Ouvre le menu du navigateur, en haut à droite.')], [icon('plus'), t('Choisis <b>Installer l\'application</b> ou <b>Ajouter à l\'écran d\'accueil</b>.')], ['<span class="pearl"></span>', t('Nacre s\'ouvre alors comme une app, même sans connexion.')]]);
const list = () => `<ol class="ins">${steps().map(([ic, x]) => `<li><span class="ins-i">${ic}</span><span>${x}</span></li>`).join('')}</ol>`;
/** Avant les questions : les réponses données dans Safari ne suivraient pas dans l'app posée. */
export const installStep = () => `<div class="body"><h1>${t('D\'abord, pose Nacre sur ton écran d\'accueil')}</h1><p class="muted">${t('Sinon, ton téléphone peut effacer tes notes si tu n\'ouvres pas Nacre pendant plusieurs jours.')}</p>${list()}<p class="small">${t('Tes données restent sur ton téléphone dans les deux cas. Elles ne sont jamais envoyées.')}</p></div><button class="btn soft" data-a="ios-go">${t('Continuer quand même')}</button>`;
on('ios-go', () => { S.ob.ios = true; render(); window.scrollTo(0, 0); });
/** Sur l'accueil, tant que ce n'est pas fait : une fois toutes les deux semaines, puis à portée dans Réglages. */
export function installCard(): string {
  if (!atRisk() || S.state.demo) return '';
  const last = S.state.settings.iosSnooze;
  if (last && diff(last, today()) < 14) return '';
  return `<section class="card glass alert"><b>${t('Tes notes peuvent s\'effacer')}</b><p class="small" style="margin:4px 0 8px">${t('Dans Safari, ton téléphone peut effacer tes notes si tu n\'ouvres pas Nacre pendant plusieurs jours. Crée une sauvegarde, pose Nacre sur ton écran d\'accueil, puis restaure-la dans l\'app posée.')}</p><div class="row"><button class="link" data-a="open" data-sheet="install">${t('Comment faire')}</button><button class="link" style="color:var(--ink2)" data-a="ios-later">${t('Plus tard')}</button></div></section>`;
}
on('ios-later', () => commit((s) => { s.settings.iosSnooze = today(); }));
on('ios-how', () => openSheet({ type: 'install' }));
sheetView('install', () => `<h2>${t('Nacre sur ton écran d\'accueil')}</h2>${installed() ? `<p class="muted">${t('C\'est déjà fait : Nacre est ouverte comme une app.')}</p>` : `${isIos() ? `<p class="muted">${t('L\'app posée est séparée de Safari : tes notes n\'y passent pas toutes seules.')}</p><button class="btn" data-a="open" data-sheet="export">${t('1. Sauvegarder')}</button><p class="section-title" role="heading" aria-level="3">${t('2. Poser Nacre')}</p>` : ''}${list()}${isIos() ? `<p class="small">${t('3. Dans l\'app posée : Reprendre mon historique, puis choisis ta sauvegarde.')}</p>` : ''}${S.state?.settings.discreet ? `<p class="small">${isIos() ? t('Plus discret : change le nom juste avant de toucher Ajouter, par exemple « Carnet ».') : t('Plus discret : l\'icône s\'appelle « Nacre ». Si ton navigateur propose « Créer un raccourci », tu peux choisir un autre nom.')}</p>` : ''}`}<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`);

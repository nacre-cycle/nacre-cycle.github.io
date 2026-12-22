// Démarrage de Nacre : chargement chiffré, verrouillage automatique, fonctionnement hors ligne.
import '../styles.css';
import { S, listen, render, lockApp, toast } from './app.ts';
import { getLang, guessLang, loadLang, onLangLoaded, setLang, t } from './i18n.ts';
import { OLD_HOST, NEW_HOME, today } from './core.ts';
import { defaultState } from './model.ts';
import * as store from './store.ts';
import './today.ts';
import './entry.ts';
import './calendar.ts';
import './info.ts';
import './settings.ts';
import './data.ts';
import './lock.ts';
import './tools.ts';
import './library.ts';
import './insights.ts';
import './home.ts';
import './cyclelab.ts';
import './urgent.ts';
import './peri.ts';
import './plus.ts';
import './safety.ts';
import './review.ts';
import './links.ts';
import './changelog.ts';
import './moments.ts';
import './visits.ts';
import './temps.ts';
import './kit.ts';
import './beforeafter.ts';
import './myrem.ts';

// Raccourci de l'icône (appui long) : on retient l'action et on nettoie l'adresse.
try {
  const go = new URLSearchParams(location.search).get('go');
  if (go === 'log' || go === 'start' || go === 'say') { S.go = go; history.replaceState(null, '', location.pathname); }
} catch {}

store.setSaveErrorHandler((e) => {
  console.error(e);
  toast(t('Impossible d\'enregistrer sur ce téléphone (stockage plein ?). Crée une sauvegarde dès que possible.'));
});

// 0.70.45 : stockage protégé. Sans lui, le navigateur peut effacer les données d'un site quand le téléphone manque
// de place. Demandé une fois par session, au premier toucher (Firefox pose la question, Chrome décide seul).
let askedPersist = false;
document.addEventListener('pointerdown', () => {
  if (askedPersist || !S.state?.onboarded || S.state.demo || S.locked) return;
  askedPersist = true;
  const st = navigator.storage;
  if (!st?.persist || !st.persisted) return;
  st.persisted().then((ok) => (ok ? true : st.persist())).catch(() => {});
}, { passive: true });

async function boot() {
  listen();
  onLangLoaded(() => render());
  // Langue connue (dernière utilisée, sinon celle du téléphone) chargée avant le premier écran : pas de flash en français.
  let l0 = '';
  try { l0 = localStorage.getItem('nacre-l') || ''; } catch {}
  const langReady = loadLang(l0 || guessLang());
  try {
    const r = await store.boot();
    // Ancienne adresse sans données : direction la nouvelle.
    if (r.status === 'new' && OLD_HOST) { location.replace(NEW_HOME); return; }
    if (r.status === 'new') {
      let l = '';
      try { l = localStorage.getItem('nacre-l') || ''; } catch {}
      S.state = defaultState(l || guessLang());
      await store.create(S.state);
    } else if (r.status === 'open') S.state = r.state!;
    else S.locked = true;
  } catch (e) {
    console.error(e);
    setLang(guessLang());
    document.getElementById('app')!.innerHTML = `<div class="lockscreen"><h1>${t('Nacre ne peut pas ouvrir ses données')}</h1><p class="muted">${t('Le stockage de ce navigateur est indisponible (navigation privée ?). Réessaie dans une fenêtre normale.')}</p></div>`;
    return;
  }
  if (S.state) await loadLang(S.state.settings.lang);
  await langReady;
  render();
}

// Verrouillage automatique après un passage en arrière-plan.
let hiddenAt = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) {
    hiddenAt = Date.now();
    await store.flush();
    return;
  }
  const away = Date.now() - hiddenAt;
  // Retour du sélecteur de fichier ou du partage pendant une sauvegarde : on laisse finir (5 min max).
  const top = S.sheets[S.sheets.length - 1]?.type;
  const fileFlow = (top === 'import' || top === 'export') && away < 300000;
  if (!S.locked && S.state && store.isProtected() && hiddenAt && away >= S.state.settings.autolock * 1000 && !fileFlow) {
    await lockApp();
  }
  refreshDay();
});

// 0.70.36 : l'app restée ouverte d'un jour à l'autre (arrière-plan, ou passage de minuit) affichait encore
// « aujourd'hui » à la date de la veille. On redessine quand le jour change, sauf pendant une saisie (fiche ouverte :
// sa fermeture redessine de toute façon).
let shownDay = today();
function refreshDay() {
  if (document.hidden || today() === shownDay) return;
  if (S.locked || !S.state || S.sheets.length) return;
  // Le calendrier suit le nouveau mois s'il montrait celui du jour affiché (passage au 1er du mois, au Nouvel An…).
  if (S.month === shownDay.slice(0, 7)) S.month = today().slice(0, 7);
  shownDay = today();
  render();
}
setInterval(refreshDay, 60000);
window.addEventListener('pagehide', () => { store.flush(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => render());

// Mises à jour : quand une nouvelle version est téléchargée, une barre propose « Mettre à jour ».
// On ne recharge jamais l'app sans le demander (une saisie pourrait être en cours).
function applyUpdate(w: ServiceWorker) {
  let done = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!done) { done = true; location.reload(); } });
  store.flush().finally(() => w.postMessage('skip'));
  setTimeout(() => location.reload(), 10000); // filet
}
function showUpdate(w: ServiceWorker) {
  // La langue peut être encore en chargement au démarrage : on l'attend pour ne pas afficher la barre en français (0.56.1).
  loadLang(getLang()).finally(() => buildUpdate(w));
}
function buildUpdate(w: ServiceWorker) {
  if (document.getElementById('update')) return;
  const el = document.createElement('div');
  el.id = 'update';
  el.className = 'update-bar';
  el.innerHTML = `<span>${t('Nouvelle version prête')}</span><button type="button">${t('Mettre à jour')}</button>`;
  const b = el.querySelector('button')!;
  b.onclick = () => { b.textContent = '…'; b.disabled = true; applyUpdate(w); };
  document.body.appendChild(el);
}
/** Réglages : cherche une nouvelle version tout de suite. */
export async function checkUpdate(): Promise<'none' | 'installing' | 'offline' | 'unsupported'> {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return 'unsupported';
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return 'unsupported';
    await reg.update();
    const w = reg.waiting || reg.installing;
    if (!w) return 'none';
    if (w.state === 'installed') applyUpdate(w);
    else w.addEventListener('statechange', () => { if (w.state === 'installed') applyUpdate(w); });
    return 'installing';
  } catch {
    return 'offline';
  }
}
(window as any).nacreCheckUpdate = checkUpdate;

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const watch = (w: ServiceWorker | null) => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(w); });
    if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    // Revérifier au retour sur l'app (elle reste souvent ouverte des jours).
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}
boot();

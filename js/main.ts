// Démarrage de Nacre : chargement chiffré, verrouillage automatique, fonctionnement hors ligne.
import '../styles.css';
import { cover } from './cover.ts';
import { warm } from './obj.ts';
import { S, dropUndo, listen, render, lockApp, onLock, toast } from './app.ts';
import { getLang, guessLang, loadLang, onLangLoaded, setLang, t } from './i18n.ts';
import { OLD_HOST, NEW_HOME, today } from './core.ts';
import { defaultState } from './model.ts';
import * as store from './store.ts';
import { asking, onAsk } from './asking.ts';
import './motion.ts';
import './today.ts';
import './entry.ts';
import './catalog.ts';
import './calendar.ts';
import './info.ts';
import './settings.ts';
import './data.ts';
import './lock.ts';
import './tools.ts';
import './library.ts';
import './explore.ts';
import './exercise.ts';
import './protimer.ts';
import './treat.ts';
import './ttc.ts';
import './prevention.ts';
import './learn.ts';
import './pregnancy.ts';
import './stories.ts';
import './paths.ts';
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
  if (!e) { if (S.unsaved) { S.unsaved = false; toast(t('C\'est enregistré.')); } return; }
  console.error(e);
  // Le message une seule fois ; ensuite le bandeau reste, sans redessiner pendant une frappe.
  if (S.unsaved) return;
  S.unsaved = true;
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
  const font = Promise.race([document.fonts?.load('400 15px Sora') ?? null, new Promise((r) => setTimeout(r, 250))]).catch(() => {});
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
  // La police d'abord (un quart de seconde au plus) : sinon les textes s'écrivent deux fois et bougent sous les yeux (0.185).
  await font;
  render();
  cover(); // sans code : la page de garde d'abord ; avec un code, l'écran du code suffit
  setTimeout(() => { const idle = (window as any).requestIdleCallback; if (idle) idle(warm); else warm(); }, 1200);
}

// Verrouillage automatique après un passage en arrière-plan.
let hiddenAt = 0;
// Le téléphone confirme alors que sa fenêtre cache la page : l'absence se compte à partir de là. Puis le drapeau retombe : page toujours cachée, « Immédiatement » verrouille.
onAsk(() => { if (document.hidden) { hiddenAt = Date.now(); document.body.classList.add('veiled'); } },
  () => { if (document.hidden && S.state && !S.locked && store.isProtected() && S.state.settings.autolock === 0) lockApp().catch(() => {}); });
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) {
    hiddenAt = Date.now();
    const at = S.sheets[S.sheets.length - 1]?.type;
    if (at !== 'import' && at !== 'export') cover();
    if (S.state && !S.locked && store.isProtected()) {
      // Contenu masqué tout de suite : l'aperçu des applications récentes ne montre rien.
      document.body.classList.add('veiled');
      if (S.state.settings.autolock === 0 && at !== 'import' && at !== 'export' && !asking()) { await lockApp().catch(() => {}); return; }
    }
    await store.flush();
    return;
  }
  const away = Date.now() - hiddenAt;
  // Retour du sélecteur de fichier ou du partage pendant une sauvegarde : on laisse finir (5 min max).
  const top = S.sheets[S.sheets.length - 1]?.type;
  const fileFlow = (top === 'import' || top === 'export') && away < 300000;
  const due = !S.locked && S.state && store.isProtected() && hiddenAt && away >= S.state.settings.autolock * 1000 && !fileFlow && !asking();
  // Jamais d'écran vide, quoi qu'il arrive ; mais jamais le carnet non plus si le verrou était dû.
  setTimeout(() => { if (document.hidden || !document.body.classList.contains('veiled')) return; if (due && !S.locked) location.reload(); else document.body.classList.remove('veiled'); }, 3000);
  if (due) {
    await lockApp().catch((e) => { console.error(e); location.reload(); });
  }
  document.body.classList.remove('veiled');
  await syncCopies();
  refreshDay();
});

// Nacre ouverte deux fois (onglet et app installée) : les deux copies partagent les mêmes données (0.85).
// Au retour, on relit ce que l'autre a écrit ; à l'écriture, store.ts fusionne ; un verrouillage vaut pour toutes les copies.
store.setConflictHandlers(() => { dropUndo(); setTimeout(() => { if (S.state && !S.locked) render(); }, 0); }, () => location.reload());
let syncing = false;
async function syncCopies() {
  if (S.locked && !syncing) { await store.peek().catch(() => {}); if (S.locked) render(); return; }
  if (S.locked || !S.state || syncing) return;
  syncing = true;
  try {
    const c = await store.changed().catch(() => 'same' as const);
    if (S.locked || !S.state) return;
    if (c === 'stale' || (c === 'newer' && !(await store.catchUp(S.state)))) location.reload();
  } finally { syncing = false; }
}
window.addEventListener('focus', () => { syncCopies(); }); // deux fenêtres visibles côte à côte
try {
  const bc = new BroadcastChannel('nacre');
  let fromOther = false;
  bc.onmessage = async () => { if (S.locked || !S.state || !store.isProtected()) return; fromOther = true; await lockApp(); fromOther = false; };
  onLock(() => { if (!fromOther) bc.postMessage('lock'); });
} catch { /* navigateur ancien */ }

// 0.70.36 : l'app restée ouverte d'un jour à l'autre (arrière-plan, ou passage de minuit) affichait encore
// « aujourd'hui » à la date de la veille. On redessine quand le jour change, sauf pendant une saisie (fiche ouverte :
// sa fermeture redessine de toute façon).
let shownDay = today(), leftAt = 0;
/** `away` : absence réelle, connue seulement au retour dans l'app ; l'horloge qui tourne (toutes les 60 s) n'en a pas. */
document.addEventListener('visibilitychange', () => { if (document.hidden) leftAt = Date.now(); else { const away = leftAt ? Date.now() - leftAt : 0; leftAt = 0; refreshDay(away); } });
function refreshDay(away = 0) {
  if (document.hidden || today() === shownDay) return;
  if (S.locked || !S.state) return;
  // Fiche restée ouverte la nuit : elle passe au nouveau jour, sinon ce qu'on note le matin partirait sur la veille. Jamais pendant une frappe.
  if (S.sheets.length) {
    // À minuit pile, la fiche ouverte parle encore de la soirée : on ne change de jour qu'au retour d'une vraie absence.
    if (away < 36e5) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return;
    for (const x of S.sheets) if (x.date === shownDay) x.date = today();
    S.sheets = S.sheets.filter((x) => !['endday', 'startday', 'gostart'].includes(x.type));
  }
  // Le calendrier suit le nouveau mois s'il montrait celui du jour affiché (passage au 1er du mois, au Nouvel An…).
  if (S.month === shownDay.slice(0, 7)) S.month = today().slice(0, 7);
  shownDay = today();
  render();
}
setInterval(() => refreshDay(), 60000);
window.addEventListener('pagehide', () => { store.flush(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => render());

// Mises à jour : quand une nouvelle version est téléchargée, une barre propose « Mettre à jour ».
// On ne recharge jamais l'app sans le demander (une saisie pourrait être en cours).
function applyUpdate(w: ServiceWorker) {
  let done = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!done) { done = true; location.reload(); } });
  // La version proposée a pu être remplacée par une plus récente entre-temps : on s'adresse à celle qui attend maintenant.
  // Et un enregistrement lent ne bloque pas la mise à jour plus de 3 secondes.
  Promise.race([store.flush(), new Promise((r) => setTimeout(r, 3000))]).catch(() => {}).then(async () => {
    const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
    const send = (x: ServiceWorker) => x.postMessage('skip');
    const next = reg?.installing;
    if (next) next.addEventListener('statechange', () => { if (next.state === 'installed') send(next); });
    send(reg?.waiting || w);
  });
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

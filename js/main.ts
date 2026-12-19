// Démarrage de Nacre : chargement chiffré, verrouillage automatique, fonctionnement hors ligne.
import '../styles.css';
import { S, listen, render, lockApp, toast } from './app.ts';
import { guessLang, setLang, t } from './i18n.ts';
import { defaultState } from './model.ts';
import * as store from './store.ts';
import './today.ts';
import './entry.ts';
import './calendar.ts';
import './info.ts';
import './settings.ts';
import './data.ts';
import './lock.ts';

store.setSaveErrorHandler((e) => {
  console.error(e);
  toast(t('Impossible d\'enregistrer sur ce téléphone (stockage plein ?). Crée une sauvegarde dès que possible.'));
});

async function boot() {
  listen();
  try {
    const r = await store.boot();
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
});
window.addEventListener('pagehide', () => { store.flush(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => render());

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
boot();

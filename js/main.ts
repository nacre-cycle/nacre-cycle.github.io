// Démarrage de Nacre : chargement chiffré, verrouillage automatique, fonctionnement hors ligne.
import '../styles.css';
import { S, listen, render } from './app.ts';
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

async function boot() {
  listen();
  try {
    const r = await store.boot();
    if (r.status === 'new') {
      S.state = defaultState(guessLang());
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
  if (!S.locked && S.state && store.isProtected() && Date.now() - hiddenAt >= S.state.settings.autolock * 1000 && hiddenAt) {
    await store.lock();
    S.locked = true;
    S.sheets = [];
    render();
  }
});
window.addEventListener('pagehide', () => { store.flush(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => render());

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
boot();

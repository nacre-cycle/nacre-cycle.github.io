// Service worker de Nacre : garde l'app en cache pour qu'elle s'ouvre sans connexion.
// VERSION et FILES sont remplis à la construction (vite.config.ts). Aucune donnée personnelle ici.
const VERSION = 'nacre-dev';
const FILES = [];
const OLD = /^nacre-0\.[0-8]\.\d+$/;
// Les versions d'avant la 0.85 écrivaient sans vérifier, et celles d'avant la 0.92 ne connaissent pas les phrases de passe :
// aucune ne doit rester ouverte à côté de la nouvelle.
const UNSAFE = /^nacre-0\.([0-8]?\d|9[01])\.\d+$/;
let migrating = false;
self.addEventListener('install', (e) => {
  // Fichiers frais du serveur. La nouvelle version attend : l'app propose « Mettre à jour » (jamais de rechargement surprise).
  // Exception : les versions d'avant la 0.9 n'ont pas de bouton « Mettre à jour ». Venant d'elles, on s'installe tout de suite.
  // Les fichiers de assets/ portent l'empreinte de leur contenu dans leur nom : déjà gardés par la version d'avant, ils sont copiés au lieu d'être
  // retéléchargés (2,1 Mo → 0,5 Mo pour une petite mise à jour). Le reste est toujours pris frais. Un seul fichier manquant annule tout, comme avant.
  // Une page HTML à la place d'un fichier de l'app (portail d'un Wi-Fi public) : on ne la garde pas, on ne la recopie pas.
  const page = (r) => /html/i.test(r.headers.get('content-type') || '');
  const get = async (c, f) => {
    if (f.startsWith('assets/')) for (const k of await caches.keys()) if (k.startsWith('nacre-') && k !== VERSION) { const hit = await (await caches.open(k)).match(f); if (hit && hit.ok && !page(hit)) return c.put(f, hit); }
    const r = await fetch(new Request(f, { cache: 'reload' }));
    if (!r.ok || (page(r) && f !== './' && !/\.html$/.test(f))) throw new Error(f);
    // La page d'accueil elle-même : on vérifie que c'est bien Nacre avant de la garder.
    if ((f === './' || f === 'index.html') && !(await r.clone().text()).includes('id="app"')) throw new Error(f);
    return c.put(f, r);
  };
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(FILES.map((f) => get(c, f))))
    .then(() => caches.keys())
    .then((ks) => { if (ks.some((k) => OLD.test(k))) { migrating = true; return self.skipWaiting(); } }));
});
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => { if (ks.some((k) => UNSAFE.test(k))) migrating = true; return Promise.all(ks.filter((k) => k.startsWith('nacre-') && k !== VERSION).map((k) => caches.delete(k))); }).then(() => self.clients.claim())
    // Venant d'une vieille version : on recharge les pages ouvertes pour afficher la nouvelle tout de suite.
    .then(() => migrating && self.clients.matchAll({ type: 'window' }).then((cs) => cs.forEach((c) => c.navigate(c.url).catch(() => {})))));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).catch(() => caches.match('./')))
  );
});

// Rappels (best effort) : Android réveille l'app installée environ une fois par jour.
// La liste vient de l'app (base « nacre-notif ») : des dates et un texte neutre, jamais de donnée de santé.
function kv(mode, fn) {
  return new Promise((res, rej) => {
    const r = indexedDB.open('nacre-notif', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onerror = () => rej(r.error);
    r.onsuccess = () => {
      const db = r.result, tx = db.transaction('kv', mode), st = tx.objectStore('kv');
      const out = fn(st);
      tx.oncomplete = () => { db.close(); res(out && out.result); };
      tx.onerror = () => { db.close(); rej(tx.error); };
    };
  });
}
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
async function remind() {
  const plan = await kv('readonly', (st) => st.get('plan'));
  if (!plan || !plan.on) return;
  const now = new Date();
  if (now.getHours() < 8 || now.getHours() >= 22) return; // pas la nuit
  const day = isoDay(now);
  const shown = await kv('readonly', (st) => st.get('shown'));
  if (shown === day) return;
  const item = (plan.items || []).find((x) => x.d === day);
  if (!item) return;
  await self.registration.showNotification(plan.title || 'Nacre', { body: item.b, icon: plan.icon || 'icons/icon-192.png', tag: 'nacre' });
  await kv('readwrite', (st) => st.put(day, 'shown'));
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'nacre-rappel') e.waitUntil(remind().catch(() => {})); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => (cs.length ? cs[0].focus() : self.clients.openWindow('./'))));
});

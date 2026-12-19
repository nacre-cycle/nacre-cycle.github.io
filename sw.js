// Service worker de Nacre : garde l'app en cache pour qu'elle s'ouvre sans connexion.
// VERSION et FILES sont remplis à la construction (vite.config.ts). Aucune donnée personnelle ici.
const VERSION = 'nacre-dev';
const FILES = [];
self.addEventListener('install', (e) => {
  // Fichiers frais du serveur. La nouvelle version attend : l'app propose « Mettre à jour » (jamais de rechargement surprise).
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nacre-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).catch(() => caches.match('./')))
  );
});

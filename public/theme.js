// Avant le premier affichage : le thème de la dernière fois (rien d'intime), pour que l'app ne s'ouvre jamais en blanc puis en sombre. app.ts (applyTheme) reprend ensuite la main.
(function () {
  var h = document.documentElement, th = 'auto';
  try { th = localStorage.getItem('nacre-t') || 'auto'; } catch (e) {}
  var dark = th === 'dark' || (th !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  h.dataset.theme = dark ? 'dark' : 'light';
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', dark ? '#121018' : '#F6F3F1');
})();

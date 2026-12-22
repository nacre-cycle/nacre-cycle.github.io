// Aide de développement (navigateur) : await import('/tests/boot-browser.js'); await go({ date, tab, sheet, lang, theme }).
const last = (re) => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => re.test(n)).pop();
const get = (f) => import(last(new RegExp('/js/' + f + '\\.ts')));
window.__m = await get('app'); window.__c = await get('core'); window.__cy = await get('cycles'); window.__i = await get('i18n');
await import('/tests/audit-browser.js');
window.go = async ({ date, tab = 'today', sheet = null, lang = 'fr', theme = 'light', wait = 60 } = {}) => {
  const st = __m.S.state.settings;
  if (date) __c.setToday(date);
  await __i.loadLang(lang); st.lang = lang; __i.setLang(lang); st.theme = theme; st.fertileAck = true;
  st.seenLog = __c.APP_VERSION.split('.').slice(0, 2).join('.');
  __m.S.tab = tab; __m.S.sheets = sheet ? [sheet] : []; __m.render(); await new Promise((r) => setTimeout(r, wait));
};

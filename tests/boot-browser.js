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
// Personne d'essai réaliste : await me({ mode: 'pregnancy' }, { starts: [-98, -70, -42, -14] }) ; rien n'est lié à de vraies données.
window.me = async (prof = {}, { starts = [-125, -97, -68, -40, -12], days = {}, plus = true, set = {} } = {}) => {
  const model = await get('model'), add = __c.addDays, T = __c.today(), s = model.defaultState('fr');
  s.onboarded = true; Object.assign(s.profile, { birthYear: 1994 }, prof); s.settings.plus = plus; Object.assign(s.settings, { ringHint: true, yearSeen: '9999' }, set); s.settings.remind.export = false;
  starts.forEach((n) => ['medium', 'heavy', 'medium', 'light', 'light'].forEach((flow, i) => { const d = add(T, n + i); if (d <= T) s.days[d] = { flow, ...(i < 2 ? { pain: 2 - i, sym: ['cramps', 'fatigue'], mood: ['sensitive'] } : {}) }; }));
  for (const n of starts) for (const i of [9, 14, 24, 26]) { const d = add(T, n + i); if (d <= T && !s.days[d]) s.days[d] = i > 20 ? { sym: ['bloating', 'breasts'], mood: ['irritable'], energy: 1, sleep: 2 } : { mood: ['happy'], energy: 3, sleep: 3 }; }
  for (const k in days) s.days[add(T, Number(k))] = days[k];
  __m.S.state = s; __m.S.locked = false; __m.S.toast = ''; __m.S.sheets = []; await go({});
};
// Images figées pour les captures.
{ const st = document.createElement('style'); st.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; document.head.appendChild(st); }

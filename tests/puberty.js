// Questions de puberté (0.112) : la bonne réponse, sans numéro d'urgence ; et rien de grave ne se tait parce que la phrase parle de seins ou de poils.
const log = console.log, exit = process.exit; process.exit = () => {}; console.log = () => {};
const ui = await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render } = await import('../js/app.ts'), { today } = await import('../js/core.ts'), { defaultState } = await import('../js/model.ts'), { addDays } = await import('../js/core.ts');
const { loadLang } = await import('../js/i18n.ts'), { loadContent } = await import('../js/content.ts'), { analyze } = await import('../js/cycles.ts');
const { setWeights } = await import('../js/hear.ts'), W = (await import('../js/hearw.ts')).default; setWeights(W.w, W.k, W.b);
const T = today(); S.locked = false; let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
let lang = 'fr';
const show = (q, prof) => {
  const s = defaultState(lang); s.onboarded = true; s.settings.lang = lang; Object.assign(s.profile, { birthYear: Number(T.slice(0, 4)) - 13 }, prof);
  S.state = s; S.locked = false; S.sheets = [{ type: 'say', q, started: true }]; render();
  const all = document.getElementById('app').innerHTML, h = all.slice(all.indexOf('id="say-out"')); return { h, tels: (h.match(/href="(?:tel|sms):/g) || []).length, title: (/say-ans"[^>]*><h3>([^<]*)/.exec(h) || [])[1] || '' };
};
const A = { poils: 'hairs', seins: 'breast', taille: 'firstperiod', odeur: 'hygiene', tache: 'protections', piscine: 'swim', normal: 'firstperiod', liquide: 'discharge' };
const Q = (await import('./puberty-phrases.js')).default;
for (const l of ['fr', 'en', 'es', 'pt', 'de', 'it']) {
  lang = l; await loadLang(l); await loadContent(l); show('x'); await new Promise((r) => setTimeout(r, 60)); // le temps de charger la lecture des phrases
  for (const [k, qs] of Object.entries(Q[l].calm)) for (const q of qs) { const r = show(q); ok(r.tels === 0, `${l} « ${q} » affiche ${r.tels} numéro(s)`); ok(r.h.includes(`data-page="${A[k]}"`), `${l} « ${q} » → ${r.title || 'rien'}`); }
  for (const q of Q[l].grave) { const r = show(q); ok(/href="tel:|care|class="card glass alert/.test(r.h), `${l} « ${q} » ne montre plus d'aide → ${r.title || 'rien'}`); }
}
lang = 'fr'; await loadLang('fr'); await loadContent('fr');
// Enceinte : une tache de sang est une urgence, pas une question de lessive.
for (const q of ['j\'ai une tache de sang sur mon pantalon', 'taches de sang sur ma jupe', 'j\'ai du sang sur mes draps, une tache']) ok(show(q, { birthYear: 1996, mode: 'pregnancy', pregStart: addDays(T, -80) }).tels > 0, `enceinte : « ${q} » montre les numéros`);
// Enceinte, ou après 20 ans : pas de réponse de puberté.
ok(!/Sans doute des pertes/.test(show('c\'est quoi le liquide dans ma culotte', { mode: 'pregnancy', pregStart: addDays(T, -200) }).h), 'enceinte : « du liquide dans ma culotte » n\'est pas une question de puberté');
ok(!/À la puberté/.test(show('pourquoi je transpire beaucoup', { birthYear: Number(T.slice(0, 4)) - 49, mode: 'perimenopause' }).h), 'à 49 ans, la sueur n\'est pas la puberté');
console.log(bad ? `${bad} problème(s) sur ${n}` : `Questions de puberté OK (${n} contrôles)`);
process.exit(bad ? 1 : 0);

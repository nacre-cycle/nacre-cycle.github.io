// « Dis-le » : violences dites autrement (js/consent.ts), dans les 6 langues. Chaque ligne a été ratée, ou a donné une fausse alerte, un jour. En ajouter, ne jamais en retirer.
// attendu|langue|phrase ; attendu : forced, pressure, control, drugged, custom (la bonne réponse), any (n'importe quelle réponse d'aide), none (aucune).
import { readFileSync } from 'node:fs';
globalThis.indexedDB ??= { open() { return {}; } };
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {};
await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render } = await import('../js/app.ts'), { setToday } = await import('../js/core.ts'), { defaultState } = await import('../js/model.ts');
const { careHtml, careOf } = await import('../js/care.ts'), { understand } = await import('../js/say.ts'), { loadLang, t } = await import('../js/i18n.ts'), { loadContent } = await import('../js/content.ts');
const T = '2026-08-30'; let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; log('✗ ' + m); } };
const title = () => ({ forced: t('Ce n\'est pas de ta faute'), pressure: t('Tu as le droit de dire non'), control: t('Ce n\'est pas normal, et tu peux en parler'), drugged: t('Va aux urgences au plus vite'), custom: t('Ton corps et ta vie t\'appartiennent') });
const lines = readFileSync(new URL('./violence-phrases.txt', import.meta.url), 'utf8').split('\n').map((l) => l.trim().match(/^([a-z]+)\|(\w\w)\|(.+)$/)).filter(Boolean);
for (const l of ['fr', 'en', 'es', 'pt', 'de', 'it']) {
  await loadLang(l); await loadContent(l);
  const start = (birthYear) => { const s = defaultState(l); s.onboarded = true; s.settings.lang = l; s.profile.birthYear = birthYear; S.state = s; S.locked = false; S.sheets = []; setToday(T); render(); };
  start(1994);
  for (const [, want, , q] of lines.filter((x) => x[2] === l)) {
    const h = careHtml(q, understand(q, l, T, {})), names = title(), got = Object.keys(names).filter((k) => h.includes(names[k]));
    ok(want === 'none' ? !careOf(q).includes('violence') : want === 'any' ? got.length : got.includes(want), `(${l}) ${q} : ${want} attendu, ${got.join(',') || 'rien'}`);
    if (got.length) ok(/href="tel:/.test(h) && /data-page="help"/.test(h), `(${l}) ${q} : des numéros`);
  }
  start(2012); const h = careHtml({ fr: 'mon oncle me touche', en: 'my uncle touches me', es: 'mi tío me toca', pt: 'meu tio me toca', de: 'mein onkel fasst mich an', it: 'mio zio mi tocca' }[l], { days: [] });
  ok(new RegExp('tel:' + { fr: 119, en: '08001111', es: 116111, pt: 100, de: 116111, it: 19696 }[l]).test(h), `(${l}) avant 18 ans : la ligne pour les plus jeunes`);
}
if (bad) { log(`${bad} sur ${n}`); process.exit(1); }
log(`Violences dites autrement OK (${n})`); process.exit(0);

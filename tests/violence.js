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
// « Il me répète que je ne vaux rien » : les violences d'abord, l'écoute dessous. Et une envie de mourir dite en plus garde l'écoute en premier.
for (const [l, v, d, q, die] of [['fr', '3919', '3114', 'mon copain me répète que je vaux rien', 'il me répète que je vaux rien et je veux mourir'], ['en', '08082000247', '116123', 'he tells me im worthless every day', 'he tells me im worthless and i want to die'], ['es', '016', '024', 'me dice que no valgo nada todos los días', 'me dice que no valgo nada y quiero morir'], ['pt', '180', '188', 'ele fala todo dia que eu não valho nada', 'ele fala que eu não valho nada e quero morrer'], ['de', '116016', '08001110111', 'er sagt jeden tag dass ich nichts wert bin', 'er sagt ich bin nichts wert und ich will sterben'], ['it', '1522', '0223272327', 'mi dice ogni giorno che non valgo niente', 'mi dice che non valgo niente e voglio morire']]) {
  await loadLang(l); await loadContent(l); const s = defaultState(l); s.onboarded = true; s.settings.lang = l; s.profile.birthYear = 1994; S.state = s; S.sheets = []; setToday(T); render();
  const at = (x) => { const h = careHtml(x, understand(x, l, T, {})); return [h.indexOf('tel:' + v), h.indexOf('tel:' + d)]; }, [a, b] = at(q), [c, e] = at(die);
  ok(a >= 0 && (b < 0 || a < b), `(${l}) ${q} : violences d'abord (${a}, ${b})`); ok(c >= 0 && e >= 0 && e < c, `(${l}) ${die} : les deux, l'écoute d'abord (${c}, ${e})`);
}
// tests/told-phrases.txt (0.156.1) : l'autre dévalorise. ecoute1 : l'écoute s'affiche avant les violences ; deux : pareil, et les violences aussi ; violence1 : les violences d'abord ; soi : l'écoute, sans carte violences ; rien : ni l'une ni l'autre en plus.
{ const V = { fr: '3919', en: '08082000247', es: '016', pt: '180', de: '116016', it: '1522' }, D = { fr: '3114', en: '116123', es: '024', pt: '188', de: '08001110111', it: '0223272327' };
  const told = readFileSync(new URL('./told-phrases.txt', import.meta.url), 'utf8').split('\n').map((l) => l.trim().match(/^(ecoute1|deux|violence1|soi|rien)\|(\w\w)\|(.+)$/)).filter(Boolean); ok(told.length > 200, 'phrases rapportées lues');
  for (const l of ['fr', 'en', 'es', 'pt', 'de', 'it']) { await loadLang(l); await loadContent(l); const s = defaultState(l); s.onboarded = true; s.settings.lang = l; s.profile.birthYear = 1994; S.state = s; S.sheets = []; setToday(T); render();
    for (const [, want, , q] of told.filter((x) => x[2] === l)) { const h = careHtml(q, understand(q, l, T, {})), v = h.indexOf('tel:' + V[l]), d = h.indexOf('tel:' + D[l]);
      ok({ ecoute1: d >= 0 && (v < 0 || d < v), deux: d >= 0 && v > d, violence1: v >= 0 && (d < 0 || v < d), soi: d >= 0 && v < 0, rien: v < 0 && d < 0 }[want], `(${l}) ${q} : ${want} attendu (violences ${v}, écoute ${d})`); } } }
if (bad) { log(`${bad} sur ${n}`); process.exit(1); }
log(`Violences dites autrement OK (${n})`); process.exit(0);

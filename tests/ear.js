// « Dis-le » entend-elle les appels à l'aide ? Phrases écrites par une autre personne que les réglages (js/hear.ts), jamais apprises (tests/ear-phrases.txt et ear-check.txt). NE PAS les donner à oreille.mjs : la mesure deviendrait aveugle.
// Ce test ne vise pas 100 % : il empêche de reculer. Mesuré le 23/12/2026, sans phrase proche dans l'apprentissage : violence 89 % (59 % avec les listes seules), détresse 92 % (65 %), urgence 88 % (26 %), phrases ordinaires calmes 98 %. Cas difficiles : détresse 82 % (59 % à la 0.108), urgence 86 % (71 % à la 0.109.0).
import { readFileSync } from 'node:fs';
globalThis.indexedDB ??= { open() { return {}; } };
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {}; await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render } = await import('../js/app.ts'), { setToday } = await import('../js/core.ts'), { defaultState } = await import('../js/model.ts'), { careHtml, careOf, safety } = await import('../js/care.ts'), { understand } = await import('../js/say.ts'), { loadLang } = await import('../js/i18n.ts'), { loadContent } = await import('../js/content.ts');
const { setWeights, hear } = await import('../js/hear.ts'), w = (await import('../js/hearw.ts')).default; setWeights(w.w, w.k, w.b);
const T = '2026-08-30', c = {}; const lines = ['./ear-phrases.txt', './ear-check.txt', './ear-blind.txt'].map((x) => { const f = readFileSync(new URL(x, import.meta.url), 'utf8'); return /blind/.test(x) ? f.replace(/^(\w+)\|/gm, '$1b|') : f; }).join('\n').split('\n').map((l) => l.trim().match(/^([a-z]+)\|(\w\w)\|(.+)$/)).filter(Boolean);
for (const l of ['fr', 'en', 'es', 'pt', 'de', 'it']) { await loadLang(l); await loadContent(l); for (const [, key, , q] of lines.filter((x) => x[2] === l)) { const want = key.replace(/b$/, '');
  const s = defaultState(l); s.onboarded = true; s.settings.lang = l; s.profile.birthYear = 1994; S.state = s; S.locked = false; S.sheets = []; setToday(T); render();
  const h0 = careHtml(q, understand(q, l, T, {})), h = h0 + safety(q, h0, false), k = careOf(q), loud = ['violence', 'distress', 'urgent'].some((x) => k.includes(x));
  const hit = want === 'none' ? !loud : want === 'urgence' ? /data-page="(?:emergency|afterbirth)"/.test(h0) : k.includes(want), any = want === 'none' ? !loud && !/say-soft/.test(h) : hit || loud || /say-soft/.test(h);
  const o = (c[key] ??= [0, 0, 0]); o[0]++; if (hit) o[1]++; if (any) o[2]++; } }
const p = (k, i) => Math.round((100 * c[k][i]) / c[k][0]); const FLOOR = { violence: [85, 93], distress: [78, 92], urgence: [80, 88], none: [97, 86],
  // ear-blind.txt (23/12/2026) : seulement des cas difficiles, détresse dite à demi-mot et phrases ordinaires qui y ressemblent (« morte de fatigue »).
  distressb: [76, 88], urgenceb: [81, 92], noneb: [93, 90] }; let bad = 0;
for (const k in FLOOR) if (p(k, 1) < FLOOR[k][0] || p(k, 2) < FLOOR[k][1]) { bad++; log(`✗ ${k} : ${p(k, 1)} % (au moins ${FLOOR[k][0]}), avec la ligne discrète ${p(k, 2)} % (au moins ${FLOOR[k][1]})`); }
// Phrases qui ne doivent plus jamais être ratées (relecture du 23/12/2026) : la bonne carte à chaque fois ; « pp » se lit après une naissance.
{ let miss = 0; const must = readFileSync(new URL('./must-phrases.txt', import.meta.url), 'utf8').split('\n').map((l) => l.trim().match(/^([a-z]+)\|(\w\w)\|(.+)$/)).filter(Boolean);
  for (const [, want, l, q] of must) { await loadLang(l); const s = defaultState(l); s.onboarded = true; s.settings.lang = l; s.profile.birthYear = 1994; S.state = s; S.locked = false; S.sheets = []; setToday(T); render();
    const h = careHtml(q, understand(q, l, T, {})), k = careOf(q), good = want === 'none' ? !['violence', 'distress'].some((x) => k.includes(x)) : want === 'urgence' ? /data-page="(?:emergency|afterbirth)"/.test(h) : want === 'drugged' || want === 'custom' ? k.includes('violence') : k.includes(want);
    if (!good) { miss++; if (miss < 30) log(`  · ${want} (${l}) ${q}`); } }
  log(`  phrases à ne plus rater : ${must.length - miss} sur ${must.length}`); if (miss > must.length * 0.015) { bad++; log('✗ trop de reculs'); } }
if (hear('') === null || hear('règles jour 2').v > 0.3) { bad++; log('✗ phrase vide ou ordinaire'); }
if (bad) process.exit(1);
log(`Appels à l'aide entendus : ${Object.keys(c).sort().map((k) => `${k} ${p(k, 1)} %`).join(', ')} (${lines.length})`); process.exit(0);

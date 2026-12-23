// Contrôle le contenu long (js/content/) : même structure dans chaque langue, liens qui mènent quelque part, sources présentes, texte neutre et sans HTML.
import fs from 'node:fs';
const { listeners } = await import('./ui.js'); void listeners; // DOM factice et fiches enregistrées
const { articleTitle } = await import('../js/library.ts');
const { loadContent, md } = await import('../js/content.ts');
const { loadLang, setLang } = await import('../js/i18n.ts');
const { S } = await import('../js/app.ts');
const { defaultState } = await import('../js/model.ts');
S.state = defaultState('fr');
const js = fs.readdirSync(new URL('../js/', import.meta.url)).filter((f) => f.endsWith('.ts')).map((f) => fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8')).join('\n');
const SHEETS = new Set([...js.matchAll(/sheetView\('([\w-]+)'/g)].map((m) => m[1]));
const src = (await import('../js/content/src/index.ts')).default;
let bad = 0, n = 0; const fail = (m) => { if (bad++ < 40) console.error('ÉCHEC :', m); };
/** Forme d'un contenu : les textes deviennent « s », le reste (nombres, booléens, identifiants) doit être identique. */
const KEEP = new Set(['id', 'i', 'art', 'a', 'len', 'wt', 'months']);
const shape = (x, k = '') => Array.isArray(x) ? x.map((y, i) => shape(y, k === 'go' && i === 0 ? 'id' : '')) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((q) => [q, shape(x[q], q)])) : typeof x === 'string' ? (KEEP.has(k) || x === '' ? x : 's') : x;
const strings = (x, path = '', out = []) => { if (typeof x === 'string') out.push([path, x]); else if (x && typeof x === 'object') for (const k in x) strings(x[k], path + '/' + k, out); return out; };
const links = (s) => (s.match(/\[\[[^|\]]+\|/g) || []).sort().join();
const marks = (s) => s.trim().split('\n').map((l) => /^\s*(##|-|!|>) /.exec(l)?.[1] || (l.trim() ? 'p' : '')).filter(Boolean).join('');
let ref = null, refA = []; const only = process.argv[2];
for (const lang of ['fr', 'en', 'es', 'pt', 'de', 'it']) {
  if (only && lang !== 'fr' && lang !== only) continue;
  const c = (await import(`../js/content/${lang}/index.ts`)).default;
  if (lang !== 'fr' && !Object.keys(c.arts).length) { console.log(`Contenu ${lang} : pas encore traduit`); continue; }
  await loadLang(lang); setLang(lang); await loadContent(lang);
  const { prevention, local, answers, ...same } = c;
  // Les mots-clés sont propres à chaque langue ; le nombre, l'ordre et les articles liés sont les mêmes.
  if (lang === 'fr') refA = answers; else if (JSON.stringify((answers || []).map((x) => x.art)) !== JSON.stringify(refA.map((x) => x.art))) fail(`${lang}/answers : ${(answers || []).length} réponses, ou articles liés différents`);
  if (lang !== 'fr' && !(local?.help?.length >= 2 && local?.steps?.length >= 6)) fail(`${lang} : pays.ts incomplet`);
  if (lang === 'fr') ref = same;
  else for (const k of new Set([...Object.keys(ref), ...Object.keys(same)])) {
    if (k === 'words') { if ((same.words || []).length < 80) fail(`${lang}/words : ${(same.words || []).length} mots`); continue; } // un lexique se range dans l'ordre de sa langue
    const A = strings(shape(ref[k])).length, B = strings(shape(same[k] || {})).length;
    if (JSON.stringify(shape(ref[k])) !== JSON.stringify(shape(same[k]))) {
      const f = Object.fromEntries(strings(ref[k])), g = Object.fromEntries(strings(same[k] || {}));
      const d = [...new Set([...Object.keys(f), ...Object.keys(g)])].filter((p) => !(p in f) || !(p in g));
      fail(`${lang}/${k} : structure différente (${A} / ${B} textes) ${d.slice(0, 6).join(' ')}`);
    } else { const g = strings(same[k]); strings(ref[k]).forEach(([p, x], i) => { const y = g[i][1]; if (links(x) !== links(y)) fail(`${lang}/${k}${p} : liens différents`); if (/\/b$/.test(p) && marks(x) !== marks(y)) fail(`${lang}/${k}${p} : balises différentes ${marks(x)} / ${marks(y)}`); }); }
  }
  if (!prevention?.length) fail(`${lang} : pas d'examens de prévention`);
  for (const [p, s] of strings(c)) {
    n++; const at = `${lang}${p}`;
    if (!s.trim() && !/\/(art|note|2)$/.test(p)) fail(`${at} : vide`);
    if (/<\/?[a-z]|\$\{|undefined|\]\][^\s.,;:!?)»”*"'’\-–|]/i.test(s)) fail(`${at} : balise ou code : ${s.slice(0, 80)}`);
    if (/[a-zé]·[a-zé]|\(e\)|\(ne\)|\/a\b/i.test(s)) fail(`${at} : écriture à éviter : ${/.{20}(?:·|\(e\)|\(ne\)|\/a\b).{0,10}/.exec(s)?.[0]}`);
    if (/ — | – (?!\d)/.test(s) && lang === 'fr') fail(`${at} : tiret long`);
    if ((s.match(/\*\*/g) || []).length % 2) fail(`${at} : gras non fermé`);
    for (const m of s.matchAll(/\[\[(@?)([^|\]]+)\|([^\]]*)\]\]/g)) {
      const [, tool, id, txt] = m;
      if (!txt.trim()) fail(`${at} : lien vide`);
      if (tool ? !SHEETS.has(id.split(':')[0]) : !articleTitle(id)) fail(`${at} : lien inconnu ${tool}${id}`);
    }
    if (/\[\[|\]\]|\*\*/.test(md(s).replace(/<[^>]+>/g, ''))) fail(`${at} : balisage non rendu : ${s.slice(0, 60)}`);
  }
  for (const x of [...strings(c.daily).filter(([p]) => /\/2$/.test(p)).map(([, v]) => v), ...(c.quiz || []).map((q) => q.art), ...(c.words || []).map((w) => w.art), ...(c.point || []).map((q) => q.art), ...(c.answers || []).map((q) => q.art)]) if (x && !articleTitle(x)) fail(`${lang} : article inconnu « ${x} »`);
  for (const p of c.paths || []) for (const s of p.steps) if (s.go && !SHEETS.has(s.go[0].split(':')[0])) fail(`${lang}/paths ${p.id} : fiche inconnue ${s.go[0]}`);
}
for (const k of Object.keys(ref.arts)) { if (!src[k]?.length) fail(`sources absentes : ${k}`); if (!articleTitle(k)) fail(`article jamais affiché : ${k}`); }
for (const k in src) for (const [l, u] of src[k]) if (!l || !/^https:\/\/[^\s]+$/.test(u)) fail(`source mal écrite : ${k} ${u}`);
for (const l of ['en', 'es', 'pt', 'de', 'it']) { const x = (await import(`../js/content/src/x_${l}.ts`)).default; for (const k in x) { if (!src[k] && !articleTitle(k)) fail(`x_${l} : clé inconnue ${k}`); for (const [t, u] of x[k]) if (!t || !/^https?:\/\/[^\s]+$/.test(u)) fail(`x_${l} : source mal écrite ${k} ${u}`); } }
// « Je peux manger du fromage ? » montre toute la famille : les places doivent être les mêmes dans chaque langue (FAMILIES, js/ask.ts).
{ const { content } = await import('../js/content.ts'), flat = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe'), at = { 0: /fromage|chees|queso|queij|kase|formagg/, 8: /lait|milk|leche|leite|milch|latte/, 12: /glace|ice cream|helado|sorvete|eis|gelat/, 13: /oeuf|egg|huevo|ovo|eier|uova/, 17: /viande|meat|carne|fleisch/, 27: /foie|leber/, 28: /sushi/, 37: /surimi/, 38: /huitre|oyster|ostra|austern|ostrich/, 40: /crevette|prawn|gamba|camar|garnele|gamber/, 41: /fruit|frut|obst/, 42: /salad|crudit|verdur|gemuse|rohkost|insalat/, 57: /alco|alko/ };
  for (const l of ['fr', 'en', 'es', 'pt', 'de', 'it']) { await loadLang(l); setLang(l); await loadContent(l); const f = content().preg.food; for (const i in at) if (!at[i].test(flat(f[i].n))) fail(`aliments (${l}) : la place ${i} a changé (« ${f[i].n} »), FAMILIES n'est plus juste`); } }
console.log(`${bad ? bad + ' problème(s) de contenu' : 'Contenu OK'} — ${n} textes, ${Object.keys(ref.arts).length} articles, ${Object.keys(src).length} listes de sources`);
process.exit(bad ? 1 : 0);

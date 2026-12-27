// Affiche tous les écrans et toutes les fiches, pour tous les profils et dans les 6 langues, sans navigateur (DOM factice).
// Vérifie : pas d'exception, pas de « undefined », « NaN » ou variable {x} oubliée, balises équilibrées, texte saisi toujours échappé.
// Lancé par `npm run verify` et par la publication automatique (npm test).
export const listeners = {};
const mkEl = () => {
  const el = { style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, children: [], childNodes: [], scrollTop: 0, attributes: [], value: '',
    setAttribute() {}, getAttribute: () => null, removeAttribute() {}, hasAttribute: () => false, appendChild() {}, append() {}, remove() {}, focus() {}, blur() {}, click() {}, contains: () => false,
    querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}, scrollIntoView() {}, closest: () => null, matches: () => false, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }), getTotalLength: () => 100, getPointAtLength: () => ({ x: 1, y: 1 }) };
  return el;
};
const app = mkEl();
let page = '';
Object.defineProperty(app, 'innerHTML', { get: () => page, set: (v) => { page = v; } });
const store = new Map();
const def = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
def('localStorage', { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) });
def('document', { getElementById: (id) => (id === 'app' ? app : null), querySelector: () => null, querySelectorAll: () => [], createElement: mkEl, createElementNS: mkEl, documentElement: mkEl(), body: mkEl(), head: mkEl(), addEventListener: (n, f) => { (listeners[n] ||= []).push(f); }, activeElement: null, title: '', visibilityState: 'visible', hidden: false });
def('window', globalThis);
def('addEventListener', () => {});
def('matchMedia', () => ({ matches: false, addEventListener() {} }));
def('requestAnimationFrame', () => 0); def('cancelAnimationFrame', () => {}); def('scrollTo', () => {}); def('scrollY', 0); def('innerWidth', 375); def('innerHeight', 800);
def('CSS', { escape: (s) => s });
def('history', { state: null, pushState() {}, replaceState() {}, back() {} });
def('location', { hostname: 'localhost', pathname: '/', search: '', href: 'http://localhost/', reload() {} });
def('navigator', { language: 'fr', languages: ['fr'], onLine: true });
def('Notification', undefined); def('confirm', () => true); def('alert', () => {}); def('prompt', () => null);

const names = ['today', 'entry', 'catalog', 'explore', 'exercise', 'protimer', 'treat', 'bp', 'health', 'steps', 'ttc', 'prevention', 'learn', 'pregnancy', 'stories', 'paths', 'calendar', 'info', 'settings', 'data', 'lock', 'tools', 'library', 'insights', 'home', 'cyclelab', 'urgent', 'peri', 'extras', 'more', 'plus', 'review', 'links', 'compare', 'beforeafter', 'temps', 'visits', 'moments', 'myrem', 'kit', 'safety', 'changelog', 'ask', 'pain', 'pms', 'say'];
const fs = await import('node:fs');
for (const n of names) if (fs.existsSync(new URL(`../js/${n}.ts`, import.meta.url))) await import(`../js/${n}.ts`);
const { S, render } = await import('../js/app.ts');
const { addDays, setToday } = await import('../js/core.ts');
const { loadLang } = await import('../js/i18n.ts');
const { defaultState } = await import('../js/model.ts');
const { loadContent } = await import('../js/content.ts');

const T = '2026-12-22'; setToday(T);
const EVIL = '<img src=x onerror=alert(1)>"\'&';
function person(prof, lens, since, o = {}) {
  const s = defaultState('fr'); s.onboarded = true; Object.assign(s.profile, prof); s.settings.plus = o.plus ?? true;
  if (!lens) return s;
  const st = [addDays(T, -since)]; for (const L of lens) st.unshift(addDays(st[0], -L));
  st.forEach((x, n) => { for (let i = 0; i < 5; i++) { const d = addDays(x, i); if (d <= T) s.days[d] = { flow: ['heavy', 'xheavy', 'medium', 'light', 'spotting'][i], pain: 3 - Math.min(3, i), painAreas: ['lowbelly', EVIL], painWhen: ['stool'], painImpact: 2, painRelief: 1 + (n % 3), sym: ['cramps', EVIL], symHi: ['cramps'], mood: ['irritable'], meds: ['antiinflam'], sleep: 1 }; }
    for (let i = 7; i < 26; i += 2) { const d = addDays(x, i); if (d <= T && !s.days[d]) s.days[d] = { mood: [i > 18 ? 'sad' : 'calm'], sym: i > 20 ? ['bloating'] : [], temp: i > 15 ? 36.8 : 36.4, energy: 2, stress: 3, sleepH: 7, act: ['run'], tags: [EVIL], note: EVIL, sex: 'unprotected', hot: 3, night: true, weight: 60, bp: [{ t: Date.parse(d + 'T08:00'), s: 128, d: 82, p: 70 }] }; } });
  s.settings.health = ['aura', 'epi', 'bleed', 'endo', 'pcos', 'htn', EVIL];
  Object.assign(s.settings, { customSym: [EVIL], customMood: [EVIL], tags: [EVIL], kit: { items: [EVIL], done: [], for: '' }, moments: [{ id: 'a', label: EVIL, from: addDays(T, 5), to: addDays(T, 9) }], treat: [{ id: 'tr9', name: EVIL, dose: EVIL, times: ['am'], from: addDays(T, -90), every: 12, nx: { d: addDays(T, -6), at: addDays(T, -90) } }, { id: 'tr1', name: EVIL, dose: EVIL, times: ['am', 'pm'], from: addDays(T, -20) }, { id: 'tr2', name: 'Fer', times: ['noon'], from: addDays(T, -90), to: addDays(T, -10), days: [0, 3] }], myRem: [{ id: 'b', label: EVIL, rep: 'none', date: T }], visits: [{ id: 'c', date: addDays(T, 1), who: EVIL, q: [{ x: EVIL }], notes: EVIL }], ba: { date: addDays(T, -90), label: EVIL } });
  for (const k in s.settings.show) s.settings.show[k] = true;
  return s;
}
const testPos = (ago, since, prof = {}) => { const s = person({ mode: 'conception', ...prof }, [28, 29, 28], since); const d = addDays(T, -ago); s.days[d] = { ...s.days[d], ptest: 'pos' }; return s; };
export const PEOPLE = {
  'vide': person({}, null), 'sans Nacre+': person({ birthYear: 1995 }, [28, 29, 27, 30], 10, { plus: false }), 'règles en cours': person({ birthYear: 1995 }, [28, 29, 28, 30, 27, 28], 1), 'retard': person({}, [28, 28, 28, 28], 36),
  'variable': person({ irregular: true }, [25, 60, 35, 80, 41], 30), 'cycle de 60 jours': person({}, [60, 61, 60], 30), 'ado': person({ birthYear: 2011 }, [24, 40, 33], 15), 'conception': person({ mode: 'conception' }, [28, 29, 30], 13),
  'terme dépassé': person({ mode: 'pregnancy', pregStart: addDays(T, -301) }, null), 'patch': person({ contra: 'patch', regimen: '21_7', packStart: addDays(T, -9) }, [28], 14), 'grossesse': person({ mode: 'pregnancy', pregStart: addDays(T, -140) }, [28, 28], 140), 'post-partum': person({ mode: 'postpartum', birth: addDays(T, -50) }, null), 'accouchement 10 j': person({ mode: 'postpartum', birth: addDays(T, -10) }, null), 'accouchement sans date': person({ mode: 'postpartum' }, null), 'test positif': testPos(20, 34), 'test positif, saignement': testPos(6, 2), 'test positif, pilule': testPos(5, 20, { contra: 'pill', regimen: '21_7', packStart: addDays(T, -9) }), '100 jours sans règles': person({ birthYear: 2013 }, [28], 100), 'bébé décédé': person({ mode: 'postpartum', birth: addDays(T, -40), loss: true }, null), 'périménopause': person({ mode: 'perimenopause', birthYear: 1976 }, [30, 52, 26, 41], 160),
  'après la ménopause': person({ mode: 'perimenopause', birthYear: 1970 }, [30, 400], 3), 'traitement hormonal': person({ mode: 'hormone' }, [30, 45], 120), 'pilule': person({ contra: 'pill', regimen: '21_7', packStart: addDays(T, -9) }, [28, 28], 17), 'pilule en continu': person({ contra: 'pill', regimen: 'cont', packStart: addDays(T, -5) }, [28], 80), 'stérilet': person({ contra: 'hiud', contraDate: '2024-01-10', contraYears: 5 }, [28, 28], 11),
};
const pages = [...fs.readFileSync(new URL('../tests/audit-browser.js', import.meta.url), 'utf8').matchAll(/const pages = '([^']+)'/g)][0][1].split(' ');
const D1 = addDays(T, -1);
export const SHEETS = [['install'], ['day', { date: T }], ['day', { date: D1 }], ['why'], ['home'], ['cyclelab'], ['cyclelab', { d: 15 }], ['perilog'], ['pms'], ['pain', { date: D1, list: true }], ['painlog', { m: 12 }], ['urgent'], ['urgent', { ans: { what: 'pill', type: 'combi', late: '24', week: 'last', sex: 'yes' } }], ['urgent', { ans: { what: 'sex', since: 'late' } }],
  ['health'], ['loss'], ['loss', { i: 0 }], ['loss', { i: 5 }], ['first'], ['first', { tab: 'talk' }], ['first', { tab: 'how' }], ['first', { tab: 'say' }], ['first', { tab: 'words' }], ['bp'], ['bp', { all: true, err: 'x', s: EVIL }], ['treat'], ['treatedit'], ['treatedit', { id: 'tr1' }], ['treatedit', { id: 'tr9' }], ['treatedit', { id: 'tr9', know: 'last', last: addDays(T, -9) }], ['treatlog', { id: 'tr9' }], ['ttc'], ['protimer'], ['protimer', { k: 'cup', h: '5' }], ['prevention'], ['quiz'], ['quiz', { ids: [0, 1, 2], i: 1 }], ['quiz', { ids: [0, 1, 2], i: 1, ans: '1' }], ['quiz', { ids: [0, 1], i: 2, good: 1 }], ['words'], ['words', { q: EVIL }], ['point'], ['point', { id: 'pain' }], ['point', { id: 'flow', done: true }], ['after'], ['after', { i: 0 }], ['after', { i: 11 }], ['pregweek'], ['pregweek', { w: 20 }], ['food'], ['food', { q: 'fromage' }], ['food', { q: EVIL }], ['bag'], ['birthplan'], ['baby'], ['baby', { bo: true }], ['kegel'], ['kegel', { run: '1' }], ['stretch'], ['stretch', { i: 0 }], ['stretch', { i: 9 }], ['sounds'], ['story'], ['story', { i: 1 }], ['story', { i: 3 }], ['path', { id: 'pain' }], ['path', { id: 'inconnu' }], ['pstep', { id: 'pain', i: 2 }], ['pstep', { id: 'pelvic', i: 6 }], ['pick', { kind: 'sym' }], ['pick', { kind: 'sym', q: EVIL }], ['pick', { kind: 'mood', q: 'co' }], ['say'], ['say', { q: 'crampes hier et ' + EVIL }], ['say', { q: 'mes règles demain ?' }], ['say', { q: 'migraine' }], ['report'], ['consult'], ['trends'], ['symstats'], ['symstats', { f: 'sym', k: EVIL }], ['notes'], ['library'], ['library', { q: 'fer' }], ['review'], ['compare'], ['compare', { sym: 'cramps' }], ['links'], ['beforeafter'], ['temps'], ['visits'], ['visit', { id: 'c' }], ['moments'], ['myrem'], ['kit'], ['year', { y: '2026' }],
  ['tips'], ['previsions'], ['cycleday'], ['plus'], ['changelog'], ['alertlog'], ['alerts'], ['reminders'], ['mode'], ['contra'], ['injprev'], ['ptestoff'], ['treatkind', { id: 'x' }], ['exportdone', { name: 'nacre-2026-12-24.nacre' }], ['durations'], ['birth'], ['categories'], ['pin'], ['bio'], ['decoy'], ['autoerase'], ['autolock'], ['custom', { kind: 'sym' }], ['custom', { kind: 'mood' }], ['custom', { kind: 'tags' }], ['startday'], ['endday'], ['pastp'], ['gostart'], ['export'], ['import'], ['csv'], ['wipe'], ['ics'], ['partner'], ['breathe'], ['kicks'], ['contr'], ...pages.map((page) => ['info', { page }])];

const VOID = new Set(['input', 'br', 'img', 'hr', 'meta', 'link', 'source', 'wbr']);
/** Première balise mal fermée, ou null. */
function unbalanced(h) {
  const st = [];
  for (const m of h.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g)) {
    const [, close, tag, , self] = m, k = tag.toLowerCase();
    if (VOID.has(k) || self) continue;
    if (!close) st.push(k); else if (st.pop() !== k) return `</${k}> vers « ${h.slice(Math.max(0, m.index - 60), m.index + 10)} »`;
  }
  return st.length ? `<${st.pop()}> jamais fermé` : null;
}
export const html = () => page;
export function problem(h) {
  if (!h || h.length < 40) return 'vide';
  if (h.includes('<img src=x')) return 'texte saisi non échappé';
  const txt = h.replace(/<style[\s\S]*?<\/style>/g, '');
  const m = /\bundefined\b|\bNaN\b|\[object |Invalid Date|\{(?:n|a|b|d|m|o|r|v|l|c|p|h|y|f|k)\}/.exec(txt);
  if (m) return `« ${m[0]} » dans « ${txt.slice(Math.max(0, m.index - 50), m.index + 30).replace(/\s+/g, ' ')} »`;
  return unbalanced(h) || nameless(h);
}
/** Champ ou bouton sans nom lisible par un lecteur d'écran, ou null. */
function nameless(h) {
  for (const m of h.matchAll(/<(input|select|textarea)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/g)) {
    const at = m[2], id = /\bid="([^"]*)"/.exec(at)?.[1];
    if (/type="hidden"/.test(at) || /aria-label="[^"]+"|aria-labelledby=/.test(at) || (id && h.includes(`for="${id}"`))) continue;
    const before = h.slice(0, m.index); if (before.lastIndexOf('<label') > before.lastIndexOf('</label>')) continue;
    return `champ sans nom : ${m[0].slice(0, 90)}`;
  }
  for (const m of h.matchAll(/<button\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/button>/g)) if (!/aria-label="[^"]+"/.test(m[1]) && !m[2].replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim()) return `bouton sans nom : ${m[0].slice(0, 90)}`;
  return null;
}
export async function testUi(ok, { langs = ['fr', 'en', 'es', 'pt', 'de', 'it'] } = {}) {
  const seen = new Map(); let count = 0;
  for (const lang of langs) {
    await loadLang(lang); await loadContent(lang);
    for (const [who, s] of Object.entries(PEOPLE)) {
      S.state = structuredClone(s); S.state.settings.lang = lang; S.locked = false; S.month = T.slice(0, 7); S.calView = 'month'; S.calLayer = '';
      const shot = (label, set) => { count++; set(); try { render(); const p = problem(page); if (p) { const k = `${label} : ${p}`; seen.set(k, (seen.get(k) || []).concat(`${who}/${lang}`)); } } catch (e) { const k = `${label} : EXCEPTION ${e.message}`; seen.set(k, (seen.get(k) || []).concat(`${who}/${lang}`)); } };
      for (const tab of ['today', 'calendar', 'explore', 'history', 'settings']) shot('onglet ' + tab, () => { S.tab = tab; S.sheets = []; });
      shot('calendrier année', () => { S.tab = 'calendar'; S.calView = 'year'; S.calYear = 2026; });
      shot('calendrier calque', () => { S.calView = 'month'; S.calLayer = 's:cramps'; });
      shot('calendrier calque piégé', () => { S.calLayer = 's:' + EVIL; });
      shot('calendrier calque piégé, modification', () => { S.calEdit = true; });
      S.calEdit = false; S.calLayer = ''; S.tab = 'today';
      for (const [type, x] of SHEETS) shot('fiche ' + type + (x?.page ? ':' + x.page : ''), () => { S.sheets = [{ type, ...structuredClone(x || {}) }]; });
    }
  }
  for (const [k, w] of [...seen].slice(0, 25)) ok(false, `écran — ${k} (${w.length} cas, ex. ${w[0]})`);
  // Première ouverture : chaque écran s'affiche, dans chaque langue et chaque situation ; on ne demande que ce qui a un sens.
  for (const lang of langs) for (const [mode, n] of [['standard', 5], ['conception', 5], ['pregnancy', 4], ['postpartum', 4], ['perimenopause', 5], ['hormone', 6]]) {
    await loadLang(lang); const s = defaultState(lang); s.settings.lang = lang; S.state = s; S.sheets = []; const seen = new Set();
    for (let i = 0; i <= n + 1; i++) { S.ob = { step: i, draft: { mode, lastStart: addDays(T, -10), contra: 'pill', regimen: '21_7' } }; render(); count++; const p = problem(page); ok(!p, `première ouverture ${mode}/${lang}, étape ${i} : ${p}`); seen.add(page); }
    ok(seen.size === n + 2 && page.includes('ob-finish'), `première ouverture ${mode} : ${n} questions`);
  }
  // « Quand consulter ? » ne dit jamais « rien à signaler » quand une alerte urgente est active, même fermée sur l'accueil.
  { await loadLang('fr'); const p = person({ mode: 'pregnancy', pregStart: addDays(T, -80) }, null); p.days[T] = { flow: 'light' }; p.alerts.dismissed.A13 = `${T}|1|0`; S.state = p; S.tab = 'today'; S.sheets = []; render(); const home = page.includes('pendant la grossesse demande'); S.sheets = [{ type: 'consult' }]; render(); ok(!home && page.includes('Saignement ou douleur pendant la grossesse') && !page.includes('Rien de particulier'), 'consulter : alerte urgente fermée toujours visible'); }
  // Une fiche ajoutée plus tard doit être ajoutée ici : sinon elle ne serait jamais contrôlée.
  const src = fs.readdirSync(new URL('../js/', import.meta.url)).filter((f) => f.endsWith('.ts')).map((f) => fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8')).join('\n');
  const missing = [...src.matchAll(/sheetView\('([\w-]+)'/g)].map((m) => m[1]).filter((n) => !SHEETS.some(([k]) => k === n));
  ok(!missing.length, `écrans : fiches jamais contrôlées : ${missing.join(', ')}`);
  ok(count > 5000 * langs.length / 6, `écrans : ${count} affichages contrôlés`);
  S.state = null; S.sheets = [];
  return count;
}
if (process.argv[1]?.endsWith('ui.js')) {
  let bad = 0; const t0 = performance.now();
  const n = await testUi((c, m) => { if (!c) { bad++; console.error('ÉCHEC :', m); } }, process.argv[2] ? { langs: [process.argv[2]] } : {});
  console.log(`${bad ? bad + ' problème(s)' : 'Écrans OK'} — ${n} affichages en ${Math.round(performance.now() - t0)} ms`);
  process.exit(bad ? 1 : 0);
}

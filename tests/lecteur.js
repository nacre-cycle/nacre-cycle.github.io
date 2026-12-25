// Lecteur d'écran (0.148) : la place gardée, et ce qui se dit tout haut par la zone fixe #live, avec le vrai render() sur une petite page factice.
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {}; const ui = await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render, listen, undoable, toast } = await import('../js/app.ts'), { defaultState } = await import('../js/model.ts'), { setToday, addDays } = await import('../js/core.ts'), { loadContent } = await import('../js/content.ts'), { loadLang, setLang, fmtMonth } = await import('../js/i18n.ts'), { hold } = await import('../js/live.ts');
listen(); process.on('unhandledRejection', () => {});
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), T = '2026-12-25';

/* La page : juste assez pour retrouver un bouton, un titre, ce qui se dit (data-say, erreurs), les ronds du code. */
const text = (h) => h.replace(/<(svg|script)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const inner = (h, i, tag) => { let d = 1; const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g'); re.lastIndex = i; for (let m; (m = re.exec(h));) { d += m[1] ? -1 : 1; if (!d) return h.slice(i, m.index); } return h.slice(i); };
class HTMLElement { constructor(tag, at, html) { this.tagName = tag.toUpperCase(); this.at = at; this.html = html; this.id = /\bid="([^"]*)"/.exec(at)?.[1] || ''; this.className = /\bclass="([^"]*)"/.exec(at)?.[1] || ''; this.dataset = {}; for (const m of at.matchAll(/\bdata-([a-z-]+)(?:="([^"]*)")?/g)) this.dataset[m[1]] = m[2] ?? ''; this.disabled = /\sdisabled/.test(at); this.style = {}; this.children = []; this.classList = { add() {}, remove() {}, toggle() {}, contains: (c) => this.className.split(' ').includes(c) }; }
  get textContent() { return text(this.html); } set textContent(v) { this.html = v; } get innerHTML() { return this.html; } set innerHTML(v) { this.html = v; }
  focus() { if (!this.disabled) document.activeElement = this; } blur() {} click() {} remove() {} scrollIntoView() {} hasAttribute() { return true; } removeAttribute() {} setAttribute() {} getAttribute(k) { return new RegExp(`\\b${k}="([^"]*)"`).exec(this.at)?.[1] ?? null; }
  closest(q) { return q === '[data-a]' ? (this.dataset.a ? this : null) : q === '.stepper' ? this.step || null : null; } querySelector() { return null; } querySelectorAll() { return []; } matches() { return false; } contains() { return true; } getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; } }
globalThis.HTMLElement = HTMLElement;
const app0 = document.getElementById('app'), app = Object.create(app0); let page = []; const cls = (c) => (x) => x.className.split(' ').includes(c);
const parse = (h) => { page = []; for (const m of h.matchAll(/<([a-z][a-z0-9]*)\b((?:"[^"]*"|[^>"])*)>/g)) if (/^(button|h1|h2|p|section|input|textarea|output|div|i|span|a)$/.test(m[1])) page.push(Object.assign(new HTMLElement(m[1], m[2], ''), { from: m.index, h, get html() { return this.set ?? inner(h, m.index + m[0].length, m[1]); }, set html(v) { this.set = v; } })); for (const x of page) if (x.className === 'stepper') { const a = h.indexOf('>', x.from) + 1, z = a + inner(h, a, 'div').length, out = page.find((y) => y.tagName === 'OUTPUT' && y.from > x.from); for (const b of page) if (b.tagName === 'BUTTON' && b.from > x.from && b.from < z) b.step = { querySelector: () => out || null }; } for (const x of page) if (cls('sheet')(x)) x.querySelectorAll = (q) => (q === '[data-a]' ? page.filter((y) => y.dataset.a && y.from > x.from) : []); document.activeElement = document.body; };
Object.defineProperty(app, 'innerHTML', { get: () => app0.innerHTML, set: (v) => { app0.innerHTML = v; parse(v); } });
const all = (q) => q === '.sheet' ? page.filter(cls('sheet')) : q === '[data-a]' ? page.filter((x) => x.dataset.a) : q === '.stepper [data-a]' ? page.filter((x) => x.step && x.dataset.a) : q === '[data-say]' ? page.filter((x) => 'say' in x.dataset) : q === 'p[data-err], .lockscreen .errline' ? page.filter((x) => 'err' in x.dataset || cls('errline')(x)) : [];
const one = (q) => q.startsWith('.sheet .alert') ? page.find((x) => ('say' in x.dataset && cls('alert')(x) && !cls('info')(x)) || ('say' in x.dataset && /href="tel:/.test(x.html))) || null : q === '#main h1' || q === '#main h1, .ob h1' || q === '.lockscreen h1' ? page.find((x) => x.tagName === 'H1') || null : q === '.sheet-body h2' ? page.find((x) => x.tagName === 'H2') || null : q === '.lockscreen .pins' ? page.find(cls('pins')) || null : q === '.lockscreen .errline' ? page.find(cls('errline')) || null : null;
app.querySelectorAll = all; app.querySelector = one; app.contains = (x) => page.includes(x); document.querySelector = one;
document.querySelectorAll = (q) => /\.peek/.test(q) ? page.filter((x) => cls('pk')(x) || (cls('chip')(x) && cls('static')(x))) : all(q);
const live = { said: [], v: '', get textContent() { return this.v; }, set textContent(x) { this.v = x; if (x) this.said.push(x); } }, byId = document.getElementById; document.getElementById = (id) => (id === 'live' ? live : id === 'app' ? app : byId(id));
const find = (a, d = {}) => page.find((x) => x.dataset.a === a && !x.disabled && Object.entries(d).every(([k, v]) => x.dataset[k] === v));
const press = async (a, d = {}) => { const b = find(a, d); if (!b) { ok(false, 'bouton absent : ' + a + ' ' + JSON.stringify(d)); return; } live.said = []; b.focus(); for (const f of ui.listeners.click || []) await f({ type: 'click', detail: 0, target: b, preventDefault() {}, stopPropagation() {} }); };
const on = (a, d = {}) => { const x = document.activeElement; return x?.dataset?.a === a && Object.entries(d).every(([k, v]) => x.dataset[k] === v); };
const title = () => document.activeElement?.tagName === 'H1';
const start = (L = 'fr') => { const s = defaultState(L); s.onboarded = true; s.settings.lang = L; s.profile.birthYear = 1992; for (const k of [-112, -84, -56, -28]) for (let i = 0; i < 4; i++) s.days[addDays(T, k + i)] = { flow: 'medium', u: 1 }; S.state = s; S.locked = false; S.sheets = []; S.toast = ''; S.tab = 'today'; S.calView = 'month'; S.month = T.slice(0, 7); S.calSel = ''; S.calEdit = false; setToday(T); render(); };
await loadLang('fr'); setLang('fr'); await loadContent('fr'); start(); await wait(50);

// L5 : la flèche garde la place, le mois ou l'année se dit ; rien ne se dit en ouvrant l'onglet.
S.tab = 'calendar'; live.said = []; render(); await wait(900); ok(!live.said.length, 'ouvrir le calendrier ne dit rien de plus');
for (const [same, m] of [['cal-prev', '2026-11'], ['cal-prev', '2026-10'], ['cal-next', '2026-11']]) { await press('cal-go', { same }); await wait(80); ok(on('cal-go', { same }) && live.said.join() === fmtMonth(m + '-01'), `${same} → ${m} : ${live.said}`); }
await press('cal-sel', { date: '2026-11-27' }); await wait(80); ok(on('cal-sel', { date: '2026-11-27' }) && /Règles · moyen/.test(live.said.join()) && /Touche encore ce jour/.test(live.said.join()) && !/\.\./.test(live.said.join()), 'ce qui est noté ce jour-là : ' + live.said); ok(!/aria-live/.test(ui.html()), 'une seule voix : l\'aperçu ne se relit pas tout seul');
await press('cal-today'); await wait(80); ok(title() && live.said.join() === 'Décembre 2026', '« Aujourd\'hui » : ' + live.said); await press('cal-sel', { date: '2026-12-31' }); await wait(80); ok(!/Touche encore/.test(live.said.join()), 'un jour futur ne s\'ouvre pas');
await press('cal-view', { v: 'year' }); for (const [same, y] of [['year-prev', '2025'], ['year-prev', '2024'], ['year-next', '2025']]) { await press('cal-year', { same }); await wait(80); ok(on('cal-year', { same }) && live.said.join() === y, `${same} : ${live.said}`); }
await press('cal-go', { m: '2025-03' }); await wait(80); ok(S.calView === 'month' && title() && live.said.join() === 'Mars 2025', 'une vignette de l\'année ouvre son mois');

// L6 : la bibliothèque dit combien, ou rien trouvé.
start(); for (const [q, re] of [['endometriose', /^\d+ résultats?$/], ['zzqx', /^Aucun article ne correspond\.$/]]) { S.sheets = [{ type: 'library', q }]; live.said = []; render(); await wait(900); ok(re.test(live.said.join()), `« ${q} » : ${live.said}`); const lines = page.filter((x) => cls('li')(x) && x.dataset.a).length; ok(q === 'zzqx' || live.said.join().startsWith(lines + ' '), `le nombre dit est celui des lignes (${lines})`); }
S.sheets = [{ type: 'library', q: '' }]; live.said = []; render(); await wait(900); ok(!live.said.length, 'champ vide : rien');

// L2 : sous « Annuler », la réponse n'attend que la fin du message ; une urgence n'attend pas ; une erreur n'est plus perdue.
const ask = (q) => { S.sheets = [{ type: 'say', q, started: true }]; render(); };
start(); live.said = []; undoable('C\'est noté.', () => {}); ok(/C'est noté\. Bouton Annuler disponible/.test(live.said.join()) && hold() > 2000, 'le message se dit d\'abord'); live.said = []; ask('quand sont mes prochaines règles'); await wait(1000); ok(!live.said.length, 'la réponse le laisse finir'); await wait(1900); ok(/Pourquoi ces dates/.test(live.said.join()) && !!S.toast, 'puis elle se dit, « Annuler » encore affiché : ' + live.said);
start(); undoable('C\'est noté.', () => {}); live.said = []; ask('je saigne beaucoup et j\'ai la tête qui tourne'); await wait(950); ok(/appelle le 15 ou le 112/.test(live.said.join()) && !!S.toast, 'une urgence se dit tout de suite : ' + live.said);
start(); undoable('C\'est noté.', () => {}); live.said = []; S.sheets = [{ type: 'pastp', err: 'Choisis une date passée.' }]; render(); await wait(300); ok(!live.said.length, 'l\'erreur attend la fin du message'); await wait(2500); ok(live.said.join() === 'Choisis une date passée.', 'puis elle se dit : ' + live.said);
start(); undoable('C\'est noté.', () => {}); S.sheets = [{ type: 'pastp', err: 'Des règles sont déjà notées le 3 octobre.' }]; render(); live.said = []; S.sheets = []; render(); await wait(2700); ok(!live.said.length, 'une erreur corrigée avant ne se dit plus');
start(); toast('Une chose.'); await wait(20); live.said = []; toast('Une autre.'); ok(live.said.join() === 'Une autre.', 'deux messages : le dernier');

// L7 : chaque « moins » et « plus » dit de quoi, et la valeur se dit avec son unité ; le premier appui valide 28.
await wait(hold()); S.state = defaultState('fr'); S.sheets = []; S.toast = ''; S.ob = { step: 5, draft: { mode: 'standard', contra: 'none', lastStart: '2026-12-10' }, back: true }; render();
const names = () => page.filter((x) => x.step && x.tagName === 'BUTTON').map((x) => text(x.getAttribute('aria-label')));
ok(names().join('|') === 'Durée du cycle : Moins|Durée du cycle : Plus|Durée des règles : Moins|Durée des règles : Plus', names().join('|'));
for (const [f, d, want] of [['cycleLen', '1', 'Choisi : 28 jours'], ['cycleLen', '1', 'Choisi : 29 jours'], ['periodLen', '1', '6 jours'], ['periodLen', '-1', '5 jours']]) { await press('ob-du', { f, d }); await wait(80); ok(text(live.said.join()) === want && on('ob-du', { f, d }), `${f} ${d} : ${live.said}`); }
ok(S.ob.draft.cycleLen === 29 && S.ob.draft.periodLen === 5 && S.ob.draft.cyc === 'known', 'les réponses n\'ont pas changé');
start(); Object.assign(S.state.profile, { contra: 'pill', regimen: '21_7', packStart: '2026-12-10' }); for (const [sh, a, re] of [[{ type: 'contra' }, 'ct-stock', /^Plaquettes qu'il te reste : 1$/], [{ type: 'pastp' }, 'pp-len', /^\d+ jours$/], [{ type: 'myrem', rep: 'cycle' }, 'mr-cd', /^Jour 2$/]]) { if (a !== 'ct-stock') start(); S.sheets = [sh]; render(); ok(names().length === 2 && names().every((x) => / : (Moins|Plus)$/.test(x)), a + ' : ' + names()); await press(a, { d: '1' }); await wait(80); ok(re.test(text(live.said.join())) && on(a, { d: '1' }), a + ' → ' + live.said); }
start(); S.sheets = [{ type: 'durations' }]; render(); await wait(900); await press('du', { f: 'cycleLen', d: '1' }); await wait(1000); ok(live.said.length === 1 && /Durée du cycle : 28 jours/.test(text(live.said[0])), 'Réglages : dit une seule fois, comme avant : ' + live.said);

// L1 : combien de chiffres, jamais lesquels ; la place reste ; l'app ouverte commence à son titre.
start(); const lockView = async () => { S.locked = true; S.sheets = []; S.state = null; S.toast = ''; render(); };
const file = (await import('node:fs')).readFileSync(new URL('../js/lock.ts', import.meta.url), 'utf8');
await lockView(); const pins = () => (page.find(cls('pins'))?.innerHTML.match(/class="on"/g) || []).length; const digits = [];
for (const [k, n, s] of [['5', 1, '1 chiffre sur 4'], ['8', 2, '2 chiffres sur 4']]) { await press('lk-key', { k }); await wait(80); digits.push(...live.said); ok(on('lk-key', { k }) && live.said.join() === s && pins() === n, `touche ${k} : ${live.said} (${pins()} ronds)`); }
await press('lk-del'); await wait(80); ok(on('lk-del') && live.said.join() === '1 chiffre sur 4' && pins() === 1, 'effacer : ' + live.said);
await press('lk-del'); await press('lk-del'); await wait(80); ok(live.said.join() === '0 chiffre sur 4' && pins() === 0, 'tout effacé : ' + live.said);
ok(!digits.some((x) => /[58]/.test(x)), 'les chiffres tapés ne se disent jamais'); ok(!/tell\([^)]*(?:pin\b(?!\.length)|dataset)/.test(file), 'tell() ne reçoit jamais le code');
await press('lk-forgot'); ok(title(), 'code oublié : au titre'); await press('lk-back'); ok(title(), 'retour : au titre');
for (const L of ['en', 'es', 'pt', 'de', 'it', 'fr']) { await loadLang(L); setLang(L); localStorage.setItem('nacre-l', L); await lockView(); await press('lk-key', { k: '7' }); await wait(80); const s = live.said.join(); ok(/^1\D+4\D*$/.test(s) && !/[{}]/.test(s) && (L === 'fr' || !/chiffre/.test(s)), `${L} : ${s}`); await press('lk-del'); }

// Page de garde (mode discret) : ce qui vient d'être dit ne reste pas à lire, et rien ne se dit par-dessous.
{ const { tell, hush } = await import('../js/live.ts'), z = document.getElementById('live'), cl = document.body.classList, was = cl?.contains; let on = false; document.body.classList = { ...(cl || {}), contains: (k) => k === 'covered' && on, add() {}, remove() {}, toggle() {} };
  tell('Jour 2 du cycle'); await wait(2700); ok(/Jour 2/.test(z.textContent), 'dit normalement → ' + z.textContent); on = true; hush(); ok(z.textContent === '', 'page de garde : la phrase ne reste pas'); tell('Crampes'); await wait(2700); ok(z.textContent === '', 'page de garde : rien de nouveau → ' + z.textContent); on = false; tell('Avant'); on = true; await wait(2700); ok(z.textContent === '', 'une phrase en attente se tait → ' + z.textContent); on = false; if (cl) document.body.classList = cl; }
log(bad ? `${bad} problème(s) sur ${n}` : `Lecteur d'écran OK (${n} contrôles)`);
process.exit(bad ? 1 : 0);

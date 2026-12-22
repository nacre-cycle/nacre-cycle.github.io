// « Singe » : touche des boutons et remplit des champs au hasard (graine fixe), dans tous les profils, et contrôle l'écran après chaque geste.
// node tests/monkey.js [gestes par profil] [graine]
const { PEOPLE, problem, html, listeners } = await import('./ui.js');
const { S, render, listen } = await import('../js/app.ts');
const { normalize } = await import('../js/model.ts');
const { analyze } = await import('../js/cycles.ts');
const STEPS = Number(process.argv[2]) || 400;
let seed = Number(process.argv[3]) || 42;
const rnd = (n) => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n); };
const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
listen();
// Gestes qui sortent de l'app (fichiers, verrou, effacement total, mise à jour) : testés ailleurs.
const SKIP = /^(lock|wipe|exp|imp|csv|ics|print|pdf|partner|share|pin|bio|decoy|check-update|install|qexit|quick|tp-export|ob-|undo$|breathe|br-|cl-play|mom|test-notif|notif|rest|data-|bk|sv|save|down|ex-go|year-share)/;
const elements = (h) => [...h.matchAll(/<(button|a|input|select|textarea|svg)\b((?:"[^"]*"|[^>"])*)>/g)].map(([, tag, attrs]) => {
  const at = Object.fromEntries([...attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], unesc(m[2] ?? '')]));
  const dataset = {}; for (const k in at) if (k.startsWith('data-')) dataset[camel(k.slice(5))] = at[k];
  return { tag, at, dataset };
}).filter((e) => !('disabled' in e.at) && (e.dataset.a || e.dataset.in));
const wrap = (e) => ({ ...e, id: e.at.id || '', value: e.at.value || '', type: e.at.type || '', max: e.at.max || '', defaultValue: e.at.value || '', checked: false, files: [], style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, getAttribute: (k) => e.at[k] ?? null, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [], closest() { return this; }, focus() {}, blur() {}, matches: () => false, innerHTML: '', textContent: '' });
const TEXTS = ['', '12', '36,7', '2026-12-10', '2026-11-02', 'crampes hier', '<b>x</b>', '99999', '-3', 'é😀'];
const bad = new Map(); let n = 0; const used = {}, tried = {}; let changed = 0;
process.on('unhandledRejection', (e) => { bad.set('promesse : ' + e?.message, 'async'); });
for (const [who, s] of Object.entries(PEOPLE)) {
  S.state = structuredClone(s); S.sheets = []; S.tab = 'today'; S.locked = false; S.toast = ''; render();
  const trail = [];
  for (let i = 0; i < STEPS; i++) {
    const els = elements(html()).filter((e) => !SKIP.test(e.dataset.a || '') && !SKIP.test(e.dataset.in || ''));
    if (!els.length) { S.sheets = []; S.tab = 'today'; render(); continue; }
    // Au hasard, mais en préférant ce qui a été le moins essayé (une fiche ou une valeur différente compte comme nouvelle).
    const sig = (x) => JSON.stringify(x.dataset), pickOf = Array.from({ length: 5 }, () => els[rnd(els.length)]).sort((x, y) => (tried[sig(x)] || 0) - (tried[sig(y)] || 0))[0];
    tried[sig(pickOf)] = (tried[sig(pickOf)] || 0) + 1;
    const e = wrap(pickOf), isIn = !e.dataset.a || (e.dataset.in && rnd(2));
    trail.push(`${isIn ? 'saisie ' + e.dataset.in : e.dataset.a} ${JSON.stringify(e.dataset).slice(0, 90)}`);
    n++; used[isIn ? 'in:' + e.dataset.in : e.dataset.a] = (used[isIn ? 'in:' + e.dataset.in : e.dataset.a] || 0) + 1;
    const before = JSON.stringify(S.state);
    try {
      if (isIn) { e.value = e.type === 'date' ? ['', '2026-12-10', '2026-11-02', '2026-12-22'][rnd(4)] : TEXTS[rnd(TEXTS.length)]; /* un champ date ne donne qu une date ou rien */ for (const f of listeners[e.dataset.on === 'change' ? 'change' : 'input'] || []) await f({ type: e.dataset.on === 'change' ? 'change' : 'input', target: e, preventDefault() {} }); }
      else for (const f of listeners.click || []) await f({ type: 'click', target: e, clientX: 5, clientY: 5, preventDefault() {}, stopPropagation() {} });
      if (!S.state) { S.state = structuredClone(s); S.locked = false; S.sheets = []; }
      if (S.locked) { S.locked = false; S.sheets = []; }
      if (!S.state.onboarded) S.state.onboarded = true;
      render();
      if (JSON.stringify(S.state) !== before) changed++;
      const p = problem(html());
      if (p) { const h = html(), j = h.indexOf('<img src=x'); throw Error('écran ' + p + (j >= 0 ? ' : ' + h.slice(Math.max(0, j - 130), j + 20) : '')); }
      // L'état reste sain : rechargé tel quel, il donne la même analyse.
      if (i % 40 === 0) { const a = JSON.stringify(analyze(S.state, '2026-12-22')), b = JSON.stringify(analyze(normalize(JSON.parse(JSON.stringify(S.state))), '2026-12-22')); if (a !== b) { const x = JSON.parse(a), y = JSON.parse(b); throw Error('état différent après rechargement : ' + Object.keys(x).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).map((k) => k + ' ' + JSON.stringify(x[k])?.slice(0, 60) + ' ≠ ' + JSON.stringify(y[k])?.slice(0, 60)).join(' ; ')); } }
    } catch (err) {
      const k = String(err.message).slice(0, 420) + ' @ ' + (/js\/(\w+\.ts:\d+)/.exec(err.stack || '')?.[1] || '');
      if (!bad.has(k)) bad.set(k, `${who} : ${trail.slice(-4).join(' → ')}`);
      S.state = structuredClone(s); S.sheets = []; S.tab = 'today'; try { render(); } catch {}
    }
    if (S.sheets.length > 6) { S.sheets = []; render(); }
  }
}
for (const [k, w] of bad) console.error('ÉCHEC :', k, '\n   ', w);
console.log(`${bad.size ? bad.size + ' problème(s)' : 'Singe OK'} — ${n} gestes, ${Object.keys(used).length} actions différentes, ${changed} changements enregistrés`);
if (process.argv.includes('--liste')) console.log(Object.entries(used).sort((a, b) => b[1] - a[1]).map(([k, c]) => k + ' ' + c).join(' · '));
process.exit(bad.size ? 1 : 0);

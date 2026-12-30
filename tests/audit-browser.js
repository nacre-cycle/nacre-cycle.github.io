// Audit visuel dans le navigateur (dev) : await import("/tests/audit-browser.js"); await __audit() — hors écran, texte qui déborde, chevauchements.
window.__audit = async (only) => {
  const last = (re) => performance.getEntriesByType('resource').map(e => e.name).filter(n => re.test(n)).pop();
  const m = await import(last(/\/js\/app\.ts/));
  const T = (await import(last(/\/js\/core\.ts/))).today();
  window.__m = m;
  const W = innerWidth, issues = [];
  const scrollAnc = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return p; } return null; };
  const clip = (e, r) => { const s = scrollAnc(e); if (!s) return false; const q = s.getBoundingClientRect(); return r.bottom > q.bottom + 1 || r.top < q.top - 1 || r.right > q.right + 1 || r.left < q.left - 1; };
  const check = (label, root) => {
    const els = [...root.querySelectorAll('*')].filter((e) => !(e instanceof SVGElement) && (e.offsetParent !== null) && !e.closest('details:not([open]) > :not(summary)'));
    for (const e of els) {
      // Accessibilité : tout contrôle doit avoir un nom lisible par un lecteur d'écran.
      if (e.matches('button, a[href], input:not([type=hidden]), select, textarea')) {
        const lb = e.getAttribute('aria-labelledby');
        const nm = (e.getAttribute('aria-label') || e.getAttribute('title') || (e.tagName === 'BUTTON' || e.tagName === 'A' ? e.textContent : '') || (lb && document.getElementById(lb)?.textContent) || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)?.textContent) || e.closest('label')?.textContent || '').trim();
        if (!nm) issues.push(`${label} | sans nom accessible | ${e.tagName}.${e.className} ${e.dataset.a || e.dataset.in || ''}`);
      }
      const r = e.getBoundingClientRect(); if (!r.width) continue;
      const sa = scrollAnc(e);
      if (!sa && (r.right > W + 1 || r.left < -1)) issues.push(`${label} | hors écran | ${e.tagName}.${e.className} "${(e.innerText || '').slice(0, 40)}" ${Math.round(r.left)}-${Math.round(r.right)}`);
      const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const cs = getComputedStyle(e);
      // Mot écrasé : un texte court coupé lettre par lettre sur plusieurs lignes.
      const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
      if (hasText && own.length > 3 && !/\s/.test(own) && !e.children.length) { const g = document.createRange(); g.selectNodeContents(e); const ls = new Set([...g.getClientRects()].map((q) => Math.round(q.top))).size; if (ls > 1 && own.length / ls < 6) issues.push(`${label} | mot écrasé | ${e.tagName}.${e.className} "${own}" sur ${ls} lignes`); }
      // Colonne étroite : une phrase tassée sur moins de 4 lettres de large (très grand texte, 0.176).
      if (hasText && own.length > 7 && cs.display !== 'inline') { const q = [...e.childNodes].filter((n) => n.nodeType === 3).flatMap((n) => { const g = document.createRange(); g.selectNodeContents(n); return [...g.getClientRects()]; }), ls = new Set(q.map((x) => Math.round(x.top))).size; if (ls > 3 && own.length / ls < 6.5) issues.push(`${label} | colonne étroite | ${e.tagName}.${e.className} "${own.slice(0, 30)}" sur ${ls} lignes`); }
      if (hasText && e.scrollWidth > e.clientWidth + 2 && cs.overflowX === 'visible' && e.clientWidth > 0 && cs.display !== 'inline' && !(getComputedStyle(e, '::after').position === 'absolute' && e.scrollWidth <= e.clientWidth + 8)) issues.push(`${label} | texte déborde | ${e.tagName}.${e.className} "${(e.innerText || '').slice(0, 40)}" ${e.scrollWidth}>${e.clientWidth}`);
    }
    const leaves = els.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest('.tabbar,.toast,.dfoot'));
    const rects = leaves.map((e) => [e, e.getBoundingClientRect()]);
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const [a, ra] = rects[i], [b, rb] = rects[j];
      if (a.contains(b) || b.contains(a)) continue;
      if (getComputedStyle(a).display === 'inline' && getComputedStyle(b).display === 'inline') continue; // mots sur des lignes différentes
      if (clip(a, ra) || clip(b, rb)) continue;
      // Texte en ligne sur plusieurs lignes : on compare ligne par ligne (le rectangle englobant couvre des zones vides).
      const lines = (e, r) => (getComputedStyle(e).display === 'inline' ? [...e.getClientRects()] : [r]);
      const hit = lines(a, ra).some((x) => lines(b, rb).some((y) => Math.min(x.right, y.right) - Math.max(x.left, y.left) > 3 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 3));
      if (hit) issues.push(`${label} | chevauchement | "${a.innerText.slice(0, 30)}" / "${b.innerText.slice(0, 30)}"`);
    }
  };
  // Mode ciblé : __audit(async (check) => { ... check('label', racine) ... }) n'audite que ce que la fonction rend.
  if (only) { await only(check); return issues.length + '\n' + issues.slice(0, 80).join('\n'); }
  for (const tab of ['today', 'calendar', 'explore', 'history', 'settings']) { m.S.sheets = []; m.S.tab = tab; m.render(); await new Promise((r) => setTimeout(r, 60)); check('onglet ' + tab, document.querySelector('#main')); }
  const pages = 'emergency afterbirth late sources privacy faq about health pain heavy pms pcos peri phases strings breast missedpill discharge infections contraception conceive earlypreg postpartum firstperiod protections sport food sleep mood menopause ivg miscarriage ec endometriosis help restart'.split(' ');
  const sheets = [['pick', { kind: 'sym' }], ['pick', { kind: 'mood' }], ['story'], ['story', { i: 3 }], ['path', { id: 'pain' }], ['pstep', { id: 'pain', i: 2 }], ['kegel'], ['stretch'], ['stretch', { i: 1 }], ['sounds'], ['protimer'], ['prevention'], ['quiz'], ['quiz', { ids: [0, 1, 2], i: 1, ans: '1' }], ['words'], ['point'], ['point', { id: 'pain' }], ['pregweek', { w: 20 }], ['food'], ['bag'], ['birthplan'], ['baby', { bo: true }],['perilog'], ['urgent', { what: 'pill', ans: { what: 'pill', type: 'combi', late: '24', week: 'last', sex: 'yes' } }], ['urgent', { ans: { what: 'sex', since: '3' } }], ['pms'], ['cyclelab'], ['home'], ['pain', { date: T }], ['pain', { date: T, list: true }], ['painlog'], ['painlog', { m: 12 }], ['say'], ['say', { q: 'grosses crampes hier, règles du 3 au 7 décembre' }], ['say', { q: 'migraine' }], ['pastp'], ['export'], ['import'], ['csv'], ['wipe'], ['day', { date: T }], ['custom', { kind: 'sym' }], ['custom', { kind: 'mood' }], ['startday'], ['endday'], ['year', { y: '2026' }], ['kicks'], ['contr'], ['why'], ['alertlog'], ['report'], ['trends'], ['breathe'], ['consult'], ['library'], ['symstats'], ['notes'], ['mode'], ['contra'], ['durations'], ['birth'], ['categories'], ['alerts'], ['reminders'], ['pin'], ['autolock'], ['gostart'], ['ics'], ['partner'], ['plus'], ['review'], ['links'], ['decoy'], ['autoerase'], ['compare'], ['compare', { sym: 'cramps' }], ['myrem'], ['moments'], ['visits'], ['changelog'], ['temps'], ['links'], ...pages.map((p) => ['info', { page: p }])];
  for (const [type, extra] of sheets) { m.S.sheets = [{ type, ...(extra || {}) }]; m.render(); await new Promise((r) => setTimeout(r, 30)); const b = document.querySelector('.sheet-body'); if (b) check('fiche ' + type + (extra?.page ? ':' + extra.page : ''), b); }
  m.S.sheets = []; m.S.tab = 'today'; m.render();
  return issues.length + '\n' + issues.slice(0, 80).join('\n');
};

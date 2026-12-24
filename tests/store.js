// Stockage chiffré : code, faux code, deux copies ouvertes, pannes d'écriture, horloge déréglée. Base factice (transactions atomiques), vrai chiffrement.
let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
/* ---------- IndexedDB en mémoire ---------- */
const bases = new Map();
let line = Promise.resolve();
let fail = '', left = Infinity; // fail : 'abort' ou 'error' ; left : nombre d'écritures avant une « coupure » (l'app est tuée)
const fakeDb = (name) => ({
  createObjectStore() {}, close() {},
  transaction(_s, mode) {
    const data = bases.get(name), q = [], w = new Map(), gone = new Set(), tx = { error: null };
    const req = (f) => { const r = {}; q.push(() => { r.result = f(); r.onsuccess?.(); }); return r; };
    tx.objectStore = () => ({
      get: (k) => req(() => (gone.has(k) ? undefined : structuredClone(w.has(k) ? w.get(k) : data.get(k)))),
      put: (v, k) => req(() => { w.set(k, v instanceof CryptoKey ? v : structuredClone(v)); gone.delete(k); }),
      delete: (k) => req(() => { gone.add(k); w.delete(k); }),
    });
    line = line.then(async () => {
      await null;
      while (q.length) { q.shift()(); await null; }
      if (mode === 'readwrite' && (w.size || gone.size)) {
        if (left-- <= 0) return; // tuée avant la fin : rien n'est écrit, rien ne répond
        if (fail) { tx.error = new Error('panne simulée'); if (fail === 'error') tx.onerror?.(); tx.onabort?.(); return; }
        for (const [k, v] of w) data.set(k, v);
        for (const k of gone) data.delete(k);
      }
      tx.oncomplete?.(); await null;
    });
    return tx;
  },
});
globalThis.indexedDB = {
  open(name) { const r = {}; setTimeout(() => { if (!bases.has(name)) bases.set(name, new Map()); r.result = fakeDb(name); r.onupgradeneeded?.(); r.onsuccess?.(); }, 0); return r; },
  deleteDatabase(name) { const r = {}; setTimeout(() => { bases.delete(name); r.onsuccess?.(); }, 0); return r; },
};
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.location = { hostname: 'localhost', protocol: 'https:' };
console.error = ((f) => (...a) => { if (!String(a[0]).includes('panne simulée') && !(a[0] instanceof Error && /panne/.test(a[0].message))) f(...a); })(console.error);
const { defaultState } = await import('../js/model.ts');
let id = 0;
/** Une copie de l'app (module à part). `stale` compte les demandes de rechargement, `errs` les échecs signalés. */
const copy = async (start = true) => {
  const m = await import(`../js/store.ts?copie=${id++}`), c = { ...m, stale: 0, errs: 0 };
  m.setDecoyText(() => JSON.stringify({ ...defaultState(), onboarded: true, days: { '2026-01-01': { note: 'z'.repeat(900) } } }));
  m.setSaveErrorHandler(() => { c.errs++; });
  m.setConflictHandlers(() => {}, () => { c.stale++; });
  if (start) c.first = await m.boot();
  return c;
};
const raw = () => bases.get('nacre');
const reset = () => { bases.clear(); fail = ''; left = Infinity; };
const mk = (note) => { const s = defaultState(); s.onboarded = true; s.days['2026-05-01'] = { note, u: 1 }; return s; };
const note = (s, d = '2026-05-01') => s?.days?.[d]?.note;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Résout en « bloqué » si la promesse ne répond jamais. */
const T = (p, ms = 4000) => Promise.race([Promise.resolve(p).then((v) => ({ v }), (e) => ({ e })), sleep(ms).then(() => ({ stuck: true }))]);
const put = async (c, s, d, x, u = 5) => { s.days[d] = { note: x, u }; c.save(s); await c.flush(); };
const fresh = async (pin) => { const c = await copy(); return pin ? T(c.unlockPin(pin)).then((r) => Object.assign(c, { st: r.v })) : Object.assign(c, { st: c.first.state }); };
/** Un carnet avec un code (et un faux code). */
const setup = async (pin, fake) => { reset(); const a = await copy(), s = mk('vrai'); await a.create(s); if (pin) await a.setPin(s, pin); if (fake) await a.setDecoy(fake, mk('faux'), s); return [a, s]; };

/* ---------- Ouverture, code ---------- */
{
  const [a, s] = await setup(); await put(a, s, '2026-05-01', 'deux');
  const b = await fresh(); ok(note(b.st) === 'deux', 'sans code : relu tel quel');
  await b.setPin(b.st, '4827');
  ok(!raw().has('dk') && raw().get('meta').alt && raw().has('blob2') && !b.hasDecoy(), 'avec un code : clé en clair effacée, second carnet toujours présent, aucun faux code annoncé');
  await b.lock();
  ok(await b.unlockPin('0000') === null && note(await b.unlockPin('4827')) === 'deux', 'mauvais code refusé, bon code accepté');
  const st = (await fresh('4827')).st, c = await fresh('4827');
  const job = c.setPin(c.st, '593174'); c.st.days['2026-05-02'] = { note: 'pendant', u: 2 }; c.save(c.st); c.flush(); await job; await c.flush();
  ok(st && note((await fresh('593174')).st, '2026-05-02') === 'pendant', 'saisie pendant un changement de code : gardée et lisible');
  await c.removePin(c.st); const d = await fresh(); ok(d.first.status === 'open' && note(d.st, '2026-05-02') === 'pendant' && !raw().has('blob2') && !d.st.decoyOn, 'code retiré : ouverture directe, plus de second carnet');
}
/* ---------- Faux code ---------- */
{
  const [a, s] = await setup('1379', '2468'); ok(a.hasDecoy() && s.decoyOn, 'faux code enregistré'); await a.lock();
  const d = await a.unlockPin('2468'); ok(a.isDecoy() && note(d) === 'faux' && !a.hasDecoy(), 'faux code : autre carnet, qui ne parle pas du vrai');
  ok(!(await a.checkPin('0000')) && await a.checkPin('2468'), 'dans l\'autre carnet, seul le faux code est accepté');
  await put(a, d, '2026-05-03', 'intrus'); await a.setPin(d, '8642'); await a.setDecoy('7777', mk('x'), d); ok(a.hasDecoy(), 'faux code créé dans l\'autre carnet : même apparence, sans effet'); await a.lock();
  ok(await a.unlockPin('2468') === null && note(await a.unlockPin('8642'), '2026-05-03') === 'intrus', 'faux code changé : seul le nouveau ouvre l\'autre carnet');
  ok(await a.enableBio(d, '8642') === 'unsupported' && a.forcedLen() === 4 && (await T(a.setPin(d, '123456'))).e, 'autre carnet : longueur imposée, ne touche pas au secours du vrai');
  await a.wipe(); const e = await copy(); ok(e.first.status === 'locked', 'tout supprimer dans l\'autre carnet : le vrai reste protégé');
  const v = await e.unlockPin('8642'); ok(e.isDecoy() && !v.onboarded && !Object.keys(v.days).length, 'l\'autre carnet est vide'); await e.lock();
  const t = await e.unlockPin('1379'); ok(note(t) === 'vrai' && !note(t, '2026-05-03') && e.hasDecoy(), 'le vrai carnet est intact');
  const r = await e.setPin(t, '135790'); ok(r.decoyLost && !e.hasDecoy() && !t.decoyOn, 'code plus long : faux code retiré et annoncé');
  ok(!(await fresh('8642')).st && note((await fresh('135790')).st) === 'vrai', 'ancien faux code mort, vrai carnet ouvert');
  await e.setDecoy('246802', mk('f'), t); await e.removeDecoy(t); ok(!(await fresh('246802')).st && !(await fresh('135790')).hasDecoy(), 'faux code retiré : ne s\'ouvre plus');
  ok(raw().get('meta').alt && raw().has('blob2') && !JSON.stringify([...raw().entries()]).includes('decoyOn'), 'la base ne dit pas s\'il y a un faux code');
}
/* ---------- Base d'avant la 0.85, et coupures pendant la mise à jour ---------- */
for (const withDecoy of [false, true]) for (const first of withDecoy ? ['1379', '2468'] : ['1379']) for (const cut of [Infinity, 0, 1]) {
  const [a, s] = await setup('1379', withDecoy ? '2468' : ''); delete s.decoyOn;
  const m = raw().get('meta'); if (!withDecoy) { delete m.alt; raw().delete('blob2'); }
  a.save(s); await a.flush(); // l'ancienne version n'écrivait pas decoyOn
  left = cut; const b = await copy(); await T(b.unlockPin(first), 900); await T(b.flush(), 300); left = Infinity; line = Promise.resolve();
  const c = await fresh('1379'); ok(note(c.st) === 'vrai' && c.hasDecoy() === withDecoy && raw().get('meta').alt && raw().has('blob2'), `mise à jour (${withDecoy ? 'faux code' : 'code'}, ouvert avec ${first}, coupure ${cut}) : carnet lisible, faux code bien reconnu`);
}
/* ---------- Phrase de passe (0.92) ---------- */
{
  const P = 'girafe Été moulin 42', F = 'une autre phrase longue', [a, s] = await setup('1379', '2468'); const r = await a.setPin(s, P); ok(r.decoyLost && raw().get('meta').pin.len === 0, 'code → phrase : faux code retiré et annoncé');
  ok(!(await fresh('1379')).st && note((await fresh(P)).st) === 'vrai' && !(await fresh(P + 'x')).st && !(await fresh(P.toLowerCase())).st, 'la phrase ouvre, le code d\'avant non, une phrase voisine non');
  ok(note((await fresh(P.normalize('NFD'))).st) === 'vrai' && note((await fresh('  ' + P + ' ')).st) === 'vrai', 'accents écrits autrement, espaces autour : même phrase');
  for (const v of ['girafe  Été moulin 42', 'girafe\u00a0Été moulin 42']) ok(note((await fresh(v)).st) === 'vrai', 'espaces doublés ou insécables : même phrase');
  ok(!(await a.setDecoy('2468', mk('f'), s)) && await a.setDecoy(F, mk('faux'), s), 'faux code : une phrase aussi, pas 4 chiffres'); const d = await fresh(F); ok(d.isDecoy() && note(d.st) === 'faux' && d.forcedLen() === -1, 'fausse phrase : autre carnet, une phrase y est imposée');
  ok((await T(d.setPin(d.st, '1234'))).e && !(await T(d.setPin(d.st, 'nouvelle fausse phrase'))).e, 'autre carnet : pas de code à chiffres'); const v = await fresh(P); ok(note(v.st) === 'vrai' && v.hasDecoy(), 'le vrai carnet est intact');
  const r2 = await v.setPin(v.st, 'encore une nouvelle phrase'); ok(!r2.decoyLost && note((await fresh('nouvelle fausse phrase')).st) === 'faux', 'phrase → phrase : la fausse phrase est gardée'); await v.setPin(v.st, '135790'); ok(raw().get('meta').pin.len === 6 && note((await fresh('135790')).st) === 'vrai' && !(await fresh('nouvelle fausse phrase')).st, 'phrase → code : retour possible');
  ok(!JSON.stringify([...raw().entries()]).includes('girafe'), 'la phrase n\'est écrite nulle part');
  const [b, sb] = await setup('1379'); await b.setPin(sb, "l'été -- chaud d'août"); for (const v of ['l’été — chaud d’août', "l'été  -  chaud d'août"]) ok(note((await fresh(v)).st) === 'vrai', 'apostrophes et tirets changés par le clavier : même phrase');
}
/* ---------- Pannes d'écriture (téléphone plein) ---------- */
for (const f of ['abort', 'error']) {
  const [a, s] = await setup('1379'); const m = raw().get('meta'); delete m.alt; delete s.decoyOn; a.save(s); await a.flush(); await a.lock(); fail = f;
  const b = await copy(), r = await T(b.unlockPin('1379')); ok(note(r.v) === 'vrai', `téléphone plein (${f}) : le bon code ouvre quand même`);
  b.save(r.v); ok(!(await T(b.flush())).stuck && b.errs > 0, `téléphone plein (${f}) : l'échec est signalé, rien ne reste bloqué`);
  ok((await T(b.setPin(r.v, '2846'))).e && !(await T(b.lock())).stuck, `téléphone plein (${f}) : changement de code refusé proprement, verrou possible`);
  fail = ''; ok(note((await fresh('1379')).st) === 'vrai', `téléphone plein (${f}) : l'ancien code reste le bon`);
  const [c, sc] = await setup(); fail = f; await T(c.setPin(sc, '1379')); fail = ''; await put(c, sc, '2026-06-01', 'après'); ok(note((await fresh()).st, '2026-06-01') === 'après', `code impossible à poser (${f}) : les saisies suivantes sont gardées`);
  const [d, sd] = await setup('1379'); fail = f; await T(d.removePin(sd)); fail = ''; await put(d, sd, '2026-06-01', 'après'); const e = await fresh('1379'); ok(note(e.st, '2026-06-01') === 'après' && !e.hasDecoy(), `retrait de code raté (${f}) : rien n'est perdu`);
}
/* ---------- Deux copies ouvertes ---------- */
{
  const [a, s] = await setup(), b = await fresh(); await put(a, s, '2026-06-01', 'de A'); ok(await b.changed() === 'newer', 'l\'autre copie voit qu\'il y a du nouveau');
  s.settings.discreet = true; s.settings.tags = ['voyage']; a.save(s); await a.flush();
  b.st.profile.birthYear = 1990; delete b.st.days['2026-05-01']; await put(b, b.st, '2026-06-02', 'de B');
  const x = (await fresh()).st; ok(note(x, '2026-06-01') === 'de A' && note(x, '2026-06-02') === 'de B' && x.settings.discreet && x.settings.tags[0] === 'voyage' && x.profile.birthYear === 1990 && !x.days['2026-05-01'], 'deux copies : saisies, réglages et effacement des deux côtés gardés');
  ok(b.st.settings.discreet && note(b.st, '2026-06-01') === 'de A', 'la copie en cours affiche aussi ce qui vient de l\'autre');
  await put(a, s, '2026-06-05', 'encore'); const p = b.catchUp(b.st); b.st.days['2026-06-06'] = { note: 'pendant la lecture', u: 9 }; b.save(b.st); ok(await p, 'rattrapage'); await b.flush();
  const y = (await fresh()).st; ok(note(y, '2026-06-05') === 'encore' && note(y, '2026-06-06') === 'pendant la lecture', 'saisie pendant le rattrapage : rien n\'est perdu');
}
{ // journal des alertes : le même id revient souvent
  const [a, s] = await setup(); const L = (id, key) => ({ id, key, at: '2026-05-01' }); s.alerts.log = [L('A4', 'x'), L('A4', 'y'), L('A9', 'z')]; a.save(s); await a.flush(); const b = await fresh(); s.alerts.log.push(L('A5', 'w')); a.save(s); await a.flush(); b.st.alerts.log.push(L('A4', 'v')); b.save(b.st); await b.flush();
  ok((await fresh()).st.alerts.log.map((x) => x.id + x.key).sort().join() === 'A4v,A4x,A4y,A5w,A9z', 'journal des alertes : rien de perdu entre deux copies');
}
{ // listes, réglages par défaut, longueur du code, effacement pendant une écriture
  const [a, s] = await setup(), b = await fresh(); s.settings.visits = [{ id: 'a', date: '2026-01-01', who: 'A', q: [] }]; a.save(s); await a.flush(); b.st.settings.visits = [{ id: 'b', date: '2026-01-02', who: 'B', q: [] }]; b.save(b.st); await b.flush();
  ok((await fresh()).st.settings.visits.map((v) => v.id).sort().join() === 'a,b', 'rendez-vous ajoutés dans les deux copies : les deux gardés');
  await a.catchUp(s); s.settings.visits = s.settings.visits.filter((v) => v.id !== 'b'); a.save(s); await a.flush(); await b.catchUp(b.st); ok(b.st.settings.visits.length === 1, 'rendez-vous supprimé : supprimé des deux côtés');
  const [c, sc] = await setup(); const old = structuredClone(sc); delete old.settings.autolock; c.save(old); await c.flush(); const d = await fresh(), e = await fresh(); d.st.settings.autolock = 0; d.save(d.st); await d.flush(); await put(e, e.st, '2026-06-01', 'x'); ok((await fresh()).st.settings.autolock === 0, 'un réglage par défaut jamais touché ne bat pas un vrai choix');
  const [f, sf] = await setup('135790'); const g = await copy(); await f.setPin(sf, '1379'); await g.peek(); ok(g.getMeta().pin.len === 4 && note(await g.unlockPin('1379')) === 'vrai', 'écran verrouillé : suit la nouvelle longueur du code');
  const [h, sh] = await setup(); sh.days['2026-06-01'] = { note: 'x' }; h.save(sh); h.flush(); await h.wipe(); ok(!h.stale && !bases.has('nacre'), 'tout effacer pendant une écriture : effacement complet');
}
{ // code posé puis retiré ailleurs : la clé a changé sans que ça se voie
  const [a, s] = await setup(), b = await fresh(); await a.setPin(s, '1379'); await a.removePin(s);
  ok(await b.changed() === 'newer' && !(await b.catchUp(b.st)), 'clé changée ailleurs : cette copie sait qu\'elle est périmée');
  await put(b, b.st, '2026-06-01', 'trop tard'); ok(b.stale > 0 && note((await fresh()).st) === 'vrai', 'une copie périmée ne rend jamais le carnet illisible');
}
for (const act of ['mauvais code', 'bon ancien code', 'retirer le faux code', 'créer un faux code', 'changer le code', 'saisie']) {
  const [a, s] = await setup('1379', '2468'), b = await fresh('1379'); await a.setPin(s, '2846');
  await T(act === 'mauvais code' ? b.checkPin('0000') : act === 'bon ancien code' ? b.checkPin('1379') : act === 'retirer le faux code' ? b.removeDecoy(b.st) : act === 'créer un faux code' ? b.setDecoy('9753', mk('g'), b.st) : act === 'changer le code' ? b.setPin(b.st, '5317') : put(b, b.st, '2026-06-01', 'x'));
  const c = await fresh('2846'); ok(note(c.st) === 'vrai' && (act === 'bon ancien code' || b.stale > 0), `code changé dans une copie, « ${act} » dans l'autre : le nouveau code ouvre toujours le carnet`);
  ok(note((await fresh('2468')).st) === 'faux', `… et le faux code aussi (${act})`);
}
{
  const [a, s] = await setup('1379'), b = await fresh('1379'); await a.setDecoy('2468', mk('faux'), s); await put(b, b.st, '2026-06-02', 'b');
  ok((await fresh('1379')).hasDecoy() && b.hasDecoy(), 'faux code créé ailleurs : pas oublié par l\'autre copie');
  await b.checkPin('0000'); ok(note((await fresh('2468')).st) === 'faux', '… et toujours valable après un mauvais code');
  const [c, sc] = await setup(), d = await fresh(); await put(c, sc, '2026-06-01', 'de C'); await d.setPin(d.st, '1379'); ok(note((await fresh('1379')).st, '2026-06-01') === 'de C', 'poser un code n\'efface pas ce que l\'autre copie a écrit');
  const [e, se] = await setup('1379'), f = await copy(); await e.removePin(se); ok(await f.unlockPin('1379') === null && f.stale > 0, 'code retiré ailleurs : l\'écran verrouillé se recharge au lieu de dire « code incorrect »');
  const [g] = await setup(), h = await fresh(); await g.wipe(); const i = await copy(); await i.create(mk('neuf')); await put(h, h.st, '2026-06-01', 'fantôme'); ok(note((await fresh()).st) === 'neuf' && h.stale > 0, 'tout effacé ailleurs : l\'ancienne copie n\'écrit pas par-dessus');
}
/* ---------- Erreurs de code et horloge ---------- */
{
  const [a] = await setup('1379', '2468'); await a.lock(); for (let i = 0; i < 4; i++) await a.unlockPin('0000');
  await a.unlockPin('2468'); await a.lock(); await a.unlockPin('0000');
  ok(a.lockedFor() > 0 && await a.unlockPin('1379') === null, 'le faux code ne remet pas les essais à zéro');
  const now = Date.now; Date.now = () => now() + 3600e3; ok(a.lockedFor() > 0, 'avancer l\'heure du téléphone n\'efface pas l\'attente'); Date.now = now;
  const [b] = await setup('1379'); await b.lock(); Date.now = () => now() + 365 * 864e5; for (let i = 0; i < 5; i++) await b.unlockPin('0000'); Date.now = now;
  const c = await copy(); ok(c.lockedFor() > 0 && c.lockedFor() <= 30, 'date déréglée puis corrigée : attente normale');
  const [z] = await setup('1379'); await z.lock(); Date.now = () => now() + 365 * 864e5; for (let i = 0; i < 5; i++) await z.unlockPin('0000'); Date.now = now; z.lockedFor();
  const pn = performance.now.bind(performance); performance.now = () => pn() + 40e3; Date.now = () => now() + 40e3; ok(z.lockedFor() === 0 && note(await z.unlockPin('1379')) === 'vrai', 'date corrigée sans fermer l\'app : l\'attente se termine aussi'); performance.now = pn; Date.now = now;
  const [y] = await setup('1379'); await y.lock(); for (let i = 0; i < 5; i++) await y.unlockPin('0000');
  Date.now = () => now() + 40e3; const d = await copy(); ok(d.lockedFor() === 0 && note(await d.unlockPin('1379')) === 'vrai', '… et elle se termine vraiment'); Date.now = now;
}
/* ---------- Verrou pendant une écriture ---------- */
{
  const [a, s] = await setup('1379', '2468'); s.days['2026-07-01'] = { note: 'avant', u: 1 }; a.save(s); const p = a.lock(); s.days['2026-07-02'] = { note: 'juste après', u: 1 }; a.save(s); await p; await sleep(400);
  const d = await a.unlockPin('2468'); ok(!note(d, '2026-07-01') && !note(d, '2026-07-02') && note(d) === 'faux', 'rien du vrai carnet ne passe dans l\'autre'); await sleep(400); await a.lock();
  const v = await a.unlockPin('1379'); ok(note(v, '2026-07-01') === 'avant' && note(v, '2026-07-02') === 'juste après', 'la saisie faite au moment du verrou est gardée');
}
/* ---------- Code oublié, app ouverte : le téléphone confirme (0.139) ---------- */
{
  let phone = true; const enc = new TextEncoder(), cred = { create: async () => { if (!phone) throw Object.assign(new Error('non'), { name: 'NotAllowedError' }); return { rawId: crypto.getRandomValues(new Uint8Array(16)).buffer, getClientExtensionResults: () => ({ prf: { enabled: true } }) }; },
    get: async ({ publicKey: k }) => { if (!phone) throw Object.assign(new Error('non'), { name: 'NotAllowedError' }); const x = new Uint8Array([...new Uint8Array(k.allowCredentials[0].id), ...new Uint8Array(k.extensions.prf.eval.first), ...enc.encode('secret du téléphone')]); return { getClientExtensionResults: async () => {}, ...{ getClientExtensionResults: () => ({ prf: { results: { first: h } } }) }, ...(h = await crypto.subtle.digest('SHA-256', x), {}) }; } }; let h;
  Object.defineProperty(globalThis, 'navigator', { value: { credentials: cred }, configurable: true }); globalThis.window ??= globalThis; globalThis.PublicKeyCredential ??= function () {};
  const [a, s] = await setup('1379', '2468'); ok(!(await a.confirmBio()), 'téléphone jamais activé : non'); ok(await a.enableBio(s, '1379') === 'ok' && a.hasBio(), 'verrou du téléphone activé');
  phone = false; ok(!(await a.confirmBio()) && await a.checkPin('1379'), 'le téléphone refuse : rien ne change'); phone = true;
  // Rouverte avec le téléphone, ou rechargée : le code est oublié.
  const b = await copy(); const sb = await b.unlockBio(); ok(note(sb) === 'vrai', 'ouverte avec le téléphone'); for (let i = 0; i < 5; i++) await b.checkPin('0000'); ok(b.lockedFor() > 0, 'cinq essais : une attente'); ok(await b.confirmBio() && b.lockedFor() === 0, 'le téléphone confirme, l\'attente s\'arrête');
  const r = await b.setPin(sb, '9753'); ok(!r.bioLost, 'nouveau code : le verrou du téléphone reste'); await b.lock(); ok(!(await b.unlockPin('1379')) && note(await b.unlockPin('9753')) === 'vrai', 'l\'ancien code ne marche plus, le nouveau oui'); await b.lock(); ok(note(await b.unlockBio()) === 'vrai', 'et le téléphone ouvre encore');
  // Ouverte avec le code : la clé du téléphone n'est pas en mémoire, confirmBio la remet.
  const [c, sc] = await setup('1379', '2468'); await c.enableBio(sc, '1379'); const e = await copy(), se = await e.unlockPin('1379'); ok(await e.confirmBio() && !(await e.setPin(se, '8642')).bioLost, 'ouverte avec le code : le téléphone reste après le changement');
  // Verrouillée pendant la demande au téléphone, ou pendant la vérification du code : rien n'est écrit (perte totale trouvée à la relecture).
  for (const who of ['1379', '2468']) { const [g, sg] = await setup('1379', '2468'); await g.enableBio(sg, '1379'); await g.lock(); await g.unlockPin(who); const get = cred.get; let go; cred.get = async (x) => { await new Promise((r) => { go = r; }); return get(x); }; const p = g.confirmBio(); await sleep(60); await g.lock(); go(); ok(!(await p), `verrouillée pendant la demande (${who}) : pas confirmé`); cred.get = get;
    for (const f of [() => g.removePin(null), () => g.removePin(defaultState()), () => g.setPin(null, '9999'), () => g.setPin(defaultState(), '9999')]) ok(!!(await T(f())).e, 'app verrouillée : refus d\'écrire'); const h2 = await copy(); ok(note(await h2.unlockPin('1379')) === 'vrai', `… et le vrai carnet est intact (${who})`); await h2.lock(); ok(note(await h2.unlockPin('2468')) === 'faux', '… l\'autre aussi'); }
  { const [g, sg] = await setup('1379', '2468'); await g.enableBio(sg, '1379'); await g.lock(); await g.unlockPin('2468'); for (let i = 0; i < 5; i++) await g.checkPin('0000'); ok(g.lockedFor() > 0 && await g.confirmBio() && g.lockedFor() === 0, 'avec le faux code : la même attente remise à zéro'); }
  // Activation du téléphone : verrouillée pendant la demande, rouverte avec le faux code, puis le téléphone répond.
  { const [g, sg] = await setup('1379', '2468'); const get = cred.get; let go; cred.get = async (x) => { await new Promise((r) => { go = r; }); return get(x); }; const p = g.enableBio(sg, '1379'); while (!go) await sleep(20); await g.lock(); await g.unlockPin('2468'); go(); ok(await p === 'cancel' && !g.hasBio(), 'activation interrompue : annulée'); cred.get = get; const h3 = await copy(); ok(note(await h3.unlockPin('1379')) === 'vrai', '… le vrai carnet est intact'); await h3.lock(); ok(note(await h3.unlockPin('2468')) === 'faux', '… l\'autre aussi'); }
  // Nouveau code du second carnet, lancé pendant le verrouillage.
  { const [g] = await setup('1379', '2468'); await g.lock(); const d3 = await g.unlockPin('2468'); d3.days['2026-07-03'] = { note: 'tard', u: 1 }; g.save(d3); const l = g.lock(), p = T(g.setPin(d3, '7531')); await l; await p; const h4 = await copy(); ok(note(await h4.unlockPin('1379')) === 'vrai', 'code changé pendant le verrouillage : le vrai carnet est intact'); await h4.lock(); const f4 = (await h4.unlockPin('2468')) || (await h4.unlockPin('7531')); ok(note(f4) === 'faux', '… l\'autre s\'ouvre encore'); }
  // Avec le faux code : la même réponse, et le vrai carnet ne bouge pas.
  const [f, sf] = await setup('1379', '2468'); await f.enableBio(sf, '1379'); await f.lock(); const d2 = await f.unlockPin('2468'); ok(note(d2) === 'faux' && f.isDecoy() && await f.confirmBio(), 'avec le faux code : le téléphone confirme aussi'); await f.setPin(d2, '7531'); await f.removePin(d2); await f.lock(); ok(note(await f.unlockPin('1379')) === 'vrai', 'le vrai carnet garde son code'); await f.lock(); ok(note(await f.unlockBio()) === 'vrai', '… et son verrou du téléphone'); await f.lock(); ok(note(await f.unlockPin('7531')) === 'faux', 'l\'autre carnet a le nouveau');
}
console.log(bad ? `${bad} échec(s) sur ${n}` : `Stockage OK (${n})`);
process.exit(bad ? 1 : 0);

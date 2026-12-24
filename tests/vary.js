// Cycles déclarés variables, SOPK (0.140) : un long cycle est un cycle, pas de fenêtre ni de phase affirmées, test négatif, alerte.
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {}; const ui = await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render, listen } = await import('../js/app.ts'), { defaultState } = await import('../js/model.ts'), { setToday, addDays, diff } = await import('../js/core.ts'), { computeAlerts } = await import('../js/alerts.ts'), { reportHtml } = await import('../js/info.ts'), { symList } = await import('../js/entry.ts'), { loadContent } = await import('../js/content.ts'), { loadLang, setLang } = await import('../js/i18n.ts');
listen(); process.on('unhandledRejection', () => {});
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
const strip = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').replace(/&#39;/g, "'").replace(/[\s\u00a0\u202f]+/g, ' '), page = () => strip(ui.html());
const at = (starts, T, prof = {}, set = {}, days = {}) => { const s = defaultState('fr'); s.onboarded = true; s.settings.fertileAck = true; Object.assign(s.profile, { birthYear: 2000, ...prof }); Object.assign(s.settings, set); for (const d of starts) if (d <= T) for (let i = 0; i < 5; i++) { const x = addDays(d, i); if (x <= T) s.days[x] = { flow: 'medium', u: 1 }; } Object.assign(s.days, days); S.state = s; S.locked = false; S.sheets = []; S.tab = 'today'; setToday(T); render(); };
const say = (q) => { S.sheets = [{ type: 'say', q, started: true }]; render(); const h = ui.html(), i = h.lastIndexOf('id="say-out"'); S.sheets = []; return strip(h.slice(i)); };
const chain = (d0, lens) => { const out = [d0]; for (const l of lens) out.push(addDays(out[out.length - 1], l)); return out; };
await loadLang('fr'); setLang('fr'); await loadContent('fr'); at(['2026-01-01'], '2026-01-10'); say('bonjour'); await new Promise((r) => setTimeout(r, 1500));
const PC = { health: ['pcos'] }, V = { variable: true }, M = chain('2026-02-27', [41, 75, 42]); // 27 févr., 9 avr., 23 juin, 4 août
// S1 : le cycle de 75 jours compte.
for (const [name, prof, set] of [['très variable + SOPK', V, PC], ['très variable', V, {}], ['cycles irréguliers connus', { irregular: true }, {}], ['SOPK coché', {}, PC]]) {
  at(M, '2026-09-20', prof, set); const c = S.a.cycles.map((x) => x.length + (x.flagged ? '*' : '')).join(); ok(c === '41,75,42', `${name} : rien n'est jeté → ${c}`); ok(S.a.wide && !S.a.fertile && !/lutéale|Fenêtre fertile estimée/.test(page()), `${name} : ni fenêtre ni phase affirmées`);
  at(M, '2026-10-10', prof, set); ok(!S.a.late, `${name} : au 67e jour, pas de retard (son cycle le plus long fait 75 jours) → ${S.a.next?.from} ${S.a.next?.to}`); ok(/41 \/ 75/.test(strip(reportHtml())) && !/75 \*\*/.test(strip(reportHtml())), `${name} : le rapport dit 41 à 75`);
}
at(M, '2026-09-20'); ok(S.a.cycles.some((x) => x.flagged), 'sans rien déclarer : la question « saisie oubliée ? » reste');
// Déclarée variable, mais en fait régulière : un oubli se voit toujours.
at(chain('2026-01-01', [28, 29, 28, 30, 29, 57]), '2026-07-25', V); ok(S.a.cycles[5].flagged && !S.a.wide, 'cinq cycles de 28 à 30 jours puis 57 : saisie oubliée ?'); at(chain('2026-01-01', [28, 29, 28, 30, 29, 57, 86]), '2026-10-20', V); ok(S.a.cycles[5].flagged && S.a.cycles[6].flagged, '… et deux fois de suite'); at(chain('2026-01-01', [28, 150]), '2026-07-10', V); ok(S.a.cycles[1].flagged, 'plus de 120 jours : toujours une longue pause');
// Relecture.
at(chain('2026-01-01', [28, 29, 28, 57]), '2026-06-15', V); ok(S.a.cycles[3].flagged, 'trois cycles de 28 à 29 jours puis 57 : saisie oubliée ?'); at(chain('2026-01-01', [35, 48, 41, 75]), '2026-08-10', V); ok(!S.a.cycles[3].flagged, '35, 48, 41, 75 : de vrais cycles');
at(chain('2026-01-01', [28, 28]), '2026-03-10', { cycleLen: 28 }, PC); ok(!S.a.wide && !!S.a.fertile, 'SOPK et durée habituelle dite : la fenêtre reste');
at(chain('2026-02-27', [41]), '2026-05-25', { ...V, mode: 'conception' }, PC, { '2026-05-25': { ptest: 'neg', u: 1 }, '2026-05-19': { sex: 'unprotected', u: 1 } }); ok(!/Il est fiable si/.test(page()), 'projet bébé : pas cette phrase');
at(chain('2026-02-27', [41]), '2026-05-10', V, PC, { '2026-05-06': { lh: 'pos', u: 1 } }); if (S.a.signal) ok(/Ovulation probable vers le/.test(say('est-ce que j\'ovule ?')), 'test d\'ovulation positif noté : il est dit → ' + say('est-ce que j\'ovule ?').slice(0, 160));
{ const { cycles } = await import('../js/cycles.ts'); at(M, '2026-09-20', { ...V, mode: 'hormone' }, PC); ok(S.a.cycles.some((x) => x.flagged), 'testostérone : inchangé'); }
// S2 : moins de trois cycles notés.
at(chain('2026-02-27', [41]), '2026-06-14', V, PC); ok(S.a.wide && !S.a.fertile, 'un seul cycle noté : pas de fenêtre'); { const h = say('est-ce que j\'ovule ?'); ok(/Tes cycles varient trop/.test(h) && /tests d'ovulation/.test(h) && !/déjà passée/.test(h), '« est-ce que j\'ovule ? » → ' + h.slice(0, 240)); }
at(chain('2026-01-01', [28, 29, 30]), '2026-04-05', V); ok(!S.a.wide && !!S.a.fertile, 'trois cycles réguliers : la fenêtre revient'); at(chain('2026-01-01', [28]), '2026-02-05'); ok(!!S.a.fertile, 'rien de déclaré : fenêtre provisoire, comme avant');
at(chain('2026-02-27', [41]), '2026-04-25', { ...V, mode: 'conception' }, PC); ok(!!S.a.fertile, 'projet bébé : la fenêtre reste');
// S5 : test négatif.
at(chain('2026-02-27', [41]), '2026-05-25', V, PC, { '2026-05-25': { ptest: 'neg', u: 1 } }); { const h = page(); ok(/Il est fiable si ton dernier rapport non protégé date d'au moins 3 semaines/.test(h) && !/Fait trop tôt/.test(h), '46e jour : jugé sur le rapport, pas sur la date'); }
at(chain('2026-02-27', [41]), '2026-04-20', V, PC, { '2026-04-20': { ptest: 'neg', u: 1 } }); ok(/Fait trop tôt/.test(page()), '11e jour : trop tôt'); at(chain('2026-02-27', [41]), '2026-05-25', V, PC, { '2026-05-25': { ptest: 'neg', u: 1 }, '2026-05-15': { sex: 'unprotected', u: 1 } }); ok(/Fait trop tôt/.test(page()), 'rapport noté il y a 10 jours : trop tôt'); at(chain('2026-02-27', [41]), '2026-05-25', V, PC, { '2026-05-25': { ptest: 'neg', u: 1 }, '2026-04-28': { sex: 'unprotected', u: 1 } }); ok(/il est fiable/.test(page()) && !/Fait trop tôt/.test(page()), 'rapport noté il y a 27 jours : fiable'); at(chain('2026-01-01', [28, 28, 28]), '2026-04-15', {}, {}, { '2026-04-15': { ptest: 'neg', u: 1 } }); ok(/Fait trop tôt/.test(page()), 'cycles réguliers : inchangé');
// S6 : SOPK coché une seule fois.
const W = chain('2026-01-01', [35, 48, 38, 60, 41]); at(W, '2026-08-20', {}, PC); ok(!computeAlerts(S.state, S.a).some((x) => x.id === 'A3' || x.id === 'A2') && symList().includes('hair'), 'SOPK coché : pas d\'alerte d\'irrégularité, et la pilosité dans la saisie'); at(W, '2026-08-20', V); ok(computeAlerts(S.state, S.a).some((x) => x.id === 'A3'), 'très variable sans diagnostic : l\'alerte qui invite à consulter reste'); ok(!symList().includes('hair'), '… sans la pilosité');
log(bad ? `${bad} problème(s) sur ${n}` : `Cycles variables OK (${n} contrôles)`);
process.exit(bad ? 1 : 0);

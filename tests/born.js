// Les mois après une naissance (0.125) : oubli et rapport à risque, pilule du jour, historique, rapport, « Dis-le ».
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {}; const ui = await import('./ui.js'); console.log = log; process.exit = exit;
const { S, render, listen } = await import('../js/app.ts'), { defaultState } = await import('../js/model.ts'), { setToday, addDays } = await import('../js/core.ts'), { loadContent } = await import('../js/content.ts'), { reportHtml } = await import('../js/info.ts');
listen(); process.on('unhandledRejection', () => {});
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
const strip = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').replace(/&#39;/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ');
const B = '2026-08-20', at = (w) => addDays(B, w * 7), run = (from, len, flow, o = {}) => { for (let i = 0; i < len; i++) o[addDays(from, i)] = { flow, u: 1 }; return o; };
const P = { mode: 'postpartum', birth: B, breastfeeding: true, birthYear: 1997, contra: 'none' }, CONT = { ...P, contra: 'pill', regimen: 'cont' };
const start = (T, prof, days = {}) => { const s = defaultState('fr'); s.onboarded = true; Object.assign(s.profile, prof); s.days = days; S.state = s; S.locked = false; S.sheets = []; S.tab = 'today'; setToday(T); render(); };
const lo = () => ({ ...run(B, 14, 'heavy'), ...run(addDays(B, 14), 12, 'medium'), ...run(addDays(B, 26), 9, 'light') });
const urg = (ans) => { S.sheets = [{ type: 'urgent', what: ans.what, ans }]; render(); const h = strip(ui.html()); S.sheets = []; return h.slice(h.lastIndexOf('Oubli ou rapport à risque ?')); };
// ---------- Oubli ou rapport à risque ----------
start(at(7), P, lo()); { let h = urg({ what: 'sex', since: '1' }); ok(/Tu allaites : après l'ulipristal/.test(h), 'allaitement : dit avec les deux pilules'); ok(!/prochaines règles|plus de 7 jours de retard/.test(h) && /sans attendre des règles/.test(h), 'aucune règle attendue'); h = urg({ what: 'sex', since: '5' }); ok(/Tu allaites : après l'ulipristal/.test(h), 'allaitement : dit avec l\'ulipristal seul'); }
start(at(10), CONT, lo()); { const h = urg({ what: 'pill' }); ok(h.indexOf('désogestrel') < h.indexOf('Combinée') && !/la plus courante/.test(h) && /sans œstrogène est une progestative/.test(h), 'pilule sans pause : les progestatives d\'abord'); ok(/À faire aujourd'hui|Contraception d'urgence|contraception d'urgence/.test(urg({ what: 'pill', type: 'levo', late: '12', sex: 'yes' })), 'lévonorgestrel, 5 heures : pas « pas d\'inquiétude »'); }
start('2026-06-10', { contra: 'none' }, run('2026-06-01', 5, 'medium')); { const h = urg({ what: 'sex', since: '1' }); ok(!/Tu allaites/.test(h) && /prochaines règles/.test(h) && /plus de 7 jours de retard/.test(h), 'les autres : inchangé'); ok(/Combinée \(la plus courante\)/.test(urg({ what: 'pill' })), 'les autres : ordre inchangé'); }
start('2026-06-10', { mode: 'pregnancy', breastfeeding: true, contra: 'none' }); ok(!/Tu allaites/.test(urg({ what: 'sex', since: '1' })), 'enceinte : pas la phrase');
// ---------- Pilule du jour ----------
const card = () => /Pilule du jour/.test(strip(ui.html()));
start(at(10), CONT, lo()); ok(card(), 'sans date de plaquette : la carte est là'); start(at(10), { ...CONT, packStart: at(8) }, lo()); ok(card(), 'avec date : aussi');
start(at(11), { ...CONT, packStart: at(8) }, { ...lo(), ...run(at(11), 2, 'light') }); ok(card(), 'premier petit saignement : elle reste'); start(at(17), CONT, { ...lo(), ...run(at(16), 5, 'medium') }); ok(card(), 'règles revenues : elle reste');
start(at(10), { ...CONT, packStart: at(12) }, lo()); ok(!card() || at(12) <= at(10), 'plaquette à venir : pas encore'); start(at(10), P, lo()); ok(!card(), 'pas de pilule : pas de carte'); start('2026-12-24', { contra: 'pill', regimen: 'cont', packStart: '2026-10-01' }, run('2026-11-01', 3, 'light')); ok(!card(), 'pilule en continu, sans naissance : inchangé');
// ---------- Historique ----------
const hist = () => { S.tab = 'history'; render(); return strip(ui.html()); };
start(at(17), CONT, { ...lo(), ...run(at(11), 2, 'light'), ...run(at(16), 5, 'medium') }); { const h = hist(); ok(!/Les cycles sont en pause/.test(h) && /Mes saignements/.test(h), 'règles revenues : l\'historique se remplit'); }
start(at(4), { ...P }, {}); ok(/Les cycles sont en pause/.test(hist()), 'rien noté : en pause');
// ---------- Rapport ----------
start(at(8), P, lo()); { const r = strip(reportHtml()); ok(/Après l'accouchement\|+Saignements notés du 20 août 2026 au 23 sept\. 2026\. 35 jours/.test(r), 'pertes dites à part → ' + r.slice(r.indexOf('Après l'), r.indexOf('Après l') + 200)); ok(!/en dehors des règles/.test(r), 'pas « en dehors des règles »'); }
start(at(17), CONT, { ...lo(), ...run(at(11), 2, 'light'), ...run(at(16), 5, 'medium') }); { const r = strip(reportHtml()); ok(/7 jours de saignement ces 3 derniers mois/.test(r) && /Après l'accouchement/.test(r), 'compte sans les pertes → ' + (/\d+ jours? de saignement ces 3[^.]*/.exec(r) || [''])[0]); ok(!/20 août/.test(r.slice(r.indexOf('Saignements, 12 derniers mois'))), 'la liste ne reprend pas les pertes'); }
{ const back = { ...run(B, 14, 'medium'), ...run(addDays(B, 30), 4, 'xheavy') }; start(at(8), P, back); ok(/19 sept\. 2026 – 22 sept\. 2026 : Très abondant/.test(strip(reportHtml())), 'reprise très abondante après 2 semaines d\'arrêt : écrite → ' + strip(reportHtml()).slice(strip(reportHtml()).indexOf('Après l'), strip(reportHtml()).indexOf('Après l') + 260)); start(at(8), { ...P, contra: 'hiud' }, back); ok(/19 sept\. 2026 – 22 sept\. 2026 : Très abondant/.test(strip(reportHtml())), 'avec un stérilet aussi'); }
start(at(9), P, run(B, 56, 'medium')); ok(/Saignements notés du 20 août 2026 au 14 oct\. 2026\. 56 jours/.test(strip(reportHtml())), 'pertes de 8 semaines : la durée entière est dite');
start('2026-06-10', { contra: 'none' }, { ...run('2026-05-01', 5, 'medium'), ...run('2026-05-29', 5, 'medium'), '2026-05-15': { flow: 'light', end: true, u: 1 } }); ok(!/Après l'accouchement/.test(strip(reportHtml())), 'sans naissance : rien de plus');
// ---------- « Dis-le » ----------
await loadContent('fr'); const say = (q) => { S.sheets = [{ type: 'say', q, started: true }]; render(); const h = strip(document.getElementById('app').innerHTML); S.sheets = []; return h.slice(h.lastIndexOf('Dis-le à Nacre')); };
start(at(11), P, lo()); say('test'); await new Promise((r) => setTimeout(r, 150));
{ const h = say('c\'est quand la visite de contrôle ?'); ok(!/relation qui fait mal/.test(h), 'visite de contrôle : pas « relation qui fait mal » → ' + h.slice(0, 420)); } ok(/Une relation qui fait mal|3919/.test(say('mon mec contrôle mon téléphone')), 'une relation où l\'on contrôle : toujours entendue');
start(addDays(B, 45), P, lo()); ok(/Combien de temps saigne-t-on après un accouchement/.test(say('je saigne encore, c\'est mes règles ?')), 'à 45 jours : la réponse reste');
start(at(3), P, lo()); ok(/Combien de temps saigne-t-on après un accouchement/.test(say('je saigne encore, c\'est normal ?')), 'à 3 semaines : inchangé');
log(bad ? `${bad} problème(s) sur ${n}` : `Après une naissance OK (${n} contrôles)`);
process.exit(bad ? 1 : 0);

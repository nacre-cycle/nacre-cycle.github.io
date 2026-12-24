// Tableaux mal fichus (0.116) : mots courants du flux, dates à deux chiffres, colonnes début et fin, valeurs non comprises montrées.
const log = console.log, exit = process.exit; console.log = () => {}; process.exit = () => {}; await import('./ui.js'); console.log = log; process.exit = exit;
const { parseImport, toFlow } = await import('../js/importers.ts'); let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.error('ÉCHEC :', m); } };
for (const [v, want] of [['mucha', 'heavy'], ['poca', 'light'], ['muy poca', 'light'], ['floja', 'light'], ['viel', 'heavy'], ['sehr wenig', 'light'], ['beaucoup', 'heavy'], ['très peu', 'light'], ['molto poco', 'light'], ['muito pouco', 'light'], ['très abondant', 'xheavy'], ['sehr stark', 'xheavy'], ['very light', 'light'], ['muy abundante', 'xheavy'], ['peu', 'light'], ['none', null], ['pas de règles', null]]) ok(toFlow(v) === want, `« ${v} » → ${toFlow(v)} (attendu ${want})`);
const r = parseImport('Fecha;Regla;Síntomas\n08/12/2025;mucha;cólicos\n09/12/2025;mucha;\n10/12/2025;normal;\n11/12/2025;poca;\n13/12/2025;rarilla;', 'x.csv');
ok(r.periodDays === 4 && r.unread?.[0] === 'rarilla', 'tableau espagnol : 4 jours de règles, la valeur inconnue est montrée');
ok(parseImport('Fecha;Regla\n8/12/25;mucha\n20/12/25;poca', 'x.csv').days['2025-12-08']?.flow === 'heavy', 'dates à deux chiffres');
ok(parseImport('Inicio regla;Fin regla\n08/12/2025;12/12/2025\n10/11/2025;14/11/2025', 'x.csv').periodDays === 10, 'colonnes début et fin');
const none = (t, m) => { let k = 0; try { k = parseImport(t, 'x.csv').periodDays; } catch { k = 0; } ok(k === 0, `${m} : ${k} jours de règles inventés`); };
none('Subject,Start Date,Start Time,End Date\nRéunion,12/08/2025,09:00,12/18/2025', 'agenda'); none('Médicament;Début;Fin\nFer;01/11/2025;23/11/2025', 'traitement'); none('Début;Fin\n08/12/2025;12/12/2025', 'début et fin sans mot de règles');
ok(parseImport('Début du cycle;Fin du cycle\n01/10/2025;28/10/2025\n29/10/2025;25/11/2025', 'x.csv').periodDays === 2, 'colonnes de cycle : le premier jour seulement');
none('Date;Regla\n26-12-08;mucha\n26-12-09;mucha', 'année devant, à deux chiffres');
for (const h of ['Start,End,Billing period', 'Start,End,Class period', 'Start,End,Sleep period (h)', 'Start,End,Cycles', 'Billing period start,Billing period end,Amount']) none(h + '\n2025-11-01,2025-11-05,4', h);
ok(parseImport('Period start,Period end\n2025-11-01,2025-11-05', 'x.csv').periodDays === 5, 'Period start / end : cinq jours');
const days = (t) => { try { return parseImport(t, 'x.csv').periodDays; } catch { return 0; } };
none('Date;Règles\n26/12/08;oui\n26/12/09;oui\n26/12/10;oui', 'année devant, avec des barres');
ok(days('Date;Règles\n24/03/17;oui\n25/03/17;oui\n26/03/17;oui\n27/03/17;oui\n28/03/17;oui') === 5, 'mars 2017 : cinq jours lus');
ok(days('Inizio ciclo;Fine ciclo\n01/11/2025;05/11/2025\n29/11/2025;03/12/2025') === 10, 'it Inizio ciclo / Fine ciclo : cinq jours chacun');
for (const h of ['Date de début des règles;Date de fin des règles', 'Bleeding start;Bleeding end', 'Menstruação início;Menstruação fim']) ok(days(h + '\n2025-11-01;2025-11-05') === 5, `${h} : cinq jours`);
none('Date;Règles\n24/11/08;oui\n24/11/09;oui\n24/11/10;oui', 'année devant, 2024');
none('Period start,Period end,Amount\n2025-11-01,2025-11-10,40', 'facture anglaise'); none('Factura;Inicio periodo;Fin periodo;Importe\nA1;2025-11-01;2025-11-10;40', 'facture espagnole');
ok(days('Period start,Period end,Flow amount\n2025-11-01,2025-11-05,heavy') > 0, 'Flow amount : un carnet, pas une facture');
{ const r = parseImport('Period start,Period end\n10/03/2025,10/07/2025\n11/01/2025,11/05/2025', 'x.csv'); ok(!!r.alt || Object.keys(r.days).includes('2025-10-03'), 'Period start américain : l\'ordre est lu ou demandé'); }
log(bad ? `${bad} problème(s) sur ${n}` : `Imports de tableaux OK (${n} contrôles)`); process.exit(bad ? 1 : 0);

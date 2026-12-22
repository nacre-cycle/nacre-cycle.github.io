// Tests de « Dis-le à Nacre » (js/say.ts), dans les 6 langues. Lancés par tests/run.js.
import { understand } from '../js/say.ts';
const T = '2026-12-22'; // mardi
const own = { tags: ['Voyage'], sym: ['Jambes sans repos'] };
export function testSay(eq, ok) {
  const u = (lang, q) => { const r = understand(q, lang, T, own); return r; };
  const days = (lang, q) => u(lang, q).days.map((d) => [d.date.slice(5), d.patch]);
  const note = (lang, q, want) => eq(days(lang, q), want, `dis-le (${lang}) : ${q}`);
  const ask = (lang, q, want) => { const r = u(lang, q); eq([r.ask, r.days.length], [want, 0], `question (${lang}) : ${q}`); };
  const five = (patch) => ['12-03', '12-04', '12-05', '12-06', '12-07'].map((d) => [d, patch]);

  note('fr', 'Grosses crampes et mal de tête hier', [['12-21', { sym: ['cramps', 'headache'], symHi: ['cramps'] }]]);
  note('fr', 'crampes hier, mal de tête aujourd\'hui', [['12-21', { sym: ['cramps'] }], ['12-22', { sym: ['headache'] }]]);
  note('fr', 'règles du 3 au 7 décembre', five({ flow: 'medium' }));
  note('fr', 'règles depuis dimanche, très abondantes', [['12-20', { flow: 'xheavy' }], ['12-21', { flow: 'xheavy' }], ['12-22', { flow: 'xheavy' }]]);
  note('fr', 'pas de crampes mais très fatiguée', [['12-22', { sym: ['fatigue'], symHi: ['fatigue'] }]]);
  note('fr', 'restée au lit avec la grippe', [['12-22', { sym: ['cold'] }]]); // le lit vient de la grippe, pas d'une douleur de règles
  note('fr', 'courbatures et jambes lourdes hier', [['12-21', { sym: ['muscles', 'legs'] }]]);
  note('fr', 'je me sens seule et débordée', [['12-22', { mood: ['lonely', 'overwhelmed'] }]]);
  note('en', 'brain fog and heartburn yesterday', [['12-21', { sym: ['brainfog', 'heartburn'] }]]);
  note('es', 'escalofríos y pesadillas', [['12-22', { sym: ['chills', 'dreams'] }]]);
  note('pt', 'azia e pernas pesadas', [['12-22', { sym: ['heartburn', 'legs'] }]]);
  note('de', 'Muskelkater und Schüttelfrost', [['12-22', { sym: ['muscles', 'chills'] }]]);
  note('it', 'mal di collo e brividi', [['12-22', { sym: ['neck', 'chills'] }]]);
  note('fr', 'pas mal de crampes', [['12-22', { sym: ['cramps'], symHi: ['cramps'] }]]);
  note('fr', '36,72 ce matin, bien dormi', [['12-22', { temp: 36.72, sleep: 3 }]]);
  note('fr', 'dormi 7h, stressée, 62,5 kg', [['12-22', { sleepH: 7, stress: 3, weight: 62.5 }]]);
  note('fr', 'un peu mal au ventre, pris un doliprane', [['12-22', { pain: 1, painAreas: ['belly'], meds: ['painkiller'] }]]);
  note('fr', 'je n\'ai pas mal', [['12-22', { pain: 0 }]]);
  note('fr', 'migrane lundi', [['12-21', { sym: ['migraine'] }]]); // faute de frappe
  note('fr', 'Jambes sans repos et voyage le 12', [['12-12', { sym: ['Jambes sans repos'], tags: ['Voyage'] }]]);
  note('fr', 'test d\'ovulation positif', [['12-22', { lh: 'pos' }]]);
  note('fr', 'rapport non protégé samedi', [['12-19', { sex: 'unprotected' }]]);
  note('fr', 'mal en urinant, pas pu travailler', [['12-22', { pain: 2, painWhen: ['urine'], painImpact: 2 }]]);
  note('en', 'pain during sex yesterday', [['12-21', { pain: 2, painWhen: ['sex'] }]]);
  note('fr', 'crampes demain', []); // rien dans le futur
  note('fr', 'réunion avec Paul', []);
  ask('fr', 'Quand arrivent mes prochaines règles ?', { k: 'next' });
  ask('fr', 'dernières règles', { k: 'last' });
  ask('fr', 'Est-ce que j\'aurai mes règles à Noël ?', { k: 'on', date: '2026-12-25' });
  ask('fr', 'aurai-je mes règles le 14 juillet', { k: 'on', date: '2027-07-14' });
  ask('fr', 'suis-je en retard ?', { k: 'late' });
  ask('fr', 'quel jour du cycle ?', { k: 'day' });
  ask('fr', 'Combien de fois ai-je eu mal à la tête ?', { k: 'item', field: 'sym', v: 'headache' });
  eq(u('fr', 'crampes demain').future, true, 'dis-le : une date future est signalée');

  note('en', 'bad cramps and headache yesterday', [['12-21', { sym: ['cramps', 'headache'], symHi: ['cramps'] }]]);
  note('en', 'period from December 3 to December 7', five({ flow: 'medium' }));
  note('en', 'no cramps but very tired', [['12-22', { sym: ['fatigue'], symHi: ['fatigue'] }]]);
  ask('en', 'when was my last headache?', { k: 'item', field: 'sym', v: 'headache' });
  note('es', 'cólicos fuertes ayer y dolor de cabeza', [['12-21', { sym: ['cramps', 'headache'], symHi: ['cramps'] }]]);
  note('es', 'regla del 3 al 7 de diciembre', five({ flow: 'medium' }));
  ask('es', '¿cuándo es mi próxima regla?', { k: 'next' });
  note('pt', 'cólica forte ontem e dor de cabeça', [['12-21', { sym: ['cramps', 'headache'], symHi: ['cramps'] }]]);
  note('pt', 'menstruação de 3 a 7 de dezembro', five({ flow: 'medium' }));
  note('pt', 'sem dor hoje, dormi bem', [['12-22', { pain: 0, sleep: 3 }]]);
  note('de', 'starke Krämpfe und Kopfschmerzen gestern', [['12-21', { sym: ['cramps', 'headache'], symHi: ['cramps'] }]]);
  note('de', 'Periode vom 3. bis 7. Dezember', five({ flow: 'medium' }));
  note('de', 'Regel vom 3.12. bis 7.12.', five({ flow: 'medium' }));
  ask('de', 'Wann kommt meine nächste Periode?', { k: 'next' });
  note('it', 'crampi forti ieri e mal di testa', [['12-21', { sym: ['cramps', 'headache'], symHi: ['cramps'] }]]);
  note('it', 'mestruazioni dal 3 al 7 dicembre', five({ flow: 'medium' }));

  // Faux positifs trouvés par la relecture du 2026-12-22 : rien (ou presque) ne doit être proposé.
  const none = (lang, ...qs) => { for (const q of qs) note(lang, q, []); };
  none('fr', 'règles finies', 'mes règles sont terminées depuis 3 jours', 'fin des règles', 'retard de règles 3 jours', 'j\'attends mes règles', 'règles dans 3 jours', 'règles prévues vendredi', 'ma sœur a ses règles', 'mon mari a la nausée', 'saignement de nez', '3 verres de vin', 'le flux de travail', 'bouton de ma veste', 'marché de Noël hier', 'ça marche bien', 'il faut régler la facture', 'mal de tête la semaine dernière', 'j\'ai failli oublier ma pilule');
  none('en', 'my period is over', 'period is late', 'waiting for my period', 'period in 3 days', 'my daughter has her period', 'my period hasn\'t started', 'ran out of milk', 'running late', 'cup of tea', 'note pad', 'almost forgot my pill', '2 glasses of wine', 'sensitive skin', 'my period should come on saturday', 'breeding dogs');
  none('es', 'se me fue la regla', 'regla atrasada', 'análisis de sangre ayer', 'por regla general', 'una copa de vino', 'mi hermana tiene la regla', 'espero la regla el viernes', 'estoy casada', 'casi olvido la pastilla');
  none('pt', 'menstruação atrasada', 'regras do jogo', 'fluxo de caixa', '2 copos de cerveja', 'sou casada', 'quase esqueci a pílula', 'minha irmã está menstruada');
  none('de', 'Periode vorbei', 'Periode verspätet', 'in der Regel stehe ich um 7 auf', 'Handy kaputt', 'Tasse Kaffee', 'die Waschmaschine ist gelaufen', 'mein Sohn hat Durchfall', 'Periode in 3 Tagen', 'stressfrei');
  none('it', 'mestruazioni finite', 'mestruazioni in ritardo', 'un momento', 'corso di inglese', 'tampone covid', 'mestruazioni tra 3 giorni', 'mia sorella ha le mestruazioni', 'voglio dormire');
  // Une note sur 10 n'est pas une date ; une semaine compte ; une fièvre n'est pas une température au réveil.
  eq(days('fr', 'douleur 7/10').map((x) => x[0]), ['12-22'], 'dis-le : « 7/10 » n\'est pas le 7 octobre');
  eq(days('en', '7/10 pain').map((x) => x[0]), ['12-22'], 'dis-le (en) : 7/10');
  note('fr', '36.7 ce matin', [['12-22', { temp: 36.7 }]]);
  note('en', 'temp 36.6', [['12-22', { temp: 36.6 }]]);
  eq(days('fr', 'fièvre 38,2 et mal de tête').map((x) => x[1]), [{ sym: ['fever', 'headache'] }], 'dis-le : la fièvre n\'est pas une température basale');
  note('fr', 'mes règles ont commencé il y a une semaine', [['12-15', { flow: 'medium' }]]);
  note('en', 'period 2 weeks ago', [['12-08', { flow: 'medium' }]]);
  note('de', 'Periode vor einer Woche', [['12-15', { flow: 'medium' }]]);
  note('it', 'mestruazioni una settimana fa', [['12-15', { flow: 'medium' }]]);
  note('fr', 'crampes hier et aujourd\'hui', [['12-21', { sym: ['cramps'] }], ['12-22', { sym: ['cramps'] }]]);
  note('en', 'cramps yesterday and today', [['12-21', { sym: ['cramps'] }], ['12-22', { sym: ['cramps'] }]]);
  note('fr', 'j\'ai plus mal au ventre', []); // ambigu : davantage, ou plus du tout ?
  note('fr', 'je n\'ai plus mal', [['12-22', { pain: 0 }]]);
  note('de', 'meine Tage waren stressig', [['12-22', { stress: 3 }]]);
  eq(days('fr', 'couru 5.2 km').map((x) => x[0]), ['12-22'], 'dis-le : 5.2 km n\'est pas le 5 février');
  note('fr', 'j\'ai dormi jusqu\'à 10h, bien dormi', [['12-22', { sleep: 3 }]]);
  note('en', 'ovulation test wasn\'t positive', []);
  note('pt', 'estou com cólica hoje', [['12-22', { sym: ['cramps'] }]]);
  note('pt', 'estou menstruada', [['12-22', { flow: 'medium' }]]);
  note('es', 'estoy en casa con cólicos', [['12-22', { sym: ['cramps'] }]]);
  note('it', 'sono in vacanza, crampi', [['12-22', { sym: ['cramps'] }]]);
  eq(days('en', 'less tired today').map((x) => x[1].symHi), [undefined], 'dis-le (en) : moins fatigué n\'est pas « très »');
  note('fr', 'le 05/12 règles', [['12-05', { flow: 'medium' }]]);

  // Troisième relecture (0.81.2).
  note('fr', 'règles arrivées ce matin', [['12-22', { flow: 'medium' }]]);
  note('fr', 'mes règles sont arrivées hier', [['12-21', { flow: 'medium' }]]);
  note('it', 'mestruazioni arrivate oggi', [['12-22', { flow: 'medium' }]]);
  none('fr', 'je porte 30 kg', 'il fait 36,5 degrés dehors', 'température 38.2', 'je vais prendre un doliprane', 'règles de grammaire', 'peur d\'avoir une migraine', 'mon fils a de la fièvre et mal à la tête', 'serviette de plage', 'pas très fatiguée');
  none('en', 'lifted 30 kg', '36.5 degrees outside', 'I will take an ibuprofen', 'period drama on tv', 'the headache went away', 'stress test at the hospital', 'sad movie', 'anxious dog');
  note('fr', 'saignements après rapport', [['12-22', { flow: 'spotting' }]]);
  eq(days('fr', 'moins de crampes qu\'hier').map((x) => x[0]), ['12-22'], 'dis-le : comparer à hier ne date pas d\'hier');
  note('fr', 'pas trop mal au ventre', [['12-22', { pain: 1, painAreas: ['belly'] }]]);
  note('fr', 'ma fille est malade et moi j\'ai mal à la tête', [['12-22', { sym: ['headache'] }]]);

  // Solidité : n'importe quel texte, dans n'importe quelle langue, sans plantage ni valeur hors limites.
  let seed = 5; const rnd = (n) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  const bank = 'le 31/2 99/99 du au 3 7 30 février crampes § §0§ 36,9 999 kg ?? ... pas très et ((( [a-z]* \\ 😀 hier il y a 45 jours depuis règles 0 jours 12h dormi'.split(' ');
  let bad = 0;
  for (let i = 0; i < 3000; i++) {
    const q = Array.from({ length: 1 + rnd(9) }, () => bank[rnd(bank.length)]).join(' ');
    try { for (const d of u(['fr', 'en', 'es', 'pt', 'de', 'it'][i % 6], q).days) if (d.date > T || !/^\d{4}-\d\d-\d\d$/.test(d.date) || (d.patch.temp && (d.patch.temp < 35 || d.patch.temp > 38.5))) bad++; } catch (e) { bad++; console.error(q, e.message); }
  }
  eq(bad, 0, 'dis-le : 3 000 phrases absurdes sans plantage ni date impossible');
  const t0 = performance.now(); u('fr', 'crampes hier et '.repeat(60)); ok(performance.now() - t0 < 200, 'dis-le : une très longue phrase reste rapide');
}
/** Les exemples affichés dans l'app doivent être compris dans chaque langue. */
export function testExamples(eq, ok, langs) {
  for (const [l, xs] of Object.entries(langs)) {
    const r = xs.map((x) => understand(x, l, T));
    ok(r[0].days[0]?.patch.sym?.includes('cramps') && r[0].days[0].patch.sym.includes('headache') && r[0].days[0].patch.symHi?.[0] === 'cramps' && r[0].days[0].date === '2026-12-21', `exemple 1 compris (${l}) : ${xs[0]} → ${JSON.stringify(r[0].days)}`);
    ok(r[1].days.length === 2 && r[1].days[0].patch.flow === 'heavy', `exemple 2 compris (${l}) : ${xs[1]} → ${JSON.stringify(r[1].days)}`);
    eq([r[2].ask?.k, r[3].ask, r[4].ask], ['next', { k: 'on', date: '2026-12-25' }, { k: 'item', field: 'sym', v: 'headache' }], `exemples 3 à 5 compris (${l})`);
  }
}

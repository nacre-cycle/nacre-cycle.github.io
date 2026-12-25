// « Oubli ou rapport à risque ? » (0.79, gratuit) : quelques questions, une réponse claire tout de suite.
// Repères : HAS et ameli (oubli de pilule : 12 h, ou 3 h pour les progestatives au lévonorgestrel), OMS et NHS (contraception d'urgence :
// 72 h, 120 h, stérilet au cuivre 5 jours). En cas de doute entre deux sources, on garde la consigne la plus prudente.
// Rien de ce qui est répondu ici n'est enregistré.
import { S, on, sheetView, render, commit, closeSheet, toast } from './app.ts';
import { addDays, diff, today } from './core.ts';
import { icon } from './icons.ts';
import { t, fmtDM } from './i18n.ts';
import { deviceEnd } from './iud.ts';
import { lateBtn } from './afterborn.ts';
import { advice, placed, hasBreak, isOver, testIn, type Answers } from './urgentrules.ts';

const opt = (k: string, v: string, label: string, on: boolean) => `<button class="chip" data-a="ug" data-k="${k}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
const ask = (title: string, k: keyof Answers, xs: [string, string][], a: Answers) => `<h3>${title}</h3><div class="chips">${xs.map(([v, l]) => opt(k, v, l, a[k] === v)).join('')}</div>`;

sheetView('urgent', (sh) => {
  const a: Answers = sh.ans || (sh.ans = { what: sh.what });
  // Semaine de la plaquette : connue si Nacre suit la plaquette.
  const pk = S.a?.pack;
  // Le comprimé oublié peut être celui d'hier : c'est sa place à lui qui compte (0.119).
  const T = today(), missed = sh.day || (S.state.days[T]?.pill !== 'missed' && S.state.days[addDays(T, -1)]?.pill === 'missed' ? addDays(T, -1) : T), at = pk ? pk.day - diff(missed, T) : 0;
  if (a.what === 'pill' && !a.week && pk && at >= 1 && at <= pk.active) a.week = at <= 7 ? 'first' : at > pk.active - 7 ? 'last' : 'mid';
  // Ce que l'app sait déjà (0.125) : allaitement, pilule sans pause ou sans œstrogène, règles qu'on n'attend pas (après une naissance, contraception sans cycle).
  const pr = S.state.profile, feeds = !!pr.breastfeeding && pr.mode !== 'pregnancy', mini = pr.contra === 'pill' && (pr.regimen === 'cont' || feeds), horm = pr.mode === 'hormone' && !pr.noWomb, noPeriod = horm || S.a?.kind === 'postpartum' || S.a?.kind === 'suppressed';
  const milk = feeds ? ' <b>' + t('Tu allaites : après l\'ulipristal, l\'allaitement est déconseillé pendant une semaine (tire ton lait et jette-le). Dis-le en pharmacie avant de choisir.') + '</b>' : '';
  let q = ask(t('Que s\'est-il passé ?'), 'what', [['pill', t('J\'ai oublié ma pilule')], ['sex', t('Rapport sans protection, ou préservatif qui a craqué')], ['other', t('Patch, anneau ou injection en retard')]], a);
  if (a.what === 'pill') {
    const prog: [string, string][] = [['deso', t('Progestative au désogestrel')], ['dros', t('Progestative à la drospirénone')], ['levo', t('Progestative au lévonorgestrel')]];
    q += ask(t('Quelle pilule ?'), 'type', mini ? [...prog, ['combi', t('Combinée')], ['idk', t('Je ne sais pas')]] : [['combi', t('Combinée (la plus courante)')], ...prog, ['idk', t('Je ne sais pas')]], a) + (mini ? `<p class="small">${t('Une pilule sans œstrogène est une progestative. Le nom de l\'hormone est écrit sur la boîte.')}</p>` : '');
    if (a.type) q += ask(t('Combien de retard ?'), 'late', [['3', t('Moins de 3 heures')], ['12', t('Entre 3 et 12 heures')], ['24', t('Entre 12 et 24 heures')], ['more', t('Plus de 24 heures, ou plusieurs comprimés')]], a);
    if (isOver(a)) {
      if (hasBreak(a)) q += ask(t('Où en es-tu dans la plaquette ?'), 'week', [['first', t('7 premiers comprimés')], ['mid', t('Au milieu')], ['last', t('7 derniers comprimés actifs')], ['inactive', t('Un comprimé inactif (placebo)')]], a);
      if (a.week !== 'inactive') q += ask(t('Un rapport dans les 5 jours avant l\'oubli, ou depuis ?'), 'sex', [['yes', t('Oui')], ['no', t('Non')]], a);
    }
  }
  if (a.what === 'sex') q += ask(t('Il y a combien de temps ?'), 'since', [['1', t('Moins de 24 heures')], ['3', t('1 à 3 jours')], ['5', t('3 à 5 jours')], ['late', t('Plus de 5 jours')]], a);
  if (a.what === 'other') q += `<section class="card glass alert info ug-res" data-say><h3>${t('Appelle une pharmacie aujourd\'hui')}</h3><p class="muted">${t('La conduite dépend de la méthode et du retard. En attendant la réponse, utilise un préservatif. S\'il y a eu un rapport ces 5 derniers jours, demande si une contraception d\'urgence est utile.')}</p><div class="row" style="flex-wrap:wrap"><button class="link" data-a="art-open" data-page="c_patchring">${t('Patch et anneau')}</button><button class="link" data-a="art-open" data-page="c_injection">${t('Injection')}</button></div></section>`;
  const end = deviceEnd(pr), inPlace = !!pr.contraDate && !!end && today() < end && placed(a.since, diff(pr.contraDate, today())) && ['implant', 'hiud', 'copper'].includes(pr.contra);
  const r = a.what === 'other' ? null : advice(a, inPlace);
  const txt: Record<string, string> = {
    ok: t('Prends-la dès que tu y penses, puis la suivante à l\'heure habituelle.'),
    covered: t('La protection est maintenue.'),
    now: t('Prends tout de suite le dernier comprimé oublié, même si ça fait deux le même jour. Les autres comprimés oubliés : laisse-les.'),
    continue: t('Continue ensuite la plaquette à l\'heure habituelle.'),
    placebo: t('Un comprimé inactif ne contient pas d\'hormones : jette-le et continue la plaquette à l\'heure habituelle.'),
    condomEc: horm ? t('Utilise des préservatifs à chaque rapport : la testostérone n\'est pas une contraception. Elle n\'empêche pas de prendre une contraception d\'urgence.') : S.a?.dry ? t('Utilise des préservatifs à chaque rapport, même après la pilule d\'urgence : ton traitement ne protège pas forcément d\'une grossesse.') : noPeriod ? t('Utilise des préservatifs, même après la pilule d\'urgence, jusqu\'à ce que la pharmacie te dise quand ta contraception protège à nouveau.') : t('Utilise des préservatifs jusqu\'à tes prochaines règles, même après la pilule d\'urgence.'),
    restart: t('Demande à la pharmacie quand reprendre ta pilule : après l\'ulipristal, il faut parfois attendre 5 jours.'),
    condom7: t('Utilise des préservatifs pendant les 7 jours qui suivent.'),
    nobreak: t('Enchaîne avec la plaquette suivante, sans pause ni comprimés inactifs.') + (pk && !pk.inBreak && S.state.profile.contra === 'pill' && S.state.settings.remind.pill ? ' ' + t('Le {d}, touche « Je la commence aujourd\'hui » sur l\'accueil.', { d: fmtDM(pk.breakStart) }) : ''),
    ec: t('Une contraception d\'urgence est conseillée : va en pharmacie dès maintenant, sans ordonnance dans beaucoup de pays. Plus elle est prise tôt, mieux elle marche.'),
    both: t('Deux pilules d\'urgence sont possibles : au lévonorgestrel (jusqu\'à 3 jours) ou à l\'ulipristal (jusqu\'à 5 jours). La pharmacie t\'aide à choisir.') + milk,
    uli: t('À ce stade, la pilule d\'urgence à l\'ulipristal est la plus adaptée : elle agit jusqu\'à 5 jours après le rapport.') + milk,
    iud: t('Le stérilet au cuivre, posé dans les 5 jours, est la méthode la plus efficace. Appelle un cabinet médical, une sage-femme ou un centre de santé sexuelle.'),
    toolate: t('Les pilules d\'urgence n\'agissent plus, mais un stérilet au cuivre est parfois encore possible : appelle un ou une professionnelle de santé aujourd\'hui.'),
    test: noPeriod ? t('Fais un test de grossesse 3 semaines après le rapport, sans attendre des règles.') : t('Fais un test de grossesse 3 semaines après le rapport, ou si tes règles ont plus de 7 jours de retard.'),
    tell: t('En pharmacie, signale ta pilule habituelle, un allaitement et tes médicaments (épilepsie, VIH, millepertuis) : ça peut changer le choix et la reprise de ta pilule.'),
    lasting: pr.contra === 'implant' ? t('Ton implant te protège d\'une grossesse tant qu\'il est en place et dans les dates. Tu ne le sens plus sous la peau, ou tu prends un médicament contre l\'épilepsie, la tuberculose ou le VIH, ou du millepertuis ? Demande en pharmacie aujourd\'hui.') : t('Ton stérilet te protège d\'une grossesse tant qu\'il est en place et dans les dates. Tu ne sens plus les fils, ou tu as un doute ? Demande en pharmacie ou à une sage-femme aujourd\'hui.'),
    sti: t('Un rapport sans préservatif peut aussi transmettre une infection : un dépistage est possible. Si un risque de VIH est possible, va aux urgences au plus vite, au plus tard dans les 48 heures : un traitement peut empêcher l\'infection.'),
    leaflet: t('La notice de ta pilule fait foi : quelques-unes ont leurs propres consignes d\'oubli.'),
  };
  const res = r ? `<section class="card glass alert ${r.ec ? 'urgent' : 'info'} ug-res" data-say><h3>${r.ec ? t('À faire aujourd\'hui') : r.over ? t('Ce qu\'il faut faire') : t('Pas d\'inquiétude')}</h3><ol>${r.steps.map((k) => `<li>${txt[k]}</li>`).join('')}</ol>
    ${lateBtn(r.steps, missed, a.what)}${r.steps.includes('test') ? `<button class="btn soft" data-a="ug-rem">${icon('bell', 18)} ${t('Me rappeler le test le {d}', { d: fmtDM(addDays(today(), testIn(a))) })}</button>` : ''}
    ${r.steps.includes('sti') ? `<button class="link" data-a="art-open" data-page="sti">${t('Dépistage des IST')}</button> ` : ''}<button class="link" data-a="art-open" data-page="${a.what === 'pill' && !r.ec ? 'missedpill' : 'ec'}">${t('Lire l\'article')}</button></section>` : '';
  return `<h2>${t('Oubli ou rapport à risque ?')}</h2><p class="muted">${t('Quelques questions pour savoir quoi faire maintenant. Tes réponses ne sont pas enregistrées.')}</p>${q}${res}
    <p class="small" style="margin-top:14px">${t('Repères généraux, pas un avis médical. En cas de doute, une pharmacie peut te répondre tout de suite.')} <button class="link" data-a="open" data-sheet="info" data-page="help">${t('Numéros utiles')}</button></p>`;
});
const top = () => S.sheets[S.sheets.length - 1];
on('ug', (el) => {
  const a: Answers = top().ans, k = el.dataset.k as keyof Answers;
  if (k === 'what') top().ans = { what: el.dataset.v };
  else (a as any)[k] = el.dataset.v;
  render();
  if (top().ans.what === 'other' || advice(top().ans)) document.querySelector('.ug-res')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
});
on('ug-rem', () => {
  const d = addDays(today(), testIn(top().ans));
  // Libellé neutre : le rappel peut s'afficher à l'écran devant quelqu'un.
  commit((s) => { s.settings.myRem = [...(s.settings.myRem || []), { id: 'ug' + Date.now(), label: t('Penser au test'), rep: 'none', date: d }]; });
  closeSheet();
  toast(t('Rappel ajouté pour le {d}.', { d: fmtDM(d) }));
});

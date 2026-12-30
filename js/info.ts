// Pages d'information : « Pourquoi ces dates ? », signes d'urgence, causes d'un retard, repères et sources,
// ce que Nacre voit et ne voit pas, à propos, journal des alertes, rapport pour un ou une professionnelle de santé.
import { wombLabel } from './womb.ts';
import { modeKey } from './womb.ts';
import { reportLost } from './heavyday.ts';
import { darkAsk, repDarkOff, reportDark } from './moodcard.ts';
import { hormoSince } from './when.ts';
import { midReport } from './ring.ts';
import { cover, tint } from './covers.ts';
import { telBtns } from './tel.ts';
import { libPages2, SOURCES2, REVIEWED } from './library2.ts';
import { reportPlus, reportQuestions } from './review.ts';
import { beforeOnly, noCyc } from './bleeds.ts';
import { guessed, beforePregnancy, contextFacts, flowCell, lenCell, otherBleeding, periodRow, reportScore, bleedList, noCycle } from './reportfacts.ts';
import { isPlus, plusBadge } from './plus.ts';
import { S, sheetView, on, toast, commit } from './app.ts';
import { APP_VERSION, addDays, diff, esc, today } from './core.ts';
import { isIud, IUD_LATE, ALERT_LABELS } from './alerts.ts';
import { maxPain, stats, painTold } from './cycles.ts';
import { icon } from './icons.ts';
import { getLang, t, tn, fmtShort, fmtNum, fmtMY, fmtDM, colon } from './i18n.ts';
import { nextText, fullChances, signalLine } from './chances.ts';
import { backtest, type Check } from './backtest.ts';
import { healthPages } from './extras.ts';
import { morePages } from './more.ts';
import { toolPages } from './tools.ts';
import { libPages, ALL_PAGES, contentPage, isArticle, related, famKey, themeName } from './library.ts';
import { sourcesOf } from './content.ts';
import { confLabel, contraLabel, modeLabel, painLabel, regimenLabel, symLabel } from './labels.ts';
import { reportPms } from './pms.ts';
import { reportPoints } from './learn.ts';
import { reportTreat } from './treat.ts';
import { reportBp } from './bp.ts';
import { reportTtc, repSexHtml, repSexOff } from './ttc.ts';
import { reportPeri } from './peri.ts';
import { bornFacts, repMoodHtml, repMoodOn } from './afterborn.ts';
import { reportPain } from './pain.ts';
import { reportTemp } from './temps.ts';

sheetView('why', () => {
  const a = S.a;
  const lens = a.used.map((c) => c.length);
  // Aucune date affichée : expliquer un calcul n'aurait pas de sens.
  if (!a.next) return `<h2>${t('Pourquoi ces dates ?')}</h2><div class="prose"><p>${a.kind === 'none' ? t('Note le premier jour de tes règles : Nacre apprendra ton rythme au fil des cycles.') : a.lost ? t('Tes règles sont trop en retard sur leur rythme habituel pour qu\'une date ait un sens. Dès qu\'elles reviennent, note-les : les prévisions repartiront de là.') : t('Dans ta situation actuelle, Nacre ne prévoit pas tes règles.')}</p></div><button class="btn soft" data-a="open" data-sheet="info" data-page="sources">${t('Repères et sources')}</button>`;
  let how: string;
  if (a.kind === 'pack') how = t('Avec une pilule (ou un anneau, un patch) prise avec une pause, le saignement arrive pendant la semaine de pause. Ce n\'est pas des règles au sens strict : c\'est un saignement dû à l\'arrêt des hormones. Nacre le prévoit d\'après le premier jour de ta plaquette.');
  else if (a.basis === 'history') how = t('Nacre regarde la durée de tes derniers cycles (au maximum 12) et calcule, pour chaque jour, la chance que tes règles commencent. Les cycles récents comptent plus, un cycle inhabituel compte peu.') + ' ' + t('Chaque matin sans règles, le calcul est refait.');
  else how = a.basis === 'declared'
    ? t('Il faut au moins 2 cycles complets pour apprendre ton rythme. En attendant, Nacre utilise la durée que tu as indiquée, avec une fourchette large de quelques jours.')
    : lens.length === 1 ? tn(lens[0], 'Un seul cycle complet est noté ({n} jour). Nacre s\'appuie surtout sur lui, avec une fourchette large. Dès le deuxième, elle s\'affinera.', 'Un seul cycle complet est noté ({n} jours). Nacre s\'appuie surtout sur lui, avec une fourchette large. Dès le deuxième, elle s\'affinera.')
    : t('Il faut au moins 2 cycles complets pour apprendre ton rythme. En attendant, Nacre utilise une durée de 28 jours, avec une fourchette large de quelques jours.');
  if (a.cycles.some((c) => c.horm)) how += ' ' + t('Les cycles sous contraception hormonale ne comptent pas.');
  const list = lens.length ? `<h3>${t('Cycles utilisés')}</h3><div class="chips">${a.used.slice().reverse().map((c) => `<span class="chip">${fmtShort(c.start)} · ${tn(c.length, '{n} jour', '{n} jours')}</span>`).join('')}</div>` : '';
  const flagged = a.cycles.filter((c) => c.flagged && !c.excluded).length;
  return `<h2>${t('Pourquoi ces dates ?')}</h2>
  <div class="prose">
    ${a.next ? `<p><b>${nextText(a)}</b> · ${confLabel(a.confidence)}</p>` : ''}
    ${stageMeter()}
    ${fullChances(a)}
    <p>${how}</p>
    ${a.signal ? `<p>${signalLine(a)} ${a.luteal.n ? t('Chez toi, les règles arrivent environ {n} jours après l\'ovulation (mesuré sur tes cycles).', { n: Math.round(a.luteal.mean) }) : t('Les règles arrivent en général 12 à 16 jours après l\'ovulation : c\'est plus précis que la durée du cycle.')}</p>` : ''}
    ${a.basis === 'history' && a.kind === 'normal' ? `<p>${t('Durée retenue : {n} jours.', { n: a.len })}</p>` : ''}
    ${a.wide ? `<p>${t('Tes cycles varient beaucoup : plutôt que d\'afficher de fausses dates précises, Nacre montre une fourchette large. C\'est normal à certaines périodes de la vie, et ça n\'a rien d\'inquiétant en soi.')}</p>` : ''}
    ${a.recentStop ? `<p>${t('Tu as arrêté une contraception hormonale récemment : le cycle peut mettre quelques mois à se stabiliser. Les prévisions restent moins sûres pendant 3 cycles.')}</p>` : ''}
    ${flagged ? `<p>${t('Un cycle de durée inhabituelle est signalé dans l\'historique. Il ne compte pas dans le calcul, sauf si tu choisis de le garder.')}</p>` : ''}
    ${a.late > 0 && S.state.profile.mode !== 'hormone' ? `<p>${t('Quand tes règles sont en retard, Nacre ne décale pas la fourchette en silence : elle affiche le retard, et les chances jour par jour tiennent compte du temps déjà passé.')}</p>` : ''}
    ${list}
    ${pastChecks()}
    ${a.fertile ? `<h3>${t('Fenêtre fertile')}</h3><p>${t('L\'ovulation a lieu en général 12 à 16 jours avant les règles suivantes. La fenêtre fertile comprend les 5 jours qui précèdent l\'ovulation et le jour de l\'ovulation. C\'est une estimation : elle ne protège pas d\'une grossesse.')}</p>` : ''}
    <p class="small">${t('Estimation, ne pas utiliser comme contraception.')}</p>
  </div>
  <button class="btn soft" data-a="open" data-sheet="info" data-page="sources">${t('Repères et sources')}</button>`;
});

const pages: Record<string, () => string> = {
  emergency: () => `<h2>${t('Signes d\'urgence')}</h2><div class="telrow two">${telBtns()}</div><div class="prose">
    <p>${t('Consulte en urgence (ou appelle le 15, ou le 112 depuis n\'importe quel pays d\'Europe) si :')}</p>
    <ul><li>${t('tu traverses une protection toutes les heures pendant plusieurs heures ;')}</li>
    <li>${t('tu as des caillots plus gros qu\'une pièce de 2 € et un flux qui ne ralentit pas ;')}</li>
    <li>${t('tu as un malaise, des vertiges ou un essoufflement avec des saignements abondants ;')}</li>
    <li>${t('tu as une douleur très violente et brutale dans le ventre ;')}</li>
    <li>${t('tu as une forte fièvre, une éruption, des vomissements ou un malaise pendant tes règles : retire d\'abord ta protection interne ;')}</li>
    <li>${t('tu saignes beaucoup pendant une grossesse, ou avec une forte douleur ou un malaise (même un peu de sang demande un avis médical le jour même) ;')}</li>
    <li>${t('tu es enceinte, avec des maux de tête qui durent, des troubles de la vue, une douleur forte sous les côtes, un gonflement rapide, une perte de liquide ou un bébé qui bouge moins.')}</li></ul>
    <p>${t('Tu as accouché ces dernières semaines ?')} <button class="link" data-a="open" data-sheet="info" data-page="afterbirth">${t('Les signes à connaître après un accouchement')}</button></p>
    <p>${t('Nacre ne remplace pas un avis médical. En cas de doute, il vaut toujours mieux demander.')}</p></div>`,
  afterbirth: () => `<h2>${t('Après l\'accouchement : quand appeler')}</h2><div class="prose">
    <p>${t('Saigner pendant les premières semaines est normal : ce sont les lochies. Elles changent de couleur, puis diminuent peu à peu. De petits caillots et des crampes les premiers jours sont fréquents.')}</p>
    <h3>${t('Appelle le 15 ou le 112 tout de suite si :')}</h3>
    <ul><li>${t('tu saignes beaucoup : un sang bien rouge qui trempe plusieurs grandes serviettes en deux heures, ou un saignement soudain et très abondant ;')}</li>
    <li>${t('tu te sens partir : malaise, vertiges, cœur qui bat très vite ;')}</li>
    <li>${t('tu as du mal à respirer ou une douleur à la poitrine ;')}</li>
    <li>${t('tu n\'arrives plus du tout à uriner ;')}</li>
    <li>${t('tu as un mal de tête violent, ou qui ne passe pas, la vue troublée, une douleur forte sous les côtes, ou le visage, les mains ou les pieds qui gonflent d\'un coup, même plusieurs semaines après ;')}</li>
    <li>${t('tu as de la fièvre avec de gros frissons, une respiration très rapide, de la confusion ou une grande faiblesse ;')}</li>
    <li>${S.state?.profile.loss ? t('tu as des idées de te faire du mal ou de faire du mal à quelqu\'un, tes pensées deviennent confuses, ou tu vois ou entends des choses que les autres ne perçoivent pas.') : t('tu as des idées de te faire du mal ou de faire du mal à quelqu\'un, ton bébé compris, tes pensées deviennent confuses, ou tu vois ou entends des choses que les autres ne perçoivent pas.')}</li></ul>
    <div class="telrow">${getLang() === 'fr' ? `<a class="btn soft tel-btn" href="tel:15">${icon('phone', 18)} ${t('Appeler le {n}', { n: '15' })}</a>` : ''}<a class="btn soft tel-btn" href="tel:112">${icon('phone', 18)} ${t('Appeler le {n}', { n: '112' })}</a>${getLang() === 'fr' ? `<a class="btn soft tel-btn" href="tel:3114">${icon('phone', 18)} ${t('Appeler le {n}', { n: '3114' })}</a>` : ''}</div>
    <h3>${t('Appelle ta sage-femme, la maternité ou ton médecin le jour même si :')}</h3>
    <ul><li>${t('tu as 38 °C de fièvre ou plus, même si tu penses à la montée de lait ;')}</li>
    <li>${t('tes saignements augmentent, ne diminuent pas, sentent mauvais, ou contiennent de gros caillots (plus gros qu\'une pièce de 2 €) ;')}</li>
    <li>${t('tu as mal au ventre de plus en plus fort ;')}</li>
    <li>${t('une jambe est gonflée, rouge ou douloureuse ;')}</li>
    <li>${t('un sein est douloureux, et chaud ou rouge (ça se voit moins sur une peau noire ou foncée), avec ou sans l\'impression d\'avoir la grippe ;')}</li>
    <li>${t('ta cicatrice (périnée ou césarienne) est plus douloureuse, très rouge ou coule ;')}</li>
    <li>${t('uriner te brûle ou devient difficile.')}</li></ul>
    <p>${t('Personne ne répond ? Appelle le 15 ou le 112. Et si quelque chose t\'inquiète sans être dans cette liste, appelle aussi : c\'est toujours une bonne raison.')}</p>
    <p>${t('Montre cette page à une personne proche : elle peut remarquer certains signes avant toi.')}</p>
    ${S.state?.profile.loss ? '' : `<p class="small">${t('Ces signes sont les mêmes si ton bébé est décédé ou si la grossesse s\'est arrêtée tard. Dans « Ma situation », tu peux demander à Nacre de ne plus parler de bébé.')} <button class="link" data-a="open" data-sheet="mode">${t('Ma situation')}</button></p>`}
    <p>${S.state?.profile.loss ? `<button class="link" data-a="art-open" data-page="help">${t('Ressources d\'aide')}</button>` : `<button class="link" data-a="art-open" data-page="postpartum">${t('Le retour des règles, le baby blues, la dépression du post-partum')}</button>`}</p></div>`,
  late: () => `<h2>${t('Un retard de règles')}</h2><div class="prose">
    <p>${t('Un retard de quelques jours est fréquent. Les causes les plus courantes :')}</p>
    <ul><li>${t('le stress, la fatigue, un choc émotionnel ;')}</li><li>${t('un voyage, un décalage horaire ;')}</li><li>${t('une maladie, un traitement ;')}</li>
    <li>${t('beaucoup de sport, une perte ou une prise de poids, un changement d\'alimentation ;')}</li><li>${t('l\'arrêt récent d\'une contraception ;')}</li><li>${t('une grossesse.')}</li></ul>
    <p>${t('Si une grossesse est possible, un test urinaire est fiable à partir du jour où les règles étaient attendues. Si le retard dure ou si tu as des doutes, tu peux en parler à un ou une professionnelle de santé.')}</p>
    <p>${t('Sans règles depuis trois mois, prends rendez-vous. Si une grossesse est possible et que tu as mal au ventre ou que tu saignes, consulte le jour même.')}</p>${isIud(S.state.profile.contra) ? `<p>${t(IUD_LATE)}</p>` : ''}</div>`,
  sources: () => `<h2>${t('Repères et sources')}</h2><div class="prose">
    <p>${t('Les seuils utilisés par Nacre viennent de références médicales reconnues :')}</p>
    <ul>
    <li><b>FIGO 2018</b> (Munro et al., Int J Gynecol Obstet)${colon()} ${t('un cycle adulte dure en général de 24 à 38 jours, avec au plus 8 jours de règles, et varie de 7 à 9 jours au plus d\'un cycle à l\'autre selon l\'âge.')} ${t('Nacre prévient un peu plus tôt, comme le NHS : cycles de moins de 21 ou plus de 35 jours, règles de plus de 7 jours.')}</li>
    <li><b>ACOG</b>, Committee Opinion 651${colon()} ${t('à l\'adolescence, les cycles durent souvent de 21 à 45 jours, et l\'irrégularité est fréquente les premières années.')}</li>
    <li><b>Bull et al. 2019</b>, npj Digital Medicine (612 613 cycles)${colon()} ${t('la phase après l\'ovulation dure en moyenne 12 à 13 jours, et la durée des cycles varie beaucoup d\'une personne à l\'autre.')}</li>
    <li><b>Wilcox et al. 1995</b>, NEJM${colon()} ${t('la fenêtre fertile compte 6 jours : les 5 jours avant l\'ovulation et le jour de l\'ovulation.')}</li>
    <li><b>Mayo Clinic, StatPearls (NCBI)</b>${colon()} ${t('signes de règles abondantes, absence de règles (Nacre conseille de consulter après 3 mois).')}</li>
    </ul>
    <p class="small">${t('Ces repères servent à t\'informer, pas à poser un diagnostic. Les textes de santé de Nacre n\'ont pas encore été relus par un ou une professionnelle de santé.')}</p></div>`,
  privacy: () => `<h2>${icon('shield', 22)} ${t('Ce que Nacre voit et ne voit pas')}</h2><div class="prose">
    <p><b>${t('Nacre ne voit rien.')}</b> ${t('Tout ce que tu notes reste sur ce téléphone, chiffré. Il n\'y a pas de compte, pas de serveur qui reçoit tes données, pas de publicité, pas d\'outil de mesure d\'audience, pas de traceur.')}</p>
    <ul>
    <li>${t('Tes données sont chiffrées (AES-256) dans la mémoire du navigateur de ce téléphone.')}</li>
    <li>${t('Avec un code, la clé de chiffrement est elle-même protégée par ce code. Six chiffres protègent mieux que quatre, et une phrase de passe bien mieux encore.')}</li>
    <li>${t('Tes données ne sont jamais envoyées. L\'app contacte seulement son hébergeur (GitHub) pour chercher les mises à jour : il voit alors une adresse internet, comme n\'importe quel site, jamais ce que tu notes.')}</li>
    <li>${t('Les sauvegardes .nacre sont chiffrées avec le mot de passe que tu choisis. Choisis-le long : c\'est lui qui les protège, et nous ne pouvons pas le retrouver.')}</li>
    <li>${t('Tes données ne seront jamais vendues, ni partagées, ni utilisées pour de la publicité.')}</li>
    </ul>
    <p class="small">${t('Limite honnête : sans code, toute personne qui a ton téléphone déverrouillé peut ouvrir Nacre. Un code court arrête une personne, pas un ordinateur qui aurait copié tout le contenu du téléphone. Si tu actives le déverrouillage par le téléphone, qui connaît le code du téléphone peut ouvrir Nacre. Le verrou de ton téléphone reste la première protection.')}</p></div>`,
  faq: () => `<h2>${t('Questions fréquentes')}</h2><div class="prose">
    <h3>${t('Pourquoi une fourchette et pas une date ?')}</h3><p>${t('Aucun cycle n\'est réglé comme une horloge. Une date précise serait souvent fausse ; une fourchette honnête, qui se resserre quand tes cycles sont réguliers, est plus utile.')}</p>
    <h3>${t('Mes données sont-elles sauvegardées ?')}</h3><p>${t('Elles sont enregistrées sur ce téléphone, chiffrées. Elles ne partent nulle part. Si tu perds ton téléphone ou si tu effaces les données du navigateur, elles disparaissent : crée régulièrement une sauvegarde chiffrée (Réglages, puis Sauvegarder).')}</p>
    <h3>${t('Comment changer de téléphone ?')}</h3><p>${t('Sur l\'ancien : Réglages, Sauvegarder. Sur le nouveau : ouvre Nacre, touche « Reprendre mon historique » (ou Réglages, Restaurer), choisis le fichier et tape son mot de passe.')} ${t('Tu as déjà noté des jours sur le nouveau ? Choisis « Fusionner » : rien n\'y est effacé. Sinon, choisis « Remplacer ».')}</p>
    <h3>${t('Comment installer Nacre sur l\'écran d\'accueil ?')}</h3><p>${t('Dans Chrome sur Android : menu ⋮, puis « Ajouter à l\'écran d\'accueil » ou « Installer l\'application ». Sur iPhone, dans Safari : bouton Partager, puis « Sur l\'écran d\'accueil ». Nacre s\'ouvre ensuite comme une app, même sans connexion.')}</p>
    <h3>${t('Une erreur de saisie ?')}</h3><p>${t('Ouvre le calendrier et touche le jour à corriger : tu peux changer ou effacer tout ce qui est noté.')}</p>
    <h3>${t('Nacre peut-elle servir de contraception ?')}</h3><p>${t('Non. Les prévisions et la fenêtre fertile sont des estimations. Pour éviter une grossesse, parle de contraception avec un ou une professionnelle de santé.')}</p>
    </div>`,
  about: () => `<h2>${t('À propos')}</h2><div class="prose">
    <p><b>Nacre</b> · ${t('version')} ${APP_VERSION}</p>
    <p>${t('Suivi des règles privé par conception : tes données restent sur ton téléphone.')}</p>
    <p>${t('Version web de démonstration, en construction. Nacre est une aide au suivi, pas un dispositif médical, et ne doit pas servir de contraception.')}</p>
    <p class="small">${t('Police Sora (licence SIL Open Font License).')}</p></div>`,
};
Object.assign(pages, healthPages, morePages, toolPages, libPages, libPages2);
Object.assign(ALL_PAGES, pages);
/** Sources de l'article et date de rédaction, sous chaque page qui en a. */
const sourcesHtml = (k: string) => {
  const more = sourcesOf(k).map(([label, url]) => ({ label, url })), src = [...more, ...(SOURCES2[k] || []).filter((x) => !more.some((y) => y.url === x.url))];
  if (!src?.length) return '';
  return `<details class="srcs"><summary>${t('Sources et date')}</summary><ul>${src.map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.label)}</a></li>`).join('')}</ul>
    <p class="small muted">${t('Rédigé en {d} à partir de ces sources. Ces repères ne remplacent pas un avis médical.', { d: fmtMY(REVIEWED + '-01') })}</p></details>`;
};
/** Article → outil de Nacre qui permet de suivre ce dont il parle (pas pendant une grossesse, où ces suivis n'ont pas de sens). */
const TOOLS = (k: string): string => {
  const go = (ic: string, l: string, sub: string, sheet: string) => `<section class="list glass" style="margin:14px 0">${`<button class="li" data-a="open" ${sheet}>${icon(ic)}<span class="lt"><b>${l}</b><small>${sub}</small></span>${icon('chev', 18, 'chev')}</button>`}</section>`;
  if (k === 'postpartum') return go('sos', t('Après l\'accouchement : quand appeler'), t('Les signes à connaître après un accouchement'), 'data-sheet="info" data-page="afterbirth"');
  if (S.state?.profile.mode === 'pregnancy') return '';
  if (k === 'pain' || k === 'endometriosis') return go('pulse', t('Ma douleur'), t('Où, comment, ce qui soulage'), 'data-sheet="painlog"');
  if (k === 'pms' || k === 'mood') return go('moon', t('Avant mes règles'), t('Syndrome prémenstruel ou pas ?'), 'data-sheet="pms"');
  if (k === 'peri' || k === 'menopause') return go('temp', t('Ma périménopause'), t('Mois sans règles, bouffées de chaleur, sommeil'), 'data-sheet="perilog"');
  return '';
};
const saveBtn = (k: string) => { const on = !!S.state?.settings.saved?.includes(k); return `<button class="cv-save" data-a="art-save" data-page="${k}" aria-pressed="${on}" aria-label="${on ? t('Gardé') : t('Garder pour plus tard')}">${icon('heart', 20)}</button>`; };
/** Le lecteur (0.107) : couverture de la famille, titre, durée, premier paragraphe en grand, puis le texte. */
function reader(k: string, html: string): string {
  const f = famKey(k), i = html.indexOf('</h2>') + 5, words = html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter((x) => x.length > 1).length, min = Math.max(1, Math.round(words / 200));
  return `<div class="rprog" aria-hidden="true"><i></i></div><article class="art"><div class="cv cv-a" style="${tint(f)}">${cover(f, k)}${S.state?.onboarded ? saveBtn(k) : ''}</div><p class="art-f">${esc(themeName(k))}</p>${html.slice(0, i)}<p class="small art-m">${t('{n} min de lecture', { n: min })}</p>${html.slice(i)}</article>`;
}
document.addEventListener('scroll', (e) => { const x = e.target as HTMLElement, b = x.querySelector?.('.rprog i') as HTMLElement | null; if (b) b.style.transform = `scaleX(${Math.min(1, x.scrollTop / Math.max(1, x.scrollHeight - x.clientHeight))})`; }, { capture: true, passive: true });
on('art-save', (el) => commit((s) => { const k = el.dataset.page!, xs = s.settings.saved || []; s.settings.saved = xs.includes(k) ? xs.filter((x) => x !== k) : [k, ...xs]; }));
sheetView('info', (sh) => ((x) => (isArticle(sh.page) && sh.page !== 'help' ? reader(sh.page, x) : x))((contentPage(sh.page) || (pages[sh.page] || pages.about)()).replace(/\s+—\s+(?=<b>)/g, ' ')) + TOOLS(sh.page) + sourcesHtml(sh.page) + (S.state?.onboarded && isArticle(sh.page) ? related(sh.page) : '') + `<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`);

sheetView('alertlog', () => {
  const log = [...S.state.alerts.log].reverse();
  return `<h2>${t('Journal des alertes')}</h2>
  <p class="muted">${t('Les messages santé affichés par Nacre, avec leur date.')}</p>
  ${log.length ? `<section class="list glass" style="margin-top:12px">${log.map((l) => `<div class="li"><span class="lt"><b>${esc(t(wombLabel(S.state.profile, l.id, l.at) || ALERT_LABELS[l.id] || l.id))}</b><small>${fmtShort(l.at)}</small></span></div>`).join('')}</section>` : `<p class="small">${t('Aucun message pour l\'instant.')}</p>`}
  <button class="btn soft" data-a="open" data-sheet="info" data-page="emergency">${t('Signes d\'urgence')}</button>`;
});

/* ---------- Rapport pour un ou une professionnelle de santé ---------- */
/** Mouvements et contractions notés ces 14 derniers jours : tels quels, sans moyenne ni jugement (0.128). */
function reportBaby(s: typeof S.state): string {
  const rows: string[] = [];
  for (let i = 0; i < 14; i++) { const d = addDays(today(), -i), x = s.days[d]; if (!x?.kicks?.length && !x?.contr?.length) continue; rows.push(`<li>${fmtShort(d)}${colon()} ${[...(x.kicks || []).map((k) => `${tn(k.n, '{n} mouvement', '{n} mouvements')} (${Math.max(1, Math.round(k.s / 60))} min)`), ...(x.contr?.length ? [tn(x.contr.length, '{n} contraction', '{n} contractions')] : [])].join(', ')}</li>`); }
  return rows.length ? `<h2>${t('Mouvements et contractions notés, 14 derniers jours')}</h2><ul>${rows.join('')}</ul>` : '';
}
/** Le rapport, tel qu'il s'affiche, s'imprime et part en PDF. Un point médian ne commence jamais une ligne, une date de tableau reste d'un seul tenant (0.177). */
export const reportHtml = (): string => reportBody().replace(/ · /g, '\u00a0· ').replace(/<td>([^<]{6,22} \d{4})<\/td>/g, (_, d) => `<td>${d.replace(/ /g, '\u00a0')}</td>`);
function reportBody(): string {
  const s = S.state, a = S.a, nc = noCyc(s, a), b0 = beforePregnancy(s, a), b = nc ? beforeOnly(s, b0) : b0; // contraception sans cycle : le tableau ne garde que les cycles d'avant
  const st = stats(s, b), alone = a.kind === 'postpartum' && !b.cycles.length; // après une naissance, sans cycle complet : pas de moyennes vides
  const p = s.profile;
  const cs = b.cycles.slice(-12).reverse(), total = b.cycles.filter((c) => !c.excluded && !c.flagged).length;
  const symCount = (from: string, to: string) => {
    const c: Record<string, number> = {}, hi: Record<string, number> = {};
    for (let d = from; d <= to; d = addDays(d, 1)) for (const k of s.days[d]?.sym || []) { c[k] = (c[k] || 0) + 1; if (s.days[d]?.symHi?.includes(k)) hi[k] = (hi[k] || 0) + 1; }
    return Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k]) => symLabel(k) + (hi[k] ? ' ++' : '')).join(', ');
  };
  const from = b.periods.slice(-13)[0]?.start, rows = [...b.periods].reverse().filter((x) => x.start >= from!).map((x) => {
    const c = cs.find((y) => y.start === x.start);
    if (!c) return periodRow(s, a, b, x, symCount);
    return `<tr><td>${guessed(s, c.period) ? '~ ' : ''}${fmtShort(c.start)}</td><td>${guessed(s, c.period) ? '~ ' : ''}${c.length}${c.excluded ? ' *' : c.flagged ? ' **' : ''}</td><td>${lenCell(s, c.period)}</td><td>${flowCell(s, c.period)}</td><td>${painTold(s.days, addDays(c.period.start, -1), c.period.end) ? painLabel(maxPain(s, addDays(c.period.start, -1), c.period.end)) : '–'}</td><td>${esc(symCount(c.start, addDays(c.next, -1)))}</td></tr>`;
  }).join('');
  const alerts = s.alerts.log.slice(-10).reverse().map((l) => `<li>${fmtShort(l.at)}${colon()} ${esc(t(wombLabel(S.state.profile, l.id, l.at) || ALERT_LABELS[l.id] || l.id))}</li>`).join('');
  return `<h1>${a.kind === 'postpartum' ? t('Résumé après l\'accouchement') : t('Résumé du cycle menstruel')}</h1>
  <p>${t('Établi le {d} avec Nacre, à partir des saisies de la personne.', { d: fmtShort(today()) })}</p>
  <h2>${t('Contexte')}</h2>
  <p>${p.birthYear ? t('Année de naissance : {y}', { y: p.birthYear }) + ' · ' : ''}${t('Situation')}${colon()} ${modeLabel(modeKey(p))}${a.pregnancyWeek !== null ? ` (${t('Semaine')} ${a.pregnancyWeek})` : p.mode === 'postpartum' && p.birth ? ` (${t('Date de l\'accouchement')}${colon()} ${fmtShort(p.birth)})` : ''} · ${t('Contraception')}${colon()} ${contraLabel(p.contra)}${['pill', 'ring', 'patch'].includes(p.contra) ? ' (' + regimenLabel(p.regimen) + ')' : ''}</p>
  ${contextFacts(s, a, b0).map((x) => `<p>${esc(x)}</p>`).join('')}
  ${bornFacts(s, symCount)}${alone && !b.periods.length ? '' : noCycle(a) && !b.cycles.length ? bleedList(s, b0, symCount) : `${nc ? bleedList(s, b0, symCount) : ''}${alone ? '' : `<h2>${nc ? t('Avant ta contraception') : a.kind === 'postpartum' && p.birth ? t('Avant la grossesse') : t('En résumé')}</h2>`}
  ${a.kind === 'pack' ? `<p>${cs.some((c) => c.start < hormoSince(p)) ? t('Contraception hormonale depuis le {d} : à partir de cette date, les saignements ne décrivent pas un cycle naturel.', { d: fmtShort(hormoSince(p)) }) : t('Contraception hormonale avec pause : les saignements suivent la plaquette, l\'anneau ou le patch. Ces durées ne décrivent pas un cycle naturel.')}</p>` : ''}
  ${alone ? '' : `<p>${t('Cycles complets notés')}${colon()} ${total}${total > st.n ? ` (${t('moyennes sur les {n} derniers', { n: st.n })})` : ''}${st.avgCycle ? ` · ${t('Durée moyenne du cycle')}${colon()} ${st.avgCycle} ${t('jours')}` : ''}${st.min !== null && st.max !== null ? ` · ${t('Plus court / plus long')}${colon()} ${st.min} / ${st.max} ${t('jours')}` : ''}${st.avgPeriod !== null ? ` · ${t('Durée moyenne des règles')}${colon()} ${fmtNum(st.avgPeriod)} ${t('jours')}` : ''}</p>`}
  <h2>${t('Derniers cycles')}</h2>
  <table><thead><tr><th>${t('Début')}</th><th>${t('Durée (j)')}</th><th>${t('Règles (j)')}</th><th>${t('Flux max')}</th><th>${t('Douleur max')}</th><th>${t('Symptômes fréquents')}</th></tr></thead><tbody>${rows || `<tr><td colspan="6">–</td></tr>`}</tbody></table>${rows.includes(' ++') ? `<p class="small">${t('++ : intensité forte notée au moins une fois pendant ce cycle.')}</p>` : ''}
  ${b.periods.some((x) => guessed(s, x)) ? `<p>${t('~ : date approximative, donnée à la première ouverture de l\'app.')}</p>` : ''}
  ${cs.some((c) => c.excluded) ? `<p>* ${t('cycle exclu des prévisions par la personne (oubli de saisie probable).')}</p>` : ''}
  ${cs.some((c) => c.flagged && !c.excluded) ? `<p>** ${modeKey(p) === 'hormone' ? t('intervalle long entre deux saignements, fréquent avec un traitement hormonal : non compté dans les moyennes.') : t('durée inhabituelle (règles oubliées, ou saignement en plus) : cycle non compté dans les moyennes.')}</p>` : ''}`}
  ${a.kind === 'pregnancy' ? reportBaby(s) : ''}${alerts ? `<h2>${t('Messages affichés par l\'app')}</h2><ul>${alerts}</ul>` : ''}
  ${reportBp()}${reportTtc(s, b)}${reportPeri(s, a)}${nc || (noCycle(a) && !b.cycles.length) ? '' : otherBleeding(s, b, a.kind === 'pregnancy' ? a.pregRef || a.ptest || addDays(today(), -21) : a.ptest)}${midReport(s, b0)}${reportScore(s, b0)}${reportLost(s)}${reportPain(s, a)}${reportDark()}${reportPms()}${reportPlus()}${reportTemp()}${reportTreat()}${reportPoints()}${reportQuestions()}
  <p style="margin-top:20px;font-size:9pt">${t('Document informatif, sans valeur de diagnostic.')}</p>`;
}
sheetView('report', (sh) => { if (!sh.seen) { sh.seen = true; repSexOff(); repMoodOn(); repDarkOff(); } return `<h2>${t('Rapport pour ma consultation')}</h2>
  <p class="muted">${t('Un résumé de tes cycles à montrer en consultation. Il est créé sur ton téléphone ; rien n\'est envoyé.')}</p>
  <div class="card glass" style="font-size:13px;max-height:46vh;overflow:auto">${reportHtml().replace(/<h1>/g, '<h3>').replace(/<\/h1>/g, '</h3>').replace(/<h2>/g, '<p class="eyebrow" style="margin-top:12px">').replace(/<\/h2>/g, '</p>').replace(/<table>/g, '<div class="rep-tab" tabindex="0"><table>').replace(/<\/table>/g, '</table></div>')}</div>
  ${repSexHtml(S.state)}${repMoodHtml(S.state)}${darkAsk(S.state)}
  ${isPlus() ? `<p class="small" style="margin:10px 2px">${t('Rapport complet Nacre+ : courbe des cycles, symptômes selon le moment du cycle et courbe de température inclus.')}</p>` : `<button class="li plusmini" data-a="open" data-sheet="plus">${icon('spark')}<span class="lt"><b>${t('Rapport complet')} ${plusBadge()}</b><small>${t('Courbe des cycles, symptômes selon le moment du cycle, température')}</small></span>${icon('chev', 18, 'chev')}</button>`}
  <button class="btn" data-a="pdf-report">${icon('share', 20)} ${t('Partager en PDF')}</button>
  <button class="btn soft" data-a="print-report">${icon('print', 20)} ${t('Imprimer')}</button>
  <p class="small">${t('Le PDF n\'est pas chiffré : partage-le seulement avec une personne de confiance.')}</p>`; });
on('pdf-report', async () => { try { await (await import('./reportpdf.ts')).sharePdf(); } catch { toast(t('Le PDF n\'a pas pu être créé. Essaie « Imprimer ».')); } });
on('print-report', () => {
  let el = document.getElementById('print');
  if (!el) { el = document.createElement('div'); el.id = 'print'; document.body.appendChild(el); }
  el.innerHTML = reportHtml();
  window.print();
});

/* ---------- Tes prévisions passées (0.62) ---------- */
function pastChecks(): string {
  if (S.a.kind !== 'normal') return '';
  const cs = backtest(S.state, S.a);
  if (cs.length < 2) return '';
  const hit = cs.filter((c) => c.off === 0).length;
  // Mini frise (0.68) : même échelle pour toutes les lignes, de 6 jours avant à 14 jours après le début de la fourchette.
  const A = -6, B = 14, pct = (x: number) => ((Math.max(A, Math.min(B, x)) - A) / (B - A + 1)) * 100;
  const track = (c: Check) => {
    const w = diff(c.from, c.to) + 1, at = diff(c.from, c.start);
    return `<span class="bt-track" aria-hidden="true"><i class="bt-range" style="left:${pct(0)}%;width:${pct(w) - pct(0)}%"></i><i class="bt-dot ${c.off === 0 ? 'ok' : 'off'}" style="left:calc(${pct(at) + 100 / (B - A + 1) / 2}% - 4px)"></i></span>`;
  };
  const w0 = diff(cs[0].from, cs[0].to) + 1, w1 = diff(cs[cs.length - 1].from, cs[cs.length - 1].to) + 1;
  const narrower = w1 < w0 ? `<p>${t('Ta fourchette est passée de {a} à {b} jours : plus tu notes de cycles, plus elle se resserre.', { a: w0, b: w1 })}</p>` : '';
  const row = (c: Check) => `<li><span>${fmtDM(c.start)}</span><b class="${c.off === 0 ? 'ok' : Math.abs(c.off) <= 2 ? 'near' : 'far'}">${c.off === 0 ? t('dans la fourchette') : c.off < 0 ? tn(-c.off, '{n} jour plus tôt', '{n} jours plus tôt') : tn(c.off, '{n} jour plus tard', '{n} jours plus tard')}</b>${track(c)}</li>`;
  return `<h3>${t('Tes prévisions passées')}</h3>
    <p>${t('Tes règles sont arrivées dans la fourchette prévue {h} fois sur {n}.', { h: hit, n: cs.length })}</p>
    ${S.a.wide && hit * 2 < cs.length ? `<p>${t('Avec des cycles aussi variables, aucun calcul ne peut viser juste à chaque fois. Tes dates notées restent utiles, par exemple pour en parler en consultation.')}</p>` : ''}${narrower}<ul class="btl">${cs.slice().reverse().map(row).join('')}</ul>
    <p class="small"><i class="lg bt-lg"></i> ${t('fourchette prévue')} · <i class="lg bt-lgd"></i> ${t('jour d\'arrivée')}</p>
    <p class="small">${t('Calculé comme si on était la veille de chacune de tes règles, avec seulement ce qui était noté avant.')}</p>`;
}

/* ---------- Ce que Nacre sait de ton rythme : 3 étapes (0.64) ---------- */
// Découverte (moins de 2 cycles complets utilisables), apprentissage (2 à 5), rythme bien connu (6 et plus).
export const stageOf = (n: number) => (n < 2 ? 0 : n < 6 ? 1 : 2);
function stageMeter(): string {
  const a = S.a;
  if (a.kind !== 'normal') return '';
  const n = a.used.length, st = stageOf(n);
  const names = [t('Découverte'), t('Apprentissage'), a.wide ? t('Rythme connu, variable') : t('Rythme bien connu')];
  const next = st === 0 ? 2 - n : st === 1 ? 6 - n : 0;
  return `<div class="stage" role="img" aria-label="${t('Étape {a} sur 3 : {b}', { a: st + 1, b: names[st] })}">${names.map((x, i) => `<div class="${i <= st ? 'on' : ''}${i === st ? ' cur' : ''}"><i></i><span>${x}</span></div>`).join('')}</div><p class="stage-cur" aria-hidden="true">${names[st]}</p>
    <p class="small" style="margin:0 0 14px">${tn(n, '{n} cycle complet utilisé.', '{n} cycles complets utilisés.')} ${next ? tn(next, 'Encore {n} cycle noté pour l\'étape suivante.', 'Encore {n} cycles notés pour l\'étape suivante.') : a.wide ? t('Nacre connaît ton rythme, mais il varie beaucoup : la fourchette restera large, même avec plus de cycles notés.') : t('Les fourchettes restent honnêtes : même un rythme bien connu varie un peu.')}</p>`;
}

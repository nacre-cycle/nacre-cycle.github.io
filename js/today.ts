// Écran « Aujourd'hui » (cahier des charges §3) et cadre général (fond, onglets).
import { cut } from './coupe.ts';
import { triggerLine } from './ivf.ts';
import { noWomb } from './womb.ts';
import { wombCard } from './wombview.ts';
import { dryBack, dryCard } from './dryview.ts';
import { hardCard } from './moodcard.ts';
import { dueOf, injNext, lateMiss } from './when.ts';
import { installCard } from './install.ts';
import { telBtns } from './tel.ts';
import type { Analysis } from './cycles.ts';
import { LOCHIA, controlTest, getAge, inLochia, isTeen, teenTest, lastPositive, recentBirth, afterBirth, settling, pillDue, bleedFree } from './cycles.ts';
import { visitSoon } from './visits.ts';
import { kitCard } from './kit.ts';
import { whatsNewCard } from './changelog.ts';
import { periodRecap } from './recap.ts';
import { momentSoon } from './moments.ts';
import { myRemCards } from './myrem.ts';
import { closeSheet, sheetView, S, on, offerUndo, undoable, view, commit, openSheet, toast } from './app.ts';
import { addDays, diff, esc, today, OLD_HOST, NEW_HOME } from './core.ts';
import { icon } from './icons.ts';
import { obj, withObj } from './obj.ts';
import { backupDue, topBar } from './top.ts';
import { tips } from './tips.ts';
import { getLang, t, tn, fmtLong, fmtRange, fmtDM, fmtDMs, fmtTemp, fmtSpan } from './i18n.ts';
import { detailBtn, dropDetail } from './pain.ts';
import { periCard, periFirst } from './peri.ts';
import { homeOrder } from './home.ts';
import { sayBar } from './ask.ts';
import { likely, nextText, signalLine, weekChances } from './chances.ts';
import { fineBtn, quietCard } from './fineday.ts';
import { newerRisk, testRisk, urgentRisk, negSaid } from './risk.ts';
import { confLabel, flowLabel, moodLabel, mucusLabel, painLabel, symLabel } from './labels.ts';
import { visibleAlerts, logAlerts } from './alerts.ts';
import { pearly, setShow, type Show } from './pearls.ts';
import { noNext } from './bleedword.ts';
import * as store from './store.ts';
import { HORMONAL, isEmptyDay, shownMood, type Day, type Flow } from './model.ts';
import { contraReminders, habitsSoon, postpartumMood, postpartumOvulation, pregnancyTools, yearCard, holeLink } from './extras.ts';
import { pearlBtn } from './glyphs.ts';
import { backLine, gestHome, midCard, midUndo } from './ring.ts';
import { emptyState } from './empty.ts';
import { noticedCard } from './noticed.ts';
import { closeOld, likeYesterday, moodList, symList } from './entry.ts';
import { darkCard } from './catalog.ts';
import { protimerCard } from './protimer.ts';
import { treatCard } from './treat.ts';
import { bpCard } from './bp.ts';
import { healthHome } from './health.ts';
import { firstCard, lossCard } from './steps.ts';
import { notYet, talk15, talkTab } from './never.ts';
import { ttcCard } from './ttc.ts';
import { examCard } from './prevention.ts';
import { afterCard, babyQuick, babyRunCard, babyWeek } from './pregnancy.ts';
import { monthlyReminders, phaseLine, pregnancyWeek, pregnancyPlan } from './more.ts';
import { pillPack } from './tools.ts';
import { quickExitBtn } from './safety.ts';
import { reviewCard } from './review.ts';
import { bornBack, bornNote, popOnly, popTaken, POPTEXT, stillLine } from './afterborn.ts';
import { daySlot, ringTouch, weekStrip } from './ringtouch.ts';
import { storiesStrip } from './stories.ts';
import { chancesLine, forecastCard, selfCareCard, weekCard } from './insights.ts';

const tabs = () => [
  ['today', 'today', t('Aujourd\'hui')],
  ['calendar', 'calendar', t('Calendrier')],
  ['history', 'history', t('Suivi')],
  ['explore', 'book', t('Explorer')],
];
export const bg = () => '<div class="bgfx" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';

const screens: Record<string, () => string> = {};
export const screen = (name: string, fn: () => string) => { screens[name] = fn; };

view('shell', () => {
  const nav = tabs().map(([id, ic, label]) => `<button class="tab" data-a="tab" data-tab="${id}" ${S.tab === id ? 'aria-current="page"' : ''}>${icon(ic, 22)}<span>${label}</span></button>`).join('');
  const save = S.unsaved ? `<section class="card glass alert urgent" role="alert"><b>${t('Pas encore enregistré')}</b><p class="small" style="margin:4px 0 8px">${t('Ton téléphone a refusé l\'enregistrement (stockage plein ?). Nacre réessaie toute seule. Garde l\'app ouverte, et crée une sauvegarde pour ne rien perdre.')}</p><button class="link" data-a="open" data-sheet="export">${t('Sauvegarder maintenant')}</button></section>` : '';
  return `${bg()}<main class="wrap" id="main">${save}${screens[S.tab]?.() ?? ''}</main><nav class="tabbar glass" aria-label="${t('Navigation')}">${nav}</nav>${quickExitBtn()}`;
});

/* ---------- Anneau ---------- */
const R = 100, CIRC = 2 * Math.PI * R;
function arc(from: number, to: number, total: number, stroke: string, w = 14, dash = '') {
  const a = Math.max(0, from - 1) / total, b = Math.min(total, to) / total;
  if (b <= a) return '';
  const len = (b - a) * CIRC;
  return `<circle cx="125" cy="125" r="${R}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${dash || `${Math.max(1, len - 4)} ${CIRC}`}" stroke-dashoffset="${-a * CIRC - 2}" transform="rotate(-90 125 125)"/>`;
}
function marker(pos: number, total: number) {
  const ang = (pos / total) * 2 * Math.PI - Math.PI / 2;
  const x = 125 + R * Math.cos(ang), y = 125 + R * Math.sin(ang);
  return `<circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="rgba(80,50,90,.15)"/><circle cx="${x}" cy="${y}" r="5" fill="#2A2530"/>`;
}
/** Rien à placer sur le cercle (bienvenue, stérilet, traitement, après une naissance, pause) : un collier de perles blanches, sans jour marqué (0.163). */
const REST: Show = { key: 'rest', kinds: Array(28).fill('none'), today: -1 };
function ring(inner: string, parts: string, touch: { attrs: string; mark: string } | null = null, show: Show | null = null) {
  const pearls = setShow(touch ? null : show || REST) || (!!touch && pearly());
  return `<div class="ringwrap${pearls ? ' pearls' + (touch || show ? '' : ' rest') : ''}"${touch || pearls ? ' id="ring"' : ''}>
  <svg viewBox="0 0 250 250" width="250" height="250" ${touch ? touch.attrs : 'aria-hidden="true"'}>
    <defs>
      <linearGradient id="gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--gr1)"/><stop offset="1" style="stop-color:var(--gr2)"/></linearGradient>
      <linearGradient id="gf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--gf1)"/><stop offset="1" style="stop-color:var(--gf2)"/></linearGradient>
    </defs>
    <circle cx="125" cy="125" r="${R}" fill="none" stroke="var(--line)" stroke-width="14"/>
    <circle cx="125" cy="125" r="${R + 16}" fill="none" stroke="var(--gb)" stroke-width="1" opacity=".8"/>
    ${parts}${touch ? touch.mark : ''}
  </svg>
  ${pearls && touch ? '<span class="phit"><i></i><i></i></span>' : ''}<div class="disc glass"${touch || pearls ? ' id="rdisc"' : ''}>${inner}</div>
</div>`;
}

/** Un mot au centre du cercle : plus il est long (allemand…), plus il est petit. */
const word = (x: string) => `<span class="n sm${x.length > 13 ? ' xs' : x.length > 8 ? ' s2' : ''}">${x}</span>`;
/** Grossesse : une perle par semaine, jusqu'à 41 ; plaquette, anneau ou patch : une perle par jour, la pause en rose pâle. */
const weeks = (w: number): Show => ({ key: 'preg', kinds: Array.from({ length: 41 }, (_, i) => (i < w ? 'done' : 'none')), today: Math.min(w, 41) - 1 });
const packShow = (k: { day: number; active: number }): Show => ({ key: 'pack' + k.active, kinds: Array.from({ length: Math.max(28, k.active, k.day) }, (_, i) => (i >= k.active ? 'predicted' : i < k.day ? 'done' : 'none')), today: Math.max(1, k.day) - 1 });
function mainVisual() {
  const a = S.a;
  const p = S.state.profile;
  if (a.ptest) return ring(`<span class="k">${t('Test positif')}</span>${word(fmtDMs(a.ptest))}`, '');
  if (a.kind === 'pregnancy') {
    const w = a.pregnancyWeek;
    return ring(w !== null ? `<button class="dopen" data-a="open" data-sheet="pregweek" aria-label="${t('Semaine')} ${w} ${t('de grossesse (SA)')}. ${t('Semaine par semaine')}"><span class="k">${t('Semaine')}</span><span class="n">${w}</span><span class="k">${t('de grossesse (SA)')}</span></button>` : `${word(t('Grossesse'))}`, w !== null ? arc(1, Math.min(w, 41), 41, 'url(#gf)') : '', null, w ? weeks(w) : null);
  }
  if (a.kind === 'postpartum') {
    // Les premiers jours en jours, puis en semaines, puis en mois : « semaine 42 » ne parle à personne.
    const n = p.birth ? diff(p.birth, today()) : null;
    const [v, u] = n === null ? [0, ''] : n < 14 ? [n, tn(n, 'jour', 'jours')] : n < 91 ? [Math.floor(n / 7), t('semaines')] : [monthsSince(p.birth!, today()), t('mois')];
    return ring(n !== null && n >= 0 ? `<span class="n md">${v}</span><span class="k">${u}</span><span class="k">${t('depuis l\'accouchement')}</span>` : `${word(t('Post-partum'))}`, '');
  }
  if (a.kind === 'pack' && a.pack) {
    const k = a.pack;
    const parts = arc(k.active + 1, 28, 28, 'url(#gr)') + arc(1, k.active, 28, 'url(#gf)', 6) + marker(k.day - 0.5, 28);
    return ring(k.inBreak ? `${getLang() === 'de' ? word(t('Semaine de pause')) : `<span class="k">${t('Semaine')}</span>${word(t('de pause'))}`}<span class="k">${t('jour {n}', { n: k.day - k.active })}</span>` : `<span class="k">${p.contra === 'pill' ? t('Comprimé') : t('Jour')}</span><span class="n">${k.day}</span><span class="k">${t('sur {n}', { n: k.active })}</span>`, parts, null, packShow(k));
  }
  // Sans cycle (contraception continue, traitement hormonal) : jours depuis le dernier saignement, plutôt qu'un « jour 153 du cycle ».
  if (a.kind === 'suppressed' && a.lastStart) {
    if (a.inPeriod && a.periodDay) return ring(`<span class="k">${t('Jour')}</span><span class="n">${a.periodDay}</span><span class="k">${t('de saignement')}</span>`, '');
    const n = bleedFree(S.state, a)!.n;
    if (S.state.days[today()]?.flow === 'spotting') return ring(`${word(t('Traces'))}<span class="k">${t('de sang aujourd\'hui')}</span>`, '');
    return ring(`<span class="n md">${n}</span><span class="k">${tn(n, 'jour sans saignement', 'jours sans saignement')}</span>`, '');
  }
  if (a.kind === 'suppressed' && !a.lastStart) {
    return ring(`${word(t('Nacre'))}<span class="k">${noWomb(S.state.profile) && S.state.days[today()]?.flow ? t('Saignement noté') : t('Note un saignement s\'il arrive')}</span>`, '');
  }
  // Après la fin d'une grossesse, un compteur en grand chaque jour pèse plus qu'il n'aide : un mot neutre, dès le premier jour.
  if (a.paused && a.lossAt === a.paused) return ring(`<span class="k">${t('Prévisions')}</span>${word(t('en pause'))}`, '');
  if (a.paused) return ring(`<span class="n md">${diff(a.paused, today())}</span><span class="k">${tn(diff(a.paused, today()), 'jour', 'jours')}</span><span class="k">${t('depuis l\'arrêt')}</span>`, '');
  if (a.cycleDay === null) {
    return ring(`${word(t('Bienvenue'))}<span class="k">${notYet() ? t('Quand elles arriveront, note-les ici') : t('Note tes règles pour commencer')}</span>`, '');
  }
  if (a.kind === 'normal' && a.cycleDay > 90) return ring(`<span class="n md">${a.cycleDay - 1}</span><span class="k">${t('jours')}</span><span class="k">${t('depuis tes règles')}</span>`, '');
  const L = Math.max(a.len, a.cycleDay);
  let parts = '';
  if (a.kind === 'normal') {
    const curPer = a.periods.length && a.periods[a.periods.length - 1].start === a.lastStart ? a.periods[a.periods.length - 1].len : a.periodLen;
    // Pendant les règles : l'arc montre la durée habituelle (sinon, au jour 1, il ferait 1 jour, caché sous le repère).
    parts += arc(1, Math.max(curPer, a.inPeriod ? Math.max(a.periodDay!, a.periodLen) : 0) || a.periodLen, L, 'url(#gr)');
    if (a.fertile && a.lastStart) parts += arc(diff(a.lastStart, a.fertile.from) + 1, diff(a.lastStart, a.fertile.to) + 1, L, 'url(#gf)');
  }
  parts += marker(Math.min(a.cycleDay, L) - 0.5, L);
  const touch = ringTouch(S.state, a);
  return ring(touch?.disc ?? `<span class="k">${t('Jour')}</span><span class="n">${a.cycleDay}</span><span class="k">${t('de ton cycle')}</span>`, parts, touch);
}

const confBars = (c: string) => `<span class="conf" aria-hidden="true">${[0, 1, 2].map((i) => `<i class="${i < ({ high: 3, mid: 2, low: 1 } as any)[c] ? 'on' : ''}"></i>`).join('')}</span>`;

/** Après une naissance : ce qui compte change avec le temps (saignements et signes à connaître, puis rendez-vous, puis retour des règles). */
function after() {
  const { birth: b, loss } = S.state.profile;
  if (!b || b > today()) return `<h3>${t('Quand as-tu accouché ?')}</h3><input class="field" type="date" aria-label="${t('Date de l\'accouchement')}" max="${today()}" data-in="m-birth" data-on="change"><p class="small">${t('Sans cette date, Nacre ne peut pas distinguer les saignements des premières semaines de tes règles.')}</p>`;
  const n = diff(b, today());
  const call = `<button class="link" data-a="open" data-sheet="info" data-page="afterbirth">${t('Quand appeler ?')}</button>`;
  const pop = popOnly(S.state, S.a), back = pop ? POPTEXT() : loss ? t('Tes règles reviendront à leur rythme. Note-les quand elles reviennent : les prévisions repartiront de là.') : t('Tes règles reviendront à leur rythme, souvent plus tard en cas d\'allaitement. Note-les quand elles reviennent : les prévisions repartiront de là.');
  // Grossesse possible dès 21 jours (HAS, ameli, NHS), même sans règles : dit une fois, au moment où ça devient vrai.
  const contra = !loss && !(pop && popTaken(S.state)) && n >= 21 && n < 183 ? `<div class="sep small">${t('Une nouvelle grossesse est possible dès 3 semaines après l\'accouchement, même sans règles et même en allaitant.')} <button class="link" data-a="art-open" data-page="postpartum">${t('En savoir plus')}</button></div>` : '';
  const visit = n >= 28 && n <= 63 ? `<div class="sep small">${t('Une consultation est prévue 6 à 8 semaines après l\'accouchement, avec une sage-femme ou un ou une médecin. C\'est le bon moment pour parler de tout, du corps comme du moral.')}</div>` : '';
  if (n <= LOCHIA) return `<h3>${t('Des saignements sont attendus en ce moment')}</h3><p class="muted">${t('Ce sont le plus souvent les lochies, pas des règles. Elles diminuent peu à peu, souvent pendant 4 à 6 semaines, parfois un peu plus.')}</p>${call}${visit}${contra}`;
  return `<h3>${t('Prévisions en pause')}</h3>${stillLine(S.state)}<p class="muted">${back}</p>${n <= 84 ? call : ''}${visit}${contra}`;
}
const monthsSince = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7)) - (b.slice(8) < a.slice(8) ? 1 : 0);

function nextCard() {
  const a = S.a;
  const T = today();
  if (a.ptest) {
    const bled = Object.keys(S.state.days).some((d) => d > a.ptest! && d <= T && !!S.state.days[d].flow); // un saignement depuis : le bouton pour dire qu'elle s'est arrêtée
    const c = S.state.profile.contra, age = getAge(S.state, T);
    const horm = S.state.profile.mode !== 'hormone' || noWomb(S.state.profile) ? '' : S.state.settings.discreet ? t('Appelle aujourd\'hui la personne qui te suit, avant ta prochaine dose.') : t('Tu prends de la testostérone : appelle aujourd\'hui la personne qui te suit, avant ta prochaine dose. Elle peut nuire au développement du fœtus.');
    const more = c === 'copper' || c === 'hiud' ? t('Tu as un stérilet : appelle aujourd\'hui une sage-femme ou un ou une médecin, même sans douleur. Il faut vérifier où se trouve la grossesse.')
      : HORMONAL.includes(c) ? t('Tu prends une contraception hormonale : demande vite à une sage-femme, à un ou une médecin ou en pharmacie s\'il faut l\'arrêter. L\'avoir prise en début de grossesse n\'est pas connu pour nuire.') : '';
    const extra = [horm, more].filter(Boolean).join(' ');
    // Test de contrôle, encore positif dans les 6 semaines : on ne parle pas de poursuivre une grossesse perdue (0.138).
    if (controlTest(S.state, a, a.ptest) && diff(a.lossAt!, T) <= 42) return `<section class="card glass"><p class="eyebrow">${t('Test de grossesse')}</p><h3>${t('Ton test est encore positif')}</h3><p><b>${t('Après une fin de grossesse récente, il peut rester positif quelques semaines : appelle l\'équipe qui te suit pour savoir quoi faire.')}</b></p>${extra ? `<p>${extra}</p>` : ''}<button class="btn soft" data-a="m-set" data-v="pregnancy">${t('C\'est une nouvelle grossesse')}</button><div class="row between" style="margin-top:10px;flex-wrap:wrap"><button class="link" data-a="open" data-sheet="info" data-page="emergency">${t('Signes d\'urgence')}</button><button class="link" style="color:var(--ink2)" data-a="ptest-off">${t('Ne plus tenir compte de ce test')}</button></div></section>`;
    return `<section class="card glass"><p class="eyebrow">${t('Test de grossesse')}</p><h3>${t('Ton test est positif')}</h3>${a.lossAt && diff(a.lossAt, T) <= 42 ? `<p><b>${t('Après une fin de grossesse récente, il peut rester positif quelques semaines : appelle l\'équipe qui te suit pour savoir quoi faire.')}</b></p>` : ''}${extra ? `<p><b>${extra}</b></p>` : ''}<p class="muted">${S.state.profile.mode === 'conception' ? t('Un test positif se trompe rarement. Prends rendez-vous avec une sage-femme ou un ou une médecin. En attendant, Nacre met ses prévisions en pause.') + ' <b>' + t('Saignement ou mal au ventre : demande un avis le jour même. S\'ils sont forts, appelle le 15 ou le 112.') + '</b>' : t('Un test positif se trompe rarement. Que tu souhaites poursuivre cette grossesse ou non, prends rendez-vous avec une sage-femme ou un ou une médecin. En attendant, Nacre met ses prévisions en pause.')}${age !== null && age < 18 ? ' ' + t('C\'est confidentiel, même avant 18 ans.') : ''}</p>
      ${triggerLine(S.state, T)}<button class="btn soft" data-a="m-set" data-v="pregnancy">${cut(t('Passer en mode grossesse'))}</button>${bled ? `<button class="btn soft" data-a="m-stop">${t('Ma grossesse s\'est arrêtée')}</button>` : ''}
      <div class="row between" style="margin-top:10px;flex-wrap:wrap"><button class="link" data-a="art-open" data-page="earlypreg">${t('Les premiers signes')}</button>${S.state.profile.mode === 'conception' ? `<button class="link" data-a="art-open" data-page="preghealth">${t('Petits maux de grossesse')}</button>` : `<button class="link" data-a="art-open" data-page="ivg">${t('L\'IVG en France')}</button>`}<button class="link" style="color:var(--ink2)" data-a="ptest-off">${t('Ne plus tenir compte de ce test')}</button></div></section>`;
  }
  // Périménopause : au-delà de 60 jours, un « retard de 160 jours » n'aurait aucun sens.
  if (periFirst()) return periCard();
  if (noWomb(S.state.profile)) return wombCard();
  // Mode discret : rien à l'écran ne dit le traitement (0.141).
  if (S.state.profile.mode === 'hormone' && S.state.settings.discreet && !a.inPeriod && (a.kind === 'suppressed' || a.lost || (a.late > 0 && a.kind === 'normal'))) return `<section class="card glass"><h3>${t('Pas de prévision pour l\'instant')}</h3><button class="link" data-a="open" data-sheet="info" data-page="hormone">${t('En savoir plus')}</button></section>`;
  if ((a.kind === 'suppressed' || a.lost) && S.state.profile.mode === 'hormone') {
    return `<section class="card glass"><p class="eyebrow">${t('Traitement hormonal')}</p><h3>${t('Pas de prévision pour l\'instant')}</h3><p class="muted">${t('Avec la testostérone, les saignements s\'espacent puis s\'arrêtent souvent en quelques mois. S\'ils reviennent, note-les : Nacre repartira de là, sans alerte de retard.')}</p><p class="small" style="margin-top:8px"><b>${t('À savoir :')}</b> ${t('la testostérone n\'est pas une contraception. Une grossesse reste possible en cas de rapport pénis-vagin, même sans règles.')}</p><button class="link" data-a="open" data-sheet="info" data-page="hormone">${t('En savoir plus')}</button></section>`;
  }
  if (a.dry) return dryCard();
  if (a.kind === 'suppressed') {
    return `<section class="card glass"><p class="eyebrow">${t('Prévisions')}</p><h3>${t('Pas de prévision avec ta contraception')}</h3><p class="muted">${t('Avec ta contraception, les saignements peuvent être imprévisibles. Tu peux quand même les noter, pour toi ou pour une consultation.')}</p>${gestHome(S.state)}${['pill', 'ring', 'patch'].includes(S.state.profile.contra) && !S.state.profile.regimen ? `<p class="small" style="margin-top:8px">${t('Ta contraception a une semaine de pause ? Indique-le, et Nacre te dira quand tombe ton saignement.')} <button class="link" data-a="open" data-sheet="contra">${t('Ma contraception')}</button></p>` : ''}${S.state.profile.contra === 'pill' ? `<button class="link" data-a="open" data-sheet="urgent" data-what="pill">${t('J\'ai oublié ma pilule')}</button>` : ''}</section>`;
  }
  if (a.kind === 'pregnancy') {
    const ref = a.pregRef;
    const due = ref ? `<h2>${t('Terme estimé : {d}', { d: fmtDM(dueOf(S.state.profile, ref)) })}</h2><p class="small" style="margin:2px 0 10px">${S.state.profile.dueBy ? t('Date donnée par ton suivi.') : getLang() === 'fr' ? t('Calculé depuis le premier jour de tes dernières règles, avec les 41 semaines comptées en France. Beaucoup de pays en comptent 40 : {d}. La date donnée par ton suivi médical fait référence.', { d: fmtDM(addDays(ref, 280)) }) : t('Calculé depuis le premier jour de tes dernières règles (40 semaines). En France, on compte une semaine de plus : {d}. La date donnée par ton suivi médical fait référence.', { d: fmtDM(addDays(ref, 287)) })}</p>` : `<label class="lab" for="m-preg">${t('Premier jour des dernières règles avant la grossesse')}</label><input class="field" type="date" id="m-preg" max="${T}" data-in="m-preg" data-on="change"><p class="small" style="margin:6px 0 12px">${t('Nacre pourra alors afficher la semaine de grossesse et le terme estimé.')}</p>`;
    return `<section class="card glass"><p class="eyebrow">${t('Mon terme')}</p>${due || `<p class="muted">${t('Tu peux continuer à noter tes symptômes. Si tu saignes ou si tu as une douleur forte, demande un avis médical sans attendre.')}</p>`}<div class="row" style="gap:4px 18px;flex-wrap:wrap">${ref ? `<button class="link" data-a="open" data-sheet="mode">${t('Changer la date')}</button> ` : ''}<button class="link" data-a="open" data-sheet="info" data-page="emergency">${t('Signes d\'urgence')}</button></div></section>`;
  }
  // Date connue mais mode déjà changé : pendant 6 semaines, cette carte reste plus juste que « Pas encore de prévision ».
  if (a.kind === 'postpartum' || (inLochia(S.state, T) && (a.kind === 'none' || a.kind === 'normal'))) {
    return `<section class="card glass"><p class="eyebrow">${t('Après l\'accouchement')}</p>${after()}</section>`;
  }
  // Très long retard : une fourchette passée depuis des semaines n'aide plus. On dit depuis quand, et que la date n'est plus prévisible.
  if (a.lost) {
    return `<section class="card glass"><p class="eyebrow">${t('Prochaines règles')}</p><h3>${t('Pas de date possible en ce moment')}</h3><p class="muted">${tn(a.daysSinceLast!, 'Dernières règles il y a {n} jour.', 'Dernières règles il y a {n} jours.')} ${t('Dès qu\'elles reviennent, note-les : les prévisions repartiront de là.')}${S.state.profile.loss || S.state.profile.mode === 'perimenopause' || (getAge(S.state, T) ?? 99) < 15 ? '' : ' ' + t('Si une grossesse est possible, un test peut te donner une réponse.')}</p><button class="link" data-a="open" data-sheet="info" data-page="late">${t('Causes possibles')}</button></section>`;
  }
  if (a.paused && a.kind === 'none') return `<section class="card glass"><p class="eyebrow">${t('Prochaines règles')}</p><h3>${t('Prévisions en pause')}</h3><p class="muted">${a.lossAt === a.paused ? t('Après la fin d\'une grossesse, les règles reviennent souvent en 4 à 8 semaines.') : a.paused === a.dryEnd ? dryBack() : S.state.profile.contraPrev === 'injection' ? t('Après une injection, le retour des règles peut prendre un an, parfois plus.') : t('Après l\'arrêt d\'une contraception hormonale, le retour des règles peut prendre quelques semaines, parfois quelques mois.')} ${t('Dès qu\'elles reviennent, note-les : les prévisions repartiront de là.')} ${backLine(S.state.profile, a.paused, a.lossAt === a.paused)}</p></section>`;
  if (a.kind === 'none' || !a.next) {
    if (a.kind === 'pack') return `<section class="card glass"><p class="eyebrow">${S.state.profile.contra === 'pill' ? t('Ta plaquette') : S.state.profile.contra === 'ring' ? t('Ton anneau') : t('Ton patch')}</p><h3>${S.state.profile.contra === 'pill' ? t('Quand as-tu commencé ta plaquette actuelle ?') : t('Quand l\'as-tu posé ?')}</h3><input class="field" type="date" id="packStart" aria-label="${t('Quand as-tu commencé ta plaquette actuelle ?')}" max="${T}" data-in="pack-start" data-on="change"><p class="small">${t('Ça permet de prévoir ta semaine de pause.')}</p>${S.state.profile.contra === 'pill' ? `<button class="link" data-a="open" data-sheet="urgent" data-what="pill">${t('J\'ai oublié ma pilule')}</button>` : ''}</section>`;
    return `<section class="card glass"><p class="eyebrow">${t('Prochaines règles')}</p>${emptyState('cycle', t('Pas encore de prévision'), t('Note le premier jour de tes règles : Nacre apprendra ton rythme au fil des cycles.'), false)}${talk15()}${notYet() ? (firstCard() ? '' : `<div class="center"><button class="link" data-a="open" data-sheet="first"${talkTab()}>${t('Mes premières règles')}</button></div>`) : `<div class="center"><button class="link" data-a="open" data-sheet="pastp">${t('Ajouter des règles passées')}</button></div>`}</section>`;
  }
  if (a.inPeriod) {
    const cur = (S.state.days[T]?.flow as Flow) || null;
    const chips = (['light', 'medium', 'heavy', 'xheavy'] as Flow[]).map((f) => `<button class="chip rose" data-a="flow-today" data-flow="${f}" aria-pressed="${cur === f}">${flowLabel(f)}</button>`).join('');
    const ask = !cur ? `<p class="muted" style="margin:4px 0 0">${t('Toujours tes règles aujourd\'hui ?')}</p>` : '';
    const odd = visibleAlerts(S.state, a).some((x) => x.id === 'A10' || x.id === 'A17'); // plus d'un an sans règles : un saignement, pas « tes règles »
    const horm = S.state.profile.mode === 'hormone'; // le mot choisi sur le bouton (« J'ai un saignement ») reste le même ensuite
    if (odd || horm) return `<section class="card glass"><p class="eyebrow">${t('Saignement')}</p><h2>${t('Jour {n} de saignement', { n: a.periodDay! })}</h2>${horm && !cur ? `<p class="muted" style="margin:4px 0 0">${t('Toujours un saignement aujourd\'hui ?')}</p>` : ''}<p class="small" style="margin:8px 0">${t('Flux aujourd\'hui')}</p><div class="chips">${chips}</div>${horm ? midUndo(a.lastStart) : ''}</section>`;
    return `<section class="card glass"><p class="eyebrow">${t('Tes règles')}</p><h2>${t('Jour {n} de tes règles', { n: a.periodDay! })}</h2>${ask}<p class="small" style="margin:8px 0">${t('Flux aujourd\'hui')}</p><div class="chips">${chips}</div>${a.upcoming[0] && a.kind === 'normal' && a.next && a.next.from > T ? `<p class="small" style="margin:12px 0 0">${t('Les suivantes : {r}.', { r: fmtRange(a.next.from, a.next.to).replace(/^./, (c) => c.toLowerCase()) })}</p>` : ''}${a.fertile && a.kind === 'normal' && a.fertile.to >= T ? `<p class="small" style="margin:6px 0 0">${t(a.fertileProvisional ? 'Fenêtre fertile provisoire : {r}' : 'Fenêtre fertile estimée : {r}', { r: fmtRange(a.fertile.from, a.fertile.to).replace(/^./, (c) => c.toLowerCase()) })}</p>` : ''}${midUndo(a.lastStart)}</section>`;
  }
  // Testostérone : des règles qui s'espacent sont attendues. Ni retard, ni pourcentages.
  if (a.late > 0 && a.kind === 'normal' && S.state.profile.mode === 'hormone') {
    const n = a.daysSinceLast!;
    return `<section class="card glass"><p class="eyebrow">${t('Traitement hormonal')}</p><h2>${tn(n, '{n} jour depuis tes dernières règles', '{n} jours depuis tes dernières règles')}</h2><p class="muted" style="margin:4px 0 8px">${t('Avec la testostérone, les saignements s\'espacent puis s\'arrêtent souvent en quelques mois. S\'ils reviennent, note-les : Nacre repartira de là, sans alerte de retard.')}</p><p class="small" style="margin:0 0 8px">${t('Ce n\'est pas une contraception : si une grossesse est possible, fais un test.')}</p><button class="link" data-a="open" data-sheet="info" data-page="hormone">${t('En savoir plus')}</button></section>`;
  }
  // Premières années, ou retour après une naissance : pas de « retard » en orange ni de dates déjà passées, le nombre de jours et ce qu'il veut dire.
  if (a.late > 0 && a.kind === 'normal' && settling(S.state, a)) {
    const teen = isTeen(S.state, T), n = a.daysSinceLast!, gone = !!S.state.profile.loss && !teen; // « J'ai perdu mon bébé » : ni bébé, ni allaitement, ni nouvelle grossesse
    return `<section class="card glass"><p class="eyebrow">${t('Prochaines règles')}</p><h2>${tn(n, '{n} jour depuis tes dernières règles', '{n} jours depuis tes dernières règles')}</h2><p class="muted" style="margin:4px 0 8px">${teen ? t('Les premières années, les cycles sont souvent irréguliers : de 21 à 45 jours, le temps que le corps trouve son rythme. Si tu passes 3 mois sans règles, parles-en à un ou une médecin.') : gone ? t('Tes cycles peuvent mettre du temps à se remettre en place. Nacre retrouvera ton rythme au fil des mois.') : t('Les premiers cycles après une naissance sont souvent irréguliers, surtout en allaitant. Nacre retrouvera ton rythme au fil des mois.')}${gone ? '' : !teen || (getAge(S.state, T) ?? 0) >= 15 ? ' ' + t('Si une grossesse est possible, un test peut te donner une réponse.') : ''}</p>${gone ? '' : `<button class="link" data-a="open" ${teen ? 'data-sheet="first"' : 'data-sheet="info" data-page="postpartum"'}>${t('En savoir plus')}</button>`}</section>`;
  }
  let when: string;
  const d1 = diff(T, a.next.from), d2 = diff(T, a.next.to);
  if (a.late > 0 && S.state.profile.mode === 'perimenopause') when = t('Elles tardent : à cette période, les cycles s\'espacent souvent.');
  else if (a.late > 0) when = `<span style="color:var(--amber-tx);font-weight:600">${tn(a.late, 'En retard de {n} jour par rapport à la fourchette', 'En retard de {n} jours par rapport à la fourchette')}</span> · <button class="link" data-a="open" data-sheet="info" data-page="late">${t('Causes possibles')}</button>`;
  else if (d1 <= 0) when = d2 >= 3 && a.dist && a.lastStart && (a.dist[diff(a.lastStart, T)] || 0) < 0.05 ? t('Elles peuvent arriver d\'ici le {d}', { d: fmtDM(a.next.to) }) : t('Elles peuvent arriver d\'un jour à l\'autre');
  else when = t('Dans {a} à {b} jours', { a: d1, b: d2 });
  const title = a.kind === 'pack' ? t('Saignement de pause attendu') : a.late > 0 && a.kind === 'normal' && S.state.profile.mode !== 'perimenopause' ? t('Tes règles étaient attendues') : t('Prochaines règles'), peri = a.late > 0 && a.kind === 'normal' && S.state.profile.mode === 'perimenopause' && a.daysSinceLast !== null; // des dates passées depuis des semaines se lisent comme une panne
  const wide = a.wide ? `<p class="small" style="margin-top:8px">${t('Cycles très variables : prévision large.')}</p>` : '';
  // Les premières années, un « retard » n'a pas le même sens : on le dit au lieu d'inquiéter.
  const young = a.late > 0 && isTeen(S.state, T) ? `<p class="small" style="margin-top:8px">${t('Les premières années, les cycles sont souvent irréguliers : de 21 à 45 jours, le temps que le corps trouve son rythme. Si tu passes 3 mois sans règles, parles-en à un ou une médecin.')}${(getAge(S.state, T) ?? 0) >= 15 ? ' ' + t('Si une grossesse est possible, un test peut te donner une réponse.') : ''}</p>` : '';
  const test15 = !young && teenTest(S.state, a) ? `<p class="small" style="margin-top:8px">${t('Si une grossesse est possible, un test peut te donner une réponse.')}</p>` : '';
  let fert = '';
  // 0.70.16 : en retard, une fenêtre déjà passée n'apporte rien (et le cycle a pu se décaler) : on ne la répète pas.
  if (a.fertile && a.kind === 'normal' && !(a.late > 0 && a.fertile.to < T && !a.ovuConfirmed)) {
    const past = a.fertile.to < T;
    fert = past && a.ovuConfirmed
      ? `<div class="sep small">${t('Ovulation probablement passée (montée de température le {d}).', { d: fmtDM(addDays(a.ovuConfirmed, 1)) })}</div>`
      : `<div class="sep small">${t(a.fertileProvisional ? 'Fenêtre fertile provisoire : {r}' : 'Fenêtre fertile estimée : {r}', { r: fmtRange(a.fertile.from, a.fertile.to).replace(/^./, (c) => c.toLowerCase()) })}${a.fertileProvisional ? `<br><span style="color:var(--ink3)">${a.used.length ? t('Calculée sur un seul cycle : elle s\'affinera dès le deuxième.') : t('Calculée sans historique : elle s\'affinera après 2 cycles complets notés.')}</span><br><button class="link" data-a="open" data-sheet="pastp">${t('Ajouter des règles passées')}</button>` : ''}</div>`;
  }
  // Fenêtre fertile activée mais pas affichée : on dit pourquoi.
  if (!a.fertile && S.state.settings.fertile && a.kind === 'normal') {
    const why = ({ born: t('Fenêtre fertile masquée : Nacre l\'estimera après un premier cycle complet depuis l\'accouchement.') + (S.state.profile.loss ? '' : ' ' + t('Une grossesse est possible à tout moment d\'ici là.')), wide: t('Fenêtre fertile masquée : tes cycles varient trop pour l\'estimer sans risque de se tromper.'), peri: t('Fenêtre fertile masquée en périménopause : l\'ovulation devient trop irrégulière pour l\'estimer.'), hormone: S.state.settings.discreet ? t('Fenêtre fertile masquée : Nacre ne peut pas l\'estimer dans ta situation. Une ovulation reste possible.') : t('Fenêtre fertile masquée : avec un traitement hormonal, l\'ovulation n\'est pas estimable. Elle reste possible.') } as Record<string, string>)[a.fertileReason || ''];
    if (why) fert = `<div class="sep small">${why}</div>`;
  }
  let modeInfo = '';
  const pm = S.state.profile.mode;
  if (pm === 'perimenopause' && a.daysSinceLast !== null) {
    modeInfo = `<div class="sep small">${tn(a.daysSinceLast, 'Dernières règles il y a {n} jour.', 'Dernières règles il y a {n} jours.')}${a.daysSinceLast >= 60 ? ' ' + t('On parle de ménopause après 12 mois consécutifs sans règles.') : ''} <button class="link" data-a="open" data-sheet="perilog">${t('Mes signes')}</button></div>`;
  }
  if (pm === 'conception' && a.fertile) {
    if (T >= a.fertile.from && T <= a.fertile.to && !phaseLine(S.state, a)) modeInfo = `<div class="sep small" style="color:var(--lilac-tx);font-weight:600">${t('Tu es dans ta fenêtre fertile estimée.')}</div>`;
    modeInfo += chancesLine(S.state, a);
    const clash = ovuNote(S.state, a);
    if (clash) modeInfo += `<div class="small" style="margin-top:6px">${clash}</div>`;
    else if (a.lhPositive) modeInfo += `<div class="small" style="margin-top:6px">${diff(a.lhPositive, T) > 2 ? t('Test d\'ovulation positif le {d} : ovulation estimée vers le {e}.', { d: fmtDM(a.lhPositive), e: fmtDM(addDays(a.lhPositive, 1)) }) : t('Test d\'ovulation positif le {d} : ovulation probable dans les 1 à 2 jours.', { d: fmtDM(a.lhPositive) })}</div>`;
  }
  // Dans la fenêtre : une seule ligne, avec les dates et le lien (la phase répétait la même chose juste au-dessus).
  let phase = phaseLine(S.state, a);
  if (phase && a.fertile && !a.ovuConfirmed && fert.startsWith('<div class="sep small">') && T >= a.fertile.from && T <= a.fertile.to) {
    phase = '';
    fert = `<div class="sep small phl"><span>${fert.slice('<div class="sep small">'.length, -'</div>'.length)}</span> <button class="link" data-a="open" data-sheet="cyclelab">${t('Voir ce qui se passe')}</button></div>`;
  }
  const recent = a.recentStop ? `<p class="small" style="margin-top:8px">${t('Ton cycle peut mettre quelques mois à se stabiliser après l\'arrêt d\'une contraception hormonale.')}</p>` : '';
  return `<section class="card glass">
    <p class="eyebrow">${title}</p>
    <h2>${peri ? tn(a.daysSinceLast!, '{n} jour depuis tes dernières règles', '{n} jours depuis tes dernières règles') : nextText(a)}</h2>
    <p class="muted" style="margin:2px 0 10px">${when}</p>
    <div class="row between"><span class="small" style="color:var(--ink2);font-weight:550">${confBars(a.confidence)}${confLabel(a.confidence)}</span><button class="link" data-a="open" data-sheet="why">${t('Pourquoi ?')}</button></div>
    ${a.kind === 'pack' ? gestHome(S.state) : ''}${phase}${young}${test15}${wide}${recent}${a.signal ? `<p class="small" style="margin-top:8px">${signalLine(a)}</p>` : ''}${afterBirth(S.state, a) || S.state.profile.mode === 'hormone' ? '' : weekChances(a)}${fert}${modeInfo}
  </section>`;
}

/** Une prévision ordinaire tient sur une ligne ; le détail est dans la fiche « Prévisions ». Tout ce qui demande plus (retard, test positif, grossesse, contraception sans cycle, anneau ou patch à changer, projet bébé…) garde sa carte entière. */
function lineOk(): boolean {
  const s = S.state, a = S.a, p = s.profile, T = today();
  if (a.ptest || !a.next || !['normal', 'pack'].includes(a.kind) || a.lost || a.dry || periFirst() || noWomb(p) || p.mode === 'conception' || inLochia(s, T)) return false;
  if (a.kind === 'pack' && gestHome(s)) return false;
  if (!a.fertile && ['born', 'hormone'].includes(a.fertileReason || '') && s.settings.fertile) return false; // « une grossesse est possible » reste écrit
  if (teenTest(s, a) || a.signal) return false; // « un test peut te donner une réponse », ou un signe qui change la prévision
  if (a.inPeriod) return p.mode !== 'hormone' && !s.settings.homeOff?.includes('quick') && !visibleAlerts(s, a).some((x) => x.id === 'A10' || x.id === 'A17');
  return a.late <= 0 && a.next.to >= T;
}
const nbs = (x: string, y: string) => fmtSpan(x, y).replace(/ /g, '\u00a0'); // « 7 – 11 janv. » ne se coupe pas entre le jour et le mois
function nextLine(): string {
  const a = S.a, T = today(), n = a.next!, d1 = diff(T, n.from), d2 = diff(T, n.to), dates = `<i class="dot rose"></i>${nbs(n.from, n.to)}`;
  const fert = a.fertile && a.kind === 'normal' && a.fertile.to >= T ? `<span><i class="dot lilac"></i>${a.fertileProvisional ? t('Fenêtre fertile provisoire') : t('Fertile (estimé) : {d}', { d: nbs(a.fertile.from, a.fertile.to) })}</span>` : '';
  const [title, sub] = a.inPeriod ? [t('Jour {n} de tes règles', { n: a.periodDay! }), (a.kind === 'normal' && n.from > T ? `<span>${t('Prochaines règles : {d}', { d: nbs(n.from, n.to) })}</span>` : '') + fert]
    : a.kind === 'pack' ? [t('Saignement de pause attendu'), `<span>${dates}</span>`]
    : d1 <= 0 ? [t('Tes règles peuvent arriver'), `<span>${t('D\'ici le {d}', { d: fmtDM(n.to) })}</span>`]
    : [d1 === d2 ? tn(d1, 'Règles dans {n} jour', 'Règles dans {n} jours') : t('Règles dans {a} à {b} jours', { a: d1, b: d2 }), `<span>${a.wide ? t('Prévision large : {d}', { d: nbs(n.from, n.to) }) : dates}</span>${fert}`];
  return `<button class="prv glass" data-a="open" data-sheet="previsions">${obj('goutte', 44)}<span class="lt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${icon('chev', 18, 'chev')}</button>`;
}
sheetView('previsions', () => {
  const s = S.state, a = S.a, week = s.settings.homeOff?.includes('forecast') ? '' : weekCard(s, a) || forecastCard(s, a);
  return `<h2>${t('Prévisions')}</h2>${nextCard()}${bornNote()}${week}<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});
/** Pendant les règles : le flux du jour, dans la carte de saisie. */
function flowRow(): string {
  if (!S.a.inPeriod || !lineOk()) return '';
  const cur = S.state.days[today()]?.flow;
  return `<p class="qlab">${icon('drop', 15)}${cur ? t('Flux aujourd\'hui') : t('Toujours tes règles aujourd\'hui ?')}</p><div class="chips flowq">${(['light', 'medium', 'heavy', 'xheavy'] as Flow[]).map((f) => `<button class="chip rose" data-a="flow-today" data-flow="${f}" aria-pressed="${cur === f}">${flowLabel(f)}</button>`).join('')}</div>${midUndo(S.a.lastStart)}`;
}

function alertsHtml() {
  // Périménopause : le compteur « mois sans règles » dit déjà la même chose que l'alerte.
  const list = visibleAlerts(S.state, S.a).filter((x) => !(x.id === 'A7' && !x.urgent && periFirst()));
  if (logAlerts(S.state, list)) store.save(S.state);
  return list.map((x) => `<section class="card glass alert ${x.urgent ? 'urgent' : ''}" role="note">
    <h3 aria-level="2">${t(x.title)}</h3><p class="muted" style="margin:0">${t(x.text, x.p)}${x.more ? ' ' + t(x.more) : ''}</p>${x.urgent && (x.link === 'emergency' || x.link === 'afterbirth') ? `<div style="margin-top:10px">${telBtns()}</div>` : ''}
    <div class="row">${x.link ? `<button class="link" data-a="open" data-sheet="info" data-page="${x.link}">${x.link === 'late' ? t('Causes possibles') : x.link === 'heavy' ? t('En savoir plus') : x.link === 'hormone' ? t('En savoir plus') : x.link === 'afterbirth' ? t('Quand appeler ?') : t('Signes d\'urgence')}</button>` : ''}${['A1', 'A2', 'A3', 'A5', 'A8', 'A9'].includes(x.id) ? `<button class="link" data-a="open" data-sheet="report">${t('Préparer le rapport')}</button>` : ''}<button class="link" data-a="alert-close" data-id="${x.id}" data-key="${x.key}" style="color:var(--ink2)">${t('Fermer')}</button></div>
  </section>`).join('');
}

function remindersHtml() {
  const s = S.state, a = S.a, T = today();
  let out = '';
  if (OLD_HOST) {
    out += `<section class="card glass alert"><b>${t('Nacre déménage')}</b>
      <p class="small" style="margin:6px 0 12px">${t('Nacre a maintenant sa propre adresse, séparée des autres apps, pour mieux protéger tes données. 1. Crée une sauvegarde. 2. Ouvre la nouvelle adresse et installe-la. 3. Restaure ta sauvegarde (« Reprendre mon historique »).')}</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-a="open" data-sheet="export">${t('1. Sauvegarder')}</button><a class="btn soft" style="text-decoration:none" href="${NEW_HOME}" target="_blank" rel="noopener">${t('2. Ouvrir la nouvelle adresse')}</a></div></section>`;
  }
  out += midCard(s, a) + healthHome();
  // Pilule du jour (plaquette en cours, hors pause).
  const bornPill = s.profile.contra === 'pill' && (a.kind === 'postpartum' ? pillDue(s.profile, T) || (s.profile.regimen === 'cont' && !s.profile.packStart) : a.kind === 'suppressed' && s.profile.regimen === 'cont' && !!s.profile.birth && diff(s.profile.birth, T) <= 365 && (!s.profile.packStart || pillDue(s.profile, T))) /* sans pause : la carte ne s'arrête plus au premier saignement (0.125) */; // la pilule commence souvent avant le retour des règles
  if (s.settings.remind.pill && !a.ptest && ((a.kind === 'pack' && a.pack && !a.pack.inBreak) || bornPill) && s.profile.contra === 'pill') {
    const v = s.days[T]?.pill;
    out += `<section class="card glass alert info"><div class="row"><span class="grow"><b>${a.pack?.day === 1 && s.profile.packStart !== T ? t('Nouvelle plaquette aujourd\'hui') : t('Pilule du jour')}</b><br><span class="small">${v === 'taken' ? t('Prise, bravo.') : v === 'missed' ? t('Oubliée : regarde ce qu\'il faut faire ci-dessous.') : t('As-tu pris ta pilule aujourd\'hui ?')}</span></span></div>
    <div class="chips" style="margin-top:10px"><button class="chip" data-a="pill" data-v="taken" aria-pressed="${v === 'taken'}">${icon('check', 18)}${t('Prise')}</button><button class="chip" data-a="pill" data-v="missed" aria-pressed="${v === 'missed'}">${t('Oubliée')}</button></div>${pillPack(s, a)}</section>`;
  }
  // Oubli noté ces 6 derniers jours : la consigne ne disparaît pas avec la fiche (0.120).
  if (s.profile.contra === 'pill' && !a.ptest && a.kind !== 'pregnancy') {
    const m = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(T, -i)).find((d) => s.days[d]?.pill === 'missed');
    if (m && (s.settings.missSeen || '') < m) out += `<section class="card glass alert info"><b>${t('Oubli de pilule noté le {d}', { d: fmtDM(m) })}</b><p class="small" style="margin:4px 0 8px">${t('Plus de 12 heures de retard, ou 3 heures avec certaines pilules ? Préservatif jusqu\'au {d}. Un rapport dans les 5 jours avant l\'oubli, ou depuis ? Une contraception d\'urgence peut être utile.', { d: fmtDM(addDays(m, 7)) })}</p><div class="row between"><button class="link" data-a="open" data-sheet="urgent" data-what="pill">${t('Voir quoi faire')}</button><button class="link" data-a="miss-hide" data-v="${m}">${t('Masquer')}</button></div></section>`;
  }
  // Pause entre deux plaquettes : quand reprendre, et le geste pour le dire (0.119). Une pause trop longue compte comme un oubli.
  if (s.settings.remind.pill && a.kind === 'pack' && a.pack?.inBreak && s.profile.contra === 'pill' && !a.ptest) {
    const at = addDays(a.pack.breakEnd, 1), left = diff(T, at), n = 28 - a.pack.active, late = lateMiss(s, a.pack.breakStart);
    // Un oubli dans les 7 derniers comprimés : la pause allongerait l'arrêt (HAS : enchaîner sans pause).
    const head = late ? t('Nouvelle plaquette aujourd\'hui, sans pause') : left === 1 ? t('Demain : nouvelle plaquette') : t('Nouvelle plaquette le {d}', { d: fmtDM(at) });
    const text = late ? t('Tu as noté un oubli dans les 7 derniers comprimés. Si le retard dépassait 12 heures, commence-la tout de suite : une pause ferait baisser la protection.') : t('Pas plus de {n} jours sans comprimé actif : au-delà, la protection baisse. Commencer plus tôt ne la fait pas baisser.', { n });
    out += `<section class="card glass alert info"><b>${head}</b><p class="small" style="margin:4px 0 8px">${text}</p><div class="chips"><button class="chip" data-a="ct-new">${icon('check', 16)} ${t('Je la commence aujourd\'hui')}</button><button class="link" data-a="open" data-sheet="${late ? 'urgent" data-what="pill' : 'contra'}">${late ? t('Voir quoi faire') : t('Un autre jour')}</button></div></section>`;
  }
  // Pilule d'hier pas notée : un geste, sans ouvrir la fiche.
  { const Y = addDays(T, -1), p0 = s.profile.packStart; if (s.settings.remind.pill && !a.ptest && a.kind === 'pack' && a.pack && s.profile.contra === 'pill' && a.pack.day >= 2 && a.pack.day - 1 <= a.pack.active && p0 && p0 <= Y && !s.days[Y]?.pill && Object.keys(s.days).some((x) => x < Y && x >= addDays(T, -14) && s.days[x].pill)) out += `<section class="card glass alert info"><b>${t('Et la pilule d\'hier ?')}</b><div class="chips" style="margin-top:10px"><button class="chip" data-a="pill" data-d="${Y}" data-v="taken">${icon('check', 18)}${t('Prise')}</button><button class="chip" data-a="pill" data-d="${Y}" data-v="missed">${t('Oubliée')}</button></div></section>`; }
  // Règles bientôt.
  // Cycles irréguliers : trois semaines après un rapport noté, un test est fiable, sans attendre la fin d'une fourchette large.
  const testNow = !!a.lastStart && (a.daysSinceLast ?? 0) >= 30 && Object.keys(s.days).some((d) => d > a.lastStart! && diff(d, T) >= 21 && diff(d, T) <= 45 && s.days[d].sex === 'unprotected') && !Object.keys(s.days).some((d) => diff(d, T) <= 5 && d <= T && s.days[d].ptest);
  // Rapport non protégé noté : les 5 premiers jours, quoi faire ; trois semaines après, un test est fiable (0.118). Deux cartes, deux « Masquer ».
  {
    const u = urgentRisk(s, a), r = testRisk(s, a), head = (d: string) => (s.settings.discreet ? '' : `<b>${t('Rapport non protégé noté le {d}', { d: fmtDM(d) })}</b>`), hide = (k: string, d: string) => `<button class="link" data-a="risk-hide" data-k="${k}" data-v="${d}">${t('Masquer')}</button>`;
    if (u && (s.settings.riskSeen || '') < u) out += `<section class="card glass alert info">${head(u)}<p class="small" style="margin:4px 0 8px">${injNext(s.profile) && u > injNext(s.profile) ? t('Ton injection était prévue le {d}. Si elle n\'est pas faite, demande aujourd\'hui en pharmacie si une contraception d\'urgence est utile : elle est possible jusqu\'à 5 jours après le rapport. Déjà refaite ? Mets sa date à jour.', { d: fmtDM(injNext(s.profile)) }) : t('Si tu ne souhaites pas de grossesse : une contraception d\'urgence est possible jusqu\'à 5 jours après. Plus elle est prise tôt, plus elle est efficace.')}</p><div class="row between"><button class="link" data-a="open" data-sheet="urgent" data-what="sex">${t('Voir quoi faire')}</button>${hide('u', u)}</div></section>`;
    if (r && !a.inPeriod && (s.settings.testSeen || '') < r.d && !visibleAlerts(s, a).some((x) => x.id === 'A6')) out += `<section class="card glass alert info">${head(r.d)}<p class="small" style="margin:4px 0 8px">${t('Un rapport est noté il y a plus de 3 semaines : un test de grossesse est fiable maintenant.')}${r.more ? ` ${t('Il ne dit rien des rapports plus récents.')}` : ''}</p>${holeLink(s.profile)}<div class="chips"><button class="chip" data-a="q-one" data-f="ptest" data-v="neg">${t('Négatif')}</button><button class="chip" data-a="q-one" data-f="ptest" data-v="pos">${t('Positif')}</button>${hide('t', r.d)}</div></section>`;
  }
  // Projet bébé, règles attendues ou en retard : le test se fait maintenant, et se note ici. Reproposé deux jours après un négatif.
  if (s.profile.mode === 'conception' && a.kind === 'normal' && !a.inPeriod && !a.ptest && (a.late >= 1 || testNow) && a.late <= 30 && ![0, 1].some((n) => s.days[addDays(T, -n)]?.ptest)) out += `<section class="card glass alert info"><b>${t('Tu peux faire un test')}</b><p class="small" style="margin:4px 0 8px">${a.late >= 1 ? t('Tes règles étaient attendues : un test de grossesse est fiable maintenant. Un résultat négatif trop tôt peut se tromper.') : t('Un rapport est noté il y a plus de 3 semaines : un test de grossesse est fiable maintenant.')} ${t('En PMA, fais-le à la date donnée par ton centre.')}</p><div class="chips"><button class="chip" data-a="q-one" data-f="ptest" data-v="neg">${t('Négatif')}</button><button class="chip" data-a="q-one" data-f="ptest" data-v="pos">${t('Positif')}</button></div></section>`;
  // Test négatif noté ces 3 derniers jours, règles toujours pas là : quoi faire ensuite.
  const neg = negSaid(s, a);
  if (neg) out += `<section class="card glass alert info"><b>${t('Test négatif noté')}</b><p class="small" style="margin:4px 0 0">${neg === 'sure' ? t('Fait plus de 3 semaines après le rapport noté, il est fiable. Si tes règles ne viennent toujours pas, parles-en à un ou une médecin, ou à une sage-femme.')
    : neg === 'again' ? t('Fait bien après la date attendue, il est le plus souvent juste. Si tes règles ne viennent toujours pas, parles-en à une sage-femme ou à un ou une médecin : un retard a beaucoup d\'autres causes.')
      : neg === 'late' ? t('Fait après la date attendue, il est plutôt fiable. Si tes règles ne viennent pas, refais-en un dans quelques jours.')
        : neg === 'unsure' ? t('Il est fiable si ton dernier rapport non protégé date d\'au moins 3 semaines. Plus récent ? Refais-en un 3 semaines après. Un deuxième test négatif et toujours pas de règles : parles-en à un ou une professionnelle de santé.')
          : t('Fait trop tôt, il peut se tromper. Si tes règles ne viennent pas, refais-en un dans quelques jours.')}${neg !== 'early' && newerRisk(s, a) ? ' ' + t('Il ne dit rien des rapports plus récents.') : ''}</p></section>`;
  out += lossCard() + firstCard() + babyRunCard() + protimerCard() + treatCard() + ttcCard(s, a) + visitSoon() + momentSoon(a) + myRemCards() + contraReminders(s, a) + monthlyReminders(s, a) + hardCard(s, a) + postpartumOvulation(s) + postpartumMood(s) + bornBack();
  // Première fois que la fenêtre fertile s'affiche.
  if (a.fertile && !s.settings.fertileAck) {
    out += `<section class="card glass alert info"><b>${t('Fenêtre fertile estimée')}</b><p class="small" style="margin:4px 0 8px">${s.profile.mode === 'conception' ? a.fertileProvisional && !a.used.length ? t('C\'est une première estimation, faite sans historique. Des rapports tous les 2 à 3 jours couvrent bien toute la fenêtre : pas besoin de viser un jour précis.') : t('C\'est une estimation à partir de tes cycles. Des rapports tous les 2 à 3 jours couvrent bien toute la fenêtre : pas besoin de viser un jour précis.') : a.fertileProvisional && !a.used.length ? t('C\'est une première estimation, faite sans historique. Elle ne protège pas d\'une grossesse : ne l\'utilise pas comme contraception. En dehors de la fenêtre, il n\'y a pas de « jours sûrs ».') : t('C\'est une estimation à partir de tes cycles. Elle ne protège pas d\'une grossesse : ne l\'utilise pas comme contraception. En dehors de la fenêtre, il n\'y a pas de « jours sûrs ».')}</p><div class="row"><button class="link" data-a="fertile-ack">${t('J\'ai compris')}</button><button class="link" style="color:var(--ink2)" data-a="fertile-off">${t('Ne pas l\'afficher')}</button></div></section>`;
  }
  return out;
}

/** « Tes règles pourraient commencer ces jours-ci », avec le kit à préparer. */
function soonCard(): string {
  const s = S.state, a = S.a, T = today();
  let out = '';
  if (s.settings.remind.period && s.profile.mode !== 'conception' && a.kind === 'normal' && a.next && !a.inPeriod && a.late === 0) {
    const at = likely(a), from = addDays(at, -s.settings.remind.periodDays);
    // Prévision large : pas de date « sans doute vers le… », et trois jours seulement, pas deux semaines (0.131).
    if (a.wide) { if (T >= from && T <= addDays(from, 2)) out += `<section class="card glass alert info"><b>${t('Petit rappel')}</b><p class="small" style="margin:4px 0 8px">${t('Tes règles peuvent revenir n\'importe quand dans les prochaines semaines : garde ton kit prêt.')}</p>${kitCard(a.next.from)}</section>`; }
    else if (T >= addDays(at, -s.settings.remind.periodDays) && T <= (a.center && a.center > at ? a.center : at)) out += `<section class="card glass alert info"><b>${t('Petit rappel')}</b><p class="small" style="margin:4px 0 8px">${t('Tes règles pourraient commencer ces jours-ci, sans doute vers le {d}.', { d: fmtDM(a.center || at) })}</p>${kitCard(a.next.from)}</section>`;
  }
  return out;
}
/** Utile, jamais urgent : une seule carte sur l'accueil, les autres dans la fiche « À savoir » (0.157). Les alertes santé et les rappels qui demandent un geste n'y passent jamais. */
export function tipCards(): string[] {
  const s = S.state, a = S.a, off = s.settings.homeOff || [], show = (k: string) => !off.includes(k);
  const backup = backupDue() ? withObj('coffre', `<section class="card glass alert info"><b>${t('Pense à ta sauvegarde')}</b><p class="small" style="margin:4px 0 8px">${t('Tes données sont seulement sur ce téléphone. Une sauvegarde chiffrée te protège si tu le perds ou le changes.')}</p><div class="row"><button class="link" data-a="open" data-sheet="export">${t('Sauvegarder maintenant')}</button><button class="link" style="color:var(--ink2)" data-a="export-snooze">${t('Plus tard')}</button></div></section>`) : '';
  const week = lineOk() || off.includes('forecast') ? '' : weekCard(s, a) || forecastCard(s, a);
  return [soonCard(), periodRecap(), reviewCard(s), quietCard(s, a), week, whatsNewCard(), show('care') ? selfCareCard(s, a) : '', show('noticed') ? noticedCard(s, a) : '', backup, examCard(), week ? '' : habitsSoon(s, a), yearCard(s, a)].filter(Boolean);
}

/** Les règles sont-elles encore loin ? (avant la veille de la fourchette, ou milieu de plaquette) Sans prévision : non. Le bouton du soir garde ainsi sa place presque tout le cycle. */
const startFar = (a: Analysis) => a.kind === 'pack' ? !!a.pack && !a.pack.inBreak && a.pack.day > 7 && a.pack.active - a.pack.day > 4
  : a.kind === 'normal' && !!a.next && !a.late && !a.lost && !a.ptest && diff(a.today, a.next.from) > 1;
screen('today', () => {
  const s = S.state, a = S.a, T = today();
  const head = topBar(t('Aujourd\'hui'), (s.settings.textSize || 0) >= 2 ? fmtDM(T) : fmtLong(T));
  const line = lineOk(), cyc = a.kind === 'normal' && a.cycleDay !== null && a.cycleDay <= 90 && !a.ptest;
  // Les couleurs du cercle sont dites par la ligne de prévision ; sans elle, par la légende.
  const order = homeOrder(s).filter((k) => !s.settings.homeOff?.includes(k)), first = order[0] === 'next';
  const legend = cyc && !(line && first) ? `<div class="legend glass"><span><i class="dot rose"></i>${noNext(s, a) || (a.inPeriod && s.profile.mode === 'hormone') ? t('Saignement') : a.next && !a.inPeriod && !a.lost && !a.late ? t('Règles attendues : {d}', { d: nbs(a.next.from, a.next.to) }) : a.inPeriod && !a.lost && a.next && a.next.from > T ? t('Prochaines règles : {d}', { d: nbs(a.next.from, a.next.to) }) : t('Règles')}</span>${a.fertile ? `<span><i class="dot lilac"></i>${a.fertileProvisional ? t('Fenêtre fertile provisoire') : a.fertile.to < T ? t('Fenêtre fertile estimée') : t('Fertile (estimé) : {d}', { d: nbs(a.fertile.from, a.fertile.to) })}</span>` : ''}</div>` : '', strip = cyc ? weekStrip(s, a) + daySlot(s, a) : '';
  let mainBtn = '';
  const pop = popOnly(s, a), bare = pop || a.kind === 'suppressed' || s.profile.mode === 'hormone'; // contraception sans cycle : un saignement, pas des règles
  if (a.kind !== 'pregnancy') {
    mainBtn = a.inPeriod && !a.ptest
      // Le premier jour, il y a surtout à noter ; la fin passe devant quand elle approche (0.107).
      ? (a.periodDay! >= Math.max(3, a.periodLen - 1) ? `<button class="btn" data-a="period-end">${bare ? t('Mon saignement est fini') : t('Mes règles sont finies')}</button><button class="btn soft" data-a="open" data-sheet="day" data-date="${T}">${t('Noter ma journée')}</button>` : `<button class="btn" data-a="open" data-sheet="day" data-date="${T}">${t('Noter ma journée')}</button><button class="btn soft" data-a="period-end">${bare ? t('Mon saignement est fini') : t('Mes règles sont finies')}</button>`)
      : (inLochia(s, T) && a.kind !== 'pack') || a.ptest || (a.lossAt && a.paused === a.lossAt && diff(a.lossAt, T) <= 21) ? `<button class="btn" data-a="open" data-sheet="day" data-date="${T}">${t('Noter ma journée')}</button>`
      // Loin des règles attendues : le geste du jour est de noter sa journée. Le début des règles reste juste dessous, avec une confirmation (0.95).
      : startFar(a) ? `<button class="btn" data-a="open" data-sheet="day" data-date="${T}">${t('Noter ma journée')}</button><button class="btn soft" data-a="go-start">${bare ? t('J\'ai un saignement') : t('Mes règles ont commencé')}</button>`
      : pop || ((s.profile.mode === 'hormone' || a.dry) && a.kind === 'suppressed') ? `<button class="btn" data-a="open" data-sheet="day" data-date="${T}">${t('Noter ma journée')}</button><button class="btn soft" data-a="go-start">${t('J\'ai un saignement')}</button>`
      : `<button class="btn" data-a="go-start">${bare ? t('J\'ai un saignement') : t('Mes règles ont commencé')}</button><button class="btn soft" data-a="open" data-sheet="day" data-date="${T}">${t('Noter ma journée')}</button>`;
  }
  const foot = a.kind === 'normal' || a.kind === 'pack' ? `<p class="small center" style="margin-top:18px">${t('Estimation, ne pas utiliser comme contraception.')}</p>` : '';
  // Ordre : le cercle, puis l'action principale tout de suite (sans faire défiler), puis l'essentiel, puis le reste.
  // Jour difficile : douleur forte notée aujourd'hui (ou règles abondantes et douloureuses) → l'accueil se simplifie :
  // de l'aide tout de suite, rien à lire, aucune proposition Nacre+.
  const dT = s.days[T];
  const hard = a.kind !== 'pregnancy' && !lastPositive(s, T, 56) && !recentBirth(s, T) && !(a.lossAt && diff(a.lossAt, T) <= 42) && ((dT?.pain || 0) >= 3 || ((dT?.flow === 'heavy' || dT?.flow === 'xheavy') && (dT?.pain || 0) >= 2));
  const cards: Record<string, () => string> = { next: () => (line ? nextLine() : nextCard()) + bornNote(), quick: quickCard, article: () => (s.settings.noDaily ? '' : storiesStrip(s, a, true)) };
  const lead = first ? cards.next() : '';
  // « À savoir » suit la carte de saisie ; sans elle, il ouvre la suite.
  const rest = order.filter((k) => !(first && k === 'next')).map((k) => cards[k]() + (k === 'quick' ? tips() : '')).join(''), more = order.includes('quick') ? rest : tips() + rest;
  // Ordre : ce qui touche à la santé, entier et avant tout le reste ; le cercle ; la prévision ; le geste du jour ; les rappels ; la saisie ; puis une carte à savoir.
  const top = `${head}${alertsHtml()}${bpCard()}${hard ? hardDayCard() : ''}${mainVisual()}${legend}${strip}${line && first ? lead : ''}${mainBtn ? `<div class="mainact">${mainBtn}</div>` : ''}`;
  if (hard) return `${top}${quickCard()}${remindersHtml()}${line ? (first ? '' : nextLine()) : nextCard()}${foot}`;
  // Cycle ordinaire : la prévision, puis les rappels. Sinon (grossesse, après une naissance, contraception sans cycle), ce qui demande un geste passe avant.
  const full = line ? '' : lead, rem = remindersHtml();
  // Dès 41 semaines, « appelle ta maternité » passe avant tout le reste, juste sous le cercle (0.169).
  const calm = a.kind === 'pregnancy' && !visibleAlerts(s, a).some((x) => x.urgent), late = calm && (a.pregnancyWeek || 0) >= 41 ? pregnancyWeek(a) : '';
  return `${top}${late}${a.kind === 'normal' ? full + rem : rem + full}${installCard()}${a.kind === 'pregnancy' ? (calm ? babyWeek(a) + (late ? '' : pregnancyWeek(a)) : '') + pregnancyTools() : ''}${babyQuick()}${afterCard()}${more}${a.kind === 'pregnancy' ? pregnancyPlan(a) : ''}<div class="center"><button class="link home-edit" data-a="open" data-sheet="home">${t('Organiser mon accueil')}</button></div>${foot}`;
});

/* ---------- Jour difficile ---------- */
function hardDayCard() {
  return `<section class="card glass hardday" aria-label="${t('Journée difficile')}">
    ${obj('bouillotte', 72, 'o3-r')}<b>${t('Journée difficile ?')}</b>
    <p class="small" style="margin:4px 0 12px">${t('Prends soin de toi : le reste peut attendre.')}</p>
    <div class="hd-acts">
      <button class="hd" data-a="open" data-sheet="pain">${icon('pulse', 20)}<span>${t('Préciser ma douleur')}</span></button>
      <button class="hd" data-a="open" data-sheet="breathe">${icon('leaf', 20)}<span>${t('Respirer 2 minutes')}</span></button>
      <button class="hd" data-a="open" data-sheet="info" data-page="pain">${icon('heart', 20)}<span>${t('Ce qui peut soulager')}</span></button>
      <button class="hd" data-a="open" data-sheet="consult">${icon('info', 20)}<span>${t('Quand consulter ?')}</span></button>
    </div>
    <p class="small hd-urg">${t('Douleur très violente et brutale, malaise ou fièvre : appelle le 15 ou le 112.')}</p>
    <div class="row hd-tel">${telBtns()}<button class="link" data-a="open" data-sheet="info" data-page="emergency">${t('Signes d\'urgence')}</button></div>
  </section>`;
}

/* ---------- Saisie rapide : les symptômes et humeurs que tu notes le plus, en un geste ---------- */
/** En un appui, ce qui compte dans la situation : rapports et test d'ovulation en essayant d'avoir un bébé, bouffées de chaleur en périménopause. */
function modeChips(d: Day): string {
  const m = S.state.profile.mode, c = (f: string, v: string, label: string, on: boolean) => `<button class="chip" data-a="q-one" data-f="${f}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
  if (m === 'conception') return S.a.ptest ? '' : `<p class="qlab">${icon('heart', 15)}${t('Mes essais')}</p>${S.state.settings.show.sex ? `<div class="chips">${c('sex', 'unprotected', t('Rapport|sexe'), d.sex === 'unprotected' || d.sex === 'protected')}</div>` : ''}<p class="small" style="margin:8px 0 6px">${t('Test d\'ovulation')}</p><div class="chips">${c('lh', 'pos', t('Positif'), d.lh === 'pos')}${c('lh', 'neg', t('Négatif'), d.lh === 'neg')}</div>`;
  if (m === 'perimenopause') return `<p class="qlab">${icon('temp', 15)}${t('Bouffées de chaleur')}</p><div class="chips">${([[0, t('Aucune')], [1, '1'], [3, t('2 à 4')], [5, t('5 ou plus')]] as [number, string][]).map(([n, l]) => c('hot', String(n), l, d.hot === n)).join('')}</div>`;
  return '';
}
on('miss-hide', (el) => commit((s) => { s.settings.missSeen = el.dataset.v; }));
on('risk-hide', (el) => commit((s) => { s.settings[el.dataset.k === 't' ? 'testSeen' : 'riskSeen'] = el.dataset.v; }));
on('q-one', (el) => editToday((d) => { const f = el.dataset.f as 'sex' | 'lh' | 'hot' | 'ptest', v: any = f === 'hot' ? Number(el.dataset.v) : el.dataset.v; if (f === 'sex' && d.sex === 'protected') return; if (d[f] === v) delete d[f]; else (d as any)[f] = v; }));
function quickCard() {
  const T = today();
  const d = S.state.days[T] || {};
  // Cinq perles : ce que tu notes le plus. Tout ce qui est déjà noté reste visible, même au-delà.
  const pick = (all: string[], sel: string[] = [], n: number) => [...sel, ...all.filter((k) => !sel.includes(k))].slice(0, Math.max(n, sel.length)).sort((x, y) => (all.indexOf(x) + 1 || 99) - (all.indexOf(y) + 1 || 99));
  const symAll = symList(T).filter((k) => k !== 'hotflash' || S.state.profile.mode !== 'perimenopause' || !!d.sym?.includes(k)), feel = shownMood(d.mood);
  const sy = pick(symAll, d.sym, 3), all = moodList(T), grief = S.state.profile.mode !== 'pregnancy' && (!!S.state.profile.loss && !!S.state.profile.birth && diff(S.state.profile.birth, T) <= 365) || (!!S.a.lossAt && diff(S.a.lossAt, T) <= 60) /* après une perte, « Triste » d'abord (0.166) */, moods = grief ? [...['sad', 'calm'].filter((k) => all.includes(k)), ...all.filter((k) => !['sad', 'calm'].includes(k))] : all, mo = pick(moods, feel, Math.max(2, 5 - sy.length));
  const pearls = sy.map((k) => pearlBtn('q-toggle', k, esc(symLabel(k)), !!d.sym?.includes(k), 'data-f="sym"')).join('') + mo.map((k) => pearlBtn('q-toggle', k, esc(moodLabel(k)), !!d.mood?.includes(k), 'data-f="mood"')).join('');
  const pains = [0, 1, 2, 3].map((n) => `<button data-a="q-pain" data-v="${n}" aria-pressed="${d.pain === n}">${painLabel(n)}</button>`).join('');
  const others = [d.tags?.length ? tn(d.tags.length, '{n} étiquette', '{n} étiquettes') : '', d.note ? t('une note') : '', d.temp && !homeTemp(S.state, S.a) ? `${fmtTemp(d.temp)} °C` : '', d.meds?.length ? t('médicaments') : ''].filter(Boolean);
  return `${darkCard(d)}<section class="card glass quick" id="quick">
    <div class="row between"><h3 style="margin:0">${t('Comment ça va ?')}</h3>${likeYesterday(T) ? `<button class="link" data-a="q-copy">${t('Comme hier')}</button>` : ''}</div>
    ${sayBar()}${flowRow()}${modeChips(d)}${tempRow(S.state, S.a)}
    <p class="qlab">${icon('pulse', 15)}${t('Douleur')}</p><div class="seg pain" role="group" aria-label="${t('Douleur')}">${pains}</div>${detailBtn(T, d)}
    <div class="pgrid p5" role="group" aria-label="${t('Symptômes et humeur')}">${pearls}</div>
    ${S.state.profile.mode === 'conception' ? `<p class="qlab">${icon('drop', 15)}${t('Glaire')}</p><div class="chips">${['dry', 'sticky', 'creamy', 'watery', 'eggwhite'].map((k) => `<button class="chip" data-a="q-mucus" data-v="${k}" aria-pressed="${d.mucus === k}">${mucusLabel(k)}</button>`).join('')}</div>` : ''}
    ${others.length ? `<p class="small" data-reveal="others" style="margin:10px 0 0">${t('Aussi noté : {l}', { l: others.join(', ') })}</p>` : ''}
    <div class="row between qend">${fineBtn(S.state.days[T]) || `<button class="link" data-a="open" data-sheet="day" data-date="${T}" data-sec="note">${icon('note', 16)} ${t('Écrire une note')}</button>`}<button class="link" data-a="open" data-sheet="day" data-date="${T}">${t('Tout noter')} ${icon('chev', 16)}</button></div>
  </section>`;
}
const editToday = (fn: (d: Day) => void) => commit((s) => {
  const T = today();
  const d: Day = { ...(s.days[T] || {}) };
  fn(d);
  d.u = Date.now();
  if (isEmptyDay(d)) delete s.days[T]; else s.days[T] = d;
});
on('q-toggle', (el) => editToday((d) => {
  const f = el.dataset.f as 'sym' | 'mood';
  const set = new Set(d[f] || []);
  const v = el.dataset.v!;
  set.has(v) ? set.delete(v) : set.add(v);
  d[f] = [...set];
  if (!d[f]!.length) delete d[f];
}));
on('q-mucus', (el) => editToday((d) => { const v = el.dataset.v!; if (d.mucus === v) delete d.mucus; else d.mucus = v; }));
on('q-pain', (el) => editToday((d) => { const v = Number(el.dataset.v); if (d.pain === v) delete d.pain; else d.pain = v; if (!d.pain) dropDetail(d); }));
on('q-copy', () => {
  const y = S.state.days[addDays(today(), -1)] || {};
  editToday((d) => {
    if (y.sym?.length) d.sym = [...y.sym];
    if (shownMood(y.mood).length) d.mood = shownMood(y.mood);
    if (y.pain !== undefined) { d.pain = y.pain; if (y.painAreas?.length) d.painAreas = [...y.painAreas]; }
  });
  toast(t('Recopié depuis hier. Touche pour ajuster.'));
});

/* ---------- Actions ---------- */
const touch = (d: string) => { S.state.days[d] = { ...(S.state.days[d] || {}), u: Date.now() }; return S.state.days[d]; };

function periodStart(f?: Flow) {
  const T = today(), snap = JSON.stringify(S.state);
  commit((s) => {
    const d = touch(T);
    if (f === 'spotting') { d.flow = f; delete d.auto; return; } // des traces seules : pas un nouveau saignement
    if (f) { d.flow = f; delete d.auto; } else if (!d.flow || d.flow === 'spotting') d.flow = 'medium';
    // Elles repartent : la fin déclarée juste avant ne vaut plus.
    for (let i = 0; i <= 3; i++) delete s.days[addDays(T, -i)]?.end;
    delete s.periodDone;
    closeOld(s, T);
    if (s.profile.mode === 'pregnancy') return;
  });
  offerUndo(snap, t('C\'est noté. Prends soin de toi.')); // un appui par erreur se reprend tout de suite
}
/** Un saignement depuis le test : demander avant, sinon une fausse couche serait comptée comme des règles. */
on('ptest-off', () => { const pos = S.a.ptest, T = today(); if (pos && !controlTest(S.state, S.a, pos) && Object.keys(S.state.days).some((d) => d > pos && d <= T && !!S.state.days[d].flow)) openSheet({ type: 'ptestoff' }); else ptestOff(); });
const ptestOff = () => commit((s) => { s.settings.ptestOff = S.a.ptest || undefined; });
on('ptest-off2', () => { closeSheet(); ptestOff(); });
sheetView('ptestoff', () => `<h2>${t('Ta grossesse s\'est-elle arrêtée ?')}</h2><p class="muted">${t('Tu as noté un saignement depuis ce test. Si elle s\'est arrêtée, dis-le : il ne sera pas compté comme des règles, et Nacre t\'accompagnera.')}</p><button class="btn soft" data-a="m-stop">${t('Oui, elle s\'est arrêtée')}</button><button class="btn soft" data-a="ptest-off2">${t('Non, ce test ne compte pas')}</button><button class="link" data-a="open" data-sheet="info" data-page="emergency" style="margin-top:8px">${t('Signes d\'urgence')}</button>`);
on('period-start', () => periodStart());
on('bleed-now', (el) => { S.sheets = []; periodStart(el.dataset.v as Flow); });
on('flow-today', (el) => {
  const T = today();
  // Toucher le flux déjà choisi l'enlève, comme dans la fiche du jour.
  const snap = JSON.stringify(S.state), off = S.state.days[T]?.flow === el.dataset.flow;
  commit((s) => { const d = touch(T), f = el.dataset.flow as Flow; if (off) delete d.flow; else d.flow = f; delete d.auto; if (isEmptyDay(d)) delete s.days[T]; });
  if (off) offerUndo(snap, t('Flux retiré pour aujourd\'hui.'));
});
on('period-end', () => openSheet({ type: 'endday' }));
on('period-start-close', () => { S.sheets = []; periodStart(); });
on('alert-close', (el) => commit((s) => { s.alerts.dismissed[el.dataset.id!] = el.dataset.key!; }));
on('pill', (el) => {
  const D = el.dataset.d, v = el.dataset.v as any, set = () => { const d = touch(D || today()); d.pill = v; };
  if (!D) { commit(set); return; }
  undoable(t('C\'est noté.'), set); // pilule d'hier : la carte s'en va, un appui par erreur se reprend
  if (v === 'missed') openSheet({ type: 'urgent', what: 'pill', day: D });
});
on('export-snooze', () => commit((s) => { s.settings.exportSnooze = Date.now(); }));
on('fertile-ack', () => commit((s) => { s.settings.fertileAck = true; }));
on('fertile-off', () => commit((s) => { s.settings.fertile = false; s.settings.fertileAck = true; }));
on('lock-now', () => lockApp());
import { onInput, lockApp } from './app.ts';
import { homeTemp, ovuNote, tempRow } from './tempsay.ts';
onInput('pack-start', (el) => {
  const v = (el as HTMLInputElement).value;
  if (v) commit((s) => { s.profile.packStart = v; });
});
void esc;

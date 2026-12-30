// « Dis-le à Nacre » (0.72), l'écran : on écrit une phrase, Nacre propose ce qu'elle a compris (rien n'est noté sans accord),
// répond aux questions avec les données notées, et retrouve articles et réglages. Tout reste sur le téléphone.
import { wombSaid } from './womb.ts';
import { noWomb } from './womb.ts';
import { dryBack, dryMore, drySays } from './dryview.ts';
import { drugLots, moodFix, moodMore, moralSaid } from './moodw.ts';
import { badCard, moodSay } from './moodcard.ts';
import { S, on, onInput, sheetView, render, commit, offerUndo, openSheet, closeSheet, toast } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { isTeen, teenTest, chanceWithin, getAge, stats, bleedFree } from './cycles.ts';
import { nextText, odds, signalLine } from './chances.ts';
import { icon } from './icons.ts';
import { getLang, t, tn, fmtDM, fmtLong, fmtNum, fmtRange, fmtShort, colon } from './i18n.ts';
import { areaLabel, disLabel, flowLabel, medLabel, moodLabel, mucusLabel, painLabel, symLabel } from './labels.ts';
import { articleTitle, closeArticles } from './library.ts';
import { featRow, findFeatures, useful } from './features.ts';
import { spacedLine, isMeno, tickIron, treatChips } from './treat.ts';
import { nextGest } from './extras.ts';
import { answerTo, known as knownQ, plainQ, smallWord, someone, type Rep } from './answers.ts';
import { eveningAsk, sexCard } from './evening.ts';
import { sad } from './tone.ts';
import { newTreat, pillBleed, backAsk, newPack } from './pillsay.ts';
import { dueOf, injNext, lateMiss } from './when.ts';
import { lastRisk, testFrom, testRisk, urgentRisk } from './risk.ts';
import { onlyPub } from './puberty.ts';
import { neverAdult, neverAsked, neverRep, straight, talkTab } from './never.ts';
import { conds } from './health.ts';
import { periodScore } from './flow.ts';
import { content, mdLine } from './content.ts';
import { MONTHS } from './months.ts';
import { hasBio, isProtected } from './store.ts';
import { giveBack, toKeep } from './draft.ts';
import { eatsFood, foodsFor } from './foods.ts';
import { HORMONAL, isEmptyDay, symsOf, type Day, type Flow, type State } from './model.ts';
import { actLabel, prodLabel, whenOf, whenText } from './more.ts';
import { babyWeek } from './pregnancy.ts';
import { dropDetail, impactLabel, reliefLabel, whenLabel } from './pain.ts';
import type { Ask, Said } from './say.ts';
import { momentRisk, phaseKnown } from './when.ts';
import { ready as hearReady, setWeights } from './hear.ts';
import { earlySaid } from './early.ts';
import { SOS, alsoCare, careFix, faultNet, careHtml, careOf, helpLink, netLine, tidy, safety } from './care.ts';
import type { Treat } from './treat.ts';
import { notBelieved } from './believe.ts';
import { afraid, everyCalm, everySaid, lateSex, injFor, injNamed, injWord, testoName, type EveryId, insulin } from './everyday.ts';
import { first } from './steps.ts';
import { MYFAULT } from './signs.ts';
import { devicePlaced, heldSaid, iudAsk, threadsSaid } from './iud.ts';
import { gestAfter, quitoAsk, ringAsk } from './ring.ts';
import { bornAsk, lateTaken } from './bornsay.ts';
import { mucusAs } from './restes.ts';
import { bornReply, lostIn, lostTalk, milkWord, noMilk, quitSaid, weanCard } from './nurse.ts';
import { bornDry } from './afterborn.ts';
import { birthSaid, tellSaid, tight } from './pregsay.ts';
import { againOnly, checkSaid, downSaid, ttcSaid } from './ttcsay.ts';
import { SKIPQ, bigCard, chanceSaid, nextSaid, padCard, placeSaid, shiftSaid, skipSaid } from './mots2.ts';
import { telBtns } from './tel.ts';

const LISTS = ['sym', 'mood', 'act', 'meds', 'prod', 'tags', 'painAreas', 'painWhen'] as const;
const itemLabel = (f: string, v: string): string => ({ sym: symLabel, mood: moodLabel, act: actLabel, meds: medLabel, prod: prodLabel, painAreas: areaLabel, painWhen: whenLabel } as Record<string, (k: string) => string>)[f]?.(v) ?? v;
const three = (a: string, b: string, c: string) => (n: any) => [a, b, c][Number(n) - 1] ?? String(n);
/** « Flux : Moyen », avec l'espace avant les deux-points en français seulement. */
const nv = (n: string, v: any) => n + (getLang() === 'fr' ? '\u00a0: ' : ': ') + v;
/** Nom et valeur d'un champ simple, comme dans la saisie du jour. */
function scalar(f: string, v: any): string {
  switch (f) {
    case 'flow': return nv(t('Flux'), flowLabel(v as Flow));
    case 'pain': return nv(t('Douleur'), painLabel(v));
    case 'painRelief': return nv(t('Soulagement'), reliefLabel(v));
    case 'moodHit': return nv(t('Le moral'), impactLabel(v));
    case 'painImpact': return nv(t('Journée'), impactLabel(v));
    case 'sleep': return nv(t('Sommeil'), three(t('Mauvais'), t('Moyen|sommeil'), t('Bon|sommeil'))(v));
    case 'energy': return nv(t('Énergie'), three(t('Basse'), t('Moyenne'), t('Haute'))(v));
    case 'stress': return nv(t('Stress'), three(t('Faible'), t('Moyen'), t('Élevé'))(v));
    case 'libido': return nv(t('Libido'), three(t('Basse'), t('Habituelle'), t('Haute'))(v));
    case 'sleepH': return nv(t('Heures de sommeil'), v === 5 ? t('5 h ou moins') : v === 9 ? t('9 h ou plus') : t('{n} h', { n: v }));
    case 'temp': return `${fmtNum2(v)} °C`;
    case 'weight': return `${fmtNum(v)} kg`;
    case 'water': return nv(t('Eau'), tn(Number(v), '{n} verre', '{n} verres'));
    case 'sex': return nv(t('Rapports'), v === 'protected' ? t('Protégé') : t('Non protégé'));
    case 'pill': return nv(t('Pilule'), v === 'taken' ? t('Prise') : t('Oubliée'));
    case 'lh': return nv(t('Test d\'ovulation'), v === 'pos' ? t('Positif') : t('Négatif'));
    case 'ptest': return nv(t('Test de grossesse'), v === 'pos' ? t('Positif') : t('Négatif'));
    case 'mucus': return nv(t('Glaire cervicale'), mucusLabel(v));
    case 'dis': return nv(t('Pertes'), disLabel(v));
    case 'night': return t('Sueurs nocturnes');
    case 'hot': return nv(t('Bouffées de chaleur'), v === 5 ? t('5 ou plus') : v === 3 ? t('2 à 4') : t('1'));
    default: return String(v);
  }
}
const fmtNum2 = (n: number) => new Intl.NumberFormat(getLang(), { minimumFractionDigits: 1, maximumFractionDigits: 2 }).format(n);

interface Bit { id: string; date: string; f: string; v: any; label: string; old: string }
/** Les morceaux compris, un par puce : on peut en retirer avant de noter. */
function bits(said: Said): Bit[] {
  const out: Bit[] = [];
  for (const { date, patch } of said.days) {
    const have: Day = S.state.days[date] || {};
    for (const f in patch) {
      const v = (patch as any)[f];
      if (f === 'symHi') continue;
      if ((LISTS as readonly string[]).includes(f)) for (const x of v as string[]) {
        const hi = f === 'sym' && patch.symHi?.includes(x);
        if (!(have as any)[f]?.includes(x) || (hi && !have.symHi?.includes(x))) out.push({ id: `${date}|${f}|${x}`, date, f, v: x, label: (f === 'painAreas' ? `${t('Où ?')} ` : '') + itemLabel(f, x) + (hi ? ' ++' : ''), old: '' });
      } else {
        const cur = (have as any)[f];
        // « Règles » sans précision ne remplace pas un flux déjà noté plus finement.
        if (f === 'flow' && v === 'medium' && cur && cur !== 'spotting') continue;
        if (cur !== v) out.push({ id: `${date}|${f}|${v}`, date, f, v, label: scalar(f, v), old: cur !== undefined ? scalar(f, cur).split(/\s?: /).pop()! : '' });
      }
    }
  }
  return out;
}

const own = (s: State) => ({ sym: s.settings.customSym, mood: s.settings.customMood, tags: s.settings.tags, flare: conds(s).includes('endo'), trying: s.profile.mode === 'conception' });
// L'analyseur et son vocabulaire (6 langues) ne sont chargés qu'à l'ouverture de la fiche : l'app démarre plus vite.
let say: typeof import('./say.ts') | null = null;
const loadSay = () => { if (!say) Promise.all([import('./say.ts'), hearReady() ? null : import('./hearw.ts').then((w) => setWeights(w.default.w, w.default.k, w.default.b)).catch(() => {})]).then(([m]) => { say = m; if (S.sheets[S.sheets.length - 1]?.type === 'say') render(); }).catch(() => toast(t('Cette fonction demande un navigateur plus récent. Tout le reste de Nacre fonctionne.'))); };
/** « Premier jour du cycle » vaut « premier jour de mes règles », sauf grossesse, test positif ou utérus retiré : l'aide habituelle garde la main. */
const cycleStart = (q: string): string => S.state.profile.mode === 'pregnancy' || S.a.ptest || noWomb(S.state.profile) ? q : say!.day1(q, getLang());
const read = (q: string): Said => {
  const r = moodFix(q, careFix(q, say!.understand(cycleStart(tidy(q)), getLang(), today(), own(S.state)), addDays(today(), -1), today()), today(), addDays(today(), -1));
  // « Rdv gynéco le 12 janvier pour mes douleurs » : la date est celle du rendez-vous à venir, pas d'une douleur passée (0.179).
  if (r.days.length && !r.question && PLAN.test(plainQ(q))) { const d = planDate(q).date; if (d && d > today()) r.days = r.days.filter((x) => x.date.slice(5) !== d.slice(5)); }
  // « J'ai plus mes règles depuis 3 mois » : une question sur le retard, même sans point d'interrogation.
  if (!r.ask && !r.days.length && getLang() === 'fr' && /(?<![a-z])(?:pas|plus|jamais) (?:eu )?(?:mes|de) r[eèé]gles?(?![a-z])/i.test(tidy(q))) r.ask = { k: 'late' };
  // « Je saigne encore, c'est normal ? » pendant ses règles : où on en est.
  if (!r.ask && r.question && S.a?.inPeriod && /(?<![a-z])(?:saign|bleed|sangr|blut|sanguin)/.test(plainQ(q))) r.ask = { k: 'next' };
  return r;
};

/* ---------- Réponses ---------- */
const ans = (title: string, text: string, link = '') => `<section class="card glass say-ans" data-say><h3>${title}</h3><p class="muted" style="margin:0">${text}</p>${link}</section>`;
const go = (label: string, attrs: string) => `<button class="link" data-a="open" ${attrs}>${label}</button>`;

/** Ce qu'on a écrit soi-même : tous les mots de la phrase, dans une note ou une étiquette. */
function inNotes(q: string): string {
  const flat = (x: string) => ' ' + x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ') + ' ';
  const ws = useful(flat(q).trim().split(' ').filter((w) => w.length > 3)); if (!ws.length || ws.length > 5) return '';
  const hits = Object.keys(S.state.days).sort().reverse().filter((d) => { const x = S.state.days[d], f = flat([x.note || '', ...(x.tags || [])].join(' ')); return f.length > 2 && ws.every((w) => f.includes(' ' + w.slice(0, Math.max(4, w.length - 2)))); });
  if (!hits.length) return '';
  return `<p class="section-title" role="heading" aria-level="3">${t('Dans tes notes')}</p><section class="list glass">${hits.slice(0, 4).map((d) => { const x = S.state.days[d]; return `<button class="li" data-a="open" data-sheet="day" data-date="${d}" data-sec="note">${icon('note')}<span class="lt"><b>${fmtLong(d)}</b><small>${esc([...(x.note || (x.tags || []).join(', '))].slice(0, 90).join(''))}</small></span>${icon('chev', 18, 'chev')}</button>`; }).join('')}</section>${hits.length > 4 ? `<button class="link" data-a="open" data-sheet="notes">${t('Toutes mes notes')}</button>` : ''}`;
}
/** Jours où quelque chose est noté, sur les 12 derniers mois. */
function occurrences(s: State, f: string, v: string): string[] {
  const since = addDays(today(), -365);
  return Object.keys(s.days).filter((d) => {
    if (d < since || d > today()) return false;
    const x: any = s.days[d];
    if (f === 'pain' && v === 'strong') return (x.pain || 0) >= 3;
    if (f === 'pain') return v ? (x.pain || 0) > 0 && x.painAreas?.includes(v) : (x.pain || 0) > 0;
    if (f === 'sex') return x.sex === 'protected' || x.sex === 'unprotected';
    return f === 'sym' ? symsOf(x).includes(v) : !!x[f]?.includes(v);
  }).sort();
}

function answer(ask: Ask, q0 = ''): string {
  const s = S.state, a = S.a, T = today();
  const bd = bornDry(!!q0 && quitSaid(q0), !!q0 && lostTalk(q0)), none = bd ? ans(bd.title, bd.text, `<button class="link" data-a="art-open" data-page="${bd.art}">${bd.art === 'late' ? t('Causes possibles') : t('Le retour des règles après l\'accouchement')}</button>`) : ans(t('Pas de prévision pour l\'instant'), a.kind === 'none' ? t('Note le premier jour de tes règles : Nacre apprendra ton rythme au fil des cycles.') : t('Dans ta situation actuelle, Nacre ne prévoit pas tes règles.'), go(t('Ma situation'), 'data-sheet="mode"'));
  const why = go(t('Pourquoi ces dates ?'), 'data-sheet="why"');
  if (a.ptest && ['next', 'late', 'fertile', 'day'].includes(ask.k)) return ans(t('Ton test est positif'), t('Nacre a mis ses prévisions en pause.'));
  if (noWomb(s.profile) && ['next', 'late', 'fertile', 'on', 'day'].includes(ask.k)) return ans(t('Sans règles ni prévisions'), t('Sans utérus, il n\'y a plus de règles à attendre. Un saignement, même léger ? Note-le et demande un avis médical.'), go(t('Ma situation'), 'data-sheet="mode"'));
  if (a.dry && ['next', 'late', 'fertile', 'on'].includes(ask.k)) return ans(t('Prévisions en pause'), drySays(), dryMore() + go(t('Mes traitements'), 'data-sheet="treat"'));
  if (a.lost && ['next', 'late', 'fertile'].includes(ask.k)) return ans(t('Pas de date possible en ce moment'), tn(a.daysSinceLast!, 'Dernières règles il y a {n} jour.', 'Dernières règles il y a {n} jours.'), go(t('Causes possibles'), 'data-sheet="info" data-page="late"'));
  if (a.paused && a.kind === 'none' && ['next', 'late', 'fertile', 'day'].includes(ask.k)) return ans(t('Pas de date possible en ce moment'), (a.paused === a.dryEnd ? dryBack() + ' ' : '') + t('Dès qu\'elles reviennent, note-les : les prévisions repartiront de là.'));
  // Sous pilule, « en retard » n'a pas de sens : ce qui compte est le saignement de la dernière pause.
  if (ask.k === 'late' && a.kind === 'pack' && a.pack) {
    const from = a.pack.inBreak ? a.pack.breakStart : addDays(a.pack.prev || addDays(a.pack.breakStart, -a.pack.active - 28), a.pack.active), to = a.pack.inBreak ? T : addDays(a.pack.breakEnd, -26);
    let bled = false; for (let d = from; d <= to && d <= T; d = addDays(d, 1)) if (s.days[d]?.flow) bled = true;
    if (!bled && (a.pack.inBreak || a.pack.follows) && !(a.pack.inBreak && a.pack.day - a.pack.active < 5)) return ans(t('Pas de saignement noté pendant ta pause'), t('Ça arrive sous contraception hormonale. Mais si tu as oublié des comprimés, vomi ou pris un nouveau médicament, fais un test de grossesse : il est fiable 3 semaines après le dernier rapport à risque.'), go(t('Oubli ou rapport à risque ?'), 'data-sheet="urgent"'));
  }
  if (ask.k === 'next' || ask.k === 'late') {
    if (s.profile.mode === 'hormone' && !a.inPeriod && a.lastStart && (ask.k === 'late' || a.late > 0 || !a.next)) return ans(tn(a.daysSinceLast!, '{n} jour depuis tes dernières règles', '{n} jours depuis tes dernières règles'), t('Avec la testostérone, les saignements s\'espacent puis s\'arrêtent souvent en quelques mois. S\'ils reviennent, note-les : Nacre repartira de là, sans alerte de retard.') + ' ' + t('Ce n\'est pas une contraception : si une grossesse est possible, fais un test.'), go(t('En savoir plus'), 'data-sheet="info" data-page="hormone"'));
    if (!a.next) return none;
    if (s.profile.mode === 'perimenopause' && !a.inPeriod && (a.daysSinceLast ?? 0) >= 60) return ans(t('Pas de date possible en ce moment'), t('En périménopause, les règles s\'espacent sans prévenir. Les dernières datent d\'il y a {n} jours.', { n: a.daysSinceLast! }), go(t('Mes signes'), 'data-sheet="perilog"'));
    if (a.inPeriod) return ans(t('Tu as tes règles en ce moment'), t('Jour {n} de tes règles', { n: a.periodDay! }) + '. ' + (a.upcoming[0] && a.kind === 'normal' ? t('Les suivantes : {r}.', { r: low(nextText(a)) }) : ''), why);
    const w = chanceWithin(a, 7);
    // Avant 18 ans : les mots de l'accueil, qui ne parle pas de « retard » les premières années ; pas de « Oui » à « c'est grave ? » (0.130).
    if (a.late > 0 && a.kind === 'normal' && isTeen(s, T)) return ans(tn(a.daysSinceLast!, '{n} jour depuis tes dernières règles', '{n} jours depuis tes dernières règles'), t('Les premières années, les cycles sont souvent irréguliers : de 21 à 45 jours, le temps que le corps trouve son rythme. Si tu passes 3 mois sans règles, parles-en à un ou une médecin.') + ((getAge(s, T) ?? 0) >= 15 ? ' ' + t('Si une grossesse est possible, un test peut te donner une réponse.') : ''), go(t('Mes premières règles'), 'data-sheet="first"') + ' ' + go(t('Causes possibles'), 'data-sheet="info" data-page="late"'));
    if (a.late > 0) return s.profile.mode === 'perimenopause' ? ans(tn(a.daysSinceLast!, '{n} jour depuis tes dernières règles', '{n} jours depuis tes dernières règles'), t('Elles tardent : à cette période, les cycles s\'espacent souvent.'), go(t('Ma périménopause'), 'data-sheet="perilog"')) : ans(ask.k === 'late' ? tn(a.late, 'Oui, {n} jour de retard', 'Oui, {n} jours de retard') : tn(a.late, '{n} jour de retard', '{n} jours de retard'), t('Elles étaient attendues {r}.', { r: low(nextText(a)) }) + (w !== null ? ' ' + t('Si tu n\'es pas enceinte : {o} qu\'elles arrivent d\'ici une semaine.', { o: odds(w) }) : ''), go(t('Causes possibles'), 'data-sheet="info" data-page="late"'));
    const d = diff(T, a.next.from), t15 = teenTest(s, a) ? ' ' + t('Si une grossesse est possible, un test peut te donner une réponse.') : '';
    return ans(ask.k === 'late' ? t('D\'après tes notes, pas encore de retard') : nextText(a), (a.kind === 'pack' ? t('Saignement de pause attendu') + '. ' : '') + (ask.k === 'late' ? t('Tes règles sont attendues {r}.', { r: low(nextText(a)) }) : d > 0 ? t('Dans {a} à {b} jours', { a: d, b: diff(T, a.next.to) }) + '.' : t('Elles peuvent arriver d\'un jour à l\'autre') + '.') + (a.signal ? ' ' + signalLine(a) : '') + t15, why);
  }
  if (ask.k === 'last') {
    const p = a.periods[a.periods.length - 1];
    if (!p) return ans(t('Pas encore de règles notées'), t('Note le premier jour de tes règles : Nacre apprendra ton rythme au fil des cycles.'));
    const n = diff(p.start, T);
    return ans(fmtLong(p.start), (n ? tn(n, 'Il y a {n} jour.', 'Il y a {n} jours.') : t('Aujourd\'hui') + '.') + (a.inPeriod || p.len === 1 ? '' : ' ' + tn(p.len, 'Elles ont duré {n} jour.', 'Elles ont duré {n} jours.')), go(t('Voir ce jour'), `data-sheet="day" data-date="${p.start}"`));
  }
  if (ask.k === 'fertile') {
    const trying = s.profile.mode === 'conception' && !NOTWANT.test(plainQ(q0));
    if (!a.fertile && a.fertileReason === 'wide' && a.signal) return ans(t('Ovulation probable vers le {d}', { d: fmtDM(a.signal.date) }), (a.signal.kind === 'lh' ? t('D\'après ton test d\'ovulation positif.') : t('D\'après ta température.')) + ' ' + t('Estimation, ne pas utiliser comme contraception.'), why);
    if (!a.fertile) return ans(t('Pas de fenêtre fertile affichée'), a.kind === 'normal' && !s.settings.fertile ? t('Tu as choisi de ne pas l\'afficher (Réglages, Ce que je note).') : a.fertileReason === 'wide' ? t('Tes cycles varient trop pour l\'estimer sans se tromper. Des tests d\'ovulation ou la température au réveil peuvent aider ; une prise de sang peut aussi le vérifier.') : t('Nacre ne peut pas l\'estimer dans ta situation actuelle.'));
    const past = a.fertile.to < T;
    return ans(fmtRange(a.fertile.from, a.fertile.to), (past ? t('Fenêtre fertile estimée, déjà passée ce cycle-ci.') : T >= a.fertile.from ? t('Tu es dans ta fenêtre fertile estimée.') : t('Fenêtre fertile estimée.')) + (trying ? '' : ' ' + t('Estimation, ne pas utiliser comme contraception.')), why);
  }
  if (ask.k === 'length') {
    const st = stats(s, a);
    if (!st.avgCycle) return ans(t('Pas encore assez de cycles'), t('Il faut au moins 2 règles notées pour connaître la durée d\'un cycle.'), go(t('Ajouter des règles passées'), 'data-sheet="pastp"'));
    return ans(tn(st.avgCycle, '{n} jour en moyenne', '{n} jours en moyenne'), (st.n < 2 ? t('Sur un seul cycle : attends-en un ou deux de plus pour savoir s\'il est régulier.') : st.min === st.max ? t('Sur {n} cycles, tous de {a} jours.', { n: st.n, a: st.min! }) : t('Sur {n} cycles, de {a} à {b} jours.', { n: st.n, a: st.min!, b: st.max! })) + (st.avgPeriod !== null ? ' ' + t('Tes règles durent environ {n} jours.', { n: fmtNum(st.avgPeriod) }) : ''));
  }
  if (ask.k === 'day') {
    if (a.kind === 'pregnancy' && a.pregnancyWeek !== null) return ans(`${t('Semaine')} ${a.pregnancyWeek}`, t('de grossesse'));
    if (a.pack) return a.pack.inBreak ? ans(t('Semaine de pause'), t('jour {n}', { n: a.pack.day - a.pack.active })) : ans(`${s.profile.contra === 'pill' ? t('Comprimé') : t('Jour')} ${a.pack.day}`, t('sur {n}', { n: a.pack.active }) + '.');
    if (a.cycleDay === null) return none;
    if (a.kind === 'suppressed' && !a.inPeriod) { const { n, from } = bleedFree(s, a)!; return n ? ans(`${n} ${tn(n, 'jour sans saignement', 'jours sans saignement')}`, t('Dernier saignement noté le {d}.', { d: fmtShort(from) }), a.dry ? dryMore() : '') : ans(`${t('Traces')} ${t('de sang aujourd\'hui')}`, ''); }
    const ph = a.inPeriod ? t('Règles') : a.kind !== 'normal' || !phaseKnown(s, a) || !a.ovulation ? '' : a.fertile && T >= a.fertile.from && T < a.ovulation.from ? t('Fenêtre fertile estimée') : T < a.ovulation.from ? t('Phase folliculaire') : T <= a.ovulation.to ? t('Autour de l\'ovulation') : t('Phase lutéale');
    return ans(t('Jour {n} du cycle', { n: a.cycleDay }), ph ? ph + '.' : t('Depuis le {d}', { d: fmtShort(a.lastStart!) }) + '.', go(t('Voir ce qui se passe'), 'data-sheet="cyclelab"'));
  }
  if (ask.k === 'on') {
    if (a.kind === 'pack' && a.next) {
      // Pilule avec pause : le saignement revient tous les 28 jours, pendant la pause.
      // Pour une période : la première pause qui finit après son début, puis on regarde si elle commence avant sa fin.
      const k = Math.max(0, ask.to ? Math.ceil(diff(addDays(a.next.to, 3), ask.date) / 28) : Math.round(diff(a.next.from, ask.date) / 28)), from = addDays(a.next.from, k * 28), to = addDays(a.next.to, k * 28 + 3);
      if (ask.to) return ans(fmtRange(ask.date, ask.to), ask.date <= to && ask.to >= from ? t('Oui, sans doute : ta semaine de pause tombe pendant cette période.') : t('Sans doute pas : le saignement de pause le plus proche est attendu {r}.', { r: low(fmtRange(from, addDays(to, -3))) }), why);
      return ans(fmtLong(ask.date), ask.date >= from && ask.date <= to ? t('Oui, sans doute : c\'est au moment de ta semaine de pause.') : t('Sans doute pas : le saignement de pause le plus proche est attendu {r}.', { r: low(fmtRange(from, addDays(to, -3))) }), why);
    }
    const end = ask.to || ask.date, r = a.kind === 'normal' ? momentRisk({ id: '', label: '', from: ask.date, to: end }, a) : { p: -1, win: null };
    if (r.p < 0) return none;
    const far = diff(T, ask.date) > a.len * 4;
    return ans(ask.to ? fmtRange(ask.date, ask.to) : fmtLong(ask.date), (ask.to ? t('Avoir tes règles à un moment de cette période : {o}.', { o: odds(r.p) }) : t('Avoir tes règles ce jour-là : {o}.', { o: odds(r.p) })) + (far ? ' ' + t('C\'est loin : l\'estimation est large et se précisera.') : ''), why);
  }
  if (ask.k !== 'item') return none;
  // « Mal au ventre » : le ventre et le bas du ventre sont la même plainte.
  const twin = ask.field === 'pain' && ({ belly: 'lowbelly', lowbelly: 'belly' } as Record<string, string>)[ask.v];
  const ds = twin ? [...new Set([...occurrences(s, ask.field, ask.v), ...occurrences(s, ask.field, twin)])].sort() : occurrences(s, ask.field, ask.v);
  const name = esc(ask.field === 'pain' ? (ask.v === 'strong' ? nv(t('Douleur'), painLabel(3)) : ask.v ? `${t('Douleur')} (${areaLabel(ask.v)})` : t('Douleur')) : ask.field === 'sex' ? t('Rapports') : itemLabel(ask.field, ask.v));
  if (!ds.length) return ans(name, t('Rien de noté à ce sujet sur les 12 derniers mois.'));
  const last = ds[ds.length - 1], ago = diff(last, T);
  let when = '';
  if (ds.length >= 5) {
    // À quel moment du cycle ? Le même calcul que l'analyse par symptôme.
    when = whenText(whenOf(ds));
  }
  const link = ask.field === 'pain' ? go(t('Ma douleur'), 'data-sheet="painlog"') : ['sym', 'mood'].includes(ask.field) ? go(t('Voir l\'analyse'), `data-sheet="symstats" data-f="${ask.field}" data-k="${esc(ask.v)}"`) : go(t('Voir ce jour'), `data-sheet="day" data-date="${last}"`);
  return ans(name, `${tn(ds.length, 'Noté {n} jour sur les 12 derniers mois.', 'Noté {n} jours sur les 12 derniers mois.')} ${ago === 0 ? t('La dernière fois : aujourd\'hui.') : t('La dernière fois : le {d}.', { d: fmtDM(last) })} ${when}`, link);
}
const low = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

/* ---------- Fonctions, réglages et articles ---------- */
const stem = (w: string) => (w.length > 5 ? w.slice(0, Math.max(5, w.length - 2)) : w);
/** Un article sur la perte ne se propose jamais sans un mot de perte (0.128). */
const LOSTW = /(?<![a-z])(?:anges?|mamange|etoiles?|parti|angel|estrella|anjo|angelo|perd\w*|perte|mort\w*|dece\w*|fausse|couche|deuil|avort\w*|ivg|lost|loss\w*|losing|died|dead|death|still\w*|miscarr\w*|abort\w*|grief|muert\w*|murio|duelo|morreu|perda|luto|tot\w*|verlor\w*|verlust|fehlgeburt\w*|sternenkind\w*|trauer\w*|pers[oa]|perdita|lutto)(?![a-z])/;
function found(words: string[]): string {
  // « La visite de contrôle » n'a rien à voir avec une personne qui contrôle l'autre.
  const visit = words.some((w) => /^(?:visites?|rdv|rendez|visita|consulta|cita|appointment|termin|check)/.test(w)), ws = useful(words).filter((w) => !(visit && /^control/.test(w.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))), feats = findFeatures(ws), arts = ws.length ? closeArticles(ws.map(stem)).filter(([k]) => !['babyloss', 'afterloss'].includes(k) || words.some((w) => LOSTW.test(plainQ(w)))).filter(([k]) => k !== 'breastfeeding' || !lostTalk(words.join(' ')) || (milkWord(words.join(' ')) && !lostIn(words.join(' ')))).slice(0, 4) : [];
  return (feats.length ? `<p class="section-title" role="heading" aria-level="3">${t('Dans Nacre')}</p><section class="list glass">${feats.map(featRow).join('')}</section>` : '')
    + (arts.length ? `<p class="section-title" role="heading" aria-level="3">${t('À lire')}</p><section class="list glass">${arts.map(([k, a, b]) => `<button class="li" data-a="art-open" data-page="${k}">${icon('book')}<span class="lt"><b>${esc(a)}</b><small>${esc(b)}</small></span>${icon('chev', 18, 'chev')}</button>`).join('')}</section>` : '');
}

/** Les questions de puberté ne se posent plus après 20 ans, ni pendant une grossesse ou après une naissance (« du liquide dans ma culotte » y a un tout autre sens). */
const fitsW = (w: Rep['w'], s: State, y: number | null): boolean => { const b = s.profile.birth ? diff(s.profile.birth, today()) : 9999, preg = s.profile.mode === 'pregnancy' || !!S.a?.ptest; return !w || (w === 'nopreg' ? !preg : w === 'hiud' ? s.profile.contra !== 'copper' : w === 'give' ? (y === null || y >= 18) && !preg && b > 183 : w === 'inside' ? b > 42 : (y === null || y < 45) && s.profile.mode !== 'perimenopause'); };
const reps = (): Rep[] => {
  const s = S.state, y = getAge(s, today()), teen = ['standard', 'hormone'].includes(s.profile.mode) && !s.profile.birth && !s.profile.loss && !S.a?.ptest && !S.a?.lossAt && (y === null || y < 20);
  // Projet bébé ou grossesse : pas de contraception d'urgence en réponse à « rapport non protégé ».
  const wants = s.profile.mode === 'conception' || s.profile.mode === 'pregnancy';
  return ((content()?.answers || []) as Rep[]).filter((x) => fitsW(x.w, s, y) && (x.p !== 1 || (teen && !(y === null && x.art === 'hygiene'))) && !(wants && x.art === 'ec' && !/pil[lu]|p[ií]ldora|p[ií]lula|morning/i.test(x.q)));
};
/** Une question de puberté, et pas un mot de plus : la réponse suffit. Le lien « Besoin d'aide ? » reste en bas. */
const pubAsk = (q: string): Rep | null => (!guarded() && onlyPub(q) && !careOf(q).includes('urgent') ? answerTo(q, reps().filter((x) => x.p)) : null);
/** Enceinte, test positif, naissance ou perte récente : une tache de sang, du liquide, une douleur n'y ont pas le même sens. Rien ne se tait. */
const guarded = (): boolean => { const p = S.state.profile, since = (d?: string | null) => (d ? diff(d, today()) : 999); return p.mode === 'pregnancy' || !!S.a?.ptest || (since(p.birth) >= 0 && since(p.birth) <= 84) || since(S.a?.lossAt) <= 42; };

/* ---------- Réponses toutes prêtes : questions fréquentes, aliments, mots du lexique ---------- */
function ready(q: string, dates = false): string {
  const c = content(), f = plainQ(q);
  if (!c || f.trim().length < 3) return '';
  const card = (title: string, txt: string, art: string, extra = '') => `<section class="card glass say-ans" data-say><h3>${esc(title)}</h3><p>${mdLine(noMilk(q, txt))}</p>${extra}${art && articleTitle(art) ? `<button class="chip wrapc" data-a="art-open" data-page="${art}">${icon('book', 18)} ${esc(articleTitle(art))}</button>` : ''}</section>`;
  // Une question connue, mot pour mot : sa réponse, avant tout le reste.
  const own1 = knownQ(mucusAs(q), reps(), getLang()); if (own1?.title && bornReply(q, own1.r, false) === null) return card(own1.r.q, own1.r.a, own1.r.art);
  // « Puis-je manger des sushis ? » : la liste des aliments, si l'on parle de grossesse.
  const preg = S.state.profile.mode === 'pregnancy' || /(?: enceinte| grossesse| pregnan| embaraz| gravid| schwanger| incinta)/.test(f);
  // Un aliment, seulement si la phrase parle de manger ou se réduit à lui : « douleur vive » n'est pas une question sur les lentilles.
  const eats = f.trim().split(' ').length <= 3 || (f.trim().split(' ').length <= 8 && eatsFood(q, c.preg?.food || [])) || /(?<![a-z])(?:mang|boire|bois(?![a-z])|puis je|peux|eat|drink|can i|have(?![a-z])|safe|comer|como(?![a-z])|beber|puedo|posso|comendo|essen|esse(?![a-z])|trink|darf|mangi|bere(?![a-z]))/.test(f);
  // Vomir ou être malade après un aliment : ce n'est pas une question sur l'aliment.
  const food = preg && eats && !/(?<![a-z])(?:vomi[a-z]*|vomit[a-z]*|erbrech[a-z]*|erbrochen|kotz[a-z]*|throw(?:ing)? up|threw up|food poisoning|intoxic[a-z]*|intossic[a-z]*|malade|sick|enferm[a-z]*|diarr[a-z]*|durchfall)(?![a-z])/.test(f) ? foodsFor(q, c.preg?.food || []) : null;
  if (food) {
    const verdict = (ok: string) => ({ yes: t('Oui'), care: t('Avec précaution'), no: t('À éviter') } as Record<string, string>)[ok], all = `<button class="link" data-a="open" data-sheet="food">${t('Voir tous les aliments')}</button><br>`, xs = food.items, note = `<p class="small">${t('Viande, poisson et œufs : toujours bien cuits, jamais crus.')}</p>`;
    if (food.rawOnly) return `<section class="card glass say-ans"><h3>${verdict('no')}</h3>${note}${all}</section>`;
    if (xs.length === 1) return card(nv(xs[0].n, verdict(xs[0].ok).toLowerCase()), xs[0].why, 'pregfood', (food.cook ? note : '') + all);
    // Plusieurs réponses selon lequel : toutes, d'abord ce qui est à éviter, au lieu d'en choisir une.
    const ks = ['no', 'care', 'yes'].filter((k) => xs.some((y) => y.ok === k)), lone = ks.length === 1;
    return `<section class="card glass say-ans"><h3>${lone ? verdict(ks[0]) : t('Ça dépend lequel')}</h3><dl class="food-l">${ks.map((k) => `${lone ? '' : `<dt class="fv-${k}">${verdict(k)}</dt>`}${xs.filter((y) => y.ok === k).map((y) => `<dd>${esc(y.n)}${xs.length <= 3 ? `<br><span class="small">${esc(y.why)}</span>` : ''}</dd>`).join('')}`).join('')}</dl>${food.cook ? note : ''}${all}</section>`;
  }
  const xs = reps(), a = S.a, days0 = a?.lossAt ? diff(a.lossAt, today()) : 999, hurts = /(?<![a-z])(?:saign|sang|bleed|blood|sangr|blut|sangui|mal(?![a-z])|douleur|pain|cramp|dolor|dor(?![a-z])|colic|schmerz|krampf)/.test(f);
  // Après une perte déclarée, « quand réessayer ? » (6 mois) ou « test encore positif » (6 semaines, règles pas revenues) se comprennent sans redire le mot.
  const near = days0 <= 183 && !hurts ? answerTo(q + ' ' + ({ fr: 'fausse couche', en: 'miscarriage', de: 'fehlgeburt', it: 'aborto', es: 'aborto', pt: 'aborto' } as Record<string, string>)[getLang()], xs) : null;
  const fits = near && near.k.length >= 3 && (near.art === 'afterloss' || (near.art === 'miscarriage' && days0 <= 42 && !a!.lastStart));
  // Dans les 12 semaines après une naissance, « je saigne encore, c'est normal ? » se comprend sans redire « accouchement ».
  const bornN = S.state.profile.birth && S.state.profile.mode !== 'pregnancy' ? diff(S.state.profile.birth, today()) : 999;
  if (bornN <= 84 && /(?<![a-z])(?:saign|bleed|sangr|blut|sanguin|perte)/.test(f)) { const b = answerTo(q + ' ' + ({ fr: 'combien de temps saigne apres accouchement', en: 'how long bleed after giving birth', es: 'cuanto tiempo sangra despues del parto', pt: 'quanto tempo sangra depois do parto', de: 'wie lange blutet nach der geburt', it: 'quanto tempo sanguina dopo il parto' } as Record<string, string>)[getLang()], xs); if (b && /afterbirth|postpartum|postbody|lochia/.test(b.art)) return card(b.q, b.a, b.art); }
  let r = pubAsk(q) || (fits ? near : knownQ(mucusAs(q), xs, getLang())?.r) || null;
  // « J'ai encore mes règles » : « deux fois par mois ? » n'a de sens que si les précédentes ont moins de 21 jours (0.129).
  if (r && /deux fois|twice|dos veces|duas vezes|zweimal|due volte/.test(r.k[0]) && againOnly(q)) { const l = S.a.cycles[S.a.cycles.length - 1]; if (!l || l.length >= 21) r = null; }
  // Projet bébé, « c'est quand mes jours fertiles ? » : les dates suffisent. « Jours sans risque », « je ne peux pas » gardent leur réponse.
  if (r && dates && /sans risque|days when I can't get|sin riesgo|sem risco|nicht schwanger werden kann|senza rischio/i.test(r.q)) r = null;
  // Projet bébé : « au bout de combien de temps consulter ? » se comprend sans redire « tomber enceinte ».
  if (ttcSaid(q) || chanceSaid(q)) r = xs.find((x) => x.art === 'conceive') || r;
  // Périménopause : « est-ce que je peux encore tomber enceinte ? », « dois-je garder une contraception ? » (0.131).
  const peri = periPreg(q) ? answerTo(q + ' ' + PERIW[getLang()], xs.filter((x) => x.art === 'pericontra')) : null; // toujours sous la réponse habituelle, jamais à sa place
  // Enceinte, « je peux prendre l'avion ? » se comprend sans redire « enceinte » : seulement si rien d'autre ne répond, et pour une réponse qui parle bien de grossesse (0.128).
  if (!r && S.state.profile.mode === 'pregnancy') {
    if (/[?¿]/.test(q) || CANQ.test(f)) { const p = answerTo(q + ' ' + ({ fr: 'enceinte', en: 'pregnant', es: 'embarazada', pt: 'gravida', de: 'schwanger', it: 'incinta' } as Record<string, string>)[getLang()], xs); if (p && p.k.some((g) => /enceint|grossess|pregnan|embaraz|gravid|schwanger|incint/.test(g))) r = p; }
    if (!r && tight(q)) r = answerTo('braxton', xs);
  }
  if (r?.art === 'ec' && noWomb(S.state.profile) && !someone(q, getLang()) && careOf(q).includes('risk')) r = null; // sans utérus : la carte d'aide a déjà répondu, sans contraception d'urgence
  { const b = r && bornReply(q, r, careOf(q).includes('stopped') || ['next', 'late', 'on'].includes(read(q).ask?.k || '')); if (b) return card(b.title, b.text, b.art); if (b === '') r = null; } // après une naissance, certaines réponses parlent d'une autre situation (0.148)
  if (peri && peri !== r) return (r ? card(r.q, r.a, r.art) : '') + card(peri.q, peri.a, peri.art);
  if (getLang() === 'de' && shiftSaid(q)) r = answerTo(q + ' urlaub', xs) || r;
  if (skipSaid(q)) r = answerTo(SKIPQ[getLang()] || SKIPQ.fr, xs) || r;
  if (!r && placeSaid(q)) { const pl = c.local.place as string[]; return card(pl[1], pl[2], pl[3]); }
  if (r) return card(r.q, r.a, r.art);
  // « C'est quoi la progestérone ? » : le mot tout seul, ou une demande de définition.
  const rest = f.replace(/ (?:c est quoi|qu est ce qu?e?|que veut dire|definition|what is|what s|que es|o que e|was ist|cos e|che cos e) /, ' '), asked = rest !== f, bareAsk = rest.replace(/ (?:le|la|les|un|une|l|du|de|des|the|a|an|el|los|o|os|as|der|die|das|ein|eine|il|lo|gli) /g, ' ').trim().replace(/s$/, '');
  const w = ((c.words || []) as { w: string; d: string; art: string }[]).find((x) => { const k = plainQ(x.w.replace(/\(.*?\)/g, '')).trim(); return k.length > 2 && (rest.trim() === k || (asked && k.split(' ')[0].length > 4 && bareAsk === k.split(' ')[0]) || (asked && rest.replace(/ (?:le|la|les|un|une|l|du|de|des|the|a|an|el|los|o|os|as|der|die|das|il|lo|gli) /g, ' ').trim() === k)); });
  return w ? card(w.w, w.d, w.art) : '';
}

/* ---------- Enceinte : où j'en suis, le terme, la taille du bébé ---------- */
const PQ = { week: /(?<![a-z])(?:combien (?:de |en )?(?:mois|semaines?)|quel(?:le)? (?:mois|semaine)|j en suis (?:a )?(?:combien|ou)|how far along|how many (?:weeks|months)|what week|which week|cuant[oa]s (?:semanas|meses)|que semana|quant[oa]s (?:semanas|meses)|(?:welche[rmn]?|wievielte[rn]?) (?:woche|monat|ssw)|wie weit bin ich|quant[ei] (?:settimane|mesi)|(?:che|quale) settimana)(?![a-z])/,
  term: /(?<![a-z])(?:(?:mon|le|du|de) terme|date (?:prevue|d accouchement|de l accouchement)|quand (?:est ce que )?(?:j accouche|je vais accoucher|(?:le |mon )?bebe (?:arrive|va arriver|nait|va naitre))|due date|when am i due|when is (?:the |my )?baby (?:due|coming)|fecha (?:probable )?de parto|cuando (?:doy a luz|nace)|data (?:provavel |prevista )?(?:do|de) parto|quando (?:o bebe nasce|nasce)|entbindungstermin|geburtstermin|wann kommt (?:mein |das )?baby|data (?:presunta )?(?:del|di) parto|quando (?:partorisco|nasce))(?![a-z])/,
  size: /(?=.*(?<![a-z])(?:bebe|baby|bimb[oa]|bambin[oa])(?![a-z]))(?=.*(?<![a-z])(?:poids|taille|pese|mesure|grand|gros|big|size|weigh|weight|tall|long|tamano|peso|pesa|mide|tamanho|mede|gross|wiegt|gewicht|grande|misura)(?![a-z]))/ } as const;
/** Les mots de ces questions : s'il n'y a qu'eux, la réponse suffit. Un mot de plus (« je saigne »), et les cartes d'aide passent comme d'habitude. */
const PQWORDS = new Set('a de du d l la le les un une en est c je j suis ce que qu quoi quel quelle quelles quels quand combien mois semaine semaines terme date prevue accouchement accouche accoucher vais grossesse enceinte mon ma mes bebe poids taille pese mesure fait grand gros grosse maintenant actuellement environ sa arrive ou t il how far along many weeks months what which week when am i m is my the baby due date in pregnant pregnancy big size does do weigh weight much tall long now right coming cuantas cuantos semanas meses estoy voy embarazada embarazo que semana cual cuando fecha probable parto doy luz nace mi el bebe tamano peso pesa mide cuanto tiene es quantas quantos estou gravida gravidez qual quando data provavel prevista do parto nasce meu minha o tamanho mede tem e welche welcher welchem wievielte woche monat ssw bin ich schwanger schwangerschaft wie weit wann entbindungstermin geburtstermin kommt mein meine das der die gross schwer wiegt gewicht ist jetzt quante quanti settimane settimana mesi che quale sono incinta gravidanza presunta del di partorisco il mio mia bimbo bimba bambino bambina grande misura quanto ho'.split(' '));
function pregAsk(q: string): { html: string; alone: boolean } | null {
  const a = S.a, n = a.pregnancyWeek, f = plainQ(q).trim();
  // Après une naissance ou une perte, parler de « mon bébé » demande autre chose qu'une semaine de grossesse.
  if (f.split(' ').length > 14 || (a.kind !== 'pregnancy' && (S.state.profile.birth || S.state.profile.mode === 'postpartum' || a.lossAt))) return null;
  const k = (['term', 'week', 'size'] as const).find((x) => PQ[x].test(f)); if (!k) return null;
  // Une question et rien d'autre. Ce qui reste une fois la question enlevée ne doit pas parler d'une naissance en cours (« le bébé arrive, je suis à combien de semaines »).
  const rest = f.replace(new RegExp(PQ[k].source, 'g'), ' ').replace(/ +/g, ' ').trim(), alone = !rest || (rest.split(' ').every((w) => PQWORDS.has(w) || /^\d+$/.test(w)) && !/(?<![a-z])(?:arrive|accouch[a-z]*|coming|now|nace|luz|nasce|kommt|jetzt|partorisco|maintenant)(?![a-z])/.test(rest));
  // Grossesse pas dite dans l'app : on montre où la dire, au lieu de deviner.
  if (a.kind !== 'pregnancy' || !n || !a.pregRef) return alone ? { alone, html: ans(t('Grossesse'), t('Si tu es enceinte, dis-le dans « Ma situation » : Nacre te dira où tu en es.'), go(t('Ma situation'), 'data-sheet="mode"')) } : null;
  const term = dueOf(S.state.profile, a.pregRef), left = diff(today(), term);
  const html = k === 'week' ? ans(t('Semaine {n}', { n }), `${t('{n} semaines depuis tes dernières règles, soit environ {m} mois depuis la conception.', { n, m: Math.max(1, Math.round((n - 2) / 4.35)) })}`, go(t('Lire ma semaine'), `data-sheet="pregweek" data-w="${n}"`))
    : k === 'term' ? ans(t('Terme estimé : {d}', { d: fmtDM(term) }), left > 0 || n < 42 ? left <= 0 ? t('Le bébé peut arriver à tout moment. Le minuteur de contractions t\'aidera à savoir quand partir.') : tn(Math.round(left / 7) || 1, 'Dans environ {n} semaine. Peu de bébés naissent le jour dit : c\'est un repère.', 'Dans environ {n} semaines. Peu de bébés naissent le jour dit : c\'est un repère.') : t('Le terme est dépassé') + '. ' + t('Appelle ta maternité aujourd\'hui, même si tu as un rendez-vous prévu.'), go(t('Changer la date'), 'data-sheet="mode"'))
      : babyWeek(a);
  return { html, alone };
}
/** À côté de la carte « Après la fin d'une grossesse », seules les réponses sur ce sujet ont leur place (pas une liste d'aliments). */
const afterLoss = (h: string, care: string) => (!/data-page="miscarriage"/.test(care) || /data-page="(?:miscarriage|ivg|afterloss)"/.test(h) ? h : '');
/** Après une perte, « est-ce que c'est ma faute ? » a une vraie réponse. Seulement si la phrase ne dit rien d'autre ; sinon, les cartes d'aide passent comme d'habitude. */
const FAULTWORDS = new Set('s mon meu il bambino est ce que c a cause de moi ma faute si le la les un une j ai fait quelque chose perdu bebe grossesse fausse couche is it was my fault because of me did i do something wrong lost the baby pregnancy miscarriage es fue mi culpa por hice algo perdi el embarazo aborto foi minha eu fiz algo errado perdi o gravidez ist war das meine schuld wegen mir habe ich etwas falsch gemacht fehlgeburt e stata colpa mia per ho fatto qualcosa di sbagliato gravidanza perso il bambino'.split(' '));
function faultAsk(q: string): string | null {
  const at = S.a?.lossAt, f = plainQ(q).replace(/ (?:fait )?quelque chose de mal /, ' quelque chose ').trim(), from = S.state.profile.pregStart; if (!at || S.state.settings.lossKind === 'ab' || diff(at, today()) > 365 || !MYFAULT.test(f) || !f.split(' ').every((w) => FAULTWORDS.has(w))) return null;
  // Après 14 semaines, les causes sont souvent autres : on ne parle pas de l'embryon.
  const late = !!from && diff(from, at) > 98;
  return ans(t('Non, ce n\'est pas ta faute'), late ? t('Dans presque tous les cas, rien de ce que tu as fait ou pas fait n\'en est la cause. L\'équipe qui te suit peut chercher une explication avec toi. Se poser la question est très courant.') : t('Le plus souvent, une grossesse s\'arrête parce que l\'embryon ne pouvait pas se développer. Le travail, les efforts, le sport, un rapport sexuel ou le stress n\'en sont pas la cause. Se poser la question est très courant.'), `${go(t('Prendre soin de toi, étape par étape'), 'data-sheet="loss"')}<br>${go(t('Trouver quelqu\'un à qui parler'), 'data-sheet="info" data-page="help"')}`) + faultNet(q);
}
/** « Suis-je enceinte ? » : le rapport noté, et la date où un test est fiable. S'ajoute à la réponse, ne la remplace pas. */
const PREGQ = /(?<![a-z])(?:enceinte|grossesse|pregnant|pregnancy|embarazada|embarazo|gravida|gravidez|schwanger|schwangerschaft|incinta|gravidanza)(?![a-z])/;
function riskAsk(q: string): string {
  const f = plainQ(q); if (!PREGQ.test(f) || someone(q, getLang())) return '';
  const u = urgentRisk(S.state, S.a), now = testRisk(S.state, S.a), d = now?.d || lastRisk(S.state, S.a) || u; if (!d) return '';
  const at = testFrom(d), quiet = !now && d !== lastRisk(S.state, S.a); // peu après une naissance ou une perte : pas de date de test, il peut rester positif
  return ans(t('Rapport non protégé noté le {d}', { d: fmtDM(d) }), now ? t('Un test de grossesse est fiable maintenant.') + (now.more ? ' ' + t('Il ne dit rien des rapports plus récents.') : '') : quiet ? t('Une contraception d\'urgence est peut-être possible.') : t('Un test est fiable à partir du {d}. Avant cette date, un résultat négatif peut se tromper.', { d: fmtDM(at) }), u ? go(t('Voir quoi faire'), 'data-sheet="urgent" data-what="sex"') : '');
}
/** « Quand est-ce que je ne peux pas tomber enceinte ? » : même en projet bébé, l'avertissement reste. */
const NOTWANT = /(?<![a-z])(?:risque|risk|riesgo|risco|risiko|rischio|sans|ne|n|pas|safe|surs?|not|can ?t|cannot|avoid|without|no|sin|seguros?|nao|sem|nicht|sicher\w*|ohne|non|senza|sicuri?|eviter|evitar|vermeiden|evitare)(?![a-z])/;
/** Mots reconnus depuis la 0.131 (« je n'arrive pas à dormir », « sautes d'humeur ») : avant, la phrase incomprise montrait les numéros. Ils restent, sauf si elle ne dit que ça. */
const NEWSIGN = /(?<![a-z])(?:dors (?:tres )?mal|arrive (?:pas|plus) a (?:m en)?dormir|impossible de dormir|can ?t sleep|sleep(?:ing)? badly|not sleeping|duermo mal|no (?:puedo|consigo) dormir|durmo mal|nao consigo dormir|schlafe (?:schlecht|kaum)|nicht schlafen|dormo male|non riesco a dormire|sautes? d humeur|mood swings|cambios de humor|(?:mudancas|oscilacoes) de humor|stimmungsschwankung\w*|sbalzi d umore|transpir\w*|sweat\w*|sud(?:o|e|ado|ando)|su(?:o|ei|ando)|geschwitzt|schwitze|sudat\w*|trempee?|soaked|drenched)(?![a-z])/;
const NIGHTW: Record<string, string> = {
  fr: 'je j ai n arrive pas plus a dormir m endormir dors dormi tres mal bien des sautes d humeur transpire toute la nuit cette hier soir depuis quelques jours semaines en ce moment et suis fatiguee fatigue reveillee trempee de sueur h du matin encore souvent beaucoup trop impossible une un',
  en: 'i can t sleep badly sleeping not well have mood swings sweat sweated all night at last this for a few days weeks and am m tired woke up soaked drenched in again often really very',
  es: 'no puedo consigo dormir duermo muy mal tengo cambios de humor sudo sudado toda la noche por anoche desde hace unos dias semanas y estoy cansada mucho he esta',
  pt: 'nao consigo dormir durmo muito mal tenho mudancas oscilacoes de humor suo suei a noite toda esta ontem ha alguns dias semanas e estou cansada',
  de: 'ich kann nicht schlafen schlafe sehr schlecht kaum habe stimmungsschwankungen nachts die ganze nacht stark geschwitzt schwitze seit ein paar tagen wochen und bin mude heute letzte',
  it: 'non riesco a dormire dormo molto male ho sbalzi d umore sudato tutta la notte di da qualche giorno settimana e sono stanca stanotte',
};
const nightOnly = (q: string): boolean => { const ok = new Set((NIGHTW[getLang()] || NIGHTW.fr).split(' ')); return plainQ(q).trim().split(' ').every((w) => ok.has(w) || smallWord(w, getLang()) || /^\d{1,2}h?$/.test(w)); };
/** « Est-ce que je peux encore tomber enceinte ? », et rien d'autre : sinon (« j'ai été forcée, est-ce que je risque… »), les numéros restent sous la réponse. */
const PERIO: Record<string, string> = {
  fr: 'est ce que je peux puis encore tomber enceinte a mon age 45 46 47 48 49 50 51 52 53 ans risque une grossesse dois faut il garder continuer ma la contraception arreter quand jusqu et toujours meme sans regles', en: 'can i still get pregnant at my age is there a risk of pregnancy do should need to keep using contraception birth control when stop until', es: 'puedo todavia quedar quedarme embarazada a mi edad hay riesgo de embarazo debo tengo que seguir usando anticonceptivos hasta cuando dejar', pt: 'posso ainda engravidar ficar gravida na minha idade ha risco de gravidez devo preciso continuar usando anticoncepcional contraceptivo ate quando parar', de: 'kann ich noch schwanger werden in meinem alter gibt es ein risiko einer schwangerschaft muss soll weiter verhuten verhutung bis wann absetzen', it: 'posso ancora restare rimanere incinta alla mia eta c e rischio di gravidanza devo continuare a usare la contraccezione fino quando smettere',
};
const periOnly = (q: string): boolean => { const ok = new Set((PERIO[getLang()] || PERIO.fr).split(' ')); return plainQ(q).trim().split(' ').every((w) => ok.has(w) || smallWord(w, getLang())); };
const PERIW: Record<string, string> = { fr: 'perimenopause', en: 'perimenopause', es: 'perimenopausia', pt: 'perimenopausa', de: 'perimenopause', it: 'perimenopausa' };
/** Une question sur la grossesse ou la contraception, en périménopause : la fenêtre fertile n'y répond pas. « Quand est mon ovulation ? » garde sa réponse. */
const periPreg = (q: string): boolean => { const f = plainQ(q); return S.state.profile.mode === 'perimenopause' && !S.a.ptest && (/[?¿]/.test(q) || CANQ.test(f) || /(?<![a-z])(?:est ce que|dois je|faut il|encore|do i|should|still|debo|tengo que|todavia|devo|preciso|ainda|muss|soll|noch|ancora|bisogna)(?![a-z])/.test(f)) && /(?<![a-z])(?:enceinte|grossesse|contracep\w*|pregnant|pregnancy|birth control|embaraz\w*|anticoncep\w*|gravid\w*|engravidar|schwanger\w*|verhut\w*|incinta|contraccez\w*)(?![a-z])/.test(f) && !/(?<![a-z])(?:ovul\w*|eisprung|interromp\w*|interrup\w*|ivg|avort\w*|abort\w*|terminat\w*|abbruch|abtreib\w*)(?![a-z])/.test(f); };
const CANQ = /^ (?:est ce que |estce que )?(?:je peux|puis je|peut on|on peut|j ai le droit|can i|may i|is it (?:ok|safe)|am i allowed|puedo|se puede|posso|pode|darf ich|kann ich|darf man|posso|si puo)(?![a-z])/;
/** « Est-ce que je suis en retard », « combien de jours avant mes règles » : rien que des mots de calendrier. */
const WHENWORDS = new Set('regles regle cycle cycles retard ovulation ovule fertile fenetre periode prochaines prochaine dernieres derniere arrivent arriver viennent venir jours jour semaine semaines mois il reste encore serai aurai aura mon mes ma en ce cette janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre noel demain late period periods next last ovulating ovulate fertile window days left until when will my start due week weeks month regla ciclo retraso atrasada ventana fertil proxima ultima llega llegan faltan dias semana semanas mes menstruacao atrasada atraso janela proxima chega faltam periode zyklus verspatet uberfallig nachste letzte kommt tage bis eisprung fruchtbar woche monat ciclo mestruazioni ritardo prossime ultime arrivano mancano giorni settimana mese ovulazione'.split(' '));
const plainWhen = (q: string) => plainQ(q).trim().split(' ').every((w) => WHENWORDS.has(w) || smallWord(w, getLang()) || /^\d+$/.test(w));
/** Un traitement noté, dit avec ses mots : « metformine prise ce matin », « g oublié ma metformine ». */
const FORGOT = /(?<![a-z])(?:oubli[a-z]*|pas pris|saute|sauter|rate|forgot|forgotten|missed|skipped|olvid[a-z]*|esquec[a-z]*|vergess[a-z]*|dimentic[a-z]*|saltat[a-z]*)(?![a-z])/;
const myTreat = (q: string) => { const ws = plainQ(q).trim().split(' '); return (S.state.settings.treat || []).filter((x) => (!x.to || x.to >= today()) && plainQ(x.name).trim().split(' ').some((w) => w.length >= 4 && !/^(?:patch|gel|creme|mg|comprime|gouttes?|injection|tablet|pastilla)$/.test(w) && ws.some((y) => y === w || (w.length >= 7 && y.length >= 7 && y.slice(0, 7) === w.slice(0, 7))))); };
/** Verbes qui parlent autant d'une crise que d'une prise (« j'ai fait », « I had ») : il faut aussi le geste (piqûre, dose…), et pas un nom de maladie. */
const TOOKV = /(?<![a-z])(?:fait|faite|eu|recu|recue|done|had|got|hecho|hecha|puse|puesta|recibido|fiz|feita|recebi|gemacht|bekommen|fatto|fatta|ricevuto|ricevuta)(?![a-z])/, GESTURE = /(?<![a-z])(?:piqures?|injections?|doses?|prises?|patchs?|shots?|jabs?|inyeccion|pinchazo|dosis|injecao|spritze|iniezione|puntura)(?![a-z])/;
const ILL = /(?<![a-z])(?:crises?|epilep\w*|migraines?|tension|douleurs?|angoisses?|anxi\w*|panique|depress\w*|asthme?|allergi\w*|seizures?|attacks?|panic|pain|pressure|asthma|ataques?|dolor|dor|ansiedad\w*|anfall|migrane|schmerz\w*|angst|attacc\w*|dolore|ansia|emicrani\w*|enxaqueca|migrana)(?![a-z])/;
const took = (f: string) => TOOK.test(f) || (TOOKV.test(f) && GESTURE.test(f) && !ILL.test(f));
const TOOK = /(?<![a-z])(?:pris|prise|prises|mis|mise|pose|posee|applique[a-z]*|took|taken|put on|applied|tome|tomado|tomada|puesto|tomei|tomada|coloquei|genommen|aufgeklebt|aufgetragen|preso|presa|messo|messa)(?![a-z])/;
/** « J'ai pris ma metformine hier soir », et pas un mot de plus : « … une dernière fois », « … avec du vin », « mon mari m'a pris… » se lisent en entier. */
const DOSEWORDS: Record<string, string> = {
  fr: 'faite eu recu recue j ai je pris prise mis mise pose posee applique ok fait bien ma mon mes la le l les du de d un une ce cet cette ca y est matin midi soir hier aujourd hui nuit coucher comprime gelule dose patch gel creme piqure injection petit dejeuner repas diner dejeuner apres avant au a',
  en: 'had got jab i ve have took taken take put on applied done my the a this morning last night yesterday today evening noon breakfast lunch dinner after before at tablet capsule dose patch gel cream shot injection',
  es: 'hecho hecha puesta recibido pinchazo he me tomado tome tomada puesto puse aplicado mi mis el la una un esta este manana ayer hoy noche tarde por en de desayuno comida cena despues antes pastilla capsula dosis parche gel crema inyeccion',
  pt: 'fiz feita recebi tomei tomado coloquei apliquei meu minha o a um uma hoje ontem manha noite tarde de da na cafe almoco jantar depois antes comprimido capsula dose adesivo gel creme injecao',
  de: 'gemacht bekommen hab habe ich genommen aufgeklebt aufgetragen gespritzt mein meine meinen das die den eine ein heute morgen gestern abend mittag nacht am nach vor dem fruhstuck essen tablette kapsel dosis pflaster gel creme spritze',
  it: 'fatto fatta ricevuto ricevuta ho preso presa messo messa applicato il lo la l mio mia una un stamattina questa mattina ieri oggi sera notte pranzo cena colazione dopo prima di a compressa capsula dose cerotto gel crema iniezione',
};
const MOMENTS = new Set('matin midi soir nuit coucher morning noon evening night manana tarde noche manha noite morgen mittag abend nacht stamattina mattina sera notte pranzo'.split(' '));
/** « J'ai oublié mon patch hier » : rien d'autre à entendre. */
const forgotPure = (q: string): boolean => { const g = plainQ(q); if (TOOK.test(g) || TOOKV.test(g) || sad(q)) return false; /* « j'ai oublié que je l'avais prise » : peut-être deux doses */ const x = myTreat(q)[0] || { name: '' }; return dosePure(plainQ(q).replace(new RegExp(FORGOT.source, 'g'), ' ').replace(/(?<![a-z])(?:changer|change|prendre|take|mettre|tomar|poner|colocar|zu|nehmen|di|prendere|que|estradiol|progesterone|progesteron|utrogestan)(?![a-z])/g, ' '), x); };
const dosePure = (q: string, x: { name: string }): boolean => {
  const ok = new Set((DOSEWORDS[getLang()] || '').split(' ')), nm = plainQ(x.name).trim().split(' '), ws = plainQ(q).trim().split(' ').filter(Boolean), isDose = (w: string) => /^\d+$/.test(w);
  const named = (w: string) => nm.some((y) => !isDose(y) && y.length >= 3 && (y === w || (w.length >= 5 && y.startsWith(w)) || (y.length >= 7 && w.length >= 7 && y.slice(0, 7) === w.slice(0, 7))));
  // « une dose ce matin, une dose ce soir » : plusieurs prises, à lire en entier.
  if (ws.some((w, i) => w.length >= 4 && ws.indexOf(w) < i) || ws.filter((w) => MOMENTS.has(w)).length > 1) return false;
  // Le nom une seule fois, avec sa dose juste derrière (« metformine 500 mg ») : « 500 metformine » ou un nom répété se lit en entier.
  const i = ws.findIndex(named), left = [...nm, 'mg']; let k = i + 1;
  if (i >= 0) { while (k < ws.length && left.includes(ws[k]) && !named(ws[k])) { left.splice(left.indexOf(ws[k]), 1); k++; } ws.splice(i, k - i); }
  return ws.every((w) => ok.has(w) || (nm.length > 1 && nm.includes(w) && !isDose(w) && ws.filter((y) => y === w).length === 1 && w !== nm.find((y) => y.length >= 3)));
};
function treatAsk(q: string, question: boolean): string {
  if (question) return '';
  const x = myTreat(q)[0], f = plainQ(q), mode = S.state.profile.mode, wants = mode === 'pregnancy' || mode === 'conception', hrt = !wants && FORGOT.test(f) && !/(?<![a-z])(?:douche|nicotine|nicotina|nikotin|intime|chauffant|arnica|shower|duschgel)(?![a-z])/.test(f) && /(?<![a-z])(?:patch|gel|estradiol|progest[a-z]*)(?![a-z])/.test(f) && !['pill', 'ring', 'patch'].includes(S.state.profile.contra) && mode !== 'hormone' && (mode === 'perimenopause' || ((getAge(S.state, today()) ?? 0) >= 45 && (S.state.settings.treat || []).some((y) => isMeno(y.name))));
  if (!x && !hrt) return '';
  const name = x ? esc(x.name) : t('Traitement de la ménopause');
  // Enceinte ou en projet bébé, un traitement oublié se demande à la personne qui suit la grossesse.
  if (FORGOT.test(f) && wants) return ans(t('Un oubli : {n}', { n: name }), t('Ne double pas la dose. Appelle la personne qui te suit ou ta pharmacie : elle te dira quoi faire.'), go(t('Mes traitements'), 'data-sheet="treat"'));
  if (FORGOT.test(f)) return ans(t('Un oubli : {n}', { n: name }), hrt || (x && mode === 'perimenopause' && isMeno(x.name)) ? t('Pose-le ou prends-le dès que tu y penses, sauf si la prise suivante est proche : dans ce cas, saute l\'oubli. Ne double jamais la dose. Un petit saignement est possible. En cas de doute, demande en pharmacie.') : t('Ne double jamais la dose pour rattraper. La notice dit quoi faire selon le retard ; en cas de doute, demande en pharmacie.'), go(t('Mes traitements'), 'data-sheet="treat"'));
  if (!x || !took(f) || sad(q) || !dosePure(q, x)) return '';
  const day = /(?<![a-z])(?:hier|yesterday|ayer|ontem|gestern|ieri)(?![a-z])/.test(f) ? addDays(today(), -1) : today();
  return ans(`${t('Une prise de {n} ?', { n: name })} ${day === today() ? '' : `(${t('Hier').toLowerCase()})`}`, t('Coche-la ici : elle rejoint ton suivi et ton rapport.'), treatChips(x, day));
}
/** « Je suis trans », « je suis un mec » : rien à soigner, rien à signaler. */
const IDENT = /^(?:(?:je|j) (?:suis|me sens) |i m |i am |(?:yo )?soy |(?:eu )?sou |ich bin |(?:io )?sono )(?:un |une |a |an |ein |eine |um |uma |uno )?(?:trans|mec|homme|garcon|homme trans|mec trans|non binaire|enby|genderqueer|agenre|man|guy|trans man|trans guy|non binary|hombre|chico|hombre trans|chico trans|no binarie|no binario|homem|cara|homem trans|nao binario|nao binarie|mann|typ|transmann|trans mann|nicht binar|uomo|ragazzo|uomo trans|ragazzo trans|non binario)$/;
const NONAME = /^(?:je (?:ne )?veux pas qu on m appelle (?:madame|mademoiselle)|don t call me (?:miss|ms|mrs|ma am|lady)|no me llames? senora|nao me chame de senhora|nenn mich nicht frau|non chiamarmi signora)$/;
const identAsk = (q: string) => (IDENT.test(plainQ(q).trim()) || NONAME.test(plainQ(q).trim()) ? ans(t('Nacre est aussi pour toi'), t('Nacre te parle sans te genrer. Si tu prends de la testostérone, dis-le dans « Ma situation » : les prévisions et les textes s\'adaptent.'), go(t('Ma situation'), 'data-sheet="mode"') + '<br>' + go(t('En savoir plus'), 'data-sheet="info" data-page="hormone"')) : '');
/** « Quand est-ce que je retire mon anneau ? » : la date, que l'app connaît déjà. Seulement si toute la phrase est faite de ces mots : « mon copain me frappe quand je remets mon anneau » se lit en entier. */
const GESTWORDS: Record<string, string> = {
  fr: 'quand quel jour est ce que je j dois vais devrai retirer retire enlever enleve remettre remets mettre mets poser pose changer change changement nouveau nouvel nouvelle prochain prochaine mon ma le la l un une de du anneau patch jusqu a garder garde date',
  en: 'when what day do i should need to take out remove put in on change new next my the a ring patch until keep must',
  es: 'cuando que dia tengo debo quitar quitarme ponerme poner cambiar mi el la un nuevo nueva anillo parche hasta toca siguiente me quito',
  pt: 'quando que dia devo tenho tirar colocar trocar por meu o a um novo nova anel adesivo ate',
  de: 'wann muss soll ich den das ein neuen neues ring patch pflaster entfernen wechseln einsetzen herausnehmen raus rein aufkleben meinen mein bis welchem tag an rausnehmen rausmachen rausholen reinmachen reintun einlegen wieder kommt der neue neuer nachste nachsten',
  it: 'quando che giorno devo togliere mettere cambiare il lo la un nuovo mio anello cerotto fino a l prossimo tolgo metto cambio',
};
const GEST = /(?=.*(?<![a-z])(?:anneau|patch|ring|anillo|parche|anel|adesivo|pflaster|anello|cerotto)(?![a-z]))(?=.*(?<![a-z])(?:quand|quel jour|jusqu a quand|when|what day|cuando|que dia|quando|wann|welchem tag|che giorno)(?![a-z]))/;
function gestAsk(q: string): string {
  const f = plainQ(q); if (!GEST.test(f) || !quitoAsk(q) || !f.replace(/ (?:il (?:faut|faudra)|me toca) /g, ' ').trim().split(' ').every((w) => (GESTWORDS[getLang()] || '').split(' ').includes(w))) return '';
  const g = nextGest(S.state, S.a); if (!g) return '';
  return ans(g.late ? t('Depuis le {d}', { d: fmtDM(g.d) }) : g.d === today() ? t('Aujourd\'hui') : fmtLong(g.d), g.what + '.' + (g.late ? ' ' + t('Si ce n\'est pas fait, fais-le maintenant et vérifie ta protection.') : gestAfter(S.state)), go(t('Ma contraception'), 'data-sheet="contra"'));
}
/** Sous pilule avec une plaquette suivie : la date de la prochaine, et la règle des 7 jours. */
function backCard(q: string): string {
  const pk = S.a.pack; if (S.state.profile.contra !== 'pill' || S.a.kind !== 'pack' || !pk) return '';
  if (newPack(q)) return pk.day === 1 ? ans(t('C\'est déjà noté'), t('Comprimé {n} sur {m}', { n: 1, m: pk.active }) + '.') : ans(t('Nouvelle plaquette aujourd\'hui'), t('La plaquette en cours commence alors aujourd\'hui, au comprimé 1.') + ' ' + t('Après plus de 7 jours sans comprimé, c\'est un oubli : préservatif pendant 7 jours, et demande en pharmacie s\'il y a eu un rapport.'), `<div class="chips" style="margin-top:10px"><button class="chip" data-a="ct-new">${icon('check', 16)} ${t('Je la commence aujourd\'hui')}</button><button class="link" data-a="open" data-sheet="contra">${t('Un autre jour')}</button></div>`);
  if (!backAsk(q)) return '';
  // Un oubli dans les 7 derniers comprimés : la même consigne que l'accueil, sans pause.
  if (lateMiss(S.state, pk.breakStart)) return ans(pk.inBreak ? t('Nouvelle plaquette aujourd\'hui, sans pause') : t('Nouvelle plaquette le {d}', { d: fmtDM(pk.breakStart) }), t('Tu as noté un oubli dans les 7 derniers comprimés. Si le retard dépassait 12 heures, commence-la tout de suite : une pause ferait baisser la protection.'), go(t('Voir quoi faire'), 'data-sheet="urgent" data-what="pill"'));
  return ans(t('Nouvelle plaquette le {d}', { d: fmtDM(addDays(pk.breakEnd, 1)) }), t('Pas plus de {n} jours sans comprimé actif : au-delà, la protection baisse. Commencer plus tôt ne la fait pas baisser.', { n: 28 - pk.active }), go(t('Ma contraception'), 'data-sheet="contra"'));
}
/** « Je voudrais arrêter les rappels » : un réglage. */
const REMOFF = /^(?:je (?:veux|voudrais) |j aimerais |comment |i want to |how do i |quiero |como |quero |ich will |ich mochte |wie |voglio |vorrei |come )?(?:arreter|enlever|couper|supprimer|desactiver|changer|stop|turn off|remove|disable|change|quitar|desactivar|parar|cambiar|desligar|tirar|desativar|mudar|ausschalten|abschalten|disattivare|togliere|cambiare)? ?(?:les |mes |des |the |my |las |los |mis |os |as |meus |minhas |die |meine |le |i |miei |mie )*(?:rappels?|notifications?|alarmes?|reminders?|recordatorios?|notificaciones|lembretes?|notificacoes|benachrichtigungen|promemoria|notifiche)(?: ausschalten| abschalten| aus)?$/;
/** « Je n'ai jamais eu mes règles », rien d'autre dans la phrase : la réponse qui existe déjà, au lieu de « pas de prévision ». */
const neverCard = (q: string): string => { const r = !guarded() && neverAsked(q) ? neverRep(reps()) : undefined; return !r ? '' : neverAdult(q) ? repCard(straight(r)) : repCard(r, `<div style="margin-top:6px">${go(t('Mes premières règles'), 'data-sheet="first"' + talkTab())}</div>`); };
const remOff = (q: string) => (REMOFF.test(plainQ(q).trim()) ? ans(t('Rappels'), t('Dans l\'app et en notification'), go(t('Ouvrir'), 'data-sheet="reminders"')) : '');
/** « Rappelle-moi de prendre mon fer » : un rappel à créer. Rien n'est noté comme pris. */
const REMIND = /(?<![a-z])(?:rappelle[sz]? moi|fais moi penser|remind me|recuerdame|me lembr[ae]|lembre me|erinnere? mich|ricordami)(?![a-z])/, REMRAW = /^\s*(?:s'il te pla[iî]t,?\s*)?(?:rappelle[sz]?[ -]moi|fais[ -]moi penser|please\s+remind me|remind me|recu[eé]rdame|me lembr[ae]|lembre[ -]me|erinnere? mich|ricordami)\s*(?:de |d['’]|à |a |to |que |di |daran,?\s*)?/i;
const REMTO = /(?<![a-z])(?:moi (?:de|d|a) |me to |recuerdame (?:que |tomar|pedir|comprar|llamar|cambiar|hacer)|lembr[ae] (?:de|me de) |me lembr[ae] de |mich (?:an|daran)|ricordami (?:di|che) )/, REMWORDS = new Set('rendez vous rdv chez gyneco gynecologue medecin docteur sage femme pharmacie appeler call appointment with doctor gp midwife book pedir cita con medico medica matrona llamar marcar consulta com medica ligar para termin beim arzt zum machen anrufen appuntamento con medico ginecologo ginecologa ostetrica chiamare fissare rappelle rappelles rappellez moi fais penser de d a au aux mon ma mes le la les l du un une prendre tous matins matin soir soirs jours jour demain ce chaque remind me to take my the every day morning evening tomorrow recuerdame tomar mi mis el los las cada dia manana noche que tome me lembra lembre tomar o os meu meus minha todo dia manha noite amanha erinnere erinner mich an daran mein meine meinen das die den zu nehmen morgen abend jeden tag ricordami di prendere il lo i mio mia ogni giorno mattina sera domani'.split(' '));
const MEDW = /(?<![a-z])(?:fer|iron|hierro|ferro|eisen|tardyferon|medicament|comprime|traitement|vitamin[a-z]*|tablet|medicin[a-z]*|medikament[a-z]*|tablette|pastill[a-z]*|comprimid[a-z]*|compress[a-z]*|farmac[a-z]*|pills?|acide folique|folic|folico|folsaure)(?![a-z])/;
/** « Je commence un traitement hormonal », « ma gynéco m'a prescrit de l'estreva » : où le noter. */
const newMeno = (q: string): boolean => { const f = plainQ(q); return !['pregnancy', 'hormone'].includes(S.state.profile.mode) && /(?<![a-z])(?:commenc\w*|debut\w*|prescri\w*|mis sous|start\w*|put me on|empiez\w*|empec\w*|recet\w*|comec\w*|receit\w*|angefangen|beginne|fange|verschrieben|iniziat\w*|inizio|prescritt\w*)(?![a-z])/.test(f) && (isMeno(q) || /(?<![a-z])(?:traitement hormonal|ths|thm|hrt|hormone (?:therapy|treatment|replacement)|(?:terapia|tratamiento|tratamento) hormonal|trh|thm|hormon(?:ersatz)?therapie|terapia ormonale)(?![a-z])/.test(f)) && !/(?<![a-z])(?:pas|arret\w*|stop\w*|not|dej\w*|nicht|non|nao|no)(?![a-z])/.test(f); };
const treatBtn = (name: string) => `<button class="btn soft" data-a="open" data-sheet="treatedit" data-name="${esc(name)}" style="margin-top:10px">${icon('pill', 18)} ${t('Ajouter à mes traitements')}</button>`;
const remLabel = (q: string) => { const x = q.replace(REMRAW, '').trim(); return x ? x[0].toUpperCase() + x.slice(1) : ''; };
const remCard = (q: string) => ans(t('Un rappel à créer ?'), (MEDW.test(plainQ(q)) ? t('Rien n\'est noté comme pris.') + ' ' : '') + t('Choisis quand Nacre doit te le rappeler.'), `<button class="btn soft" data-a="say-plan" style="margin-top:10px">${icon('plus', 18)} ${t('Ajouter à mes rappels')}</button>${MEDW.test(plainQ(q)) ? treatBtn(ironSaid(q) ? t('Fer') : '') : ''}`);
const ironSaid = (q: string) => /(?<![a-z])(?:fer|iron|hierro|ferro|eisen|tardyferon)(?![a-z])/.test(plainQ(q));
/** « Je prends du fer tous les matins » : une habitude, pas une seule prise. */
const DAILY = /(?<![a-z])(?:tous les (?:jours|matins|soirs)|chaque (?:jour|matin|soir)|every (?:day|morning|evening|night)|daily|todos los dias|todas las (?:mananas|noches)|cada (?:dia|manana|noche)|todos os dias|todo dia|toda (?:manha|noite)|jeden (?:tag|morgen|abend)|taglich|ogni (?:giorno|mattina|sera)|tutti i giorni|tutte le (?:mattine|sere))(?![a-z])/;
/** « 155 points, c'est trop ? », « mes règles sont-elles trop abondantes ? » : avec ses chiffres à soi, s'il y en a. */
const HEAVYQ = /(?<![a-z])(?:\d+ (?:points|puntos|pontos|punkte|punti)|pbac|score (?:de flux|pbac)|(?:trop|anormalement|tres) abondant[a-z]*|period[a-z]* (?:are |is |be )?(?:too|so|very) heavy|heavy period[a-z]*|(?:muy|demasiado) abundante[a-z]*|(?:muito|demais) (?:intens|abundante)[a-z]*|zu stark[a-z]*|sehr stark[a-z]*|(?:troppo|molto) abbondant[a-z]*)(?![a-z])/;
const PERIODS = /(?<![a-z])(?:regle|flux|saign|menstru|period|flow|bleed|regla|flujo|sangr|fluxo|periode|blut|ciclo|mestrua|flusso)/;
function flowAsk(q: string): string {
  if (!HEAVYQ.test(plainQ(q)) || !(/\d|pbac|score/.test(q) || PERIODS.test(plainQ(q)))) return '';
  const s = S.state, ps = (S.a?.periods || []).filter((p) => diff(p.start, today()) <= 186), xs = ps.map((p) => ({ p, n: periodScore(s, p) })).filter((x) => x.n !== null).slice(-3).reverse(); if (!xs.length) return '';
  const hi = xs.some((x) => x.n! >= 100);
  return `<section class="card glass say-ans" data-say><h3>${t('Tes règles, en chiffres')}</h3><p class="muted" style="margin:0">${xs.map((x) => `${fmtDM(x.p.start)}${colon()} <b>${t('{n} points', { n: x.n! })}</b>`).join('<br>')}</p><p style="margin:6px 0 0">${hi ? t('À partir de 100, on parle souvent de règles abondantes. Parles-en en consultation : il existe des solutions, et un manque de fer se vérifie par une prise de sang.') : t('À partir de 100 sur des règles entières, on parle souvent de règles abondantes. Ton ressenti compte aussi.')}</p>${go(t('Préparer le rapport'), 'data-sheet="report"')}</section>`;
}
const REMN = '(?:rappels?|rendez vous|rdv|reminders?|appointments?|recordatorios?|citas?|lembretes?|consultas?|promemoria|appuntament[oi])', UNPLAN = new RegExp(`(?<![a-z])(?:supprimer?|annuler?|enlever?|retirer?|effacer?|delete|remove|cancel|borrar?|eliminar?|quitar?|cancelar?|apagar?|desmarcar?|cancellare?|cancella|togliere|togli|disdire) (?:le |la |les |l |mon |ma |mes |ce |cet |un |my |the |this |mi |mis |el |este |una |meu |minha |o |a |il |i |un |miei |questo )*${REMN}(?![a-z])|(?<![a-z])(?:erinnerung|erinnerungen|termin|termine) (?:\\w+ ){0,2}(?:loschen|absagen|streichen|entfernen)(?![a-z])`);
/** « rdv sage-femme vendredi 8 janvier » : à venir, donc dans les rappels, pas dans les notes. */
const CRYW = /(?<![a-z])(?:pleur\w*|chial\w*|larmes|cr(?:y|ied|ying)|tears|llor\w*|chor\w*|geweint|weine\w*|heul\w*|geheult|pian(?:to|go|gere|gendo))(?![a-z])/;
const PLAN = /(?<![a-z])(?:rdv|rendez vous|echographie prevue|appointment|(?:frauenarzt|gyn\w*|vorsorge|kontroll|ultraschall)termin|cita(?! )|cita con|consulta marcada|consulta com|termin (?:bei|beim|am|um)|arzttermin|appuntamento|visita (?:con|dal|dalla|dai)|visita ginecologica)(?![a-z])/;
/** La date d'un rendez-vous dicté, seulement si la phrase n'en dit qu'une, sans ambiguïté (« le 8 janvier », « 8/1 », « demain », « dans 3 jours »). Sinon le champ reste vide et la personne choisit : un rendez-vous au mauvais jour est pire qu'une date à saisir. */
const COUNT: Record<string, number> = { un: 1, une: 1, a: 1, one: 1, una: 1, um: 1, uma: 1, einem: 1, einer: 1, deux: 2, two: 2, dos: 2, dois: 2, duas: 2, zwei: 2, due: 2, trois: 3, three: 3, tres: 3, drei: 3, tre: 3, quatre: 4, four: 4, cuatro: 4, quatro: 4, vier: 4, quattro: 4 };
const WEEK = ['lundi|monday|lunes|segunda[- ]feira|montag|lunedi', 'mardi|tuesday|martes|terca[- ]feira|dienstag|martedi', 'mercredi|wednesday|miercoles|quarta[- ]feira|mittwoch|mercoledi', 'jeudi|thursday|jueves|quinta[- ]feira|donnerstag|giovedi', 'vendredi|friday|viernes|sexta[- ]feira|freitag|venerdi', 'samedi|saturday|sabado|samstag|sonnabend|sabato', 'dimanche|sunday|domingo|sonntag|domenica'], WDAY = `(?:${WEEK.join('|')})`;
const PLACE = "(?:(?:le|la|l['’]?|du|on|the|el|em|no|na|am|den|dem|dal|il|dia)\\s*)*", MON = `(?:${Object.keys(MONTHS).join('|')})`, DAYPART = '(?:\\s+(?:matin|soir|midi|apres[- ]midi|morning|afternoon|evening|night|por la (?:manana|tarde|noche)|de manha|a tarde|a noite|fruh|vormittag|nachmittag|abend|mattina|pomeriggio|sera))?';
/** Plusieurs dates, un changement, un passé, une négation : on ne choisit pas à la place de la personne. */
const UNSURE = /(?<![a-z])(?:avais|avait|etait|suis alle\w*|etais|had|was|went|missed|tenia|tuve|fui|tinha|tive|hatte|war|avevo|ero|sono andat\w*|ieri|hier|yesterday|ayer|ontem|gestern|reporte\w*|decale\w*|deplace\w*|annule\w*|moved|cancell?ed|postponed|rescheduled|cambiad\w*|cancelad\w*|aplazad\w*|adiad\w*|remarcad\w*|verschoben|abgesagt|spostat\w*|annullat\w*|rimandat\w*|pas|not|no es|nao e|nicht|non e|entre|avant|before|antes|between|zwischen|vor dem|prima|entro|ou|or|oder|week from|weeks from|week tomorrow|week today|tomorrow week|week on|en huit|en quinze)(?![a-z])/;
/** Jours écrits en court : ils servent seulement à refuser une date qui ne tombe pas ce jour-là. */
const SHORT: Record<string, string[]> = { fr: ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'], en: ['mon|mondays?', 'tue|tues', 'wed', 'thu|thur|thurs', 'fri', 'sat', 'sun'], es: ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'], pt: ['seg|segunda', 'terca', 'qua|quarta', 'quinta', 'sexta', 'sab', 'dom'], de: ['mo', 'di', 'mi', 'do', 'fr', 'sa'], it: ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'] };
export function planDate(q: string): { date?: string; title: string } {
  // Même longueur que la phrase : ce qui est lu se retire au même endroit.
  const f = [...q].map((c) => { const x = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return x.length === c.length ? x : c; }).join(''), T = today(), Y = Number(T.slice(0, 4)), whole = { title: tidyPlan(q) };
  if (UNSURE.test(f)) return whole;
  const iso = (d: number, m: number, y?: number): string | undefined => {
    const mk = (yy: number) => { const x = `${yy}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return m >= 1 && m <= 12 && new Date(x + 'T12:00').getDate() === d ? x : undefined; };
    if (y) return mk(y < 100 ? 2000 + y : y);
    const a = mk(Y); return !a || a >= T ? a : diff(a, T) > 60 ? mk(Y + 1) : undefined; // passée depuis peu : sans doute un rendez-vous déjà eu
  };
  const DAYMON = `${PLACE}(\\d{1,2})(?:er|st|nd|rd|th|\\.|º|°)?\\s+(?:de\\s+|of\\s+)?(${MON})(?![a-z])(?:,?\\s+(?:de\\s+)?(\\d{4}))?`, MONDAY = `${PLACE}(${MON})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?!\\s*(?:am|pm|h|uhr|:|\\d))(?:,?\\s+(\\d{4}))?`, NUM = `${PLACE}(\\d{1,2})(?:/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?|\\.(\\d{1,2})\\.(\\d{4}|\\d{2})?)(?![0-9])`;
  const lead = `(?<![a-z0-9:])(?:${PLACE}${WDAY},?\\s*)?`;
  const tries: [string, (m: RegExpExecArray) => string | undefined][] = [
    [lead + DAYMON, (m) => iso(+m[1], MONTHS[m[2]], m[3] ? +m[3] : undefined)],
    [lead + MONDAY, (m) => iso(+m[2], MONTHS[m[1]], m[3] ? +m[3] : undefined)],
    [lead + NUM, (m) => { const mo = +(m[2] || m[4]); return getLang() === 'en' && +m[1] <= 12 && mo <= 12 ? undefined : iso(+m[1], mo, m[3] || m[5] ? +(m[3] || m[5]) : undefined); }],
    [`(?<![a-z])(?:apres[- ]demain|(?:the )?day after tomorrow|pasado manana|depois d(?:e |['’])amanha|uber ?morgen|dopo ?domani)${DAYPART}(?![a-z])`, () => addDays(T, 2)],
    [`(?<![a-z])(?:dans|in|en|dentro de|em|daqui a|tra|fra)\\s+(\\d{1,2}|[a-z]+)\\s+(jours?|days?|dias?|tagen?|giorn[oi]|semaines?|weeks?|semanas?|wochen?|settiman[ae])(?![a-z])`, (m) => { const k = /^\d/.test(m[1]) ? +m[1] : COUNT[m[1]]; return k ? addDays(T, k * (/^(?:sem|week|woch|sett)/.test(m[2]) ? 7 : 1)) : undefined; }],
    [`(?<![a-z])(?:demain|tomorrow|(?<!(?<![a-z])(?:la|esta|de|a) )manana|amanha|(?<!(?<![a-z])(?:heute|am|jeden) )morgen|domani)${DAYPART}(?![a-z])`, () => addDays(T, 1)],
  ];
  const all = tries.map(([re, fn], k) => { const ms = [...f.matchAll(new RegExp(re, 'g'))] as RegExpExecArray[]; return ms.map((m) => ({ m, date: fn(m), rel: k > 2 })); }).flat().filter((x, _, xs) => !xs.some((y) => y !== x && y.m.index <= x.m.index && y.m.index + y.m[0].length >= x.m.index + x.m[0].length && y.m[0].length > x.m[0].length));
  if (all.length !== 1 || !all[0].date || all[0].date < T) return whole;
  const { m, date, rel } = all[0], said = WEEK.findIndex((w, i) => new RegExp(`(?<![a-z])(?:${[w, rel ? SHORT[getLang()]?.[i] : ''].filter(Boolean).join('|')})(?![a-z])`).test(f)), real = (new Date(date + 'T12:00').getDay() + 6) % 7;
  if (said >= 0 && said !== real) return whole; // « lundi, dans deux semaines », « Montag Morgen » : le jour dit n'est pas celui calculé
  const title = tidyPlan(q.slice(0, m.index) + ' ' + q.slice(m.index + m[0].length));
  return { date, title: title || whole.title };
}
const tidyPlan = (q: string) => remLabel(q.replace(/^\s*(?:j['’]ai|i have|i['’]ve got|tengo|tenho|ich habe|ho)\s+(?:un |une |an? |una? |um |einen? )?/i, '').replace(/\s+([,.])/g, '$1').replace(/[,\s]+$/, '').replace(/\s+/g, ' ').trim());
/** Un rendez-vous et rien d'autre : dès qu'un mot de santé s'ajoute (« boule au sein »), la réponse habituelle garde la place. */
const PLANW = new RegExp(`(?<![a-z])(?:rdv|rendez[- ]vous|appointment|appt|cita|consulta|marcada|termin|[a-z]*termin|appuntamento|visita|ginecologica|chez|avec|with|con|com|bei(?:m)?|dal|dalla|dai|um|alle|as|om|gyn[a-z]*|ginec[a-z]*|frauen[a-z]*|medecin|docteur|doctor|dr|medico|medica|arzt|arztin|dottor[a-z]*|sage[- ]femme|midwife|matrona|hebamme|ostetrica|generaliste|gp|${WDAY}|${MON}|\\d{4})(?![a-z])`);
const planCard = (q: string) => ans(t('Un rendez-vous à venir ?'), t('Ajoute-le à tes rappels : il s\'affichera dans le calendrier et sur l\'accueil.'), `<button class="btn soft" data-a="say-plan" style="margin-top:10px">${icon('plus', 18)} ${t('Ajouter à mes rappels')}</button>`);

/* ---------- Le quotidien (0.133) ---------- */
/** Mots qui mènent à une réponse déjà écrite, dans chaque langue. */
const STAINW: Record<string, string> = { fr: 'tache de sang pantalon', en: 'blood stain on my trousers clothes', es: 'mancha de sangre en la ropa pantalon', pt: 'mancha de sangue na roupa calca', de: 'blutfleck auf der hose kleidung', it: 'macchia di sangue sui vestiti pantaloni' };
const written = (arts: string[], w: string): Rep | null => { const xs = ((content()?.answers || []) as Rep[]).filter((x) => arts.includes(x.art)); return answerTo(w, xs) || null; };
const acts = (...xs: string[]) => `<div class="chips" style="margin-top:10px;align-items:center;gap:8px 14px">${xs.join('')}</div>`;
const repCard = (r: Rep | null, extra = '') => (r ? ans(esc(r.q), mdLine(r.a), extra + acts(artChip(r.art))) : '');
const artChip = (id: string) => (id && articleTitle(id) ? `<button class="chip wrapc" data-a="art-open" data-page="${id}">${icon('book', 18)} ${esc(articleTitle(id))}</button>` : '');
/** Une phrase du quotidien, sa réponse. L'aide de la fiche reste avec elle : au-dessus si elle est sûre, en dessous si elle est seulement possible. */
/** « C'est quand ma prochaine injection ? », avec une injection contraceptive et une autre dans « Mes traitements » : les deux réponses, entières (0.141). */
function everyCard(id: EveryId, q: string): string {
  const base = everyCard0(id, q); if (id !== 'injNext' && id !== 'injLate') return base;
  const { own, contra } = injFor(q), T = today(); if (!own.length || !contra) return base;
  return `<p class="section-title" role="heading" aria-level="3">${t('Contraception')}</p>${base}<p class="section-title" role="heading" aria-level="3">${t('Mes traitements')}</p>` + own.map((x, i) => ans(S.state.settings.discreet ? t('Traitement {n}', { n: i + 1 }) : esc(x.name), spacedLine(x, T), treatChips(x, T))).join('');
}
function everyCard0(id: EveryId, q: string): string {
  const p = S.state.profile, T = today(), y = getAge(S.state, T) ?? 99, next = injNext(p), mine = go(t('Ma contraception'), 'data-sheet="contra"');
  // « … et j'ai eu un rapport hier » : la contraception d'urgence d'abord, même si la date notée manque ou dit autre chose (0.174).
  if (id === 'injLate' && lateSex(plainQ(q))) return ans(t('Injection en retard, et un rapport ?'), t('Si l\'injection a plus d\'une semaine de retard, tu peux ne plus être à l\'abri d\'une grossesse. Une contraception d\'urgence est possible jusqu\'à 5 jours après le rapport, et le plus tôt est le mieux : appelle une pharmacie aujourd\'hui. Dans tous les cas, préservatif jusqu\'à 7 jours après la prochaine piqûre.'), acts(go(t('Voir quoi faire'), 'data-sheet="urgent" data-what="other"'), mine));
  if (id === 'method' && ['none', 'condom', 'other_nh'].includes(p.contra)) return ans(t('Commencer une contraception'), t('Une sage-femme, un ou une médecin ou un centre de santé sexuelle peut t\'aider à choisir et à la commencer. Préservatif en attendant. Une fois en place, choisis-la dans Nacre.'), acts(mine, artChip('contraception')));
  if (id === 'method') return ans(t('Changer de contraception'), t('Garde celle d\'aujourd\'hui jusqu\'au rendez-vous : une sage-femme, un ou une médecin ou un centre de santé sexuelle t\'aide à passer de l\'une à l\'autre sans jour sans protection. Une fois la nouvelle en place, choisis-la dans Nacre.'), acts(mine, artChip('contraception')));
  if (id === 'sti') return repCard(written(['sti'], STIW[getLang()] || STIW.fr));
  if (id === 'med') return repCard(written(['painrelief'], MEDSW[getLang()] || MEDSW.fr), y < 16 ? `<p style="margin:8px 0 0">${t('Avant 16 ans, demande d\'abord à un adulte.')}</p>` : '');
  if (id === 'stop') return repCard(written(['c_stop'], STOPSAY[getLang()] || STOPSAY.fr));
  if (id === 'quitpill') return repCard(written(['c_stop'], STOPSAY[getLang()] || STOPSAY.fr), HORMONAL.includes(p.contra) ? `<button class="btn soft" data-a="open" data-sheet="contra" style="margin-top:10px">${t('Mettre à jour ma contraception')}</button>` : '');
  if (id === 'newtreat') { const n = newTreat(q)?.name || '', has = (S.state.settings.treat || []).some((x) => plainQ(x.name) === plainQ(n) && (!x.to || x.to >= T)); return ans(t('Mes traitements'), t('Ajoute-le une fois : tu cocheras tes prises sur l\'accueil, et ton rapport les montrera.'), has || !n ? go(t('Mes traitements'), 'data-sheet="treat"') : treatBtn(n)); }
  if (id === 'drugLate') return ans(t('Une dose en retard ou oubliée'), t('Appelle aujourd\'hui la personne qui te la prescrit, ou ta pharmacie : elle te dira quand la faire. Ne double pas la dose sans avis.'), `<p style="margin:10px 0">${insulin(q) ? t('Sans insuline, une soif intense, des vomissements, un mal de ventre ou un souffle rapide sont une urgence : appelle maintenant.') : t('Si tu te sens mal, appelle sans attendre.')}</p>${telBtns()}` + go(t('Mes traitements'), 'data-sheet="treat"'));
  if (id === 'over') { const lp = S.a.periods.at(-1); return ans(t('Pas de règles en cours'), lp ? t('Le dernier saignement noté s\'arrête le {d}.', { d: fmtDM(lp.end) }) : t('Aucun saignement n\'est noté pour le moment.'), `<button class="btn soft" data-a="open" data-sheet="day" data-date="${T}" style="margin-top:10px">${t('Noter ma journée')}</button>`); }
  if (id === 'vaxLate') return ans(t('Un vaccin en retard'), t('Il peut le plus souvent être rattrapé. Demande en pharmacie ou à la personne qui te suit.'));
  if (id === 'leak') return repCard(written(['protections'], STAINW[getLang()] || STAINW.fr));
  if (id === 'injNext' || id === 'injLate' || id === 'injDone') {
    const { own, contra, sure } = injFor(q), hid = S.state.settings.discreet, nm = (x: Treat, i: number) => hid ? (own.length > 1 ? t('Traitement {n}', { n: i + 1 }) : t('Mes traitements')) : esc(x.name);
    if (id === 'injLate') {
      const what = injNamed(q), other = t('Appelle la personne qui te la prescrit : elle te dira quand la faire.'), mineC = acts(go(t('Voir quoi faire'), 'data-sheet="urgent" data-what="other"'), mine), treat = go(t('Mes traitements'), 'data-sheet="treat"');
      const birth = t('Fais-la dès que possible. En attendant, puis pendant les 7 jours qui suivent, utilise un préservatif. Un rapport sans préservatif depuis la date prévue ? Demande conseil en pharmacie aujourd\'hui. Si le retard dépasse deux semaines, demande un avis avant la piqûre : un test de grossesse peut être utile.');
      // La testostérone n'est pas une contraception, et une injection contraceptive ne se confond pas avec un autre traitement.
      if (what === 'testo' && !own.some((x) => testoName(x))) return ans(t('Ton injection est en retard'), other, treat);
      if (what === 'contra' && !contra && !own.length) return ans(t('Ton injection est en retard'), birth, mineC);
      if (!own.length && !contra) return ans(t('Ton injection est en retard'), other, treat + `<p style="margin:14px 0 0"><b>${t('Si c\'est ta contraception')}</b></p><p style="margin:4px 0 0">${birth}</p>` + mineC);
    }
    if (!own.length && !contra) return ans(t('Mes traitements'), t('Ajoute ton injection dans « Mes traitements » : Nacre te rappellera la date.'), go(t('Mes traitements'), 'data-sheet="treat"'));
    if (sure && !contra) return ans(nm(own[0], 0), spacedLine(own[0], T), treatChips(own[0], T));
    if (own.length && !(contra && id !== 'injDone')) { // plusieurs injections, ou un nom qui ne dit rien : chacune son nom, chacune sa date
      const line = (name: string, text: string, link: string) => `<p class="small" style="margin:10px 0 4px"><b>${name}</b>${text ? '<br>' + text : ''}</p>${link}`;
      return ans(t('Quelle injection ?'), '', own.map((x, i) => line(nm(x, i), spacedLine(x, T), treatChips(x, T))).join('') + (contra ? line(t('Contraception'), next ? (next < T ? t('Elle était prévue le {d}', { d: fmtDM(next) }) : t('Prochaine injection le {d}', { d: fmtDM(next) })) : '', mine) : ''));
    }
  }
  if (id === 'injDone') return p.contraDate === T ? ans(t('C\'est déjà noté'), next ? t('La prochaine : le {d}.', { d: fmtDM(next) }) : t('Rien à ajouter.')) : ans(t('Noter cette injection ?'), t('Nacre compte la suivante à partir d\'aujourd\'hui.'), `<div class="chips" style="margin-top:10px"><button class="chip" data-a="inj-done">${icon('check', 16)} ${t('Faite aujourd\'hui')}</button><button class="link" data-a="open" data-sheet="contra">${t('Un autre jour')}</button></div>`);
  if (id === 'injNext' || id === 'injLate') {
    if (!next) return ans(t('Date de ta dernière injection ?'), t('Ajoute-la, et Nacre te dira quand est la prochaine.') + (id === 'injLate' ? ' ' + t('En attendant, utilise un préservatif et demande conseil en pharmacie ou à la personne qui te suit.') : ''), mine);
    const late = diff(next, T);
    if (late <= 0) return ans(late === 0 ? t('Prochaine injection : c\'est aujourd\'hui.') : t('Prochaine injection le {d}', { d: fmtDM(next) }), id === 'injLate' ? t('D\'après la date notée, tu n\'es pas en retard. Si cette date est fausse, corrige-la.') : t('Pense à prendre rendez-vous à l\'avance.'), mine);
    if (late <= 7) return ans(t('Elle était prévue le {d}', { d: fmtDM(next) }), t('Fais-la dès que possible. En attendant, puis pendant les 7 jours qui suivent la piqûre, utilise un préservatif : la protection peut ne plus être assurée. Un rapport sans préservatif depuis la date prévue ? Demande conseil en pharmacie aujourd\'hui.'), acts(go(t('Voir quoi faire'), 'data-sheet="urgent" data-what="other"'), mine));
    return ans(t('Elle était prévue le {d}', { d: fmtDM(next) }), t('La protection peut ne plus être assurée : préservatif, et prends rendez-vous dès aujourd\'hui. Un rapport sans préservatif ces 5 derniers jours ? Une contraception d\'urgence est peut-être utile.'), acts(go(t('Voir quoi faire'), 'data-sheet="urgent" data-what="other"'), mine));
  }
  if (id === 'injBack') return ans(t('Après l\'arrêt de l\'injection'), t('Le retour des règles peut prendre un an, parfois plus. Une grossesse reste possible avant : si tu n\'en veux pas, prévois une autre contraception dès la date de l\'injection suivante.'), acts(artChip('c_injection')));
  if (id === 'parent') return ans(t('En parler à un parent'), t('Une phrase courte suffit, et tu peux aussi l\'écrire dans un message. Si c\'est pour tes règles : « J\'ai eu mes règles, tu peux m\'aider ? » Une autre personne de confiance ou l\'infirmerie peut aussi t\'écouter.'), first() ? acts(`<button class="chip wrapc" data-a="open" data-sheet="first" data-tab="say">${icon('note', 18)} ${t('Des messages tout prêts')}</button>`) : '');
  if (id === 'hide') return ans(t('Garder Nacre pour toi'), t('Il faut connaître le code pour ouvrir Nacre, même si ton téléphone est déverrouillé. Le mode discret change le nom affiché et les notifications.'), `<div class="chips" style="margin-top:10px"><button class="chip" data-a="open" data-sheet="pin">${icon('lock', 16)} ${t('Code de verrouillage')}</button><button class="chip" data-a="every-discreet">${icon('eye', 16)} ${t('Mode discret')}</button></div>`);
  if (id === 'code') return ans(t('Code de verrouillage'), t('Il faut connaître le code pour ouvrir Nacre, même si ton téléphone est déverrouillé. Le mode discret change le nom affiché et les notifications.'), acts(`<button class="chip" data-a="open" data-sheet="pin">${icon('lock', 16)} ${t('Code de verrouillage')}</button>`));
  if (id === 'lostcode') return isProtected() ? ans(t('Code oublié ?'), hasBio() ? t('Dans « Code de verrouillage », touche « Changer le code », puis confirme avec le verrou de ton téléphone.') : t('Tant que Nacre est ouverte, fais une sauvegarde : elle a son propre mot de passe. Ensuite, sur l\'écran verrouillé, « Code oublié ? » permet de tout effacer, puis de la restaurer.'), acts(hasBio() ? '' : go(t('Sauvegarder (fichier chiffré)'), 'data-sheet="export"'), go(t('Code de verrouillage'), 'data-sheet="pin"'))) : ans(t('Code de verrouillage'), t('Aucun code n\'est activé.'), acts(go(t('Code de verrouillage'), 'data-sheet="pin"')));
  if (id === 'sexlog') return sexCard(q);
  if (id === 'hello' || id === 'thanks') return ans(id === 'hello' ? t('Bonjour !') : t('Avec plaisir'), t('Écris ta journée en une phrase, ou pose une question.'));
  if (id === 'free') return ans(t('Gratuit, et sans publicité'), t('Promesse : ce qui est gratuit aujourd\'hui le restera toujours. Nacre+ ne contient que des fonctions nouvelles.'), go(t('Nacre+'), 'data-sheet="plus"'));
  if (id === 'past') return ans(t('Ajouter des règles passées'), t('Une date approximative suffit : les prévisions en tiennent compte.'), acts(`<button class="chip" data-a="open" data-sheet="pastp">${icon('plus', 16)} ${t('Ajouter des règles passées')}</button>`, `<button class="link" data-a="cal-fix">${t('Modifier mes règles')}</button>`));
  if (id === 'known') return ans(t('Seulement ce que tu écris ici'), t('Tout reste sur ce téléphone, chiffré : pas de compte, pas de publicité, et rien n\'est envoyé.'), go(t('Ce que Nacre voit et ne voit pas'), 'data-sheet="info" data-page="privacy"'));
  if (id === 'browser') return ans(t('Ça dépend de ce que tu effaces'), t('Effacer seulement l\'historique n\'enlève pas tes notes. Effacer aussi les cookies et les données des sites, si : tout disparaît. Sur iPhone, Safari efface les deux ensemble. Une sauvegarde te protège.'), go(t('Sauvegarder (fichier chiffré)'), 'data-sheet="export"'));
  if (id === 'language' || id === 'dark') return ans(id === 'language' ? t('Langue') : t('Apparence'), t('C\'est dans les Réglages.'), `<button class="link" data-a="every-discreet" data-v="look">${t('Réglages')}</button>`);
  if (id === 'bigtext') return bigCard(q);
  if (id === 'share') return ans(t('Partager avec un ou une partenaire'), t('Un message que tu envoies toi-même'), go(t('Ouvrir'), 'data-sheet="partner"'));
  if (id === 'folic') return ans(t('Mes traitements'), t('Ajoute-le une fois : tu cocheras tes prises sur l\'accueil, et ton rapport les montrera.'), treatBtn(t('Acide folique')));
  if (id === 'move') return ans(t('Les premiers mouvements'), t('Ils se sentent entre 16 et 24 semaines. Pour une première grossesse, c\'est souvent après 20. Rien à 24 semaines ? Dis-le à ta sage-femme ou à ta maternité.'));
  if (id === 'sperm') return ans(t('Jusqu\'à cinq jours environ'), t('Les spermatozoïdes peuvent survivre plusieurs jours dans le corps, et l\'ovule environ une journée. Un rapport d\'avant l\'ovulation peut donc mener à une grossesse.'), acts(artChip('phases')));
  if (id === 'alcohol') return ans(t('Alcool et projet de bébé'), t('Le plus sûr est de ne pas en boire : une grossesse peut commencer avant que tu le saches. Si c\'est difficile, une sage-femme ou un ou une médecin peut t\'aider.'), acts(artChip('preconception')));
  if (id === 'pairTest') return ans(t('Un bilan pour les deux'), t('Rien ne dit qu\'il y a un problème. Un bilan pour les deux partenaires permet de comprendre et de ne pas perdre de temps.'), /(?<![a-z])(?:femme|copine|conjointe|compagne|wife|girlfriend|esposa|parceira|partnerin|frau|moglie|compagna)(?![a-z])/.test(plainQ(q)) ? acts(artChip('fertilitycheck')) : acts(artChip('malefertility')));
  return ans(t('En parler à deux'), t('Choisis un moment calme, et commence par ce que tu ressens plutôt que par le calendrier. Tu peux aussi lui envoyer ce que tu choisis de Nacre.'), acts(go(t('Partager avec un ou une partenaire'), 'data-sheet="partner"'), artChip('infertmind')));
}
const PBSAY: Record<string, string> = { fr: 'pourquoi je saigne entre mes regles', en: 'why am i bleeding between periods', es: 'por que sangro entre reglas', pt: 'por que eu sangro entre as menstruacoes', de: 'warum blute ich zwischen den perioden', it: 'perche perdo sangue tra una mestruazione e l altra' };
const believeCard = () => ans(t('Te faire entendre'), t('Ta douleur est réelle. Des faits aident : les jours, la force, ce que tu n\'as pas pu faire. Tu peux aussi demander un autre avis.'), acts(artChip('endotalk'), go(t('Préparer le rapport'), 'data-sheet="report"')));
const STOPSAY: Record<string, string> = { fr: 'arreter la pilule', en: 'stop taking the pill', es: 'dejar la pildora', pt: 'parar a pilula', de: 'pille absetzen', it: 'smettere la pillola' };
/** « C'était quand ma dernière migraine ? », « combien de fois… » : une question sur ses propres notes. « Rien de noté » y répond (0.137). */
const OWNQ = /(?<![a-z])(?:combien|quand|dernieres?|derniers?|ai je|j ai eu|how many|how often|how much|when|last|did i|have i|cuant[ao]s|cuando|ultim[ao]s?|quant[aeio]s?|quando|wie oft|wie viele|wann|letzte[nsr]?|hatte ich|ho avuto)(?![a-z])/;
const STIW: Record<string, string> = { fr: 'depistage ist', en: 'sti test', es: 'prueba its', pt: 'teste ist', de: 'sti test', it: 'test ist' };
const MEDSW: Record<string, string> = { fr: 'medicament ibuprofene paracetamol regles', en: 'medicine ibuprofen paracetamol period pain', es: 'medicamento ibuprofeno paracetamol regla', pt: 'remedio ibuprofeno paracetamol menstruacao', de: 'medikament ibuprofen paracetamol periode', it: 'medicinale ibuprofene paracetamolo ciclo' };
/** Arrêter une méthode : la réponse existe déjà, elle garde la place. */
const STOPW = /(?<![a-z])(?:arreter|stop|dejar|quitar|quitarme|parar|tirar|absetzen|aufhoren|entfernen|smettere|togliere|retirer|enlever|removed|out)(?![a-z])/;
function everyBody(id: EveryId, q: string, care: string): string {
  const calm = everyCalm(q), card = everyCard(id, q); if (!card) return '';
  return (calm ? care + card : card + care) + (id === 'sti' && afraid(q) && !/tel:/.test(care) ? netLine('v') : safety(q, care, ['parent', 'hide', 'leak'].includes(id), calm ? '-' : ''));
}
on('every-discreet', (el) => { closeSheet(); S.tab = 'settings'; S.me = el.dataset.v || 'safe'; render(); });

/* ---------- La fiche ---------- */
/** Exemples : ce sont de vraies phrases, comprises dans chaque langue (tests/say.js). */
export const EXAMPLES = () => [t('Grosses crampes et mal de tête hier'), t('Règles abondantes depuis hier'), t('Quand arrivent mes prochaines règles ?'), t('Est-ce que j\'aurai mes règles à Noël ?'), t('Combien de fois ai-je eu mal à la tête ?')];
/** Enceinte : les mêmes gestes, d'autres questions. */
export const PREG_EXAMPLES = () => [t('Quand est mon terme ?'), t('Quelle est la taille de mon bébé ?'), t('Est-ce que je peux manger du fromage ?'), t('Nausées et fatigue aujourd\'hui')];

on('say-plan', () => { const sh = S.sheets[S.sheets.length - 1], p = planDate(String(sh.q || '')); openSheet({ type: 'myrem', l: p.title.slice(0, 60), pick: true, ...(p.date ? { date: p.date } : {}) }); });
on('go-say', () => openSheet({ type: 'say' })); // raccourci de l'icône (0.78.1)
sheetView('say', (sh) => {
  const q: string = sh.q || '';
  const first = !sh.started;
  loadSay();
  sh.started = true; if (first && !q) giveBack(sh);
  const field = `<textarea class="field say-field" id="say-q" rows="2" maxlength="600" data-in="say-q" data-enter="say-save" enterkeyhint="done" ${first ? 'data-autofocus' : ''} aria-label="${t('Ta phrase ou ta question')}" placeholder="${t('Écris ta journée ou pose une question…')}">${esc(q)}</textarea>`;
  let body: string;
  if (!q.trim()) {
    body = `<p class="small" style="margin:14px 2px 8px">${t('Par exemple :')}</p><div class="say-ex">${(S.a?.kind === 'pregnancy' ? PREG_EXAMPLES() : EXAMPLES()).map((x) => `<button class="chip" data-a="say-ex" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <p class="small say-priv">${icon('lock', 15)}<span>${t('Compris sur ton téléphone, sans connexion : ta phrase ne part nulle part. Rien n\'est noté sans ton accord.')}</span></p>`;
  } else if (!say) body = ''; // une fraction de seconde, le temps du chargement
  else {
    // « Ma plaquette commencée en retard » ne parle pas du retard des règles.
    const said0 = read(q), said = said0.ask && ['late', 'next', 'last'].includes(said0.ask.k) && /(?<![a-z])(?:plaquettes?|blister|cartelas?|packung|pill pack|(?:my|the|new|next) pack)(?![a-z])/.test(plainQ(q)) && !/(?<![a-z])(?:regles?|period|periods|regla|menstrua\w*|periode|mestru\w*|ciclo)(?![a-z])/.test(plainQ(q)) ? { ...said0, ask: null } : said0, off: string[] = sh.off || [], fault = faultAsk(q), pq = fault ? { html: fault, alone: true } : pregAsk(q), self = pq ? '' : (weanCard(q) && weanCard(q) + (guarded() ? safety(q, '', false, '-') : '')) || identAsk(q) || neverCard(q) || remOff(q) || (sad(q) ? '' : gestAsk(q) || backCard(q)) || eveningAsk(q, said.question), pub = !pq && !self && pubAsk(q), early = S.state.profile.mode === 'pregnancy' ? earlySaid(q) : '', kn = pq || pub || self || early ? null : knownQ(mucusAs(q), reps(), getLang()), calm = !!kn?.exact, plainQn = calm && !guarded() && !!kn?.title && !SOS.test(kn.r.a), iud = pq || pub || self ? null : iudAsk(q, said.question) || ringAsk(q), care = pq?.alone || pub || self ? '' : careHtml(q, said, calm, plainQn) || (guarded() ? '' : badCard(q));
    const ev0 = pq || pub || self || iud || (S.a.ptest && !['move', 'bigtext'].includes(everySaid(q) || '')) || everySaid(q) === 'dry' || (everySaid(q) === 'sexlog' && said.days.some((x) => x.patch.sex)) ? null : everySaid(q), ends = ev0 === 'method' && STOPW.test(plainQ(q)), evBody = ev0 ? everyBody(ends ? (injWord(q) ? 'injBack' : 'stop') : ev0, q, care) : '';
    const bs = bits(said).filter((b) => early !== 'cramp' || b.f !== 'flow'), keep = bs.filter((b) => !off.includes(b.id));
    const dates = [...new Set(bs.map((b) => b.date))];
    // Des jours qui se suivent et disent la même chose (« règles du 3 au 7 ») : un seul groupe.
    const sig = (d: string) => bs.filter((x) => x.date === d).map((x) => x.f + x.v + '|' + x.old).join();
    const runs: string[][] = [];
    for (const d of dates) { const r = runs[runs.length - 1]; if (r && diff(r[r.length - 1], d) === 1 && sig(d) === sig(r[0])) r.push(d); else runs.push([d]); }
    const group = (title: string, xs: Bit[], ids: (b: Bit) => string) => `<p class="say-day">${title}</p><div class="chips">${xs.map((b) => { const on = !off.includes(b.id); return `<button class="chip" data-a="say-off" data-v="${esc(ids(b))}" aria-pressed="${on}">${on ? icon('check', 15) : ''}${esc(b.label)}${b.old ? `<small class="say-old">${t('au lieu de : {v}', { v: esc(b.old) })}</small>` : ''}</button>`; }).join('')}</div>`;
    const name = (d: string) => (d === today() ? t('Aujourd\'hui') : d === addDays(today(), -1) ? t('Hier') : fmtLong(d));
    const groups = runs.map((r) => (r.length > 1
      ? group(t('Du {a} au {b}', { a: fmtDM(r[0]), b: fmtDM(r[r.length - 1]) }), bs.filter((b) => b.date === r[0]), (b) => bs.filter((x) => r.includes(x.date) && x.f === b.f && x.v === b.v).map((x) => x.id).join('§'))
      : group(name(r[0]), bs.filter((b) => b.date === r[0]), (b) => b.id))).join('');
    const known = said.days.length && !bs.length;
    const entry = bs.length ? `<section class="card glass say-card"><p class="sr" data-say>${t('Compris. À noter ?')} ${runs.map((r) => ({ r, xs: keep.filter((b) => b.date === r[0]) })).filter((o) => o.xs.length).map(({ r, xs }) => `${r.length > 1 ? t('Du {a} au {b}', { a: fmtDM(r[0]), b: fmtDM(r[r.length - 1]) }) : name(r[0])}, ${xs.map((b) => esc(b.label)).join(', ')}`).join('. ')}</p><p class="eyebrow" aria-hidden="true">${t('Compris. À noter ?')}</p>${groups}<button class="btn" data-a="say-save" ${keep.length ? '' : 'disabled'}>${t('Noter')}</button>
      <button class="say-note" data-a="say-note" role="switch" aria-checked="${!!sh.note}"><span class="switch" aria-hidden="true" aria-checked="${!!sh.note}"></span><span>${t('Garder aussi ma phrase en note')}</span></button></section>`
      : '';
    const f1 = plainQ(q);
    // L'aide d'abord, puis ce que disent les notes, puis une réponse toute prête.
    const helped = !!care && !careOf(q).includes('between'), grave = /data-page="(?:emergency|afterbirth)"|care-tel/.test(care.replace(/<div class="ls-call">[\s\S]*?<\/div>/, '')), late = said.ask?.k === 'late' || said.ask?.k === 'on', iudHtml = !iud || (iud.calm && grave) ? '' /* l'aide reste toujours ; cette réponse s'y ajoute (0.122) */ : iud.ask ? ready(iud.ask) : ans(iud.title!, iud.text!, iud.btn ? go(iud.btn, 'data-sheet="contra"') : iud.art && articleTitle(iud.art) ? `<button class="chip wrapc" data-a="art-open" data-page="${iud.art}">${icon('book', 18)} ${esc(articleTitle(iud.art))}</button>` : ''), born = pq || pub || self || iudHtml ? null : bornAsk(q, said.question), bornHtml = pq || pub || self ? '' : newMeno(q) && !said.question ? ans(t('Mes traitements'), t('Ajoute-le une fois : tu cocheras tes prises sur l\'accueil, et ton rapport les montrera.'), treatBtn('')) + (downSaid(q) ? ans(t('Ce que tu ressens compte'), t('Si les essais pèsent sur ton moral ou ton couple, tu peux en parler. Tu peux aussi faire une pause dans le suivi quand tu veux.')) : '') : downSaid(q) ? ans(t('Ce que tu ressens compte'), t('Si les essais pèsent sur ton moral ou ton couple, tu peux en parler. Tu peux aussi faire une pause dans le suivi quand tu veux.')) : birthSaid(q) ? ans(t('Ton bébé est là ?'), t('Nacre passe à l\'après-accouchement : les saignements attendus, les signes à connaître et le carnet du bébé. Tu pourras corriger la date.'), `<button class="btn soft" data-a="m-born" style="margin-top:10px">${t('J\'ai accouché')}</button>`) : tellSaid(q) ? ans(t('Quand l\'annoncer ?'), t('C\'est toi qui choisis, quand et à qui. Beaucoup attendent la fin du 3e mois, mais rien n\'y oblige.') + (getLang() === 'fr' ? ' ' + t('Au travail, en France, rien n\'oblige à le dire tout de suite : il faut seulement l\'avoir annoncé avant de partir en congé maternité. Le dire plus tôt ouvre des droits, comme des absences payées pour les examens obligatoires.') : '')) : !pq && !pub && !self && lateTaken(q) ? ans(t('Prise en retard'), t('Moins de 3 heures de retard : aucune pilule ne perd sa protection. Au-delà, cela dépend de la pilule. Quelques questions suffisent pour le savoir.'), go(t('Vérifier'), 'data-sheet="urgent" data-what="pill"')) : !born ? '' : born.ask ? ready(born.ask) : ans(born.title!, born.text!, born.link ? go(born.label!, born.link) : ''), prep0 = iudHtml ? iudHtml : pillBleed(q) && !grave ? repCard(written(['spotting'], PBSAY[getLang()] || PBSAY.fr)) : !calm && ((grave && !(kn && kn.r.k.length >= 2 && SOS.test(kn.r.a))) || late || (/data-a="bp-say"/.test(care)) || /data-page="preghealth"/.test(care)) ? '' : afterLoss(ready(q, said.ask?.k === 'fertile' && S.state.profile.mode === 'conception' && !NOTWANT.test(plainQ(q))) || (threadsSaid(q) !== q ? ready(threadsSaid(q)) : ''), care), mood = pq || pub || self ? { html: '' } : moodSay(q, care, prep0), prep = mood.html + bornHtml + (prep0 === bornHtml || (mood.alone && !!mood.html && !SOS.test(prep0)) || (/data-page="ec"/.test(prep0) && !said.question && /data-page="sti"/.test(care) && heldSaid(q) && devicePlaced(S.state.profile, said.days.find((d) => d.patch.sex)?.date || today())) || (/data-page="endometriosis"/.test(prep0) && conds(S.state).includes('endo') && !said.question && PLAN.test(f1)) ? '' : prep0) /* la réponse habituelle reste toujours dessous */;
    const reply = said.ask && !(said.ask.k === 'fertile' && (checkSaid(q) || (periPreg(q) && !!prep))) && !care && !iudHtml && !(said.ask.k === 'item' && ((prep && !OWNQ.test(f1)) || (entry && !said.question)) && answer(said.ask, q).includes(t('Rien de noté à ce sujet sur les 12 derniers mois.'))) ? answer(said.ask, q) : '';
    const more = !(mood.quiet && mood.html) && !birthSaid(q) && !notBelieved(f1) && !helped && !pub && (said.question || f1.trim().split(' ').length <= 3 || !!prep) && (!reply || said.ask?.k === 'item') ? found(mucusAs(q) === q ? said.words : read(mucusAs(q)).words) : '';
    const already = known && !care && !reply && !prep && !more ? ans(t('C\'est déjà noté'), t('Rien à ajouter.')) : '';
    const mine = !care && !entry && !reply ? inNotes(q) : '';
    const tells = !said.question && !said.future && !said.vague && said.words.length >= 2;
    const hit = said.hit && !care && !pq && !self ? ans(t('À cause de la douleur ?'), t('Si c\'est le cas, cette journée comptera dans « Ma douleur » et dans ton rapport.'), `<div class="chips" style="margin-top:10px">${[2, 3].map((n) => `<button class="chip" data-a="say-hit" data-p="${n}">${n === 2 ? t('Oui, moyenne') : t('Oui, forte')}</button>`).join('')}<button class="chip" data-a="say-hit" data-p="-1">${t('Non, le moral')}</button><button class="chip" data-a="say-hit" data-p="-2">${t('Non, à cause du saignement')}</button></div>`) : '';
    const lost = wombSaid(plainQ(q)) && !care && !already && !entry && !reply && !more && !prep && !mine ? ans(t('Je n\'ai plus d\'utérus'), noWomb(S.state.profile) ? t('Sans utérus, il n\'y a plus de règles à attendre. Un saignement, même léger ? Note-le et demande un avis médical.') : t('Tu peux le choisir dans « Ma situation » : Nacre ne parlera plus de retard, de test de grossesse ni de fenêtre fertile. Ton historique reste.'), go(t('Ma situation'), 'data-sheet="mode"')) : !care && !already && !entry && !reply && !more && !prep && !mine ? `<section class="card glass" data-say><h3>${tells ? t('La garder en note ?') : t('Je n\'ai pas compris')}</h3><p class="muted" style="margin:0 0 4px">${tells ? t('Rien à cocher dans cette phrase, mais elle peut rejoindre ta journée.') : said.future ? t('On ne peut noter que des jours passés.') : said.vague ? t('Donne une date précise (« lundi », « le 12 », « il y a 3 jours »).') : t('Essaie avec d\'autres mots, ou garde ta phrase telle quelle.')}</p>${said.question ? '' : `<button class="btn soft" data-a="say-asnote">${icon('note', 18)} ${t('Garder en note du jour')}</button>`}</section>` : '';
    const rem = !care && !pq && REMIND.test(f1) && (REMTO.test(f1) || MEDW.test(f1)) ? remCard(q) : '', remPure = !!rem && f1.trim().split(' ').every((w) => REMWORDS.has(w) || MEDW.test(' ' + w));
    // « Supprimer mon rendez-vous d'écho » : la liste des rappels, pas un rappel de plus.
    const unplan = !rem && !pq && !care && !said.question && UNPLAN.test(f1) && !/(?<![a-z])(?:nouve\w*|new|nuev\w*|nov[ao]|neue\w*|nuov\w*|m a annule|m ont annule|ete annule|was cancell?ed|got cancell?ed)(?![a-z])/.test(f1) ? ans(t('Mes rappels'), t('Retire ceux qui ne servent plus.'), go(t('Ouvrir mes rappels'), 'data-sheet="myrem"')) : '';
    /* Une date claire dans une phrase courte : le rendez-vous d'abord, même si un article porte sur le sujet (0.179). */ const dated = !!prep && !/tel:|data-page="(?:emergency|help|afterbirth)"/.test(prep) && !!planDate(q).date && say!.onlyThis(q, PLANW, getLang());
    const plan0 = !entry && !rem && !pq && !care && (!prep || dated) && !said.question && !/(?<![a-z])(?:hier|yesterday|ayer|ontem|gestern|ieri|passe|eu mon|had my)(?![a-z])/.test(plainQ(q)) && PLAN.test(plainQ(q)) && !/^ (?:prepar|vorbereit)/.test(plainQ(q)) ? planCard(q) : '', plan = unplan || plan0;
    // Une question qui a sa réponse, et des cartes qui n'appellent personne : la réponse d'abord (« prendre l'avion enceinte », « signes d'une fausse couche »), le reste ensuite.
    const noteIt = !rem && !!entry && !said.question, daily = noteIt && DAILY.test(plainQ(q)) && said.days.some((d) => d.patch.meds?.length) ? ans(t('Tu en prends chaque jour ?'), t('Ajoute-le une fois : tu cocheras tes prises sur l\'accueil, et ton rapport les montrera.'), treatBtn(ironSaid(q) ? t('Fer') : '')) : '';
    // Quelque chose à noter : d'abord noter, la lecture ensuite. Et on n'explique pas les signes de l'endométriose à qui l'a déclarée.
    const known1 = noteIt && conds(S.state).includes('endo') && /data-page="endometriosis"/.test(prep), prep1 = known1 ? '' : prep, figures = rem ? '' : flowAsk(q), heavyQ = said.question && HEAVYQ.test(f1);
    const asksLoss = !!prep && !!care && (said.question || calm) && !/tel:/.test(care);
    const mineRisk = said.question ? riskAsk(q) : '';
    // Un traitement noté dans la phrase : le cocher, ou quoi faire en cas d'oubli.
    const treated = !care && !pq && !rem && !self ? treatAsk(q, said.question) : '';
    const heard = !self && !evBody && notBelieved(f1) ? believeCard() : ''; // une carte de plus : l'aide et les numéros ne bougent pas
    body = self ? self : evBody ? evBody : (care ? '' : mineRisk) + (pq?.alone ? pq.html + (S.a.kind === 'pregnancy' ? safety('', '', false) : '') : (asksLoss ? prep + care : care) + (care || prep || entry ? '' : heard) + (pq?.html || '') + treated + plan + (plan ? '' : mine + figures + (remPure || heavyQ || kn?.r.art === 'transperiod' || (!!prep && ['fibroids', 'hyster'].includes(kn?.r.art || '')) ? '' : reply) + (asksLoss || noteIt || remPure || treated ? '' : prep1) + already) + (rem || entry) + hit + (noteIt && !care ? padCard(q, said, ans) : '') + daily + (noteIt && !asksLoss && !plan ? prep1 : '') + (pq || plan || rem || treated ? '' : (noteIt && !/data-page="(?:help|emergency)"/.test(more) ? '' : more) + (figures ? '' : lost)) + (care || prep || entry ? heard : '') + (pub || (!guarded() && ((!!iudHtml && !!iud?.sure) || remPure || (!!reply && !care && (plainWhen(q) || nextSaid(q))))) ? '' : safety(q, care, (!!lost || !!iud?.help || (!care && ((mood.open && !!mood.html) || moralSaid(q) || drugLots(q) || moodMore(q))) || (!care && /(?<![a-z])trop mal(?! (?:dormi|dors|au coeur))(?![a-z])/.test(f1)) || (((downSaid(q) || newMeno(q)) && !prep0) || (NEWSIGN.test(f1) && !calm && !nightOnly(q)) || (periPreg(q) && !answerTo(q, reps()) && !periOnly(q))) && !care /* une phrase ouverte : les numéros restent sous la phrase de soutien */ || (sad(q) && !entry && !reply && !prep) || (!!prep && !care && !calm && !entry && (someone(q, getLang()) || !!kn?.r.p || ['fibroids', 'hyster'].includes(kn?.r.art || '')))) && !pq && !plan && !figures && !(treated && (FORGOT.test(f1) ? forgotPure(q) : took(f1) && !sad(q))), calm ? (plainQn ? '-' : kn!.r.a) : ''))) + (care ? mineRisk : '');
    if (iud?.help && !/href="tel:(?:15|112|192|999)"/.test(body)) body += netLine('u'); // « … et mon bras est engourdi » : la réponse sur l'anneau ne remplace pas les secours
  }
  if (say && body && !/tel:/.test(body) && plainQ(q).search(say.NOREASON) >= 0 && CRYW.test(plainQ(q))) body += netLine('d'); // « pleuré sans raison » se note, et l'écoute reste proposée (0.179)
  if (body) body = alsoCare(q, body); // en dernier : ne fait qu'ajouter (0.178)
  sh.keep = toKeep(q, body);
  return `<h2>${t('Dis-le à Nacre')}</h2>${field}<div id="say-out">${body}</div>${helpLink()}`;
});

const top = () => S.sheets[S.sheets.length - 1];
onInput('say-q', (el) => { const sh = top(); sh.q = (el as HTMLTextAreaElement).value.replace(/\s*\n+\s*/g, (_, i, x) => (!i || /[.,;:!?…]$/.test(x.slice(0, i)) ? ' ' : '. ')); /* un retour à la ligne sépare deux phrases */ sh.off = []; render(); });
on('say-ex', (el) => { const sh = top(); sh.q = el.dataset.v; render(); document.getElementById('say-q')?.focus({ preventScroll: true }); });
on('say-off', (el) => { const sh = top(); const ids = el.dataset.v!.split('§'); const off: string[] = sh.off || []; sh.off = off.includes(ids[0]) ? off.filter((x) => !ids.includes(x)) : [...off, ...ids]; render(); });
on('say-note', () => { const sh = top(); sh.note = !sh.note; render(); });

const addNote = (d: Day, q: string) => { d.note = (d.note ? d.note.trimEnd() + '\n' : '') + q.trim(); d.note = d.note.slice(0, 2000); };
/** Catégories masquées par défaut : ce que l'on vient de noter doit rester visible dans la fiche du jour. */
const SHOW: Record<string, keyof State['settings']['show']> = { stress: 'stress', libido: 'libido', weight: 'weight', sleepH: 'sleepH', water: 'water', act: 'act', prod: 'prod', sex: 'sex', dis: 'dis', temp: 'temp', lh: 'temp', mucus: 'temp', ptest: 'temp', meds: 'meds', energy: 'energy', sleep: 'energy' };
/** `lost` : la journée perdue, avec la douleur choisie. Tout le reste de la phrase s'enregistre aussi. */
on('say-save', () => saveSay());
function saveSay(lost = 0) {
  const sh = top(), q: string = sh.q || '';
  if (!q.trim() || !say) return;
  const said = read(q), off: string[] = sh.off || [];
  const bs = bits(said).filter((b) => !off.includes(b.id));
  const gone = (lost && said.hit) || []; if (!bs.length && !gone.length) return;
  const snap = JSON.stringify(S.state);
  S.sheets.pop();
  commit((s) => {
    const dates = [...new Set([...bs.map((b) => b.date), ...gone.map((g) => g.date)])].sort();
    for (const date of dates) {
      const d: any = { ...(s.days[date] || {}) };
      for (const b of bs.filter((x) => x.date === date)) {
        if ((LISTS as readonly string[]).includes(b.f)) {
          d[b.f] = [...new Set([...(d[b.f] || []), b.v])];
          if (b.f === 'sym' && said.days.find((x) => x.date === date)!.patch.symHi?.includes(b.v)) d.symHi = [...new Set([...(d.symHi || []), b.v])];
        } else { d[b.f] = b.v; if (b.f === 'pain' && !b.v) dropDetail(d); if (b.f === 'flow') delete d.auto; }
        if (SHOW[b.f]) s.settings.show[SHOW[b.f]] = true;
      }
      const g = gone.find((x) => x.date === date); if (g && lost === -2) d.bleedOff = Math.max(d.bleedOff || 0, g.v); else if (g && lost < 0) d.moodHit = Math.max(d.moodHit || 0, g.v); else if (g) { d.pain = Math.max(d.pain || 0, lost); d.painImpact = Math.max(d.painImpact || 0, g.v); }
      if (!d.pain) dropDetail(d); // douleur décochée : ses précisions partent avec
      if (sh.note && date === dates[dates.length - 1]) addNote(d, q);
      d.u = Date.now();
      if (!isEmptyDay(d)) s.days[date] = d;
    }
    // « J'ai pris mon fer » : la prise se coche aussi dans « Mes traitements ».
    for (const b of bs) if (b.f === 'meds' && b.v === 'iron') tickIron(s, b.date, q);
    // De nouveaux saignements : les règles ne sont plus « finies ».
    if (bs.some((b) => b.f === 'flow' && b.v !== 'spotting' && b.date >= addDays(today(), -1))) delete s.periodDone;
  });
  offerUndo(snap, tn(bs.length + (gone.length ? 1 : 0), 'C\'est noté : {n} élément.', 'C\'est noté : {n} éléments.'));
}
/** « À cause de la douleur ? » : la journée perdue se note avec sa douleur (0.145). */
on('say-hit', (el) => saveSay(Number(el.dataset.p)));
on('say-asnote', () => {
  const q: string = top().q || '';
  const snap = JSON.stringify(S.state);
  S.sheets.pop();
  commit((s) => { const d: Day = { ...(s.days[today()] || {}), u: Date.now() }; addNote(d, q); s.days[today()] = d; });
  offerUndo(snap, t('Ajouté à ta note du jour.'));
});

/** Le champ d'entrée, sur l'accueil. */
export const sayBar = () => `<button class="saybar glass" data-a="open" data-sheet="say">${icon('spark', 20)}<span>${t('Dis-le avec tes mots…')}</span></button>`;

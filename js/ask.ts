// « Dis-le à Nacre » (0.72), l'écran : on écrit une phrase, Nacre propose ce qu'elle a compris (rien n'est noté sans accord),
// répond aux questions avec les données notées, et retrouve articles et réglages. Tout reste sur le téléphone.
import { S, on, onInput, sheetView, render, commit, offerUndo, openSheet, toast } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { chanceWithin, stats } from './cycles.ts';
import { odds, signalLine } from './chances.ts';
import { icon } from './icons.ts';
import { getLang, t, tn, fmtDM, fmtLong, fmtNum, fmtRange, fmtShort } from './i18n.ts';
import { areaLabel, disLabel, flowLabel, medLabel, moodLabel, mucusLabel, painLabel, symLabel } from './labels.ts';
import { articleTitle, searchArticles } from './library.ts';
import { answerTo, plainQ, type Rep } from './answers.ts';
import { content, mdLine } from './content.ts';
import { isEmptyDay, type Day, type Flow, type State } from './model.ts';
import { actLabel, prodLabel } from './more.ts';
import { dropDetail, impactLabel, whenLabel } from './pain.ts';
import type { Ask, Said } from './say.ts';
import { momentRisk, phaseKnown } from './when.ts';
import { careFix, careHtml, careOf, helpLink, tidy } from './care.ts';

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
    case 'painImpact': return nv(t('Journée'), impactLabel(v));
    case 'sleep': return nv(t('Sommeil'), three(t('Mauvais'), t('Moyen'), t('Bon'))(v));
    case 'energy': return nv(t('Énergie'), three(t('Basse'), t('Moyenne'), t('Haute'))(v));
    case 'stress': return nv(t('Stress'), three(t('Faible'), t('Moyen'), t('Élevé'))(v));
    case 'libido': return nv(t('Libido'), three(t('Basse'), t('Habituelle'), t('Haute'))(v));
    case 'sleepH': return nv(t('Heures de sommeil'), v === 5 ? t('5 h ou moins') : v === 9 ? t('9 h ou plus') : t('{n} h', { n: v }));
    case 'temp': return `${fmtNum2(v)} °C`;
    case 'weight': return `${fmtNum(v)} kg`;
    case 'water': return nv(t('Eau'), v);
    case 'sex': return nv(t('Rapports'), v === 'protected' ? t('Protégé') : t('Non protégé'));
    case 'pill': return nv(t('Pilule'), v === 'taken' ? t('Prise') : t('Oubliée'));
    case 'lh': return nv(t('Test d\'ovulation'), v === 'pos' ? t('Positif') : t('Négatif'));
    case 'ptest': return nv(t('Test de grossesse'), v === 'pos' ? t('Positif') : t('Négatif'));
    case 'mucus': return nv(t('Glaire cervicale'), mucusLabel(v));
    case 'dis': return nv(t('Pertes'), disLabel(v));
    case 'night': return t('Sueurs nocturnes');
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

const own = (s: State) => ({ sym: s.settings.customSym, mood: s.settings.customMood, tags: s.settings.tags });
// L'analyseur et son vocabulaire (6 langues) ne sont chargés qu'à l'ouverture de la fiche : l'app démarre plus vite.
let say: typeof import('./say.ts') | null = null;
const loadSay = () => { if (!say) import('./say.ts').then((m) => { say = m; if (S.sheets[S.sheets.length - 1]?.type === 'say') render(); }).catch(() => toast(t('Cette fonction demande un navigateur plus récent. Tout le reste de Nacre fonctionne.'))); };
const read = (q: string): Said => {
  const r = careFix(q, say!.understand(tidy(q), getLang(), today(), own(S.state)), addDays(today(), -1), today());
  // « J'ai plus mes règles depuis 3 mois » : une question sur le retard, même sans point d'interrogation.
  if (!r.ask && !r.days.length && getLang() === 'fr' && /(?<![a-z])(?:pas|plus|jamais) (?:eu )?(?:mes|de) r[eèé]gles?(?![a-z])/i.test(tidy(q))) r.ask = { k: 'late' };
  return r;
};

/* ---------- Réponses ---------- */
const ans = (title: string, text: string, link = '') => `<section class="card glass say-ans" role="status"><h3>${title}</h3><p class="muted" style="margin:0">${text}</p>${link}</section>`;
const go = (label: string, attrs: string) => `<button class="link" data-a="open" ${attrs}>${label}</button>`;

/** Jours où quelque chose est noté, sur les 12 derniers mois. */
function occurrences(s: State, f: string, v: string): string[] {
  const since = addDays(today(), -365);
  return Object.keys(s.days).filter((d) => {
    if (d < since || d > today()) return false;
    const x: any = s.days[d];
    if (f === 'pain') return v ? (x.pain || 0) > 0 && x.painAreas?.includes(v) : (x.pain || 0) > 0;
    if (f === 'sex') return x.sex === 'protected' || x.sex === 'unprotected';
    return !!x[f]?.includes(v);
  }).sort();
}

function answer(ask: Ask): string {
  const s = S.state, a = S.a, T = today();
  const none = ans(t('Pas de prévision pour l\'instant'), a.kind === 'none' ? t('Note le premier jour de tes règles : Nacre apprendra ton rythme au fil des cycles.') : t('Dans ta situation actuelle, Nacre ne prévoit pas tes règles.'), go(t('Ma situation'), 'data-sheet="mode"'));
  const why = go(t('Pourquoi ces dates ?'), 'data-sheet="why"');
  if (a.ptest && ['next', 'late', 'fertile', 'day'].includes(ask.k)) return ans(t('Ton test est positif'), t('Nacre a mis ses prévisions en pause.'));
  if (a.lost && ['next', 'late', 'fertile'].includes(ask.k)) return ans(t('Pas de date possible en ce moment'), tn(a.daysSinceLast!, 'Dernières règles il y a {n} jour.', 'Dernières règles il y a {n} jours.'), go(t('Causes possibles'), 'data-sheet="info" data-page="late"'));
  if (a.paused && a.kind === 'none' && ['next', 'late', 'fertile', 'day'].includes(ask.k)) return ans(t('Pas de date possible en ce moment'), t('Dès qu\'elles reviennent, note-les : les prévisions repartiront de là.'));
  // Sous pilule, « en retard » n'a pas de sens : ce qui compte est le saignement de la dernière pause.
  if (ask.k === 'late' && a.kind === 'pack' && a.pack) {
    const from = a.pack.inBreak ? a.pack.breakStart : addDays(a.pack.breakStart, -28), to = a.pack.inBreak ? T : addDays(a.pack.breakEnd, -26);
    let bled = false; for (let d = from; d <= to && d <= T; d = addDays(d, 1)) if (s.days[d]?.flow) bled = true;
    if (!bled && (a.pack.inBreak || a.pack.follows) && !(a.pack.inBreak && a.pack.day - a.pack.active < 5)) return ans(t('Pas de saignement noté pendant ta pause'), t('Ça arrive sous contraception hormonale. Mais si tu as oublié des comprimés, vomi ou pris un nouveau médicament, fais un test de grossesse : il est fiable 3 semaines après le dernier rapport à risque.'), go(t('Oubli ou rapport à risque ?'), 'data-sheet="urgent"'));
  }
  if (ask.k === 'next' || ask.k === 'late') {
    if (!a.next) return none;
    if (s.profile.mode === 'perimenopause' && !a.inPeriod && (a.daysSinceLast ?? 0) >= 60) return ans(t('Pas de date possible en ce moment'), t('En périménopause, les règles s\'espacent sans prévenir. Les dernières datent d\'il y a {n} jours.', { n: a.daysSinceLast! }), go(t('Mes signes'), 'data-sheet="perilog"'));
    if (a.inPeriod) return ans(t('Tu as tes règles en ce moment'), t('Jour {n} de tes règles', { n: a.periodDay! }) + '. ' + (a.upcoming[0] && a.kind === 'normal' ? t('Les suivantes : {r}.', { r: low(fmtRange(a.next.from, a.next.to)) }) : ''), why);
    const w = chanceWithin(a, 7);
    if (a.late > 0) return ans(ask.k === 'late' ? tn(a.late, 'Oui, {n} jour de retard', 'Oui, {n} jours de retard') : tn(a.late, '{n} jour de retard', '{n} jours de retard'), t('Elles étaient attendues {r}.', { r: low(fmtRange(a.next.from, a.next.to)) }) + (w !== null ? ' ' + t('Si tu n\'es pas enceinte : {o} qu\'elles arrivent d\'ici une semaine.', { o: odds(w) }) : ''), go(t('Causes possibles'), 'data-sheet="info" data-page="late"'));
    const d = diff(T, a.next.from);
    return ans(ask.k === 'late' ? t('Non, pas de retard') : fmtRange(a.next.from, a.next.to), (a.kind === 'pack' ? t('Saignement de pause attendu') + '. ' : '') + (ask.k === 'late' ? t('Tes règles sont attendues {r}.', { r: low(fmtRange(a.next.from, a.next.to)) }) : d > 0 ? t('Dans {a} à {b} jours', { a: d, b: diff(T, a.next.to) }) + '.' : t('Elles peuvent arriver d\'un jour à l\'autre') + '.') + (a.signal ? ' ' + signalLine(a) : ''), why);
  }
  if (ask.k === 'last') {
    const p = a.periods[a.periods.length - 1];
    if (!p) return ans(t('Pas encore de règles notées'), t('Note le premier jour de tes règles : Nacre apprendra ton rythme au fil des cycles.'));
    const n = diff(p.start, T);
    return ans(fmtLong(p.start), (n ? tn(n, 'Il y a {n} jour.', 'Il y a {n} jours.') : t('Aujourd\'hui') + '.') + (a.inPeriod || p.len === 1 ? '' : ' ' + tn(p.len, 'Elles ont duré {n} jour.', 'Elles ont duré {n} jours.')), go(t('Voir ce jour'), `data-sheet="day" data-date="${p.start}"`));
  }
  if (ask.k === 'fertile') {
    if (!a.fertile) return ans(t('Pas de fenêtre fertile affichée'), a.kind === 'normal' && !s.settings.fertile ? t('Tu as choisi de ne pas l\'afficher (Réglages, Saisie et prévisions).') : t('Nacre ne peut pas l\'estimer dans ta situation actuelle.'));
    const past = a.fertile.to < T;
    return ans(fmtRange(a.fertile.from, a.fertile.to), (past ? t('Fenêtre fertile estimée, déjà passée ce cycle-ci.') : T >= a.fertile.from ? t('Tu es dans ta fenêtre fertile estimée.') : t('Fenêtre fertile estimée.')) + ' ' + t('Estimation, ne pas utiliser comme contraception.'), why);
  }
  if (ask.k === 'length') {
    const st = stats(s, a);
    if (!st.avgCycle) return ans(t('Pas encore assez de cycles'), t('Il faut au moins 2 règles notées pour connaître la durée d\'un cycle.'), go(t('Ajouter des règles passées'), 'data-sheet="pastp"'));
    return ans(tn(st.avgCycle, '{n} jour en moyenne', '{n} jours en moyenne'), t('Sur {n} cycles, de {a} à {b} jours.', { n: st.n, a: st.min!, b: st.max! }) + (st.avgPeriod !== null ? ' ' + t('Tes règles durent environ {n} jours.', { n: fmtNum(st.avgPeriod) }) : ''));
  }
  if (ask.k === 'day') {
    if (a.kind === 'pregnancy' && a.pregnancyWeek !== null) return ans(`${t('Semaine')} ${a.pregnancyWeek}`, t('de grossesse'));
    if (a.pack) return a.pack.inBreak ? ans(t('Semaine de pause'), t('jour {n}', { n: a.pack.day - a.pack.active })) : ans(`${s.profile.contra === 'pill' ? t('Comprimé') : t('Jour')} ${a.pack.day}`, t('sur {n}', { n: a.pack.active }) + '.');
    if (a.cycleDay === null) return none;
    if (a.kind === 'suppressed' && a.cycleDay > 60) { const n = diff(a.lastStart!, T); return ans(`${n} ${tn(n, 'jour sans saignement', 'jours sans saignement')}`, t('Depuis le {d}', { d: fmtShort(a.lastStart!) }) + '.'); }
    const ph = a.inPeriod ? t('Règles') : a.kind !== 'normal' || !phaseKnown(s, a) || !a.ovulation ? '' : a.fertile && T >= a.fertile.from && T < a.ovulation.from ? t('Fenêtre fertile estimée') : T < a.ovulation.from ? t('Phase folliculaire') : T <= a.ovulation.to ? t('Autour de l\'ovulation') : t('Phase lutéale');
    return ans(t('Jour {n} du cycle', { n: a.cycleDay }), ph ? ph + '.' : t('Depuis le {d}', { d: fmtShort(a.lastStart!) }) + '.', go(t('Voir ce qui se passe'), 'data-sheet="cyclelab"'));
  }
  if (ask.k === 'on') {
    if (a.kind === 'pack' && a.next) {
      // Pilule avec pause : le saignement revient tous les 28 jours, pendant la pause.
      const k = Math.max(0, Math.round(diff(a.next.from, ask.date) / 28)), from = addDays(a.next.from, k * 28), to = addDays(a.next.to, k * 28 + 3);
      return ans(fmtLong(ask.date), ask.date >= from && ask.date <= to ? t('Oui, sans doute : c\'est au moment de ta semaine de pause.') : t('Sans doute pas : le saignement de pause le plus proche est attendu {r}.', { r: low(fmtRange(from, addDays(to, -3))) }), why);
    }
    const r = a.kind === 'normal' ? momentRisk({ id: '', label: '', from: ask.date, to: ask.date }, a) : { p: -1, win: null };
    if (r.p < 0) return none;
    const far = diff(T, ask.date) > a.len * 4;
    return ans(fmtLong(ask.date), t('Avoir tes règles ce jour-là : {o}.', { o: odds(r.p) }) + (far ? ' ' + t('C\'est loin : l\'estimation est large et se précisera.') : ''), why);
  }
  if (ask.k !== 'item') return none;
  const ds = occurrences(s, ask.field, ask.v);
  const name = esc(ask.field === 'pain' ? (ask.v ? `${t('Douleur')} (${areaLabel(ask.v)})` : t('Douleur')) : ask.field === 'sex' ? t('Rapports') : itemLabel(ask.field, ask.v));
  if (!ds.length) return ans(name, t('Rien de noté à ce sujet sur les 12 derniers mois.'));
  const last = ds[ds.length - 1], ago = diff(last, T);
  let when = '';
  if (ds.length >= 5) {
    // À quel moment du cycle ? Seulement si c'est net (au moins la moitié des jours).
    let per = 0, pre = 0, known = 0;
    for (const d of ds) { const c = a.cycles.find((x) => d >= x.start && d < x.next && !x.excluded); if (!c) continue; known++; if (d <= c.period.end) per++; else if (diff(d, c.next) <= 7) pre++; }
    if (known >= 5) when = per / known >= 0.5 ? t('Le plus souvent pendant tes règles.') : pre / known >= 0.5 ? t('Le plus souvent dans la semaine avant tes règles.') : '';
  }
  const link = ['sym', 'mood'].includes(ask.field) ? go(t('Voir l\'analyse'), `data-sheet="symstats" data-f="${ask.field}" data-k="${esc(ask.v)}"`) : go(t('Voir ce jour'), `data-sheet="day" data-date="${last}"`);
  return ans(name, `${tn(ds.length, 'Noté {n} jour sur les 12 derniers mois.', 'Noté {n} jours sur les 12 derniers mois.')} ${ago === 0 ? t('La dernière fois : aujourd\'hui.') : t('La dernière fois : le {d}.', { d: fmtDM(last) })} ${when}`, link);
}
const low = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

/* ---------- Fonctions et réglages ---------- */
const FEATURES = (): [string, string, string, string][] => [
  ['down', t('Sauvegarder (fichier chiffré)'), t('Changer de téléphone, copie de sécurité'), 'data-sheet="export"'],
  ['up', t('Restaurer ou importer'), t('Fichier .nacre, Flo, Clue, drip, Apple Santé'), 'data-sheet="import"'],
  ['lock', t('Code de verrouillage'), t('Protéger l\'ouverture de l\'app'), 'data-sheet="pin"'],
  ['bell', t('Rappels'), t('Dans l\'app et en notification'), 'data-sheet="reminders"'],
  ['bell', t('Mes rappels'), t('Rendez-vous, traitement, ce que tu veux'), 'data-sheet="myrem"'],
  ['pill', t('Ma contraception'), t('Pilule, stérilet, implant, anneau, patch'), 'data-sheet="contra"'],
  ['temp', t('Ma périménopause'), t('Mois sans règles, bouffées de chaleur, sommeil'), 'data-sheet="perilog"'],
  ['sos', t('Oubli ou rapport à risque ?'), t('Oubli de pilule, contraception d\'urgence : quoi faire maintenant'), 'data-sheet="urgent"'],
  ['user', t('Ma situation'), t('Grossesse, post-partum, périménopause…'), 'data-sheet="mode"'],
  ['today', t('Mon accueil'), t('Choisir et ranger les cartes'), 'data-sheet="home"'],
  ['note', t('Ce que je note'), t('Catégories, symptômes, humeurs'), 'data-sheet="categories"'],
  ['print', t('Rapport pour ma consultation'), t('Résumé imprimable ou en PDF'), 'data-sheet="report"'],
  ['file', t('Exporter en tableau (CSV)'), t('Excel, tableur'), 'data-sheet="csv"'],
  ['calendar', t('Ajouter à mon agenda'), t('Prochaines règles dans l\'agenda du téléphone'), 'data-sheet="ics"'],
  ['heart', t('Partager avec un ou une partenaire'), t('Un message que tu envoies toi-même'), 'data-sheet="partner"'],
  ['pulse', t('Ma douleur'), t('Où, comment, ce qui soulage'), 'data-sheet="painlog"'],
  ['today', t('Le cycle, jour par jour'), t('Schéma animé, hormones, ovulation'), 'data-sheet="cyclelab"'],
  ['search', t('Analyse par symptôme'), t('Quand ça revient'), 'data-sheet="symstats"'],
  ['sun', t('Courbes'), t('Énergie, sommeil, stress'), 'data-sheet="trends"'],
  ['info', t('Quand consulter ?'), t('Ce que tes notes signalent'), 'data-sheet="consult"'],
  ['note', t('Mes notes'), t('Toutes tes notes, avec recherche'), 'data-sheet="notes"'],
  ['calendar', t('Ajouter des règles passées'), t('Retrouver ton historique'), 'data-sheet="pastp"'],
  ['leaf', t('Un moment pour soi'), t('Respiration guidée, conseils contre les crampes'), 'data-sheet="breathe"'],
  ['sos', t('Signes d\'urgence'), t('Quand appeler tout de suite'), 'data-sheet="info" data-page="emergency"'],
  ['sos', t('Après l\'accouchement : quand appeler'), t('Les signes à connaître après un accouchement'), 'data-sheet="info" data-page="afterbirth"'],
  ['heart', t('Ressources d\'aide'), t('Numéros utiles, gratuits'), 'data-sheet="info" data-page="help"'],
  ['trash', t('Tout supprimer'), t('Efface tout de ce téléphone'), 'data-sheet="wipe"'],
  ['shield', t('Ce que Nacre voit et ne voit pas'), t('Vie privée, chiffrement'), 'data-sheet="info" data-page="privacy"'],
];
const stem = (w: string) => (w.length > 5 ? w.slice(0, Math.max(5, w.length - 2)) : w);
function found(words: string[]): string {
  if (!words.length) return '';
  const st = words.map(stem);
  const hits = (txt: string) => { const f = ' ' + say!.fold(txt).replace(/[^a-z0-9]+/g, ' '); return st.filter((w) => f.includes(' ' + w)).length; };
  const need = Math.max(1, Math.ceil(st.length / 2));
  const feats = FEATURES().map((x) => ({ x, n: hits(x[1]) * 2 + hits(x[2]) })).filter((o) => o.n >= need).sort((a, b) => b.n - a.n).slice(0, 3);
  const arts = searchArticles(st).slice(0, 4);
  const li = (ic: string, title: string, sub: string, attrs: string) => `<button class="li" ${attrs}>${icon(ic)}<span class="lt"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${icon('chev', 18, 'chev')}</button>`;
  return (feats.length ? `<p class="section-title" role="heading" aria-level="3">${t('Dans Nacre')}</p><section class="list glass">${feats.map(({ x }) => li(x[0], x[1], x[2], `data-a="open" ${x[3]}`)).join('')}</section>` : '')
    + (arts.length ? `<p class="section-title" role="heading" aria-level="3">${t('À lire')}</p><section class="list glass">${arts.map(([k, a, b]) => li('book', a, b, `data-a="art-open" data-page="${k}"`)).join('')}</section>` : '');
}

/* ---------- Réponses toutes prêtes : questions fréquentes, aliments, mots du lexique ---------- */
function ready(q: string): string {
  const c = content(), f = plainQ(q);
  if (!c || f.trim().length < 3) return '';
  const card = (title: string, txt: string, art: string, extra = '') => `<section class="card glass say-ans"><h3>${esc(title)}</h3><p>${mdLine(txt)}</p>${extra}${art && articleTitle(art) ? `<button class="chip wrapc" data-a="art-open" data-page="${art}">${icon('book', 18)} ${esc(articleTitle(art))}</button>` : ''}</section>`;
  // « Puis-je manger des sushis ? » : la liste des aliments, si l'on parle de grossesse.
  const preg = S.state.profile.mode === 'pregnancy' || /(?: enceinte| grossesse| pregnan| embaraz| gravid| schwanger| incinta)/.test(f);
  if (preg) { const x = (c.preg?.food || []).map((y: any) => ({ y, n: plainQ(y.n).trim().split(' ').filter((w) => w.length > 3 && f.includes(' ' + w.replace(/[sx]$/, ''))).length })).filter((o: any) => o.n).sort((a: any, b: any) => b.n - a.n)[0]?.y;
    if (x) return card(`${x.n} : ${({ yes: t('Oui'), care: t('Avec précaution'), no: t('À éviter') } as any)[x.ok].toLowerCase()}`, x.why, 'pregfood', `<button class="link" data-a="open" data-sheet="food">${t('Voir tous les aliments')}</button><br>`); }
  const r = answerTo(q, (c.answers || []) as Rep[]);
  if (r) return card(r.q, r.a, r.art);
  // « C'est quoi la progestérone ? » : le mot tout seul, ou une demande de définition.
  const rest = f.replace(/ (?:c est quoi|qu est ce qu?e?|que veut dire|definition|what is|what s|que es|o que e|was ist|cos e|che cos e) /, ' '), asked = rest !== f;
  const w = ((c.words || []) as { w: string; d: string; art: string }[]).find((x) => { const k = plainQ(x.w.replace(/\(.*?\)/g, '')).trim(); return k.length > 2 && (rest.trim() === k || (asked && rest.replace(/ (?:le|la|les|un|une|l|du|de|des|the|a|an|el|los|o|os|as|der|die|das|il|lo|gli) /g, ' ').trim() === k)); });
  return w ? card(w.w, w.d, w.art) : '';
}

/* ---------- La fiche ---------- */
/** Exemples : ce sont de vraies phrases, comprises dans chaque langue (tests/say.js). */
export const EXAMPLES = () => [t('Grosses crampes et mal de tête hier'), t('Règles abondantes depuis hier'), t('Quand arrivent mes prochaines règles ?'), t('Est-ce que j\'aurai mes règles à Noël ?'), t('Combien de fois ai-je eu mal à la tête ?')];

on('go-say', () => openSheet({ type: 'say' })); // raccourci de l'icône (0.78.1)
sheetView('say', (sh) => {
  const q: string = sh.q || '';
  const first = !sh.started;
  loadSay();
  sh.started = true;
  const field = `<textarea class="field say-field" id="say-q" rows="2" maxlength="600" data-in="say-q" data-enter="say-save" enterkeyhint="done" ${first ? 'data-autofocus' : ''} aria-label="${t('Ta phrase ou ta question')}" placeholder="${t('Écris ta journée ou pose une question…')}">${esc(q)}</textarea>`;
  let body: string;
  if (!q.trim()) {
    body = `<p class="small" style="margin:14px 2px 8px">${t('Par exemple :')}</p><div class="say-ex">${EXAMPLES().map((x) => `<button class="chip" data-a="say-ex" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <p class="small say-priv">${icon('lock', 15)}<span>${t('Compris sur ton téléphone, sans intelligence artificielle ni connexion. Rien n\'est noté sans ton accord.')}</span></p>`;
  } else if (!say) body = ''; // une fraction de seconde, le temps du chargement
  else {
    const said = read(q), off: string[] = sh.off || [], care = careHtml(q, said);
    const bs = bits(said), keep = bs.filter((b) => !off.includes(b.id));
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
    const entry = bs.length ? `<section class="card glass say-card"><p class="eyebrow">${t('Compris. À noter ?')}</p>${groups}<button class="btn" data-a="say-save" ${keep.length ? '' : 'disabled'}>${t('Noter')}</button>
      <button class="say-note" data-a="say-note" role="switch" aria-checked="${!!sh.note}"><span class="switch" aria-hidden="true" aria-checked="${!!sh.note}"></span><span>${t('Garder aussi ma phrase en note')}</span></button></section>`
      : known ? ans(t('C\'est déjà noté'), t('Rien à ajouter.')) : '';
    // L'aide d'abord, puis ce que disent les notes, puis une réponse toute prête.
    const helped = !!care && !careOf(q).includes('between'), prep = careOf(q).some((k) => ['distress', 'violence'].includes(k)) ? '' : ready(q);
    const reply = said.ask && !care ? answer(said.ask) : '';
    const more = !helped && (said.question || said.words.length <= 3 || !!prep) && (!reply || said.ask?.k === 'item') ? found(said.words) : '';
    const lost = !care && !entry && !reply && !more && !prep ? `<section class="card glass"><h3>${t('Je n\'ai pas compris')}</h3><p class="muted" style="margin:0 0 4px">${said.future ? t('On ne peut noter que des jours passés.') : said.vague ? t('Donne une date précise (« lundi », « le 12 », « il y a 3 jours »).') : t('Essaie avec d\'autres mots, ou garde ta phrase telle quelle.')}</p>${said.question ? '' : `<button class="btn soft" data-a="say-asnote">${icon('note', 18)} ${t('Garder en note du jour')}</button>`}</section>` : '';
    body = care + reply + prep + entry + more + lost;
  }
  return `<h2>${t('Dis-le à Nacre')}</h2>${field}<div id="say-out">${body}</div>${helpLink()}`;
});

const top = () => S.sheets[S.sheets.length - 1];
onInput('say-q', (el) => { const sh = top(); sh.q = (el as HTMLTextAreaElement).value.replace(/\n/g, ' '); sh.off = []; render(); });
on('say-ex', (el) => { const sh = top(); sh.q = el.dataset.v; render(); document.getElementById('say-q')?.focus({ preventScroll: true }); });
on('say-off', (el) => { const sh = top(); const ids = el.dataset.v!.split('§'); const off: string[] = sh.off || []; sh.off = off.includes(ids[0]) ? off.filter((x) => !ids.includes(x)) : [...off, ...ids]; render(); });
on('say-note', () => { const sh = top(); sh.note = !sh.note; render(); });

const addNote = (d: Day, q: string) => { d.note = (d.note ? d.note.trimEnd() + '\n' : '') + q.trim(); d.note = d.note.slice(0, 2000); };
/** Catégories masquées par défaut : ce que l'on vient de noter doit rester visible dans la fiche du jour. */
const SHOW: Record<string, keyof State['settings']['show']> = { stress: 'stress', libido: 'libido', weight: 'weight', sleepH: 'sleepH', water: 'water', act: 'act', prod: 'prod', sex: 'sex', dis: 'dis', temp: 'temp', lh: 'temp', mucus: 'temp', ptest: 'temp', meds: 'meds', energy: 'energy', sleep: 'energy' };
on('say-save', () => {
  const sh = top(), q: string = sh.q || '';
  if (!q.trim() || !say) return;
  const said = read(q), off: string[] = sh.off || [];
  const bs = bits(said).filter((b) => !off.includes(b.id));
  if (!bs.length) return;
  const snap = JSON.stringify(S.state);
  S.sheets.pop();
  commit((s) => {
    const dates = [...new Set(bs.map((b) => b.date))];
    for (const date of dates) {
      const d: any = { ...(s.days[date] || {}) };
      for (const b of bs.filter((x) => x.date === date)) {
        if ((LISTS as readonly string[]).includes(b.f)) {
          d[b.f] = [...new Set([...(d[b.f] || []), b.v])];
          if (b.f === 'sym' && said.days.find((x) => x.date === date)!.patch.symHi?.includes(b.v)) d.symHi = [...new Set([...(d.symHi || []), b.v])];
        } else { d[b.f] = b.v; if (b.f === 'pain' && !b.v) dropDetail(d); if (b.f === 'flow') delete d.auto; }
        if (SHOW[b.f]) s.settings.show[SHOW[b.f]] = true;
      }
      if (!d.pain) dropDetail(d); // douleur décochée : ses précisions partent avec
      if (sh.note && date === dates[dates.length - 1]) addNote(d, q);
      d.u = Date.now();
      if (!isEmptyDay(d)) s.days[date] = d;
    }
    // De nouveaux saignements : les règles ne sont plus « finies ».
    if (bs.some((b) => b.f === 'flow' && b.v !== 'spotting' && b.date >= addDays(today(), -1))) delete s.periodDone;
  });
  offerUndo(snap, tn(bs.length, 'C\'est noté : {n} élément.', 'C\'est noté : {n} éléments.'));
});
on('say-asnote', () => {
  const q: string = top().q || '';
  const snap = JSON.stringify(S.state);
  S.sheets.pop();
  commit((s) => { const d: Day = { ...(s.days[today()] || {}), u: Date.now() }; addNote(d, q); s.days[today()] = d; });
  offerUndo(snap, t('Ajouté à ta note du jour.'));
});

/** Le champ d'entrée, sur l'accueil. */
export const sayBar = () => `<button class="saybar glass" data-a="open" data-sheet="say">${icon('spark', 20)}<span>${t('Dis-le avec tes mots…')}</span></button>`;

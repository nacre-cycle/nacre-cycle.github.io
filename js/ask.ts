// « Dis-le à Nacre » (0.72), l'écran : on écrit une phrase, Nacre propose ce qu'elle a compris (rien n'est noté sans accord),
// répond aux questions avec les données notées, et retrouve articles et réglages. Tout reste sur le téléphone.
import { S, on, onInput, sheetView, render, commit, offerUndo, openSheet, toast } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { chanceWithin, stats } from './cycles.ts';
import { nextText, odds, signalLine } from './chances.ts';
import { icon } from './icons.ts';
import { dueDays, getLang, t, tn, fmtDM, fmtLong, fmtNum, fmtRange, fmtShort } from './i18n.ts';
import { areaLabel, disLabel, flowLabel, medLabel, moodLabel, mucusLabel, painLabel, symLabel } from './labels.ts';
import { articleTitle, closeArticles } from './library.ts';
import { featRow, findFeatures, useful } from './features.ts';
import { tickIron } from './treat.ts';
import { answerTo, plainQ, type Rep } from './answers.ts';
import { content, mdLine } from './content.ts';
import { eatsFood, foodsFor } from './foods.ts';
import { isEmptyDay, type Day, type Flow, type State } from './model.ts';
import { actLabel, prodLabel, whenOf, whenText } from './more.ts';
import { babyWeek } from './pregnancy.ts';
import { dropDetail, impactLabel, whenLabel } from './pain.ts';
import type { Ask, Said } from './say.ts';
import { momentRisk, phaseKnown } from './when.ts';
import { ready as hearReady, setWeights } from './hear.ts';
import { careFix, faultNet, careHtml, careOf, helpLink, tidy, safety } from './care.ts';
import { MYFAULT } from './signs.ts';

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
    case 'sleep': return nv(t('Sommeil'), three(t('Mauvais'), t('Moyen|sommeil'), t('Bon|sommeil'))(v));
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

const own = (s: State) => ({ sym: s.settings.customSym, mood: s.settings.customMood, tags: s.settings.tags });
// L'analyseur et son vocabulaire (6 langues) ne sont chargés qu'à l'ouverture de la fiche : l'app démarre plus vite.
let say: typeof import('./say.ts') | null = null;
const loadSay = () => { if (!say) Promise.all([import('./say.ts'), hearReady() ? null : import('./hearw.ts').then((w) => setWeights(w.default.w, w.default.k, w.default.b)).catch(() => {})]).then(([m]) => { say = m; if (S.sheets[S.sheets.length - 1]?.type === 'say') render(); }).catch(() => toast(t('Cette fonction demande un navigateur plus récent. Tout le reste de Nacre fonctionne.'))); };
const read = (q: string): Said => {
  const r = careFix(q, say!.understand(tidy(q), getLang(), today(), own(S.state)), addDays(today(), -1), today());
  // « J'ai plus mes règles depuis 3 mois » : une question sur le retard, même sans point d'interrogation.
  if (!r.ask && !r.days.length && getLang() === 'fr' && /(?<![a-z])(?:pas|plus|jamais) (?:eu )?(?:mes|de) r[eèé]gles?(?![a-z])/i.test(tidy(q))) r.ask = { k: 'late' };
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
    if (a.inPeriod) return ans(t('Tu as tes règles en ce moment'), t('Jour {n} de tes règles', { n: a.periodDay! }) + '. ' + (a.upcoming[0] && a.kind === 'normal' ? t('Les suivantes : {r}.', { r: low(nextText(a)) }) : ''), why);
    const w = chanceWithin(a, 7);
    if (a.late > 0) return s.profile.mode === 'perimenopause' ? ans(t('Elles tardent : à cette période, les cycles s\'espacent souvent.'), t('Elles étaient attendues {r}.', { r: low(nextText(a)) }), go(t('Ma périménopause'), 'data-sheet="perilog"')) : ans(ask.k === 'late' ? tn(a.late, 'Oui, {n} jour de retard', 'Oui, {n} jours de retard') : tn(a.late, '{n} jour de retard', '{n} jours de retard'), t('Elles étaient attendues {r}.', { r: low(nextText(a)) }) + (w !== null ? ' ' + t('Si tu n\'es pas enceinte : {o} qu\'elles arrivent d\'ici une semaine.', { o: odds(w) }) : ''), go(t('Causes possibles'), 'data-sheet="info" data-page="late"'));
    const d = diff(T, a.next.from);
    return ans(ask.k === 'late' ? t('D\'après tes notes, pas encore de retard') : nextText(a), (a.kind === 'pack' ? t('Saignement de pause attendu') + '. ' : '') + (ask.k === 'late' ? t('Tes règles sont attendues {r}.', { r: low(nextText(a)) }) : d > 0 ? t('Dans {a} à {b} jours', { a: d, b: diff(T, a.next.to) }) + '.' : t('Elles peuvent arriver d\'un jour à l\'autre') + '.') + (a.signal ? ' ' + signalLine(a) : ''), why);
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
  // « Mal au ventre » : le ventre et le bas du ventre sont la même plainte.
  const twin = ask.field === 'pain' && ({ belly: 'lowbelly', lowbelly: 'belly' } as Record<string, string>)[ask.v];
  const ds = twin ? [...new Set([...occurrences(s, ask.field, ask.v), ...occurrences(s, ask.field, twin)])].sort() : occurrences(s, ask.field, ask.v);
  const name = esc(ask.field === 'pain' ? (ask.v ? `${t('Douleur')} (${areaLabel(ask.v)})` : t('Douleur')) : ask.field === 'sex' ? t('Rapports') : itemLabel(ask.field, ask.v));
  if (!ds.length) return ans(name, t('Rien de noté à ce sujet sur les 12 derniers mois.'));
  const last = ds[ds.length - 1], ago = diff(last, T);
  let when = '';
  if (ds.length >= 5) {
    // À quel moment du cycle ? Le même calcul que l'analyse par symptôme.
    when = whenText(whenOf(ds));
  }
  const link = ['sym', 'mood'].includes(ask.field) ? go(t('Voir l\'analyse'), `data-sheet="symstats" data-f="${ask.field}" data-k="${esc(ask.v)}"`) : go(t('Voir ce jour'), `data-sheet="day" data-date="${last}"`);
  return ans(name, `${tn(ds.length, 'Noté {n} jour sur les 12 derniers mois.', 'Noté {n} jours sur les 12 derniers mois.')} ${ago === 0 ? t('La dernière fois : aujourd\'hui.') : t('La dernière fois : le {d}.', { d: fmtDM(last) })} ${when}`, link);
}
const low = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

/* ---------- Fonctions, réglages et articles ---------- */
const stem = (w: string) => (w.length > 5 ? w.slice(0, Math.max(5, w.length - 2)) : w);
function found(words: string[]): string {
  const ws = useful(words), feats = findFeatures(ws), arts = ws.length ? closeArticles(ws.map(stem)).slice(0, 4) : [];
  return (feats.length ? `<p class="section-title" role="heading" aria-level="3">${t('Dans Nacre')}</p><section class="list glass">${feats.map(featRow).join('')}</section>` : '')
    + (arts.length ? `<p class="section-title" role="heading" aria-level="3">${t('À lire')}</p><section class="list glass">${arts.map(([k, a, b]) => `<button class="li" data-a="art-open" data-page="${k}">${icon('book')}<span class="lt"><b>${esc(a)}</b><small>${esc(b)}</small></span>${icon('chev', 18, 'chev')}</button>`).join('')}</section>` : '');
}

/* ---------- Réponses toutes prêtes : questions fréquentes, aliments, mots du lexique ---------- */
function ready(q: string): string {
  const c = content(), f = plainQ(q);
  if (!c || f.trim().length < 3) return '';
  const card = (title: string, txt: string, art: string, extra = '') => `<section class="card glass say-ans"><h3>${esc(title)}</h3><p>${mdLine(txt)}</p>${extra}${art && articleTitle(art) ? `<button class="chip wrapc" data-a="art-open" data-page="${art}">${icon('book', 18)} ${esc(articleTitle(art))}</button>` : ''}</section>`;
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
  const xs = (c.answers || []) as Rep[], a = S.a, days0 = a?.lossAt ? diff(a.lossAt, today()) : 999, hurts = /(?<![a-z])(?:saign|sang|bleed|blood|sangr|blut|sangui|mal(?![a-z])|douleur|pain|cramp|dolor|dor(?![a-z])|colic|schmerz|krampf)/.test(f);
  // Après une perte déclarée, « quand réessayer ? » (6 mois) ou « test encore positif » (6 semaines, règles pas revenues) se comprennent sans redire le mot.
  const near = days0 <= 183 && !hurts ? answerTo(q + ' ' + ({ fr: 'fausse couche', en: 'miscarriage', de: 'fehlgeburt', it: 'aborto', es: 'aborto', pt: 'aborto' } as Record<string, string>)[getLang()], xs) : null;
  const fits = near && near.k.length >= 3 && (near.art === 'afterloss' || (near.art === 'miscarriage' && days0 <= 42 && !a!.lastStart));
  const r = fits ? near : answerTo(q, xs);
  if (r) return card(r.q, r.a, r.art);
  // « C'est quoi la progestérone ? » : le mot tout seul, ou une demande de définition.
  const rest = f.replace(/ (?:c est quoi|qu est ce qu?e?|que veut dire|definition|what is|what s|que es|o que e|was ist|cos e|che cos e) /, ' '), asked = rest !== f;
  const w = ((c.words || []) as { w: string; d: string; art: string }[]).find((x) => { const k = plainQ(x.w.replace(/\(.*?\)/g, '')).trim(); return k.length > 2 && (rest.trim() === k || (asked && rest.replace(/ (?:le|la|les|un|une|l|du|de|des|the|a|an|el|los|o|os|as|der|die|das|il|lo|gli) /g, ' ').trim() === k)); });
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
  const term = addDays(a.pregRef, dueDays()), left = diff(today(), term);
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
/** « rdv sage-femme vendredi 8 janvier » : à venir, donc dans les rappels, pas dans les notes. */
const PLAN = /(?<![a-z])(?:rdv|rendez vous|echographie prevue|appointment|cita(?! )|cita con|consulta marcada|consulta com|termin (?:bei|beim|am|um)|arzttermin|appuntamento|visita (?:con|dal|dalla))(?![a-z])/;
const planCard = (q: string) => ans(t('Un rendez-vous à venir ?'), t('Ajoute-le à tes rappels : il s\'affichera dans le calendrier et sur l\'accueil.'), `<button class="btn soft" data-a="say-plan" style="margin-top:10px">${icon('plus', 18)} ${t('Ajouter à mes rappels')}</button>`);

/* ---------- La fiche ---------- */
/** Exemples : ce sont de vraies phrases, comprises dans chaque langue (tests/say.js). */
export const EXAMPLES = () => [t('Grosses crampes et mal de tête hier'), t('Règles abondantes depuis hier'), t('Quand arrivent mes prochaines règles ?'), t('Est-ce que j\'aurai mes règles à Noël ?'), t('Combien de fois ai-je eu mal à la tête ?')];
/** Enceinte : les mêmes gestes, d'autres questions. */
export const PREG_EXAMPLES = () => [t('Quand est mon terme ?'), t('Quelle est la taille de mon bébé ?'), t('Est-ce que je peux manger du fromage ?'), t('Nausées et fatigue aujourd\'hui')];

on('say-plan', () => { const sh = S.sheets[S.sheets.length - 1]; openSheet({ type: 'myrem', l: String(sh.q || '').trim().slice(0, 60), pick: true }); });
on('go-say', () => openSheet({ type: 'say' })); // raccourci de l'icône (0.78.1)
sheetView('say', (sh) => {
  const q: string = sh.q || '';
  const first = !sh.started;
  loadSay();
  sh.started = true;
  const field = `<textarea class="field say-field" id="say-q" rows="2" maxlength="600" data-in="say-q" data-enter="say-save" enterkeyhint="done" ${first ? 'data-autofocus' : ''} aria-label="${t('Ta phrase ou ta question')}" placeholder="${t('Écris ta journée ou pose une question…')}">${esc(q)}</textarea>`;
  let body: string;
  if (!q.trim()) {
    body = `<p class="small" style="margin:14px 2px 8px">${t('Par exemple :')}</p><div class="say-ex">${(S.a?.kind === 'pregnancy' ? PREG_EXAMPLES() : EXAMPLES()).map((x) => `<button class="chip" data-a="say-ex" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <p class="small say-priv">${icon('lock', 15)}<span>${t('Compris sur ton téléphone, sans connexion : ta phrase ne part nulle part. Rien n\'est noté sans ton accord.')}</span></p>`;
  } else if (!say) body = ''; // une fraction de seconde, le temps du chargement
  else {
    const said = read(q), off: string[] = sh.off || [], fault = faultAsk(q), pq = fault ? { html: fault, alone: true } : pregAsk(q), care = pq?.alone ? '' : careHtml(q, said);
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
      : '';
    // L'aide d'abord, puis ce que disent les notes, puis une réponse toute prête.
    const helped = !!care && !careOf(q).includes('between'), grave = /data-page="(?:emergency|afterbirth)"|care-tel/.test(care.replace(/<div class="ls-call">[\s\S]*?<\/div>/, '')), late = said.ask?.k === 'late' || said.ask?.k === 'on', prep = grave || late || (/data-a="bp-say"/.test(care)) || /data-page="preghealth"/.test(care) ? '' : afterLoss(ready(q), care);
    const reply = said.ask && !care ? answer(said.ask) : '';
    const more = !helped && (said.question || said.words.length <= 3 || !!prep) && (!reply || said.ask?.k === 'item') ? found(said.words) : '';
    const already = known && !care && !reply && !prep && !more ? ans(t('C\'est déjà noté'), t('Rien à ajouter.')) : '';
    const mine = !care && !entry && !reply ? inNotes(q) : '';
    const lost = !care && !already && !entry && !reply && !more && !prep && !mine ? `<section class="card glass"><h3>${t('Je n\'ai pas compris')}</h3><p class="muted" style="margin:0 0 4px">${said.future ? t('On ne peut noter que des jours passés.') : said.vague ? t('Donne une date précise (« lundi », « le 12 », « il y a 3 jours »).') : t('Essaie avec d\'autres mots, ou garde ta phrase telle quelle.')}</p>${said.question ? '' : `<button class="btn soft" data-a="say-asnote">${icon('note', 18)} ${t('Garder en note du jour')}</button>`}</section>` : '';
    const plan = !entry && !pq && !care && !prep && !said.question && !/(?<![a-z])(?:hier|yesterday|ayer|ontem|gestern|ieri|passe|eu mon|had my)(?![a-z])/.test(plainQ(q)) && PLAN.test(plainQ(q)) ? planCard(q) : '';
    // Une question sur la fausse couche ou l'IVG : sa réponse d'abord, « prends le temps qu'il te faut » ensuite.
    const asksLoss = !!prep && said.question && !/tel:/.test(care) && /data-page="miscarriage"/.test(care);
    body = pq?.alone ? pq.html + (S.a.kind === 'pregnancy' ? safety('', '', false) : '') : (asksLoss ? prep + care : care) + (pq?.html || '') + plan + (plan ? '' : mine + reply + (asksLoss ? '' : prep) + already) + entry + (pq || plan ? '' : more + lost) + safety(q, care, !!lost && !pq && !plan);
  }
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
    // « J'ai pris mon fer » : la prise se coche aussi dans « Mes traitements ».
    for (const b of bs) if (b.f === 'meds' && b.v === 'iron') tickIron(s, b.date, q);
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

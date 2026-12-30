// « Pour toi aujourd'hui » (0.99) : quatre cartes courtes par jour, selon le moment du cycle ou la situation. Tout est sur l'appareil.
import { coversOf, tint, type Fam } from './covers.ts';
import { pearl, pearlBtn } from './glyphs.ts';
import { moodLabel } from './labels.ts';
import { moodList } from './entry.ts';
import { S, on, onRender, sheetView, closeSheet, openSheet, render } from './app.ts';
import { addDays, diff, esc, parse, today } from './core.ts';
import { visibleAlerts } from './alerts.ts';
import { icon } from './icons.ts';
import { t } from './i18n.ts';
import { content, mdLine, typo } from './content.ts';
import { articleTitle, famKey } from './library.ts';
import { getAge, isTeen, lastPositive, type Analysis } from './cycles.ts';
import type { State } from './model.ts';
import { phaseOf } from './more.ts';
import { phaseKnown } from './when.ts';

/** Le moment dont parlent les cartes. Sans certitude : « other », jamais une phase inventée. */
export function moment(s: State, a: Analysis): string {
  const m = s.profile.mode;
  // Rien de léger à ces moments-là : test positif récent, perte, idées noires notées cette semaine, alerte urgente à l'écran.
  if (a.ptest || lastPositive(s, a.today, 56) || (a.lossAt && diff(a.lossAt, a.today) <= 60)) return '';
  for (let i = 0; i < 7; i++) if (s.days[addDays(a.today, -i)]?.mood?.includes('dark')) return '';
  if (visibleAlerts(s, a).some((x) => x.urgent)) return '';
  if (m === 'pregnancy') return 'pregnancy';
  if (m === 'postpartum' || a.kind === 'postpartum') return s.profile.loss ? '' : 'postpartum';
  if (m === 'hormone') return s.profile.noWomb ? '' : 'hormone'; // plus d'utérus : ces cartes parlent de testostérone ou de règles
  if (a.kind === 'pack' || (a.kind === 'suppressed' && !a.dry)) return 'hormonal';
  if (a.inPeriod) return 'period';
  if (m === 'perimenopause') return 'perimenopause';
  if (a.lost || a.late > 0) return 'late';
  const p = phaseOf(a);
  return p && phaseKnown(s, a) ? p : 'other';
}
export interface Story { k: 'body' | 'tip' | 'fact' | 'ask'; t: string; b: string; art: string }
const kinds = () => ({ body: t('Ton corps'), tip: t('À essayer'), fact: t('Le savais-tu ?'), ask: t('Et toi ?') });
const FAMK: Record<Story['k'], Fam> = { body: 'pain', tip: 'daily', fact: 'cycle', ask: 'hard' };
const covs = (xs: Story[]) => coversOf(xs.map((x) => ({ f: x.art ? famKey(x.art) : FAMK[x.k], art: x.art })));
/** Les cartes du jour : les mêmes toute la journée, différentes le lendemain. */
export function stories(s: State, a: Analysis): Story[] {
  const c = content()?.daily, m = moment(s, a);
  if (!c || !m) return [];
  const n = Math.floor(parse(today()).getTime() / 864e5), age = isTeen(s, today()), y = getAge(s, today());
  // Après une naissance, chaque carte a son temps : le baby blues à 7 semaines ou « un ventre encore rond » à 5 mois inquiètent pour rien.
  const born = s.profile.birth ? diff(s.profile.birth, today()) : -1;
  const wk = m === 'pregnancy' ? a.pregnancyWeek : null;
  const inTime = (xs: any[], win: [number, number][], due: Record<number, [number, number]> = {}) => (wk !== null ? xs?.filter((_, i) => !due[i] || (wk >= due[i][0] && wk <= due[i][1])) : m === 'postpartum' && born >= 0 ? xs?.filter((_, i) => !win[i] || (born >= win[i][0] && born <= win[i][1])).filter((x) => x[2] !== 'breastfeeding' || s.profile.breastfeeding) : xs);
  // Avant 16 ans : seulement des sujets de cet âge, d'office. Le reste se trouve par la recherche. « Aucune » contraception : pas de « continue ta contraception » ni d'« après l'arrêt ».
  const young = y !== null && y < 16 && !['pregnancy', 'postpartum'].includes(s.profile.mode), noContra = s.profile.contra === 'none' && !(s.profile.contraStop && diff(s.profile.contraStop, today()) <= 180);
  const track = s.settings.show as any, trying = s.profile.mode === 'conception', has = (f: 'lh' | 'temp') => Object.values(s.days).some((d) => d[f] !== undefined);
  // Hors projet bébé : pas de conseils pour en avoir un, ni pour des mesures que la personne ne fait pas (0.118).
  const aside = (x: any) => (x[2] === 'smear' && y !== null && y < 25) || !trying && (x[2] === 'conceive' || (x[2] === 'ovtests' && !has('lh')) || (x[2] === 'bbt' && (!track.temp || !has('temp'))));
  // Un conseil sur les fils du stérilet ne dit rien à qui prend la pilule.
  const other = (x: any) => { const c = s.profile.contra; return (['strings', 'c_hiud'].includes(x[2]) && !['hiud', 'copper'].includes(c)) || (x[2] === 'c_implant' && c !== 'implant') || (x[2] === 'c_pill' && !['pill', 'implant', 'patch', 'ring'].includes(c)) || (['travel', 'missedpill'].includes(x[2]) && c !== 'pill'); };
  // « Ton corps » : ces deux cartes nomment leurs méthodes. « Le saignement de la pause » : une pause ; « Une ovulation en pause » : pas les stérilets ni l'injection.
  const wrong = (x: any) => (x[2] === 'contraception' && a.kind !== 'pack') || (x[2] === 'c_pill' && !['pill', 'implant', 'patch', 'ring'].includes(s.profile.contra));
  const fits = (x: any, tip = false) => !(tip && aside(x)) && !(m === 'hormonal' && (tip ? other(x) : wrong(x))) && (!young || YOUNG_OK.has(x[2] || '-')) && !(noContra && (x[2] === 'c_stop' || (tip && m === 'late' && x[2] === 'amenorrhea')));
  const no = s.profile.mode === 'conception' ? ['c_stop', 'postpill', 'contraception', 'ec', 'c_pill', 'missedpill', 'c_hiud', 'c_copper', 'c_implant', 'c_condoms', 'c_natural', 'pillmeds'] : [];
  const pick = (all: any[], shift = 0) => { const xs = no.length ? all?.filter((x) => !no.includes(x[2])) : all; return pick0(xs, shift); }, pick0 = (xs: any[], shift: number) => (xs?.length ? xs[(n + shift) % xs.length] : null);
  const out: Story[] = [], add = (k: Story['k'], x: any) => { if (x) out.push({ k, t: x[0], b: x[1], art: x[2] || '' }); };
  // Les premières années : pas de carte sur la fécondité, sauf si c'est demandé (mode conception).
  const f = age && m === 'fertile' ? 'follicular' : m;
  const some = (xs: any[], back: any[], tip = false) => { const v = (xs || []).filter((x) => fits(x, tip)); if (tip && m === 'hormonal' && v.length < 4) return [...v, ...(back || []).filter((x) => fits(x, tip))]; /* peu de conseils pour cette méthode : ceux de tous les jours en plus */ return v.length ? v : (back || []).filter((x) => fits(x, tip)); };
  // Après deux mois de bébé, ou avec un traitement hormonal, il ne restait que 3 ou 4 cartes, qui revenaient sans cesse : des cartes de tous les jours s'y ajoutent, choisies par sujet (0.184).
  const more = m === 'hormone' ? MORE_H : m === 'postpartum' && born > 56 ? MORE_P : null, bare = ['stress', 'nightwork', 'firstgyn'], // leurs articles parlent de règles qui manquent ou de premier rendez-vous gynéco : la carte, sans le lien
    wider = (xs: any[], back: any[]) => (more && xs?.some((x) => fits(x)) ? [...xs, ...(back || []).filter((x) => more.includes(x[2])).map((x) => (bare.includes(x[2]) ? [x[0], x[1], ''] : x))] : xs);
  add('body', pick(some(wider(inTime(c.body[f] || c.body.other, BODY_WIN, BODY_WEEK), (c.body.other || []).filter((x: any) => x[2] !== 'stress')), c.body.other)));
  add('tip', pick(some(wider(inTime(c.tips[f] || c.tips.other, TIP_WIN, TIP_WEEK), c.tips.other), c.tips.other, true), 1));
  if (!['pregnancy', 'postpartum'].includes(f)) add('fact', pick(young ? c.facts.filter((x: string[]) => YOUNG_OK.has(x[2]) && !SEXUAL.includes(x[2])) : c.facts, 5));
  const q = pick(c.ask[f] || c.ask.other);
  if (q) out.push({ k: 'ask', t: q, b: t('Une minute suffit, et tes prévisions y gagnent.'), art: '' });
  return out;
}
/** Jours depuis la naissance où chaque carte a un sens (même ordre que le contenu, `daily.body.postpartum` et `daily.tips.postpartum`). */
const BODY_WIN: [number, number][] = [[0, 56], [14, 365], [0, 30], [0, 14], [60, 270], [0, 60], [14, 365]], TIP_WIN: [number, number][] = [[0, 120], [0, 90], [0, 56], [0, 60], [0, 365], [0, 56], [14, 365]];
/** Enceinte : les semaines (SA) où une carte a un sens. « Ça tire sur les côtés » dès 14 (avant, une douleur d'un côté ne s'explique pas par les ligaments), « Un ventre qui durcit » de 20 à 36, « bouge moins que d'habitude » dès 20 (0.166). */
const BODY_WEEK: Record<number, [number, number]> = { 4: [14, 99], 5: [20, 36] }, TIP_WEEK: Record<number, [number, number]> = { 6: [20, 99] }; // jamais de fin : après le terme, c'est la plus utile
/** Sujets de tous les jours qui conviennent aussi après une naissance (à partir de deux mois) et avec un traitement hormonal. Rien qui parle de « tes règles ». */
const MORE_P = ['cystitis', 'firstgyn', 'stress', 'hygiene', 'discharge', 'nightwork', 'acne'], MORE_H = ['cystitis', 'firstgyn', 'stress', 'hpv', 'nightwork', 'acne'];
const YOUNG_OK = new Set(['painrelief', 'heavy', 'phases', 'pain', 'hygiene', 'pms', 'discharge', 'mood', 'sport', 'iron', 'breastpain', 'acne', 'sleep', 'migraine', 'stress', 'food', 'tampon', 'swim', 'protections', 'pantypads', 'cup', 'firstperiod', 'hairs', '-']);
/** Sujets gardés pour plus tard dans les cartes : les articles restent lisibles par qui les cherche. */
const SEXUAL = ['pleasure', 'periodsex', 'painsex', 'c_hiud', 'c_copper', 'malefertility', 'ec', 'postpartum', 'menopause', 'bones', 'heart'];
const seen = () => S.state.settings.storySeen === today();
export function storiesStrip(s: State, a: Analysis, home = false): string {
  const xs = stories(s, a);
  if (!xs.length || (home && seen())) return ''; // sur l'accueil jusqu'à la première lecture du jour ; ensuite, dans Explorer
  const lab = kinds(), cv = covs(xs);
  return `<section class="strs" aria-label="${t('Pour toi aujourd\'hui')}"><p class="section-title" role="heading" aria-level="2">${t('Pour toi aujourd\'hui')}</p><div class="strs-r${seen() ? ' seen' : ''}">${xs.map((x, i) =>
    `<button class="str glass s-${x.k}" data-a="open" data-sheet="story" data-i="${i}"><span class="cv str-c" style="${tint(FAMK[x.k])}">${x.k === 'ask' ? ['happy', 'calm', 'sad'].map((m) => pearl(m, 30)).join('') : cv[i]}</span><small>${lab[x.k]}</small><b>${typo(esc(x.t))}</b></button>`).join('')}</div></section>`;
}
sheetView('story', (sh) => {
  const xs = stories(S.state, S.a), i = Math.min(xs.length - 1, Math.max(0, Number(sh.i) || 0)), x = xs[i];
  if (!x) return `<h2>${t('Pour toi aujourd\'hui')}</h2><p class="muted">${t('Rien à lire pour l\'instant.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const title = x.art && articleTitle(x.art), last = i === xs.length - 1;
  return `<div class="stv s-${x.k}"><div class="stv-p" role="img" aria-label="${t('Carte {a} sur {b}', { a: i + 1, b: xs.length })}">${xs.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>
    ${x.k === 'ask' ? '' : `<div class="cv cv-a" style="${tint(FAMK[x.k])}">${covs(xs)[i]}</div>`}
    <p class="eyebrow">${kinds()[x.k]}</p><h2>${typo(esc(x.t))}</h2><p class="stv-b">${mdLine(x.b)}</p>
    ${title ? `<button class="chip" data-a="art-open" data-page="${x.art}">${icon('book', 18)} ${esc(title)}</button>` : ''}
    ${x.k === 'ask' ? `<div class="pgrid" style="margin:6px 0 14px">${moodList().slice(0, 8).map((k) => pearlBtn('q-toggle', k, esc(moodLabel(k)), !!S.state.days[today()]?.mood?.includes(k), 'data-f="mood"')).join('')}</div><button class="btn" data-a="str-log">${t('Noter ma journée')}</button>` : ''}</div>
    <div class="btns stv-n"><button class="btn soft" data-a="str-go" data-v="-1" ${i ? '' : 'disabled'}>${t('Précédent')}</button><button class="btn${x.k === 'ask' ? ' soft' : ''}" data-a="str-go" data-v="1">${last ? t('Terminé') : t('Suivant')}</button></div>`;
});
on('str-go', (el) => {
  const sh = S.sheets[S.sheets.length - 1], n = (Number(sh.i) || 0) + Number(el.dataset.v);
  if (n >= stories(S.state, S.a).length) { closeSheet(); return; }
  sh.i = Math.max(0, n); render(); const h = document.querySelector<HTMLElement>('.stv h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
});
on('str-log', () => { S.sheets.pop(); openSheet({ type: 'day', date: today() }); });
// Balayer la carte : suivante ou précédente.
let x0 = 0;
if (typeof document !== 'undefined') {
  document.addEventListener('touchstart', (e) => { x0 = (e.target as HTMLElement).closest?.('.stv') ? e.touches[0].clientX : 0; }, { passive: true });
  document.addEventListener('touchend', (e) => { if (!x0) return; const d = e.changedTouches[0].clientX - x0; x0 = 0; if (Math.abs(d) > 50) document.querySelector<HTMLElement>(`[data-a="str-go"][data-v="${d < 0 ? 1 : -1}"]:not([disabled])`)?.click(); }, { passive: true });
}
// Vue une fois dans la journée : la rangée se fait plus discrète (enregistré avec le reste, sans redessiner).
onRender(() => { const sh = S.sheets[S.sheets.length - 1]; if (S.state && sh?.type === 'story' && !seen()) S.state.settings.storySeen = today(); });

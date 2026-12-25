// Tout ce qu'on peut noter (0.99) : symptômes et humeurs rangés par famille, et la fiche « Tout voir » avec recherche.
// Les codes sont enregistrés tels quels : ne jamais en renommer un.
import { S, on, onInput, sheetView, commit, render, toast } from './app.ts';
import { esc, today } from './core.ts';
import { icon } from './icons.ts';
import { pearlBtn } from './glyphs.ts';
import { t, tn, fmtLong } from './i18n.ts';
import { tels } from './care.ts';
import { articleTitle } from './library.ts';
import { moodLabel, symLabel } from './labels.ts';
import { isEmptyDay, type Day } from './model.ts';

export const SYM_GROUPS = (): [string, string[]][] => [
  [t('Douleurs'), ['cramps', 'headache', 'migraine', 'backache', 'breasts', 'spotting_pain', 'pelvic', 'neck', 'joints', 'muscles', 'legs']],
  [t('Digestion'), ['bloating', 'digestive', 'nausea', 'vomit', 'gas', 'heartburn', 'constipation', 'diarrhea', 'cravings', 'appetite', 'noappetite']],
  [t('Énergie et tête'), ['fatigue', 'sleepy', 'insomnia', 'dreams', 'brainfog', 'dizziness', 'palpit', 'clumsy']],
  [t('Peau et cheveux'), ['acne', 'oilyskin', 'dryskin', 'itchskin', 'hairloss', 'hair']],
  [t('Vulve et vessie'), ['dryness', 'vitch', 'vburn', 'vodor', 'peeoften', 'peeburn', 'leaks']],
  [t('Température et corps'), ['hotflash', 'chills', 'fever', 'swelling', 'cold']],
];
export const MOOD_GROUPS = (): [string, string[]][] => [
  [t('Plutôt bien'), ['calm', 'happy', 'energetic', 'confident', 'motivated', 'loving', 'social']],
  [t('Plutôt difficile'), ['irritable', 'angry', 'anxious', 'sad', 'sensitive', 'low', 'swings', 'overwhelmed', 'restless', 'lonely', 'guilty', 'unmotivated', 'dark']],
];
const flat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** « Idées noires » notées : de l'aide tout de suite, là où on vient de toucher. */
export const darkCard = (d: Day | undefined) => (d?.mood?.includes('dark')
  ? `<section class="card glass alert say-care" data-say data-dark><h3>${t('Tu n\'as pas à affronter ça sans aide')}</h3><p class="muted" style="margin:0 0 10px">${t('Si tu penses à mourir ou à te faire du mal, parle à quelqu\'un maintenant : ces personnes sont là pour écouter, sans juger. En danger immédiat, appelle le 15 ou le 112.')}</p>${tels('d')}</section>` : '');

/** Ce qu'on vient de noter → l'article qui en parle (au plus deux, les moins banals d'abord). */
const READ: [string, string][] = [['peeburn', 'cystitis'], ['sexpain', 'painsex'], ['sexbleed', 'spotting'], ['vburn', 'vulva'], ['vitch', 'vulva'], ['vodor', 'infections'], ['leaks', 'leaks'], ['pelvic', 'prolapse'], ['migraine', 'migraine'], ['spotting_pain', 'cysts'], ['palpit', 'iron'], ['dizziness', 'iron'], ['hotflash', 'hotflashes'], ['dryness', 'lube'], ['hair', 'hairs'], ['acne', 'acne'], ['breasts', 'breastpain'], ['insomnia', 'sleep'], ['cramps', 'painrelief'], ['cravings', 'food'], ['overwhelmed', 'stress'], ['swings', 'pmdd']];
export function readMore(d: Day): string {
  const preg = S.state.profile.mode === 'pregnancy', on = [...(d.sym || []), ...(d.mood || []), ...(d.sexy || [])];
  const ks = [...new Set(READ.filter(([k]) => on.includes(k)).map(([, a]) => a))].filter((a) => !preg || ['cystitis', 'vulva', 'infections', 'stress'].includes(a)).filter((a) => articleTitle(a)).slice(0, 2);
  return ks.length ? `<div class="sug"><small>${t('À lire :')}</small>${ks.map((a) => `<button class="chip sm" data-a="art-open" data-page="${a}">${icon('book', 14)} ${esc(articleTitle(a))}</button>`).join('')}</div>` : '';
}
sheetView('pick', (sh) => {
  const kind = sh.kind as 'sym' | 'mood', date: string = sh.date || today(), d: Day = S.state.days[date] || {};
  const st = S.state.settings, lab = kind === 'sym' ? symLabel : moodLabel, groups = kind === 'sym' ? SYM_GROUPS() : MOOD_GROUPS();
  const known = new Set(groups.flatMap(([, xs]) => xs)), on = d[kind] || [];
  const mine = [...new Set([...(kind === 'sym' ? st.customSym : st.customMood), ...on])].filter((k) => !known.has(k));
  const q = String(sh.q || '').trim(), nq = flat(q);
  const chip = (k: string) => pearlBtn('pk', k, esc(lab(k)), on.includes(k));
  const all: [string, string[]][] = [...(mine.length ? [[t('Ajoutés par toi'), mine] as [string, string[]]] : []), ...groups];
  const hits = all.map(([g, xs]) => [g, nq ? xs.filter((k) => flat(lab(k)).includes(nq)) : xs] as [string, string[]]).filter(([, xs]) => xs.length);
  const exact = all.some(([, xs]) => xs.some((k) => flat(lab(k)) === nq));
  return `<h2>${kind === 'sym' ? t('Tous les symptômes') : t('Toutes les humeurs')}</h2>
    <p class="muted" style="margin-top:2px">${date === today() ? t('Aujourd\'hui') : fmtLong(date)}</p>
    <input class="field" type="search" id="pk-q" maxlength="30" autocomplete="off" aria-label="${t('Chercher')}" placeholder="${kind === 'sym' ? t('Chercher : ventre, peau, sommeil…') : t('Chercher une humeur')}" value="${esc(sh.q || '')}" data-in="pk-q">
    ${hits.some(([, xs]) => xs.includes('dark')) ? '' : darkCard(d)}${nq ? `<p class="sr" data-say>${tn(hits.reduce((n, [, xs]) => n + xs.length, 0), '{n} résultat', '{n} résultats')}</p>` : ''}
    ${hits.map(([g, xs]) => `<h3>${g}</h3><div class="pgrid">${xs.map(chip).join('')}</div>${xs.includes('dark') ? darkCard(d) : ''}`).join('')}
    ${nq && !exact ? `<button class="chip" style="margin-top:14px" data-a="pk-new">${icon('plus', 16)} ${t('Ajouter « {x} »', { x: esc(q) })}</button>` : ''}
    ${nq ? '' : readMore(d)}
    <div class="center" style="margin-top:16px"><button class="link" data-a="open" data-sheet="custom" data-kind="${kind}">${t('Choisir ce qui s\'affiche en premier')}</button></div>
    <div class="dfoot"><button class="btn" data-a="sheet-close">${t('Terminé')}${on.length ? ` <span class="dcount">${on.length}</span>` : ''}</button></div>`;
});
const top = () => S.sheets[S.sheets.length - 1];
function flip(v: string, force = false) {
  const sh = top(), date: string = sh.date || today(), f = sh.kind as 'sym' | 'mood';
  commit((s) => {
    const d: Day = { ...(s.days[date] || {}) }, set = new Set(d[f] || []);
    set.has(v) && !force ? set.delete(v) : set.add(v);
    if (set.size) d[f] = [...set]; else delete d[f];
    if (f === 'sym' && d.symHi) { d.symHi = d.symHi.filter((k) => set.has(k)); if (!d.symHi.length) delete d.symHi; }
    d.u = Date.now();
    if (isEmptyDay(d)) delete s.days[date]; else s.days[date] = d;
  });
}
on('pk', (el) => flip(el.dataset.v!));
on('pk-new', () => {
  const sh = top(), v = String(sh.q || '').trim().slice(0, 30);
  if (!v) return;
  const k = sh.kind === 'sym' ? 'customSym' : 'customMood';
  sh.q = '';
  if (!S.state.settings[k].includes(v)) S.state.settings[k].push(v);
  flip(v, true);
  toast(t('Ajouté à ta liste.'));
});
onInput('pk-q', (el) => { top().q = (el as HTMLInputElement).value; render(); });

// Saisie d'une journée (cahier des charges §4) : toutes les catégories, n'importe quel jour passé.
import { noWomb } from './womb.ts';
import { lostChip } from './heavyday.ts';
import { daysSaid, stepName } from './live.ts';
import { moodHitRow } from './moodcard.ts';
import { inLochia } from './cycles.ts';
import { justBleed } from './bleeds.ts';
import { pbacBlock, pbacTotal } from './flow.ts';
import { dropUndo, offerUndo, S, on, onInput, sheetView, commit, render, replaceSheet, closeSheet, toast, undoable } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, fmtLong, fmtNum, fmtShort } from './i18n.ts';
import { SEXY, sexyLabel, areaLabel, disLabel, flowLabel, medLabel, moodLabel, mucusLabel, painLabel, symLabel } from './labels.ts';
import { shownMood, DISCHARGE, FLOWS, MEDS, MOODS, MOODS_MORE, PAIN_AREAS, SYMPTOMS, SYMPTOMS_MORE, isEmptyDay, type State, type Day } from './model.ts';
import { darkCard, readMore } from './catalog.ts';
import { soft, levelBtn, pearl, pearlBtn, pearlMore } from './glyphs.ts';
import { content } from './content.ts';
import * as store from './store.ts';
import { byUsage, usage } from './extras.ts';
import { moreEntry } from './more.ts';
import { detailBtn, dropDetail } from './pain.ts';
import { NOAINS } from './library.ts';
import { usualKeys } from './ringtouch.ts';
import { flipTemp } from './tempera.ts';
import { tempNote } from './tempsay.ts';
import { obj, type Obj } from './obj.ts';
import { bleedChance } from './when.ts';

const chip = (act: string, val: string, label: string, on: boolean, extra = '', cls = '') =>
  `<button class="chip ${cls}" data-a="${act}" data-v="${esc(val)}" ${extra} aria-pressed="${on}">${label}</button>`;

/** Symptômes proposés, les plus notés d'abord (comme ça, ce que tu utilises est toujours en haut). */
/** Ce qu'on a noté au moins 2 fois en 60 jours dans « Tout voir » reste proposé, sans avoir à le régler. */
const often = (f: 'sym' | 'mood', date: string, known: string[], hidden: string[]) => { const u = usage(S.state, f, date, 60); return known.filter((k) => (u[k] || 0) >= 2 && !hidden.includes(k)); };
export function symList(date = today()) {
  const s = S.state.settings;
  let base = [...SYMPTOMS];
  // 0.70.23 : enceinte, les symptômes de grossesse d'abord (avant les crampes ou l'acné du cycle).
  if (S.state.profile.mode === 'pregnancy' || S.state.profile.mode === 'postpartum') { const first = S.state.profile.mode === 'pregnancy' ? ['nausea', 'fatigue', 'breasts', 'backache', 'digestive'] : ['fatigue', 'breasts', 'backache', 'digestive']; base = [...first, ...base.filter((k) => !first.includes(k))]; }
  if (S.state.profile.mode === 'perimenopause') base = ['hotflash', 'insomnia', 'fatigue', 'joints', 'headache', 'dryness', ...base.filter((k) => !['fatigue', 'headache'].includes(k))];
  if (S.state.profile.irregular || S.state.settings.health?.includes('pcos')) base.push('hair');
  const ps = S.state.profile.mode === 'pregnancy' ? S.state.profile.pregStart : S.state.profile.mode === 'postpartum' ? S.state.profile.birth : undefined; // enceinte : seul l'usage depuis le début de la grossesse compte
  return byUsage([...new Set([...base.filter((k) => !s.hiddenSym.includes(k)), ...s.customSym, ...often('sym', date, SYMPTOMS_MORE, s.hiddenSym)])], usage(S.state, 'sym', date, ps ? Math.max(1, diff(ps, today())) : 180));
}
export const moodList = (date = today()) => byUsage([...new Set([...MOODS.filter((k) => !S.state.settings.hiddenMood.includes(k)), ...S.state.settings.customMood, ...often('mood', date, MOODS_MORE.filter((k) => k !== 'dark'), S.state.settings.hiddenMood)])], usage(S.state, 'mood', date));
const tagList = (date = today()) => byUsage([...S.state.settings.tags], usage(S.state, 'tags', date));
/** Ce qu'on peut recopier de la veille (symptômes, humeur, douleur). */
export function likeYesterday(date: string): boolean {
  const y = S.state.days[addDays(date, -1)], d = S.state.days[date] || {};
  return !!y && !!(y.sym?.length || y.mood?.length || y.pain) && !d.sym?.length && !d.mood?.length && d.pain === undefined;
}
const count = (n: number) => (n ? ` <span class="count">${n}</span>` : '');

/** Une question pour écrire quelques lignes, si l'envie est là : seulement quand la note est vide. */
function idea(sh: any, d: Day): string {
  const xs: string[] = content()?.after?.write || [];
  if (d.note || !xs.length) return '';
  const n = Math.floor(Date.parse((sh.date || today()) + 'T12:00') / 864e5) + (Number(sh.idea) || 0);
  return `<div class="idea"><span>${esc(xs[((n % xs.length) + xs.length) % xs.length])}</span><button class="link" data-a="d-idea">${t('Une autre')}</button></div>`;
}
const CAT_OF: Record<string, string> = { flow: 'flow', lochia: 'flow', pain: 'pain', sym: 'sym', mood: 'mood', note: 'note', tags: 'note' };
/** Le flux d'abord quand des règles sont là, attendues ou en retard ; sinon les symptômes. */
const flowDay = (date: string, d: Day) => { const a = S.a, T = today(); return !!d.flow || inLochia(S.state, date) || (date === T && (a.inPeriod || a.late > 0)) || (date !== T && a.periods.some((x) => date >= addDays(x.start, -2) && date <= addDays(x.end, 2))) || (!noWomb(S.state.profile) && bleedChance(a, date) >= 0.08); };
on('d-cat', (el) => { Object.assign(S.sheets[S.sheets.length - 1], { cat: el.dataset.v!, picked: true }); render(); });
on('d-cats', () => { S.sheets[S.sheets.length - 1].cats = true; render(); });
on('d-idea', () => { const sh = S.sheets[S.sheets.length - 1]; sh.idea = (Number(sh.idea) || 0) + 1; render(); });
sheetView('day', (sh) => {
  const date: string = sh.date || today();
  const d: Day = S.state.days[date] || {};
  const st = S.state.settings;
  const p = S.state.profile;
  const T = today();
  const nextOk = date < T;

  const drops = (n: number) => (n ? Array.from({ length: n }, () => icon('drop', 13)).join('') : '<i class="sdot"></i>');
  const flows = FLOWS.map((f, i) => `<button class="flb" data-a="d-flow" data-v="${f}" aria-pressed="${d.flow === f}"><span class="drops">${drops(i)}</span><small>${soft(flowLabel(f), 9).replace(/ (?=[^ ]{8,}$)/, ' <br>')}</small></button>`).join('');
  // Suggestions : ce que tu notes souvent à ce moment du cycle, en un geste.
  const sug = usualKeys(S.state, S.a, date).filter((k) => !(k[0] === 's' ? d.sym : d.mood)?.includes(k.slice(2)));
  const sugHtml = sug.length ? `<div class="sug"><small>${t('Souvent à ce moment :')}</small>${sug.map((k) => `<button class="chip sm" data-a="d-toggle" data-f="${k[0] === 's' ? 'sym' : 'mood'}" data-v="${esc(k.slice(2))}">${pearl(k.slice(2), 22)} ${esc(k[0] === 's' ? symLabel(k.slice(2)) : moodLabel(k.slice(2)))}</button>`).join('')}</div>` : '';
  const nNoted = (d.flow ? 1 : 0) + (d.pain !== undefined ? 1 : 0) + (d.sym?.length || 0) + (d.mood?.length || 0) + (d.tags?.length || 0) + (d.note ? 1 : 0) + (['energy', 'sleep', 'sleepH', 'stress', 'libido', 'water', 'weight', 'temp', 'lh', 'mucus', 'ptest', 'sex', 'pill', 'dis', 'hot', 'night', 'lochia'] as (keyof Day)[]).filter((k) => d[k] !== undefined && d[k] !== false && d[k] !== 'none').length + (d.meds?.length || 0) + (d.act?.length || 0) + (d.sexy?.length || 0) + ((d as any).prod?.length || 0);
  const pains = [0, 1, 2, 3].map((n) => `<button data-a="d-pain" data-v="${n}" aria-pressed="${d.pain === n}">${painLabel(n)}</button>`).join('');
  const areas = (d.pain || 0) > 0 ? `<div data-reveal="areas"><p class="small" style="margin:12px 0 6px">${t('Où ?')}</p><div class="chips">${[...PAIN_AREAS, ...(d.painAreas || []).filter((k) => !PAIN_AREAS.includes(k))].map((k) => chip('d-toggle', k, esc(areaLabel(k)), !!d.painAreas?.includes(k), 'data-f="painAreas"')).join('')}</div>${detailBtn(date, d)}</div>` : '';
  const hi = (k: string) => !!d.symHi?.includes(k);
  // Un symptôme ou une étiquette retirés de la liste restent visibles sur les jours où ils sont notés.
  const own = (list: string[], mine: string[] = []) => [...new Set([...list, ...mine])];
  const syms = own(symList(date), d.sym).filter((k) => k !== 'hotflash' || p.mode !== 'perimenopause' || !!d.sym?.includes(k)).map((k) => pearlBtn('d-toggle', k, esc(symLabel(k)) + (hi(k) ? `<span class="sr">${t('(intensité forte)')}</span>` : ''), !!d.sym?.includes(k), 'data-f="sym" data-hold="sym"', hi(k))).join('');
  const moods = own(moodList(date), d.mood).map((k) => pearlBtn('d-toggle', k, esc(moodLabel(k)), !!d.mood?.includes(k), 'data-f="mood"')).join('');
  const tags = own(tagList(date), d.tags).map((k) => chip('d-toggle', k, esc(k), !!d.tags?.includes(k), 'data-f="tags"')).join('');
  let more = '', nap = '', hotRow = '', meds = '';
  if (st.show.sleepH && !st.show.energy) nap += `<h3>${icon('moon', 18)}${t('Heures de sommeil')}</h3><div class="chips">${[5, 6, 7, 8, 9].map((n) => chip('d-num', String(n), n === 5 ? t('5 h ou moins') : n === 9 ? t('9 h ou plus') : t('{n} h', { n }), d.sleepH === n, 'data-f="sleepH"')).join('')}</div>`;
  if (st.show.weight) more += `<h3>${icon('user', 18)}${t('Poids')}</h3><div class="row"><input class="field" id="w-${date}" aria-label="${t('Poids')} (kg)" type="number" inputmode="decimal" step="0.1" min="25" max="300" placeholder="60,0" value="${d.weight ?? ''}" data-in="d-weight" data-date="${date}" data-on="change" style="max-width:140px"><span class="muted">kg</span></div>`;
  if (st.show.energy) {
    nap += `<h3>${icon('sun', 18)}${t('Énergie')}</h3><div class="pgrid lv">${[1, 2, 3].map((n) => levelBtn('energy', n, 'lv-e' + n, [t('Basse'), t('Moyenne'), t('Haute')][n - 1], d.energy === n)).join('')}</div>`;
    nap += `<h3>${icon('moon', 18)}${t('Sommeil')}</h3><div class="pgrid lv">${[1, 2, 3].map((n) => levelBtn('sleep', n, 'lv-s' + n, [t('Mauvais'), t('Moyen|sommeil'), t('Bon|sommeil')][n - 1], d.sleep === n)).join('')}</div>${st.show.sleepH ? `<p class="small" style="margin:12px 0 6px">${t('Heures de sommeil')}</p><div class="chips">${[5, 6, 7, 8, 9].map((n) => chip('d-num', String(n), n === 5 ? t('5 h ou moins') : n === 9 ? t('9 h ou plus') : t('{n} h', { n }), d.sleepH === n, 'data-f="sleepH"')).join('')}</div>` : ''}`;
  }
  more += moreEntry(d);
  if (p.mode === 'perimenopause') {
    hotRow += `<h3>${icon('temp', 18)}${t('Bouffées de chaleur')}</h3><div class="chips">${[0, 1, 3, 5].map((n) => chip('d-num', String(n), n === 0 ? t('Aucune') : n === 5 ? t('5 ou plus') : n === 3 ? t('2 à 4') : t('1'), d.hot === n, 'data-f="hot"')).join('')}${chip('d-bool', 'night', t('Sueurs nocturnes'), !!d.night, 'data-f="night"')}</div>`;
  }
  if (st.show.dis) more += `<h3>${icon('drop', 18)}${t('Pertes')}</h3><div class="chips">${DISCHARGE.map((k) => chip('d-str', k, disLabel(k), d.dis === k, 'data-f="dis"')).join('')}</div>`;
  const early = p.mode === 'postpartum' && !!p.birth && diff(p.birth, date) < 42 && !d.temp && !d.lh && !d.mucus; // trop tôt : ces mesures n'ont pas encore de sens
  if (!early && (p.mode === 'conception' || p.mode === 'postpartum' || st.show.temp)) {
    more += `<h3>${icon('temp', 18)}${t('Température au réveil')}</h3><div class="row"><input class="field" id="temp-${date}" aria-label="${t('Température au réveil')}" type="number" inputmode="decimal" step="0.01" min="35" max="38.5" placeholder="36,50" value="${d.temp ?? ''}" data-in="d-temp" data-date="${date}" data-on="change" style="max-width:140px"><span class="muted">°C</span></div>${tempNote(S.state, date)}`;
    more += `<h3>${icon('spark', 18)}${t('Test d\'ovulation')}</h3><div class="chips">${chip('d-str', 'neg', t('Négatif'), d.lh === 'neg', 'data-f="lh"')}${chip('d-str', 'pos', t('Positif'), d.lh === 'pos', 'data-f="lh"')}</div>`;
    more += `<h3>${icon('drop', 18)}${t('Glaire cervicale')}</h3><div class="chips">${['dry', 'sticky', 'creamy', 'watery', 'eggwhite'].map((k) => chip('d-str', k, mucusLabel(k), d.mucus === k, 'data-f="mucus"')).join('')}</div>`;
  }
  if (p.mode === 'conception' || (p.mode === 'pregnancy' && (S.a.pregnancyWeek ?? 0) < 14) || (st.show.temp && p.mode !== 'pregnancy' && !noWomb(p)) || d.ptest || (date === T && S.a.late > 0)) {
    more += `<h3>${icon('info', 18)}${t('Test de grossesse')}</h3><div class="chips">${chip('d-str', 'neg', t('Négatif'), d.ptest === 'neg', 'data-f="ptest"')}${chip('d-str', 'pos', t('Positif'), d.ptest === 'pos', 'data-f="ptest"')}</div>`;
  }
  if (st.show.sex) more += `<h3>${icon('heart', 18)}${t('Rapports')}</h3><div class="chips">${chip('d-str', 'protected', t('Protégé'), d.sex === 'protected', 'data-f="sex"')}${chip('d-str', 'unprotected', t('Non protégé'), d.sex === 'unprotected', 'data-f="sex"')}</div><div class="chips" style="margin-top:8px">${SEXY.map((k) => chip('d-toggle', k, sexyLabel(k), !!d.sexy?.includes(k), 'data-f="sexy"')).join('')}</div>${d.sex === 'unprotected' && !['conception', 'pregnancy'].includes(p.mode) && diff(date, T) <= 21 ? `<button class="link" data-a="open" data-sheet="urgent" data-what="sex">${t('Risque de grossesse ? Voir quoi faire')}</button>` : ''}`;
  if (p.contra === 'pill') meds += `<h3>${icon('pill', 18)}${t('Pilule')}</h3><div class="chips">${chip('d-str', 'taken', t('Prise'), d.pill === 'taken', 'data-f="pill"')}${chip('d-str', 'missed', t('Oubliée'), d.pill === 'missed', 'data-f="pill"')}</div>`;
  if (st.show.meds) meds += `<h3>${icon('pill', 18)}${t('Médicaments')}</h3><div class="chips">${MEDS.map((k) => chip('d-toggle', k, medLabel(k), !!d.meds?.includes(k), 'data-f="meds"')).join('')}</div>${p.mode === 'pregnancy' && d.meds?.includes('antiinflam') ? `<p class="small" style="color:var(--danger)" role="status">${NOAINS()}</p>` : ''}`;

  // Rubriques coupées au départ : on les ajoute d'ici, sans chercher le réglage.
  const cats: [keyof typeof st.show, string][] = ([['sex', t('Rapports')], ['dis', t('Pertes')], ['libido', t('Libido')], ['stress', t('Stress')], ['act', t('Activité physique')], ['sleepH', t('Heures de sommeil')], ['water', t('Eau')], ['weight', t('Poids')], ['temp', t('Température, tests, glaire')]] as [keyof typeof st.show, string][]).filter(([k]) => !st.show[k] && !(k === 'temp' && ['conception', 'pregnancy', 'postpartum'].includes(p.mode)));
  if (cats.length) more += sh.cats ? `<h3>${icon('plus', 18)}${t('Noter aussi')}</h3><div class="chips" data-reveal="cats">${cats.map(([k, l]) => `<button class="chip" data-a="cat" data-k="${k}">${icon('plus', 14)} ${l}</button>`).join('')}</div>` : `<div style="margin-top:14px"><button class="link" data-a="d-cats">${icon('plus', 16)} ${t('Noter autre chose : rapports, pertes, libido…')}</button></div>`;

  // Une rubrique à la fois (0.157). Toutes sont dans la page ; celles qu'on ne regarde pas sont cachées.
  let ns = 0;
  const named = (html: string) => html.replace(/<h3>/g, () => `<h3 id="sec-m${ns++}">`);
  nap = named(nap); hotRow = named(hotRow); meds = named(meds); more = named(more);
  const cat: string = (sh.cat ||= CAT_OF[sh.sec] || (flowDay(date, d) ? 'flow' : 'sym')); // fixée à l'ouverture : elle ne change pas sous le doigt
  const nOf = (ks: (keyof Day)[]) => ks.filter((k) => { const v = d[k] as any; return Array.isArray(v) ? v.length : v !== undefined && v !== false && v !== 'none' && v !== ''; }).length;
  const CATS: [string, Obj, string, number][] = [['flow', 'goutte', t('Flux'), nOf(['flow', 'lochia'])], ['pain', 'bouillotte', t('Douleur'), nOf(['pain'])], ['sym', 'nuage', t('Symptômes'), (d.sym?.length || 0) + nOf(['hot', 'night'])], ['mood', 'coeur', t('Humeur'), d.mood?.length || 0],
    ...(nap ? [['nap', 'oreiller', t('Sommeil'), nOf(['energy', 'sleep', 'sleepH'])] as [string, Obj, string, number]] : []), ...(meds ? [['meds', 'pilules', t('Traitement'), nOf(['pill']) + (d.meds?.length || 0)] as [string, Obj, string, number]] : []), ['note', 'livre', t('Note'), nOf(['note']) + (d.tags?.length || 0)], ['more', 'nuancier', t('Plus'), nOf(['weight', 'temp', 'lh', 'mucus', 'ptest', 'sex', 'dis', 'libido', 'stress', 'water']) + (d.act?.length || 0) + (d.sexy?.length || 0) + ((d as any).prod?.length || 0)]];
  const tabs = CATS.map(([k, o, l, n]) => `<button data-a="d-cat" data-v="${k}" aria-pressed="${cat === k}">${obj(o)}<span>${soft(l)}</span>${n ? `<i class="cn">${n}<span class="sr"> ${t('noté')}</span></i>` : ''}</button>`).join('');
  const pan = (k: string, html: string) => `<div class="pan" data-cat="${k}"${k === cat ? ` data-reveal="pan-${k}"` : ' hidden'}>${html}</div>`;
  const lochia = p.mode === 'postpartum' && inLochia(S.state, date) ? `<h3 id="sec-lochia">${icon('baby', 18)}${t('Saignements après l\'accouchement')}</h3><div class="chips">${['red', 'pink', 'brown', 'white'].map((k) => chip('d-str', k, ({ red: t('Rouges'), pink: t('Rosés'), brown: t('Brunâtres'), white: t('Blanc-jaune') } as any)[k], d.lochia === k, 'data-f="lochia"')).join('')}</div><p class="small">${t('Pendant les 6 premières semaines, Nacre ne compte pas ces saignements comme des règles.')} <button class="link" data-a="open" data-sheet="info" data-page="afterbirth">${t('Quand appeler ?')}</button></p>` : '';
  return `<div class="shead">
      <button class="iconbtn" data-a="d-go" data-to="${addDays(date, -1)}" aria-label="${t('Jour précédent')}">${icon('left')}</button>
      <h2 class="center" style="font-size:18px">${date === T ? t('Aujourd\'hui') : fmtLong(date)}</h2>
      <button class="iconbtn" data-a="d-go" data-to="${addDays(date, 1)}" ${nextOk ? '' : 'disabled style="opacity:.3"'} aria-label="${t('Jour suivant')}">${icon('right')}</button>
    </div>
    ${likeYesterday(date) ? `<button class="likey" data-a="d-copy">${icon('check', 18)}<span><b>${t('Comme hier')}</b><small>${t('Recopie les symptômes, l\'humeur et la douleur de la veille')}</small></span></button>` : ''}
    ${sugHtml}
    <div class="cat" role="group" aria-label="${t('Rubriques')}">${tabs}</div>
    ${pan('flow', `<h3 id="sec-flow">${icon('drop', 18)}${t('Flux')}</h3><div class="flows">${flows}</div>
    ${(d.flow && d.flow !== 'spotting' && !inLochia(S.state, date)) || d.pbac || sh.pads === date ? pbacBlock(d, !!sh.pbOpen || sh.pads === date, pbacTotal(date)) : ''}${lostChip(d)}
    ${lochia}`)}
    ${pan('pain', `<h3 id="sec-pain">${icon('pulse', 18)}${t('Douleur')}</h3><div class="seg pain" role="group" aria-label="${t('Douleur')}">${pains}</div>${areas}`)}
    ${pan('sym', `<h3 id="sec-sym">${icon('spark', 18)}${t('Symptômes')}${count(d.sym?.length || 0)}</h3><div class="pgrid">${syms}${pearlMore(icon('search', 20), t('Tout voir'), `data-sheet="pick" data-kind="sym" data-date="${date}"`)}</div><p class="small hold-hint">${t('Appui long sur un symptôme : intensité forte (++).')}</p>${hotRow}`)}
    ${pan('mood', `<h3 id="sec-mood">${icon('smile', 18)}${t('Humeur')}${count(d.mood?.length || 0)}</h3><div class="pgrid">${moods}${pearlMore(icon('search', 20), t('Tout voir'), `data-sheet="pick" data-kind="mood" data-date="${date}"`)}</div>`)}
    ${nap ? pan('nap', nap) : ''}${meds ? pan('meds', meds) : ''}${pan('more', more)}
    ${pan('note', `<h3 id="sec-tags">${icon('spark', 18)}${t('Mes étiquettes')}${count(d.tags?.length || 0)}</h3><div class="chips">${tags}<button class="chip" data-a="open" data-sheet="custom" data-kind="tags" aria-label="${t('Ajouter une étiquette')}">${icon('plus', 16)}${tags ? '' : ' ' + t('Ajouter')}</button></div>
    ${tags ? '' : `<p class="small" style="margin-top:4px">${t('Ce que tu veux suivre en plus : sport, alcool, stress, voyage…')}</p>`}
    <h3 id="sec-note">${icon('note', 18)}${t('Note')}</h3>
    ${idea(sh, d)}<textarea class="field" id="note-${date}" data-in="d-note" data-date="${date}" aria-labelledby="sec-note" placeholder="${t('Ce que tu veux retenir de ta journée…')}" maxlength="2000">${esc(d.note || '')}</textarea>
    <p class="small" style="margin-top:6px">${t('Chiffré sur ton téléphone, comme tout le reste.')}</p>`)}
    ${darkCard(d)}${moodHitRow(d)}${readMore(d)}
    ${isEmptyDay(d) ? '' : `<div class="center" style="margin-top:12px"><button class="link" style="color:var(--danger)" data-a="d-clear" data-date="${date}">${t('Effacer ce jour')}</button>${d.flow && d.flow !== 'spotting' ? `<br><button class="link" data-a="cal-fix">${noWomb(S.state.profile) ? t('Modifier mes saignements') : t('Modifier mes règles')}</button>` : ''}</div>`}
    <div class="dfoot"><button class="btn" data-a="sheet-close">${t('Terminé')}${nNoted ? ` <span class="dcount">${nNoted}</span>` : ''}</button></div>`;
});

const cur = () => (S.sheets[S.sheets.length - 1]?.date as string) || today();
const edit = (fn: (d: Day) => void, date = cur()) => {
  commit((s) => {
    const d: Day = { ...(s.days[date] || {}) };
    fn(d);
    d.u = Date.now();
    if (isEmptyDay(d)) delete s.days[date];
    else s.days[date] = d;
  });
};

on('d-go', (el) => {
  const to = el.dataset.to!;
  if (to > today()) return;
  const cur = S.sheets[S.sheets.length - 1]; // la rubrique suit d'un jour à l'autre seulement si on l'a choisie
  replaceSheet({ type: 'day', date: to, key: to, ...(cur?.picked ? { cat: cur.cat, picked: true } : {}) });
});
on('d-flow', (el) => edit((d) => {
  const v = el.dataset.v as any;
  d.flow = d.flow === v ? undefined : v;
  delete d.auto;
  if (!d.flow) delete d.flow;
}));
on('d-pain', (el) => edit((d) => {
  const v = Number(el.dataset.v);
  if (d.pain === v) delete d.pain; else d.pain = v;
  if (!d.pain) dropDetail(d);
}));
on('d-toggle', (el) => edit((d) => {
  const f = el.dataset.f as 'sexy' | 'sym' | 'mood' | 'painAreas' | 'meds' | 'tags' | 'act' | 'prod';
  const v = el.dataset.v!;
  const list = new Set(d[f] || []);
  list.has(v) ? list.delete(v) : list.add(v);
  d[f] = [...list];
  if (!d[f]!.length) delete d[f];
  if (v === 'iron') delete d.feAuto; // noté à la main : « Mes traitements » n'y touche plus
  if (f === 'sym' && d.symHi) { d.symHi = d.symHi.filter((k) => list.has(k)); if (!d.symHi.length) delete d.symHi; }
}));
/** Appui long sur un symptôme (0.67) : intensité forte, ou retour à normale. */
export function holdSym(v: string) {
  edit((d) => {
    const sym = new Set(d.sym || []); sym.add(v); d.sym = [...sym];
    const hi = new Set(d.symHi || []);
    hi.has(v) ? hi.delete(v) : hi.add(v);
    if (hi.size) d.symHi = [...hi]; else delete d.symHi;
  });
  try { navigator.vibrate?.(15); } catch {}
}
on('d-num', (el) => edit((d) => {
  const f = el.dataset.f as 'energy' | 'sleep' | 'hot' | 'sleepH' | 'libido' | 'stress';
  const v = Number(el.dataset.v);
  if (d[f] === v) delete d[f]; else d[f] = v;
}));
on('d-str', (el) => edit((d) => {
  const f = el.dataset.f as keyof Day;
  const v = el.dataset.v;
  if ((d as any)[f] === v) delete (d as any)[f]; else (d as any)[f] = v;
}));
on('d-bool', (el) => edit((d) => {
  const f = el.dataset.f as 'night';
  if (d[f]) delete d[f]; else d[f] = true;
}));
on('d-clear', (el) => {
  closeSheet();
  undoable(t('Jour effacé.'), (s) => { delete s.days[el.dataset.date!]; });
});
// La note s'enregistre sans réafficher l'écran (pour ne pas gêner la frappe).
onInput('d-note', (el) => {
  dropUndo();
  const date = el.dataset.date!;
  const v = (el as HTMLTextAreaElement).value;
  const d: Day = { ...(S.state.days[date] || {}) };
  if (v.trim()) d.note = v; else delete d.note;
  d.u = Date.now();
  if (isEmptyDay(d)) delete S.state.days[date]; else S.state.days[date] = d;
  store.save(S.state);
});
on('d-water', (el) => edit((d) => { const n = Math.max(0, Math.min(30, (d.water || 0) + Number(el.dataset.v))); if (n) d.water = n; else delete d.water; }));
on('d-copy', () => {
  const date = cur();
  const y = S.state.days[addDays(date, -1)] || {};
  edit((d) => {
    if (y.sym?.length) { d.sym = [...y.sym]; if (y.symHi?.length) d.symHi = [...y.symHi]; }
    if (shownMood(y.mood).length) d.mood = shownMood(y.mood);
    if (y.pain !== undefined) { d.pain = y.pain; if (y.painAreas?.length) d.painAreas = [...y.painAreas]; }
  });
  toast(t('Recopié depuis hier. Touche pour ajuster.'));
});
/** Valeur impossible (faute de frappe) : on garde l'ancienne et on le dit. Seul un champ vidé efface. */
const typo = (el: HTMLElement, ok: boolean) => { const i = el as HTMLInputElement; if (ok || (!i.value.trim() && !i.validity?.badInput)) return false; render(); return true; };
onInput('d-weight', (el) => {
  const v = parseFloat((el as HTMLInputElement).value.replace(',', '.'));
  if (typo(el, v >= 25 && v <= 300)) return toast(t('Poids non enregistré : il doit être entre 25 et 300 kg.'));
  edit((d) => { if (v >= 25 && v <= 300) d.weight = Math.round(v * 10) / 10; else delete d.weight; }, el.dataset.date);
});
onInput('d-temp', (el) => {
  const raw = (el as HTMLInputElement).value.replace(',', '.');
  let v = parseFloat(raw);
  // 0.70.50 : une mesure en °F (93 à 103, ex. 97,7) était effacée sans rien dire ; convertie en °C, comme à l'import.
  const fahrenheit = v >= 93 && v <= 103 && /^\d{2,3}([.]\d{1,2})?$/.test(raw.trim());
  if (fahrenheit) v = Math.round(((v - 32) * 5 / 9) * 100) / 100;
  if (typo(el, v >= 34 && v <= 39.5)) return toast(t('Température non enregistrée : elle doit être entre 34 et 39,5 °C.'));
  edit((d) => { if (v >= 34 && v <= 39.5) d.temp = Math.round(v * 100) / 100; else { delete d.temp; delete d.tempOut; } }, el.dataset.date);
  if (fahrenheit && v >= 34 && v <= 39.5) toast(t('Converti en °C : {v}', { v: fmtNum(v) }));
});

/* ---------- Personnaliser symptômes et humeurs ---------- */
sheetView('custom', (sh) => {
  const kind = sh.kind as 'sym' | 'mood' | 'tags';
  const st = S.state.settings;
  if (kind === 'tags') {
    return `<h2>${t('Mes étiquettes')}</h2>
    <p class="muted">${t('Ce que tu veux suivre en plus : sport, alcool, stress, voyage, travail de nuit… Elles apparaissent dans la saisie du jour.')}</p>
    ${st.tags.length ? `<div class="chips" style="margin-top:12px">${st.tags.map((k) => `<button class="chip" data-a="c-del" data-kind="tags" data-v="${esc(k)}" aria-label="${t('Retirer')} ${esc(k)}">${esc(k)} ${icon('close', 14)}</button>`).join('')}</div>` : ''}
    <label class="lab" for="c-new">${t('Ajouter')}</label>
    <div class="row"><input class="field" id="c-new" maxlength="30" data-enter="c-add" placeholder="${t('Ex. : sport')}"><button class="btn small-btn" data-a="c-add" data-kind="tags">${t('Ajouter')}</button></div>
    <div class="chips" style="margin-top:10px">${[t('Sport'), t('Alcool'), t('Stress'), t('Voyage'), t('Caféine')].filter((x) => !st.tags.includes(x)).map((x) => `<button class="chip" data-a="c-quick" data-v="${esc(x)}">${icon('plus', 14)} ${esc(x)}</button>`).join('')}</div>
    <button class="btn soft" data-a="sheet-close">${t('Terminé')}</button>`;
  }
  const base = kind === 'sym' ? SYMPTOMS : MOODS;
  const hidden = kind === 'sym' ? st.hiddenSym : st.hiddenMood;
  const custom = kind === 'sym' ? st.customSym : st.customMood;
  const lab = kind === 'sym' ? symLabel : moodLabel, extra = kind === 'sym' ? SYMPTOMS_MORE : MOODS_MORE;
  return `<h2>${kind === 'sym' ? t('Mes symptômes') : t('Mes humeurs')}</h2>
  <p class="muted">${t('Touche pour afficher ou masquer. Ajoute les tiens en bas.')}</p>
  <div class="pgrid" style="margin-top:14px">${base.map((k) => pearlBtn('c-hide', k, lab(k), !hidden.includes(k), `data-kind="${kind}"`)).join('')}</div>
  <h3>${kind === 'sym' ? t('Autres symptômes à suivre') : t('Autres humeurs à suivre')}</h3><div class="pgrid">${extra.map((k) => pearlBtn('c-extra', k, lab(k), custom.includes(k), `data-kind="${kind}"`)).join('')}</div>
  ${custom.filter((k) => !extra.includes(k)).length ? `<h3>${t('Ajoutés par toi')}</h3><div class="chips">${custom.filter((k) => !extra.includes(k)).map((k) => `<button class="chip" data-a="c-del" data-kind="${kind}" data-v="${esc(k)}" aria-label="${t('Retirer')} ${esc(lab(k))}">${esc(lab(k))} ${icon('close', 14)}</button>`).join('')}</div>` : ''}
  <label class="lab" for="c-new">${t('Ajouter')}</label>
  <div class="row"><input class="field" id="c-new" maxlength="30" data-enter="c-add" placeholder="${kind === 'sym' ? t('Ex. : vertiges') : t('Ex. : voyage')}"><button class="btn small-btn" data-a="c-add" data-kind="${kind}">${t('Ajouter')}</button></div>
  <button class="btn soft" data-a="sheet-close">${t('Terminé')}</button>`;
});
on('c-hide', (el) => commit((s) => {
  const arr = el.dataset.kind === 'sym' ? s.settings.hiddenSym : s.settings.hiddenMood;
  const v = el.dataset.v!;
  const i = arr.indexOf(v);
  i >= 0 ? arr.splice(i, 1) : arr.push(v);
}));
on('c-extra', (el) => commit((s) => { const v = el.dataset.v!; const a = el.dataset.kind === 'mood' ? s.settings.customMood : s.settings.customSym; const i = a.indexOf(v); i >= 0 ? a.splice(i, 1) : a.push(v); }));
/** Ajoutée depuis la fiche d'un jour, l'étiquette (ou le symptôme) se coche aussi sur ce jour-là. */
const tickOpen = (s: State, f: 'tags' | 'sym' | 'mood', v: string) => { const d = [...S.sheets].reverse().find((x) => x.type === 'day')?.date; if (!d) return; const x: Day = { ...(s.days[d] || {}), u: Date.now() }; if (!x[f]?.includes(v)) { x[f] = [...(x[f] || []), v]; s.days[d] = x; } };
on('c-quick', (el) => commit((s) => { if (!s.settings.tags.includes(el.dataset.v!)) s.settings.tags.push(el.dataset.v!); tickOpen(s, 'tags', el.dataset.v!); }));
on('c-del', (el) => undoable(t('Retiré de la liste.'), (s) => {
  const k = el.dataset.kind === 'tags' ? 'tags' : el.dataset.kind === 'sym' ? 'customSym' : 'customMood';
  s.settings[k] = s.settings[k].filter((x) => x !== el.dataset.v);
}));
const plain = (x: string) => x.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
on('c-add', () => {
  const inp = document.getElementById('c-new') as HTMLInputElement;
  const v = inp?.value.trim();
  const kind = S.sheets[S.sheets.length - 1]?.kind;
  if (!v) return;
  const k = kind === 'tags' ? 'tags' : kind === 'sym' ? 'customSym' : 'customMood';
  // « Crampes » ou « vertiges » écrits à la main : c'est celui qui existe déjà, sinon les jours seraient comptés à part.
  const same = (x: string) => plain(x) === plain(v), st = S.state.settings;
  const base = kind === 'sym' ? SYMPTOMS.find((x) => same(symLabel(x))) : kind === 'tags' ? undefined : MOODS.find((x) => same(moodLabel(x)));
  const more = kind === 'sym' ? SYMPTOMS_MORE.find((x) => same(symLabel(x))) : kind === 'mood' ? MOODS_MORE.find((x) => same(moodLabel(x))) : undefined, had = base || st[k].find((x) => same(x) || x === more);
  commit((s) => {
    if (base) { const h = kind === 'sym' ? 'hiddenSym' : 'hiddenMood'; s.settings[h] = s.settings[h].filter((x) => x !== base); }
    else if (!had) s.settings[k].push(more || v);
    tickOpen(s, kind === 'tags' ? 'tags' : kind === 'sym' ? 'sym' : 'mood', String(had || more || v));
  });
  if (had) toast(t('Déjà dans la liste.'));
  const n = document.getElementById('c-new') as HTMLInputElement;
  if (n) n.value = '';
});

/* ---------- Début un autre jour, fin des règles ---------- */
sheetView('startday', () => {
  const T = today();
  return `<h2>${justBleed(S.state, S.a) || S.state.profile.mode === 'hormone' ? t('Le premier jour de ce saignement') : t('Le premier jour de tes règles')}</h2>
  <p class="muted">${justBleed(S.state, S.a) ? t('Les jours jusqu\'à aujourd\'hui seront remplis en flux léger, modifiable ensuite.') : S.state.profile.mode === 'hormone' ? t('Choisis le jour où il a commencé.') : t('Choisis le jour où elles ont commencé.')}</p>
  <div class="chips" style="margin:14px 0">${chip('start-at', addDays(T, -1), t('Hier'), false)}${chip('start-at', addDays(T, -2), t('Avant-hier'), false)}</div>
  <label class="lab" for="start-date">${t('Autre date')}</label>
  <input class="field" type="date" id="start-date" max="${T}" value="${addDays(T, -3)}">
  <button class="btn" data-a="start-pick">${t('Valider')}</button>`;
});
/** « 0026 » tapé au clavier : une année impossible est refusée, avec le mot pour le dire. */
const badYear = (d: string) => { const by = S.state.profile.birthYear, y = Number(d.slice(0, 4)); return y < (by ? by + 7 : Number(today().slice(0, 4)) - 50) ? t('Vérifie l\'année : {y}.', { y }) : ''; };
/** De nouvelles règles commencent alors que les précédentes sont finies depuis plus de 2 jours : on le retient, sinon un faux départ d'il y a 5 jours les avalerait. */
export function closeOld(s: typeof S.state, date: string) {
  const lp = S.a?.periods.filter((p) => p.start < date).pop();
  if (lp && !S.a.inPeriod && diff(lp.end, date) > 2 && s.days[lp.end]) s.days[lp.end] = { ...s.days[lp.end], end: true, u: Date.now() };
}
function markStart(date: string) {
  const bad = badYear(date);
  if (bad) return toast(bad);
  const T = today(), snap = JSON.stringify(S.state), usual = justBleed(S.state, S.a) ? 'light' as const : 'medium' as const;
  commit((s) => {
    const d = { ...(s.days[date] || {}) };
    if (!d.flow || d.flow === 'spotting') d.flow = usual;
    d.u = Date.now();
    delete d.end;
    s.days[date] = d;
    delete s.periodDone;
    closeOld(s, date);
    // Si les règles sont sans doute encore en cours, on remplit jusqu'à aujourd'hui (moyen, modifiable).
    const len = S.a?.periodLen || 5;
    if (diff(date, T) < len) for (let x = addDays(date, 1); x <= T; x = addDays(x, 1)) if (!s.days[x]?.flow) s.days[x] = { ...(s.days[x] || {}), flow: usual, auto: true, u: Date.now() };
  });
  S.sheets = S.sheets.filter((x) => x.type !== 'gostart'); // « Aujourd'hui ? » n'a plus lieu d'être
  closeSheet();
  offerUndo(snap, t('C\'est noté.'));
}
on('start-at', (el) => markStart(el.dataset.v!));
on('start-pick', () => {
  const v = (document.getElementById('start-date') as HTMLInputElement)?.value;
  if (v && v <= today()) markStart(v);
  else if (v) toast(t('Choisis une date passée.')); // 0.70.51 : ignorée sans rien dire
});

sheetView('endday', () => {
  const T = today();
  const a = S.a;
  const lp = a.periods[a.periods.length - 1]; // 0.70.18 : si un saignement est déjà noté aujourd'hui, la date proposée est aujourd'hui (pas hier)
  return `<h2>${justBleed(S.state, a) ? t('Fin de ce saignement') : t('Fin de tes règles')}</h2>
  <p class="muted">${justBleed(S.state, a) ? t('Quel a été le dernier jour ? Les jours entre le début et la fin seront remplis en flux léger, modifiable ensuite.') : t('Quel a été le dernier jour de saignement ? Les jours entre le début et la fin seront remplis (flux moyen, modifiable ensuite).')}</p>
  <div class="chips" style="margin:14px 0">${chip('end-at', T, t('Aujourd\'hui'), false)}${lp && lp.start > addDays(T, -1) ? '' : chip('end-at', addDays(T, -1), t('Hier'), false)}</div>
  <label class="lab" for="end-date">${t('Autre date')}</label>
  <input class="field" type="date" id="end-date" min="${lp?.start || ''}" max="${T}" value="${lp && (lp.end > addDays(T, -1) || lp.start > addDays(T, -1)) ? lp.end : addDays(T, -1)}">
  <button class="btn" data-a="end-pick">${t('Valider')}</button>`;
});
function markEnd(end: string) {
  const a = S.a;
  const lp = a.periods[a.periods.length - 1];
  if (!lp) return closeSheet();
  if (end < lp.start) return toast(t('La fin ne peut pas être avant le début, le {d}.', { d: fmtLong(lp.start) }));
  const snap = JSON.stringify(S.state);
  commit((s) => {
    for (let x = lp.start; x <= end; x = addDays(x, 1)) if (!s.days[x]?.flow) s.days[x] = { ...(s.days[x] || {}), flow: justBleed(s, a) ? 'light' : 'medium', auto: true, u: Date.now() };
    for (let x = addDays(end, 1); x <= today(); x = addDays(x, 1)) {
      const d = s.days[x];
      // Remplis d'office, ou notés à la main dans ces mêmes règles : la fin choisie l'emporte (annulable). Des traces de sang restent.
      if (d?.auto || (x <= lp.end && d?.flow && d.flow !== 'spotting')) { delete d.flow; delete d.auto; delete d.pbac; delete d.end; d.u = Date.now(); if (isEmptyDay(d)) delete s.days[x]; }
    }
    s.periodDone = lp.start;
    if (s.days[end]) s.days[end].end = true; // fin confirmée : même un seul jour compte alors comme une vraie durée
  });
  closeSheet();
  offerUndo(snap, t('C\'est noté.'));
}
on('end-at', (el) => markEnd(el.dataset.v!));
on('end-pick', () => {
  const v = (document.getElementById('end-date') as HTMLInputElement)?.value;
  if (v && v <= today()) markEnd(v);
  else if (v) toast(t('Choisis une date passée.')); // 0.70.52
});

/* ---------- Ajouter des règles passées (0.56) : début + durée, autant de fois que besoin ---------- */
sheetView('pastp', (sh) => {
  const T = today();
  const len = Number(sh.len || Math.round(S.a?.periodLen || 5));
  const start = sh.start || ppDefault();
  const added: string[] = sh.added ? String(sh.added).split(',').filter(Boolean) : [];
  const ps = S.a.periods.slice(-6).reverse();
  return `<h2>${t('Ajouter des règles passées')}</h2>
  <p class="muted">${t('Pour retrouver ton historique : indique le premier jour et la durée, puis recommence pour chaque mois dont tu te souviens. Plus Nacre a de cycles, plus ses prévisions sont précises.')}</p>
  <section class="card glass mrform" style="margin-top:12px">
    <label class="lab" for="pp-start">${t('Premier jour')}</label>
    <input class="field" type="date" id="pp-start" max="${T}" value="${start}" data-in="pp-start" data-on="change">
    <label class="lab">${t('Durée des règles')}</label>
    <div class="stepper"><button class="glass" data-a="pp-len" data-d="-1" aria-label="${stepName(t('Durée des règles'), t('Moins'))}">−</button><output aria-live="off" aria-label="${daysSaid(len)}">${t('{n} j', { n: len })}</output><button class="glass" data-a="pp-len" data-d="1" aria-label="${stepName(t('Durée des règles'), t('Plus'))}">+</button></div>
    ${sh.err ? `<p class="small" data-err style="color:var(--danger);margin:8px 0 0">${sh.err}</p>` : ''}
    <button class="btn" data-a="pp-add" style="margin-top:14px">${t('Ajouter')}</button>
  </section>
  ${added.some((d) => S.state.days[d]?.flow) ? `<p class="small ppok">${icon('check', 16)}<span>${t('Ajoutées : {l}', { l: added.filter((d) => S.state.days[d]?.flow).map((d) => fmtShort(d)).join(', ') })}</span></p>` : ''}
  ${ps.length ? `<p class="section-title" role="heading" aria-level="3">${t('Règles déjà notées')}</p><div class="chips">${ps.map((p) => `<span class="chip sm" style="pointer-events:none">${fmtShortNoY(p.start)} · ${t('{n} j', { n: p.len })}</span>`).join('')}</div>` : ''}
  <button class="btn soft" data-a="sheet-close" style="margin-top:14px">${t('Terminé')}</button>`;
});
/** Date proposée : un cycle avant les plus anciennes règles connues (sinon il y a un mois). */
const ppDefault = () => { const p = S.a.periods[0]; const T = today(); return p ? addDays(p.start, -Math.round(S.a.len || 28)) : addDays(T, -28); };
const fmtShortNoY = (d: string) => fmtLong(d).replace(/^\S+\s/, '');
const ppTop = () => S.sheets[S.sheets.length - 1];
onInput('pp-start', (el) => { ppTop().start = (el as HTMLInputElement).value; ppTop().err = ''; });
on('pp-len', (el) => { const sh = ppTop(); sh.len = Math.min(12, Math.max(1, Number(sh.len || Math.round(S.a?.periodLen || 5)) + Number(el.dataset.d))); replaceSheet({ ...sh }); });
on('pp-add', () => {
  const sh = ppTop();
  const T = today();
  const start = sh.start || ppDefault();
  const len = Number(sh.len || Math.round(S.a?.periodLen || 5));
  if (!start || start > T) { sh.err = t('Choisis une date passée.'); replaceSheet({ ...sh }); return; }
  const y = badYear(start);
  if (y) { sh.err = y; replaceSheet({ ...sh }); return; }
  const snap = JSON.stringify(S.state);
  // Des règles déjà notées à moins de 15 jours : sans doute une erreur de date (le calendrier reste là pour les cas particuliers).
  const near = S.a.periods.find((p) => Math.abs(diff(p.start, start)) < 15 || (start >= p.start && start <= p.end));
  if (near && sh.force !== start) { sh.err = t('Des règles sont déjà notées le {d}. Vérifie la date, ou touche à nouveau « Ajouter » pour confirmer.', { d: fmtShortNoY(near.start) }); sh.force = start; replaceSheet({ ...sh }); return; }
  commit((s) => {
    for (let i = 0; i < len; i++) {
      const x = addDays(start, i);
      if (x > T) break;
      const d = s.days[x];
      if (!d?.flow || d.flow === 'spotting') s.days[x] = { ...(d || {}), flow: 'medium', u: Date.now() };
    }
  });
  const added = sh.added ? String(sh.added).split(',') : [];
  // Mois précédent proposé pour la saisie suivante (même durée de cycle que la moyenne, sinon 28 jours).
  replaceSheet({ ...sh, added: [...added, start].join(','), start: addDays(start, -Math.round(S.a?.len || 28)), err: '', force: '' });
  offerUndo(snap, t('C\'est noté.'));
});


/* Appui long (0.67) : sur un téléphone, environ une demi-seconde ; à la souris, clic droit. */
let holdT = 0, holdEl: HTMLElement | null = null, holdX = 0, holdY = 0, swallow = false;
const endHold = () => { clearTimeout(holdT); holdT = 0; holdEl = null; };
document.addEventListener('pointerdown', (ev) => {
  const el = (ev.target as HTMLElement).closest?.('[data-hold="sym"]') as HTMLElement | null;
  if (!el) return;
  holdEl = el; holdX = ev.clientX; holdY = ev.clientY;
  holdT = window.setTimeout(() => { if (holdEl) { swallow = true; holdSym(holdEl.dataset.v!); } endHold(); }, 480);
});
document.addEventListener('pointermove', (ev) => { if (holdEl && Math.hypot(ev.clientX - holdX, ev.clientY - holdY) > 10) endHold(); });
document.addEventListener('pointerup', endHold);
document.addEventListener('pointercancel', endHold);
document.addEventListener('click', (ev) => { if (swallow) { swallow = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
document.addEventListener('contextmenu', (ev) => {
  const el = (ev.target as HTMLElement).closest?.('[data-hold="sym"]') as HTMLElement | null;
  if (!el) return;
  ev.preventDefault();
  if (holdT) { endHold(); swallow = false; holdSym(el.dataset.v!); } // clic droit, ou appui long avant la minuterie
  else if (!swallow) holdSym(el.dataset.v!);
});
on('d-tempout', (el) => commit((s) => { const x = s.days[el.dataset.date!]; if (!x) return; flipTemp(x); x.u = Date.now(); }));

// Journal de la douleur (0.73, gratuit) : où (silhouette à toucher), comment, quand, ce que ça empêche, ce qui soulage.
// But : arriver en consultation avec des faits. Les signes relevés suivent les repères publics (HAS/CNGOF 2017, NHS) :
// douleur qui empêche de vivre normalement, ou qui résiste aux antalgiques, douleur pendant les rapports, à la selle, en urinant.
// Jamais un diagnostic : « ça vaut la peine d'en parler ».
import { S, on, sheetView, commit, render } from './app.ts';
import { addDays, esc, today } from './core.ts';
import { emptyState } from './empty.ts';
import { icon } from './icons.ts';
import { getLang, t, tn, fmtDM, fmtDMs, fmtLong, fmtMYs, fmtShort, colon } from './i18n.ts';
import { areaLabel, contraLabel, medLabel, painLabel } from './labels.ts';
import { methodSpans } from './when.ts';
import { conds } from './health.ts';
import { articleTitle } from './library.ts';
import type { Analysis } from './cycles.ts';
import { painSummary, type PainSum } from './painsum.ts';
import type { Contra, Day, State } from './model.ts';

/* ---------- La silhouette ---------- */
interface Zone { k: string; x: number; y: number; rx: number; ry: number }
const FRONT: Zone[] = [
  { k: 'head', x: 60, y: 21, rx: 11, ry: 13 }, { k: 'breasts', x: 60, y: 66, rx: 18, ry: 10 }, { k: 'belly', x: 60, y: 91, rx: 15, ry: 10 },
  { k: 'sideR', x: 46, y: 113, rx: 6.5, ry: 9 }, { k: 'lowbelly', x: 60, y: 115, rx: 7, ry: 9 }, { k: 'sideL', x: 74, y: 113, rx: 6.5, ry: 9 },
  { k: 'pelvis', x: 60, y: 134, rx: 8, ry: 7 }, { k: 'legs', x: 48, y: 164, rx: 8, ry: 18 }, { k: 'legs', x: 72, y: 164, rx: 8, ry: 18 },
];
const BACK: Zone[] = [
  { k: 'head', x: 60, y: 21, rx: 11, ry: 13 }, { k: 'shoulders', x: 60, y: 56, rx: 21, ry: 8 }, { k: 'back', x: 60, y: 81, rx: 16, ry: 13 },
  { k: 'lowback', x: 60, y: 108, rx: 17, ry: 9 }, { k: 'buttocks', x: 60, y: 131, rx: 19, ry: 10 }, { k: 'legs', x: 48, y: 166, rx: 8, ry: 18 }, { k: 'legs', x: 72, y: 166, rx: 8, ry: 18 },
];
export const ZONES = ['lowbelly', 'belly', 'sideR', 'sideL', 'pelvis', 'lowback', 'back', 'buttocks', 'legs', 'shoulders', 'breasts', 'head'];

const BODY = `<g class="bd-skin"><ellipse cx="60" cy="21" rx="13" ry="15.5"/><path d="M54 32h12v12H54z"/>
  <path d="M41 45Q60 39 79 45Q88 47 88 58L82 92Q80 103 85 118Q88 131 84 142H36Q32 131 35 118Q40 103 38 92L32 58Q32 47 41 45Z"/>
  <path class="ln" stroke-width="12" d="M37 53Q29 78 27 98T21 134M83 53Q91 78 93 98T99 134"/><path class="ln" stroke-width="22" d="M48 140L47 190M72 140L73 190"/></g>`;
/** Une face du corps. `w` : force de 0 à 1 par zone (carte de chaleur) ; sinon zones choisies pleines. */
function figure(side: 'f' | 'b', w: Record<string, number>, tap: boolean, label: string): string {
  const zs = side === 'f' ? FRONT : BACK;
  return `<svg class="bmap${tap ? ' tap' : ''}" viewBox="12 2 96 188" ${tap ? 'aria-hidden="true"' : `role="img" aria-label="${esc(label)}"`} ${tap ? `data-a="pz-map" data-side="${side}"` : ''}>
    ${BODY}${zs.map((z) => { const v = w[z.k] || 0; return `<ellipse cx="${z.x}" cy="${z.y}" rx="${z.rx}" ry="${z.ry}" class="bz${v ? ' on' : ''}" ${v ? `style="--v:${(0.25 + 0.75 * v).toFixed(2)}"` : ''}/>`; }).join('')}</svg>`;
}
export function bodyMap(w: Record<string, number>, tap = false): string {
  const list = ZONES.filter((k) => w[k]).map(areaLabel).join(', ') || t('aucune zone');
  return `<div class="bodies"><figure>${figure('f', w, tap, `${t('Devant')}${colon()} ${list}`)}<figcaption>${t('Devant')}</figcaption></figure><figure>${figure('b', w, tap, `${t('Derrière')}${colon()} ${list}`)}<figcaption>${t('Derrière')}</figcaption></figure></div>`;
}

/* ---------- Libellés ---------- */
export const KINDS = ['cramp', 'stab', 'burn', 'heavy', 'throb', 'electric'];
export const kindLabel = (k: string) => ({ cramp: t('Crampe'), stab: t('Coup de poignard'), burn: t('Brûlure'), heavy: t('Lourdeur, pression'), throb: t('Pulsation'), electric: t('Décharge') } as Record<string, string>)[k] ?? k;
export const WHENS = ['sex', 'stool', 'urine', 'move', 'rest'];
export const whenLabel = (k: string) => ({ sex: t('Pendant ou après un rapport'), stool: t('En allant à la selle'), urine: t('En urinant'), move: t('En bougeant'), rest: t('Même au repos') } as Record<string, string>)[k] ?? k;
export const impactLabel = (n: number) => [t('Rien'), t('Gêne, mais j\'ai tout fait'), t('J\'ai dû annuler des choses'), t('Au lit')][n] ?? '';
export const reliefLabel = (n: number) => ['', t('Non'), t('Un peu'), t('Oui')][n] ?? '';

/* ---------- Saisie ---------- */
export const DETAIL = ['painAreas', 'painKind', 'painWhen', 'painImpact', 'painRelief'] as const;
/** Sans douleur, les précisions n'ont plus de sens. */
export function dropDetail(d: Day) { for (const k of DETAIL) delete d[k]; }
export const hasDetail = (d: Day | undefined) => !!(d?.painKind?.length || d?.painWhen?.length || d?.painImpact !== undefined || d?.painRelief || d?.painAreas?.length);

const edit = (fn: (d: Day) => void) => {
  const date: string = S.sheets[S.sheets.length - 1]?.date || today();
  commit((s) => { const d: Day = { ...(s.days[date] || {}) }; if (!d.pain) d.pain = 2; fn(d); d.u = Date.now(); s.days[date] = d; });
};
const flip = (d: Day, f: 'painAreas' | 'painKind' | 'painWhen', v: string) => {
  const set = new Set(d[f] || []);
  set.has(v) ? set.delete(v) : set.add(v);
  if (set.size) d[f] = [...set]; else delete d[f];
};
const chip = (f: string, v: string | number, label: string, on: boolean) => `<button class="chip" data-a="pz" data-f="${f}" data-v="${v}" aria-pressed="${on}">${label}</button>`;

sheetView('pain', (sh) => {
  const date: string = sh.date || today(), d: Day = S.state.days[date] || {};
  const w: Record<string, number> = {};
  for (const k of d.painAreas || []) w[k] = 1;
  const took = !!d.meds?.some((m) => m === 'painkiller' || m === 'antiinflam');
  return `<h2>${t('Ma douleur')}</h2><p class="muted" style="margin-top:2px">${date === today() ? t('Aujourd\'hui') : fmtLong(date)}</p>
    <div class="seg pain" role="group" aria-label="${t('Douleur')}" style="margin-top:12px">${[1, 2, 3].map((n) => `<button data-a="pz-lvl" data-v="${n}" aria-pressed="${d.pain === n}">${painLabel(n)}</button>`).join('')}</div>
    <h3>${t('Où ?')}</h3><p class="small" style="margin:0 0 6px">${t('Touche la silhouette là où tu as mal, ou choisis dans la liste.')}</p>
    ${bodyMap(w, true)}
    <div class="chips">${ZONES.filter((k) => sh.list || d.painAreas?.includes(k)).map((k) => chip('painAreas', k, areaLabel(k), !!d.painAreas?.includes(k))).join('')}<button class="chip sm" data-a="pz-list" aria-expanded="${!!sh.list}">${sh.list ? t('Masquer la liste') : t('Choisir dans une liste')}</button></div>
    <h3>${t('Comment est cette douleur ?')}</h3><div class="chips">${KINDS.map((k) => chip('painKind', k, kindLabel(k), !!d.painKind?.includes(k))).join('')}</div>
    <h3>${t('Quand la sens-tu ?')}</h3><div class="chips">${WHENS.map((k) => chip('painWhen', k, whenLabel(k), !!d.painWhen?.includes(k))).join('')}</div>
    <h3>${t('Qu\'est-ce qu\'elle a empêché ?')}</h3><div class="chips">${[0, 1, 2, 3].map((n) => chip('painImpact', n, impactLabel(n), d.painImpact === n)).join('')}</div>
    <h3>${t('Un médicament a-t-il aidé ?')}</h3><div class="chips">${chip('painRelief', 0, t('Pas pris'), !took && !d.painRelief)}${[1, 2, 3].map((n) => chip('painRelief', n, `${reliefLabel(n)}`, d.painRelief === n)).join('')}</div>
    <div class="dfoot"><button class="btn" data-a="sheet-close">${t('Terminé')}</button></div>`;
});
on('pz-list', () => { const sh = S.sheets[S.sheets.length - 1]; sh.list = !sh.list; render(); });
on('pz-lvl', (el) => edit((d) => { d.pain = Number(el.dataset.v); }));
on('pz', (el) => edit((d) => {
  const f = el.dataset.f!, v = el.dataset.v!;
  if (f === 'painImpact') { const n = Number(v); if (d.painImpact === n) delete d.painImpact; else d.painImpact = n; }
  else if (f === 'painRelief') {
    const n = Number(v);
    if (!n) { delete d.painRelief; d.meds = d.meds?.filter((m) => m !== 'painkiller' && m !== 'antiinflam'); if (!d.meds?.length) delete d.meds; } // « Pas pris » : aucun antidouleur ce jour-là
    else if (d.painRelief === n) delete d.painRelief;
    else { d.painRelief = n; if (!d.meds?.some((m) => m === 'painkiller' || m === 'antiinflam')) d.meds = [...(d.meds || []), 'painkiller']; }
  } else flip(d, f as 'painAreas', v);
}));
// Toucher la silhouette : la zone la plus proche du doigt (les zones sont petites, le doigt ne l'est pas).
on('pz-map', (el, ev) => {
  const svg = el as unknown as SVGSVGElement, m = svg.getScreenCTM?.(), e = ev as MouseEvent;
  if (!m) return;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  let best = '', bd = 1e9;
  for (const z of el.dataset.side === 'f' ? FRONT : BACK) { const dd = Math.hypot((p.x - z.x) / z.rx, (p.y - z.y) / z.ry); if (dd < bd) { bd = dd; best = z.k; } }
  if (best && bd < 3) edit((d) => flip(d, 'painAreas', best));
});

/** Bouton « Préciser » sous la douleur du jour. */
export const detailBtn = (date: string, d: Day) => ((d.pain || 0) > 0 ? `<button class="link pz-more" data-a="open" data-sheet="pain" data-date="${date}">${icon('pulse', 16)} ${hasDetail(d) ? t('Douleur précisée : modifier') : t('Préciser : où, comment, quand')}</button>` : '');

/* ---------- Synthèse ---------- */
const heat = (z: Record<string, number>) => { const mx = Math.max(1, ...Object.values(z)); return Object.fromEntries(Object.entries(z).map(([k, n]) => [k, n / mx])); };
const topN = (o: Record<string, number>, lab: (k: string) => string, n = 3) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, c]) => `${esc(lab(k))} (${c})`).join(', ');

/** Signes à signaler, d'après ce qui est noté (au moins 2 jours pour chacun). */
export function painSigns(p: PainSum): string[] {
  const out: string[] = [];
  if (p.stopped >= 2) out.push(tn(p.stopped, 'La douleur a perturbé {n} journée', 'La douleur a perturbé {n} journées'));
  if (p.relief[1] >= 2) out.push(t('{n} fois, le médicament n\'a pas soulagé', { n: p.relief[1] }));
  if ((p.when.sex || 0) >= 2) out.push(t('Douleur pendant ou après les rapports, {n} fois', { n: p.when.sex }));
  if ((p.when.stool || 0) >= 2) out.push(t('Douleur en allant à la selle, {n} fois', { n: p.when.stool }));
  if ((p.when.urine || 0) >= 2) out.push(t('Douleur en urinant, {n} fois', { n: p.when.urine }));
  if (p.outside >= 5) out.push(t('Douleur en dehors des règles, {n} jours', { n: p.outside }));
  return out;
}

/** Les jours de douleur forte, un par un : c'est ce qu'on demande en consultation (« quand, où, qu'avez-vous pris ? »). */
export const strongDays = (s: State, from: string, to: string) => Object.keys(s.days).filter((d) => d >= from && d <= to && (s.days[d].pain || 0) >= 3).sort().reverse();
const strongLine = (d: Day) => [(d.painAreas || []).map(areaLabel).join(', '), (d.meds || []).filter((m) => m !== 'iron').map(medLabel).join(', ') + (d.painRelief ? ` (${getLang() === 'de' ? t('Soulagement') : t('Soulagement').toLowerCase()}${colon()} ${reliefLabel(d.painRelief).toLowerCase()})` : ''), (d.painImpact || 0) >= 2 ? impactLabel(d.painImpact!) : ''].filter(Boolean).join(' · ');
function strongList(from: string, to: string, all: boolean): string {
  const xs = strongDays(S.state, from, to); if (!xs.length) return '';
  const show = all ? xs : xs.slice(0, 5);
  return `<p class="section-title" role="heading" aria-level="3">${t('Jours de douleur forte')}</p><section class="list glass">${show.map((d) => `<button class="li" data-a="open" data-sheet="pain" data-date="${d}">${icon('pulse')}<span class="lt"><b>${fmtShort(d)}</b><small>${esc(strongLine(S.state.days[d])) || t('Toucher pour préciser')}</small></span>${icon('chev', 18, 'chev')}</button>`).join('')}</section>${xs.length > show.length ? `<div class="center"><button class="link" data-a="pl-all">${t('Voir les {n} jours', { n: xs.length })}</button></div>` : ''}`;
}
sheetView('painlog', (sh) => {
  const months = Number(sh.m) || 3, T = today();
  const p = painSummary(S.state, S.a, addDays(T, -Math.round(months * 30.4)), T);
  const seg = `<div class="seg" role="group" aria-label="${t('Période')}">${[1, 3, 6, 12].map((n) => `<button data-a="pl-m" data-v="${n}" aria-pressed="${months === n}">${t('{n} mois', { n })}</button>`).join('')}</div>`;
  const add = `<button class="btn soft" data-a="open" data-sheet="pain" data-date="${T}">${icon('plus', 18)} ${t('Noter une douleur aujourd\'hui')}</button>`;
  const head = `<h2>${t('Ma douleur')}</h2><p class="muted">${t('Ce que tu notes, mis en forme pour comprendre et pour en parler en consultation.')}</p>${seg}`;
  if (!p.days) return `${head}${emptyState('pain', t('Aucune douleur notée sur cette période'), t('Quand tu as mal, note où, comment et ce que ça t\'empêche de faire : quelques jours suffisent pour donner une image claire.'))}${add}`;
  const signs = painSigns(p);
  const cell = (n: number | string, l: string) => `<div><b>${n}</b><span>${l}</span></div>`;
  const zones = Object.keys(p.zones).length;
  const rel = p.relief[1] + p.relief[2] + p.relief[3];
  const bars = p.byCycle.length >= 2 ? `<section class="card glass"><h3>${t('Jours douloureux par cycle')}</h3><div class="pl-bars" role="img" aria-label="${esc(p.byCycle.map((c) => `${fmtDM(c.start)}${colon()} ${c.days}`).join(', '))}">${p.byCycle.map((c) => { const mx = Math.max(...p.byCycle.map((x) => x.days), 1); return `<span><em>${c.days}</em><i style="height:${Math.round((c.days / mx) * 72) + 3}px"><u style="height:${c.days ? Math.round((c.strong / c.days) * 100) : 0}%"></u></i><b>${fmtDMs(c.start)}</b></span>`; }).join('')}</div><p class="small" style="margin:10px 0 0"><i class="lg pl-s"></i> ${t('douleur forte')} · <i class="lg pl-a"></i> ${t('légère ou moyenne')}</p></section>` : '';
  return `${head}
    <section class="card glass pl-top"><div class="pl-nums">${cell(p.days, tn(p.days, 'jour douloureux', 'jours douloureux'))}${cell(p.strong, tn(p.strong, 'jour de douleur forte', 'jours de douleur forte'))}${cell(p.told ? p.stopped : '–', tn(p.stopped, 'journée perturbée', 'journées perturbées'))}</div></section>
    ${signs.length ? `<section class="card glass alert"><h3>${t('À signaler en consultation')}</h3><ul class="pl-signs">${signs.map((x) => `<li>${x}</li>`).join('')}</ul><p class="small" style="margin:8px 0 0">${conds(S.state).includes('endo') ? `${t('Montre-les à la personne qui te suit : ils aident à ajuster ton traitement.')} <button class="link" data-a="art-open" data-page="endolife">${esc(articleTitle('endolife') || t('L\'endométriose'))}</button>` : `${t('Une douleur qui empêche de vivre normalement n\'est pas une fatalité. Ces signes peuvent avoir plusieurs causes, dont l\'endométriose : seul un examen permet de savoir.')} <button class="link" data-a="art-open" data-page="endometriosis">${t('L\'endométriose')}</button>`}</p></section>` : ''}
    ${strongList(addDays(T, -Math.round(months * 30.4)), T, !!sh.all)}
    ${zones ? `<section class="card glass"><h3>${t('Où tu as mal')}</h3>${bodyMap(heat(p.zones))}<p class="small" style="margin:8px 0 0">${t('Plus c\'est foncé, plus c\'est fréquent : {l}.', { l: topN(p.zones, areaLabel) })}</p></section>` : ''}
    ${bars}
    ${Object.keys(p.kind).length || Object.keys(p.when).length ? `<section class="card glass"><h3>${t('Comment et quand')}</h3>${Object.keys(p.kind).length ? `<p class="small" style="margin:4px 0"><b>${t('Type :')}</b> ${topN(p.kind, kindLabel)}</p>` : ''}${Object.keys(p.when).length ? `<p class="small" style="margin:4px 0"><b>${t('Moments :')}</b> ${topN(p.when, whenLabel, 5)}</p>` : ''}</section>` : ''}
    ${rel ? `<section class="card glass"><h3>${t('Médicaments')}</h3><p class="muted" style="margin:0">${t('Soulagement : oui {a} fois, un peu {b} fois, non {c} fois.', { a: p.relief[3], b: p.relief[2], c: p.relief[1] })}</p></section>` : ''}
    <button class="btn" data-a="open" data-sheet="report">${icon('print', 20)} ${t('Préparer le rapport')}</button>${add}`;
});
on('pl-all', () => { S.sheets[S.sheets.length - 1].all = true; render(); });
on('pl-m', (el) => { S.sheets[S.sheets.length - 1].m = el.dataset.v; render(); });

/** Partie « Douleur » du rapport imprimable (gratuite). */
/** Mois par mois, sur un an : « est-ce pire depuis l'arrêt ? » (0.144). Les jours remplis se disent : un mois peu noté n'est pas un bon mois. */
function painMonths(s: State, T: string): string {
  const y0 = Number(T.slice(0, 4)), m0 = Number(T.slice(5, 7)) - 1, first = new Date(y0, m0 - 11, 1, 12), low = `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}`;
  const ends = methodSpans(s.profile).filter((x) => x.to && x.to <= T && x.to.slice(0, 7) >= low), OWN = ['u', 'pill', 'tx', 'auto', 'feAuto']; // une prise cochée ne dit rien de la douleur
  const ms: { m: string; n: number; p: number; hi: number; told: number; stop: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const d0 = new Date(y0, m0 - i, 1, 12), m = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}`, ds = Object.keys(s.days).filter((d) => d.slice(0, 7) === m && d <= T && Object.keys(s.days[d]).some((k) => !OWN.includes(k) && !(k === 'meds' && s.days[d].feAuto && s.days[d].meds!.length === 1))).map((d) => s.days[d]);
    if (ds.length || (ms.length && ends.some((e) => e.to!.slice(0, 7) === m))) ms.push({ m, n: ds.length, p: ds.filter((d) => (d.pain || 0) > 0).length, hi: ds.filter((d) => (d.pain || 0) >= 3).length, told: ds.filter((d) => d.painImpact !== undefined).length, stop: ds.filter((d) => (d.painImpact || 0) >= 2).length });
  }
  if (ms.filter((x) => x.p).length < 2 || ms.length < 3) return '';
  const told = ms.some((x) => x.told), marks = ends.filter((e) => ms.some((x) => x.m === e.to!.slice(0, 7)));
  return `<p><b>${t('Mois par mois')}</b></p><table><thead><tr><th>${t('Mois')}</th><th>${t('Jours remplis')}</th><th>${t('Jours douloureux')}</th><th>${t('Dont forts')}</th>${told ? `<th>${t('Journées perturbées')}</th>` : ''}</tr></thead><tbody>${ms.map((x) => `<tr><td>${fmtMYs(x.m + '-01')}${marks.some((e) => e.to!.slice(0, 7) === x.m) ? ' *' : ''}</td><td>${x.n}</td><td>${x.p}</td><td>${x.hi}</td>${told ? `<td>${x.told ? x.stop : '–'}</td>` : ''}</tr>`).join('')}</tbody></table>${marks.map((e) => `<p class="small">* ${t('Date d\'arrêt : {m}', { m: contraLabel(e.m as Contra) })}, ${fmtShort(e.to!)}</p>`).join('')}`;
}
export function reportPain(s: State, a: Analysis): string {
  const T = today(), p = painSummary(s, a, addDays(T, -183), T);
  if (!p.days) return '';
  const rel = p.relief[1] + p.relief[2] + p.relief[3];
  return `<h2>${t('Douleur, 6 derniers mois')}</h2>
  <p>${tn(p.days, '{n} jour douloureux', '{n} jours douloureux')}, ${tn(p.strong, 'dont {n} de douleur forte', 'dont {n} de douleur forte')} · ${p.told ? tn(p.stopped, '{n} journée perturbée (activités annulées ou repos au lit)', '{n} journées perturbées (activités annulées ou repos au lit)') : t('gêne au quotidien non précisée')}${p.apart && !p.outside ? '' : ` · ${tn(p.outside, '{n} jour de douleur moyenne ou forte en dehors des règles', '{n} jours de douleur moyenne ou forte en dehors des règles')}`}</p>
  ${strongDays(s, addDays(T, -183), T).length ? `<p><b>${t('Jours de douleur forte')}</b></p>${((xs) => (xs.some((d) => strongLine(s.days[d])) ? `<ul>${xs.map((d) => `<li>${fmtShort(d)}${strongLine(s.days[d]) ? colon() + ' ' + esc(strongLine(s.days[d])) : ''}</li>`).join('')}</ul>` : `<p>${xs.map((d) => fmtShort(d).replace(/ /g, '\u00a0')).join(' · ')}</p>`))(strongDays(s, addDays(T, -183), T).slice(0, 15))}${p.strong > 15 ? `<p>${tn(p.strong - 15, '… et {n} autre jour.', '… et {n} autres jours.')}</p>` : ''}` : ''}
  ${painMonths(s, T)}
  ${p.meds ? `<p>${tn(p.meds, '{n} jour avec un antidouleur ou un anti-inflammatoire', '{n} jours avec un antidouleur ou un anti-inflammatoire')}</p>` : ''}
  ${Object.keys(p.zones).length ? `${bodyMap(heat(p.zones))}<p>${t('Zones (nombre de jours)')}${colon()} ${topN(p.zones, areaLabel, 6)}</p>` : ''}
  ${Object.keys(p.kind).length ? `<p>${t('Type')}${colon()} ${topN(p.kind, kindLabel, 6)}</p>` : ''}
  ${Object.keys(p.when).length ? `<p>${t('Moments')}${colon()} ${topN(p.when, whenLabel, 5)}</p>` : ''}
  ${rel ? `<p>${t('Soulagement : oui {a} fois, un peu {b} fois, non {c} fois.', { a: p.relief[3], b: p.relief[2], c: p.relief[1] })}</p>` : ''}`;
}

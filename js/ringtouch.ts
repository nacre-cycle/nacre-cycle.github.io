// Toucher le cercle de l'accueil (0.16.2, 2026-12-19) : même cercle qu'avant, mais on peut glisser le doigt dessus
// pour voir un autre jour du cycle en cours. Le centre montre la date et la phase, une carte juste dessous en dit plus.
// Aucun calcul nouveau : tout vient de l'analyse du cycle (cycles.ts).
import { oddBleed } from './alerts.ts';
import { estPhase } from './more.ts';
import { S, on, openSheet, render, sheetView } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { ovuTight, phaseKnown } from './when.ts';
import { icon } from './icons.ts';
import { t, tn, fmtLong, fmtDMs, fmtWd } from './i18n.ts';
import { flowLabel, moodLabel, painLabel, symLabel } from './labels.ts';
import { afterBirth, isTeen, settling, type Analysis } from './cycles.ts';
import { BLEED, shownMood, type Day, type State } from './model.ts';
import * as store from './store.ts';

const C = 125, R = 100, VB = 250;
type Kind = 'period' | 'bleed' | 'predicted' | 'follicular' | 'fertile' | 'ovulation' | 'luteal' | 'none';

/** Le moment d'un jour. Un saignement qui n'est pas des règles est dit « saignement », et rien d'autre ne se devine autour.
 * « Ovulation » et les phases ne s'écrivent que si l'estimation est assez serrée (0.158). */
function dayKind(s: State, a: Analysis, d: string, odd: boolean): Kind {
  const k = rawKind(s, a, d);
  if (odd || s.profile.mode === 'hormone') { if (k === 'period') return 'bleed'; if (odd || (k === 'predicted' && a.late > 0) || (k === 'predicted' && a.inPeriod && !(a.next && d >= a.next.from))) return 'none'; }
  if (a.ovuConfirmed) return k;
  if (k === 'ovulation' && !ovuTight(a)) return a.fertile && d >= a.fertile.from && d <= a.fertile.to ? 'fertile' : 'none';
  return (k === 'follicular' || k === 'luteal') && (!a.used.length || settling(s, a)) ? 'none' : k;
}
function rawKind(s: State, a: Analysis, d: string): Kind {
  if (!a.lastStart) return 'none';
  // Aujourd'hui, comme la carte de l'accueil : pendant les règles même si rien n'est encore noté, et jamais « prévues » une fois en retard (0.158).
  if (d === today()) { if (a.inPeriod) return 'period'; if (a.late > 0 || a.lost) return 'none'; }
  const x = s.days[d];
  if (x?.flow && BLEED.includes(x.flow)) return 'period';
  const T = today();
  const last = a.periods[a.periods.length - 1];
  const curPer = last && last.start === a.lastStart ? last : null;
  if (curPer && d >= curPer.start && d <= curPer.end) return 'period';
  if (d > T && diff(a.lastStart, d) < Math.max(a.periodLen, a.inPeriod ? a.periodDay || 0 : 0) && (a.inPeriod || !curPer)) return 'predicted';
  if (a.next && d >= a.next.from) return 'predicted';
  if (a.ovuConfirmed && d === a.ovuConfirmed) return 'ovulation';
  if (!a.ovuConfirmed && a.ovulation && d >= a.ovulation.from && d <= a.ovulation.to) return 'ovulation';
  if (a.fertile && d >= a.fertile.from && d <= a.fertile.to) return 'fertile';
  const ovEnd = a.ovuConfirmed || a.ovulation?.to;
  if (a.ovuConfirmed) return d > a.ovuConfirmed ? 'luteal' : 'follicular';
  // 0.70.26 : comme la carte de phase, pas de phase inventée quand l'ovulation n'est pas estimable
  // (périménopause, testostérone, cycles très variables, retard).
  if (!phaseKnown(s, a) || afterBirth(s, a)) return 'none'; // après une naissance : pas avant un cycle complet
  if (ovEnd) return d > ovEnd ? 'luteal' : 'follicular';
  return estPhase(diff(a.lastStart, d) + 1, a.len) || 'none'; // le même calcul que l'accueil
}
const KIND_NAME = (): Record<Kind, string> => ({
  period: t('Règles'), bleed: t('Saignement'), predicted: t('Règles prévues'), follicular: t('Phase folliculaire'), fertile: t('Fenêtre fertile estimée'),
  ovulation: t('Ovulation estimée'), luteal: t('Phase lutéale'), none: '',
});
const SHORT = (): Record<Kind, string> => ({
  period: t('Règles'), bleed: t('Saignement'), predicted: t('Règles prévues'), follicular: t('Folliculaire'), fertile: t('Fertile'), ovulation: t('Ovulation'), luteal: t('Lutéale'), none: '',
});
const KIND_TEXT = (): Record<Kind, string> => ({
  period: t('Les hormones sont au plus bas. Fatigue et crampes sont fréquentes : la chaleur et le repos aident.'),
  bleed: '',
  predicted: t('Tes règles pourraient arriver autour de ce jour. C\'est une estimation, avec une marge.'),
  follicular: t('Entre les règles et l\'ovulation, les œstrogènes remontent : beaucoup de personnes ont plus d\'énergie et de motivation.'),
  fertile: isTeen(S.state, today()) ? t('Autour de l\'ovulation. Les pertes peuvent devenir plus filantes.') : t('Autour de l\'ovulation. Les pertes peuvent devenir plus filantes, la libido plus forte.'),
  ovulation: t('L\'ovule est libéré autour de ces jours : c\'est le moment le plus fertile du cycle, selon l\'estimation.'),
  luteal: t('Après l\'ovulation, la progestérone domine. En fin de phase, ballonnements, seins sensibles ou irritabilité sont fréquents.'),
  none: '',
});
const DOT: Record<Kind, string> = { period: 'var(--k-per)', bleed: 'var(--k-per)', predicted: 'var(--k-pre)', fertile: 'var(--k-fer)', ovulation: 'var(--k-ovu)', follicular: 'var(--dot0)', luteal: 'var(--dot0)', none: 'var(--dot0)' }; // jours ordinaires : gris neutre, pour ne pas passer pour la fenêtre fertile

/* ---------- Modèle : les jours du cycle en cours, dans le même ordre que le cercle ---------- */
interface Model { dates: string[]; kinds: Kind[]; todayIdx: number }
function model(s: State, a: Analysis): Model | null {
  if (a.kind !== 'normal' || a.cycleDay === null || !a.lastStart || a.cycleDay > 90) return null; // au-delà, « aujourd'hui » tomberait hors du cercle
  const L = Math.min(90, Math.max(a.len, a.cycleDay)); // même longueur que le dessin du cercle (today.ts)
  const dates: string[] = [], kinds: Kind[] = [], odd = oddBleed(s, a);
  for (let i = 0; i < L; i++) { const d = addDays(a.lastStart, i); dates.push(d); kinds.push(dayKind(s, a, d, odd)); }
  const m = { dates, kinds, todayIdx: Math.min(a.cycleDay, L) - 1 };
  return { ...m, kinds: kinds.map((_, i) => shownKind(s, m, i)) }; // une seule lecture pour le collier, le centre, la bande et la carte (0.166)
}
/** La couleur montrée pour un jour : un jour passé des règles où rien n'est noté reste neutre. */
const shownKind = (s: State, m: Model, i: number): Kind => (i < m.todayIdx && (m.kinds[i] === 'predicted' || (!s.days[m.dates[i]]?.flow && /per|bleed/.test(m.kinds[i]))) ? 'none' : m.kinds[i]);
/** Pour le collier en 3D (pearls.ts) : les mêmes jours et les mêmes couleurs que la bande de 7 jours. */
export interface RingNow { key: string; kinds: Kind[]; today: number; sel: number }
export function ringNow(): RingNow | null {
  const m = S.state && S.a ? model(S.state, S.a) : null;
  return m ? { key: m.dates[0], kinds: m.kinds, today: m.todayIdx, sel: selIndex(m) } : null;
}
export const ringLive = (i: number) => { const m = model(S.state, S.a); if (m?.dates[i]) live(m, i); };
export function ringCommit(i: number) {
  const m = model(S.state, S.a);
  if (!m?.dates[i]) return;
  S.ringSel = i === m.todayIdx ? '' : m.dates[i];
  if (!S.state.settings.ringHint) { S.state.settings.ringHint = true; store.save(S.state); }
  render();
}
const selIndex = (m: Model) => { const i = S.ringSel ? m.dates.indexOf(S.ringSel) : -1; return i >= 0 ? i : m.todayIdx; };
const pos = (i: number, n: number) => { const ang = ((i + 0.5) / n) * 2 * Math.PI - Math.PI / 2; return [C + R * Math.cos(ang), C + R * Math.sin(ang)]; };

/* ---------- Ce que today.ts insère dans le cercle ---------- */
function selMark(m: Model, i: number) {
  if (i === m.todayIdx) return '';
  const [x, y] = pos(i, m.dates.length);
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" fill="#fff" stroke="${DOT[m.kinds[i]]}" stroke-width="3"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${DOT[m.kinds[i]]}"/>`;
}
/** Attributs du svg du cercle et repère du jour choisi ; null si le cercle n'est pas interactif. */
/** Ce que dit la couleur d'un jour, en mots (lecteur d'écran). */
const kindLabel = (k: Kind) => KIND_NAME()[k];
const dayText = (m: { dates: string[]; kinds: Kind[] }, i: number) => [fmtLong(m.dates[i]), t('jour {n} du cycle', { n: i + 1 }), S.state.settings.discreet ? '' : kindLabel(m.kinds[i])].filter(Boolean).join(', ');

export function ringTouch(s: State, a: Analysis): { attrs: string; mark: string; disc: string } | null {
  const m = model(s, a);
  if (!m) return null;
  const i = selIndex(m);
  return {
    attrs: `class="rint" tabindex="0" role="slider" aria-label="${esc(t('Parcourir les jours du cycle'))}" aria-valuemin="1" aria-valuemax="${m.dates.length}" aria-valuenow="${i + 1}" aria-valuetext="${esc(dayText(m, i))}"`,
    mark: `<g id="rsel">${selMark(m, i)}</g>`,
    disc: i === m.todayIdx ? todayDisc(m, i) : discSel(m, i),
  };
}
function discSel(m: Model, i: number) {
  const k = m.kinds[i];
  return `<span class="k">${esc(fmtDMs(m.dates[i]))}</span><span class="n">${i + 1}</span>${k !== 'none' ? `<span class="k kline"><i class="kdot" style="background:${DOT[k]}"></i>${esc(SHORT()[k])}</span>` : ''}<button class="rback" data-a="ring-today">${t('Aujourd\'hui')}</button>`;
}

/* ---------- Courbe type des hormones ----------
   Allure moyenne d'un cycle (œstrogènes, progestérone, LH), recalée sur TA durée de cycle et ton ovulation estimée.
   Ce ne sont pas tes valeurs : seule une prise de sang les mesure. Sources : Reed & Carr, Endotext (NCBI, 2018). */
export function hormones(len: number, ov: number) {
  const W = 300, H = 64, n = Math.max(len, ov + 4);
  const x = (d: number) => 6 + (d / (n - 1)) * (W - 12);
  const g = (d: number, c: number, w: number) => Math.exp(-((d - c) ** 2) / (2 * w * w));
  const E = (d: number) => 0.15 + 0.85 * g(d, ov - 1, 2.6) + 0.42 * g(d, ov + 7, 3.6);
  const P = (d: number) => 0.05 + 0.9 * g(d, ov + 7, 3.4);
  const LH = (d: number) => 0.06 + 0.94 * g(d, ov - 0.5, 0.9);
  const path = (f: (d: number) => number) => { let s = ''; for (let d = 0; d <= n - 1; d += 0.5) s += `${s ? 'L' : 'M'}${x(d).toFixed(1)} ${(H - 4 - f(d) * (H - 12)).toFixed(1)}`; return s; };
  return { W, H, x, svg: `<path d="${path(E)}" class="hE"/><path d="${path(P)}" class="hP"/><path d="${path(LH)}" class="hL"/>` };
}
function hormoneCard(a: Analysis, m: Model, i: number) {
  const len = m.dates.length;
  const ov = a.ovulation && a.lastStart ? diff(a.lastStart, a.ovulation.from) + Math.round(diff(a.ovulation.from, a.ovulation.to) / 2) : Math.max(8, len - 14);
  const h = hormones(len, ov);
  const cx = h.x(i).toFixed(1);
  return `<details class="horm"><summary>${t('Tes hormones à ce moment (courbe type)')}</summary>
    <svg viewBox="0 0 ${h.W} ${h.H}" width="100%" role="img" aria-label="${t('Courbe type des hormones sur un cycle')}">${h.svg}<line x1="${cx}" x2="${cx}" y1="2" y2="${h.H - 2}" class="hNow"/></svg>
    <p class="hleg small"><span><i class="hE"></i>${t('Œstrogènes')}</span><span><i class="hP"></i>${t('Progestérone')}</span><span><i class="hL"></i>${t('LH')}</span></p>
    <p class="small muted" style="margin:4px 0 0">${t('Allure moyenne recalée sur ton cycle, pas tes propres valeurs : chaque corps varie.')}</p></details>`;
}

/* ---------- Bande de 7 jours sous le cercle ---------- */
export function weekStrip(s: State, a: Analysis): string {
  const m = model(s, a);
  if (!m) return '';
  const sel = selIndex(m), n = m.dates.length;
  const from = Math.max(0, Math.min(n - 7, sel - 3));
  let html = '';
  for (let i = from; i < Math.min(n, from + 7); i++) {
    const d = m.dates[i], x = s.days[d], k = m.kinds[i];
    const noted = !!x && !!(x.flow || x.sym?.length || x.mood?.length || x.note || x.pain);
    html += `<button class="wday ${k}${i === sel ? ' sel' : ''}${i === m.todayIdx ? ' today' : ''}" data-a="ring-pick" data-v="${i}" aria-pressed="${i === sel}" aria-label="${esc([fmtLong(d), kindLabel(k), noted ? t('Jour noté') : ''].filter(Boolean).join(', '))}">
      <small>${esc(i === m.todayIdx ? t('Auj.') : fmtWd(d))}</small><b>${Number(d.slice(8))}</b><i class="wk" style="background:${DOT[k]}"></i>${noted ? '<em class="wn"></em>' : ''}</button>`;
  }
  return `<div class="week glass" id="week">${html}</div>`;
}

/* ---------- La carte sous le cercle ---------- */
/** Ce qui revient souvent ce jour-là du cycle : clés 's:symptôme' ou 'm:humeur'. */
export function usualKeys(s: State, a: Analysis, d: string): string[] {
  const cs = a.cycles.filter((c) => !c.excluded).slice(-6);
  if (cs.length < 2 || !a.lastStart || !a.center) return [];
  const cd = diff(a.lastStart, d) + 1, left = diff(d, a.center);
  const first = cd <= Math.round(a.len / 2);
  const count: Record<string, number> = {};
  for (const c of cs) {
    const ref = first ? addDays(c.start, cd - 1) : addDays(c.next, -left);
    const seen = new Set<string>();
    for (let k = -1; k <= 1; k++) { const x = s.days[addDays(ref, k)]; for (const v of x?.sym || []) seen.add('s:' + v); for (const v of shownMood(x?.mood)) seen.add('m:' + v); }
    seen.forEach((v) => { count[v] = (count[v] || 0) + 1; });
  }
  const need = Math.max(2, Math.ceil(cs.length / 2));
  return Object.entries(count).filter(([, n]) => n >= need).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k]) => k);
}
const usual = (s: State, a: Analysis, d: string) => usualKeys(s, a, d).map((k) => (k[0] === 's' ? symLabel(k.slice(2)) : moodLabel(k.slice(2))));
function logged(x: Day | undefined): string[] {
  if (!x) return [];
  return [x.flow ? flowLabel(x.flow) : '', x.pain ? t('Douleur {p}', { p: painLabel(x.pain).toLowerCase() }) : '', ...(x.sym || []).map((k) => symLabel(k) + (x.symHi?.includes(k) ? ' ++' : '')), ...(x.mood || []).map(moodLabel), x.note ? t('une note') : ''].filter(Boolean);
}
function panelHtml(s: State, a: Analysis, m: Model, i: number) {
  const d = m.dates[i], k = m.kinds[i], T = today();
  const rel = d === T ? t('Aujourd\'hui') : d > T ? tn(diff(T, d), 'Dans {n} jour', 'Dans {n} jours') : tn(diff(d, T), 'Il y a {n} jour', 'Il y a {n} jours');
  const done = logged(s.days[d]);
  const us = d > T ? usual(s, a, d) : [];
  const chips = (xs: string[]) => `<div class="chips">${xs.map((x) => `<span class="chip sm">${esc(x)}</span>`).join('')}</div>`;
  const prov = (k === 'fertile' || k === 'ovulation') && a.fertileProvisional ? `<p class="small muted" style="margin:6px 0 0">${t('Fenêtre provisoire : elle s\'affinera après 2 cycles complets notés.')}</p>` : '';
  return `<section class="card glass daypanel">
    <div class="phead"><button class="iconbtn sm" data-a="ring-step" data-v="-1" aria-label="${t('Jour précédent')}" ${i === 0 ? 'disabled' : ''}>${icon('left', 18)}</button>
      <p class="pdate"><b>${esc(fmtLong(d))}</b><span>${esc(rel)}</span></p>
      <button class="iconbtn sm" data-a="ring-step" data-v="1" aria-label="${t('Jour suivant')}" ${i === m.dates.length - 1 ? 'disabled' : ''}>${icon('right', 18)}</button></div>
    ${k !== 'none' ? `<h3 class="ptitle"><i class="kdot" style="background:${DOT[k]}"></i>${esc(KIND_NAME()[k])}</h3>
    <p class="small" style="margin:0">${esc(KIND_TEXT()[k])}</p>` : ''}${prov}
    ${done.length ? `<p class="plab">${t('Noté ce jour-là')}</p>${chips(done)}` : ''}
    ${us.length ? `<p class="plab">${t('Souvent à ce moment de ton cycle')}</p>${chips(us)}` : ''}
    ${k !== 'none' && k !== 'bleed' && s.profile.mode !== 'hormone' && s.profile.mode !== 'perimenopause' ? hormoneCard(a, m, i) : ''}
    ${d <= T ? `<button class="link" style="margin-top:10px" data-a="open" data-sheet="day" data-date="${d}">${d === T ? t('Noter aujourd\'hui') : t('Compléter ce jour')}</button>` : ''}
  </section>`;
}
const hintHtml = () => `<p class="small center rhint">${t('Touche le cercle pour voir un autre jour')}</p>`;
/** L'emplacement sous la légende : astuce (une fois), ou la carte du jour choisi. */
export function daySlot(s: State, a: Analysis): string {
  const m = model(s, a);
  if (!m) return '';
  const i = selIndex(m);
  return `<div id="dpanel" aria-live="polite">${i !== m.todayIdx ? panelHtml(s, a, m, i) : !s.settings.ringHint ? hintHtml() : ''}</div>`;
}

/* ---------- Gestes : toucher ou glisser sur l'anneau, flèches, clavier ---------- */
let drag: { m: Model; i: number } | null = null;
/** Le moment dit au lecteur d'écran, au centre : seulement s'il est solide. Première estimation, prévision large, premières années, retour de couches, retard : le jour seul. */
function centerKind(k: Kind): Kind {
  const s = S.state, a = S.a;
  if (s.settings.discreet) return 'none';
  if (a.inPeriod) return k;
  if (a.late > 0 || a.lost || !a.used.length || settling(s, a) || !phaseKnown(s, a)) return 'none';
  return k === 'ovulation' && !a.fertile ? 'none' : k;
}
/** Aujourd'hui, au centre : le jour seul, comme avant la 0.158 (choix de l'utilisateur). Toucher ouvre le détail. */
function todayDisc(m: Model, i: number) {
  const k = centerKind(m.kinds[i]);
  return `<button class="dopen" data-a="ring-open" aria-label="${esc(`${t('Aujourd\'hui')}, ${t('jour {n} du cycle', { n: i + 1 })}${k !== 'none' ? ', ' + kindLabel(k) : ''}. ${t('Voir ce jour')}`)}"><span class="k">${t('Jour')}</span><span class="n">${i + 1}</span><span class="k">${t('de ton cycle')}</span></button>`;
}
const sheetIdx = (sh: any, m: Model) => { const i = sh.d ? m.dates.indexOf(sh.d) : -1; return i >= 0 ? i : m.todayIdx; };
on('ring-open', () => openSheet({ type: 'cycleday', d: '' }));
sheetView('cycleday', (sh) => { const m = model(S.state, S.a); return m ? `<h2>${t('Ce jour de ton cycle')}</h2>${panelHtml(S.state, S.a, m, sheetIdx(sh, m)).replace('card glass daypanel', 'daypanel')}` : `<h2>${t('Aujourd\'hui')}</h2>`; });
function idxAt(svg: SVGSVGElement, ev: PointerEvent, n: number) {
  const r = svg.getBoundingClientRect();
  const x = ev.clientX - (r.left + r.width / 2), y = ev.clientY - (r.top + r.height / 2);
  let ang = Math.atan2(y, x) + Math.PI / 2;
  if (ang < 0) ang += 2 * Math.PI;
  return { i: Math.min(n - 1, Math.floor((ang / (2 * Math.PI)) * n)), dist: Math.hypot(x, y) / (r.width / VB) };
}
function live(m: Model, i: number) {
  const svg = document.querySelector<SVGSVGElement>('#ring svg.rint');
  const disc = document.getElementById('rdisc'), panel = document.getElementById('dpanel');
  if (!svg || !disc) return;
  const g = svg.querySelector('#rsel');
  if (g) g.innerHTML = selMark(m, i);
  disc.innerHTML = i === m.todayIdx ? todayDisc(m, i) : discSel(m, i);
  if (panel) panel.innerHTML = i === m.todayIdx ? '' : panelHtml(S.state, S.a, m, i);
  svg.setAttribute('aria-valuenow', String(i + 1));
  svg.setAttribute('aria-valuetext', dayText(m, i));
  const wk = document.getElementById('week');
  if (wk) { const prevSel = S.ringSel; S.ringSel = i === m.todayIdx ? '' : m.dates[i]; wk.outerHTML = weekStrip(S.state, S.a); S.ringSel = prevSel; }
}
document.addEventListener('pointerdown', (ev) => {
  const svg = (ev.target as Element).closest?.('#ring svg.rint') as SVGSVGElement | null;
  if (!svg || !S.state) return;
  const m = model(S.state, S.a);
  if (!m) return;
  const { i, dist } = idxAt(svg, ev, m.dates.length);
  if (dist < R - 34 || dist > R + 30) return; // seulement sur l'anneau : le centre garde son bouton
  ev.preventDefault();
  svg.setPointerCapture(ev.pointerId);
  drag = { m, i };
  live(m, i);
  try { navigator.vibrate?.(6); } catch {}
});
document.addEventListener('pointermove', (ev) => {
  if (!drag) return;
  const svg = document.querySelector<SVGSVGElement>('#ring svg.rint');
  if (!svg) return;
  const { i } = idxAt(svg, ev, drag.m.dates.length);
  if (i !== drag.i) { drag.i = i; live(drag.m, i); try { navigator.vibrate?.(3); } catch {} }
});
const endDrag = () => {
  if (!drag) return;
  const { i } = drag;
  drag = null;
  ringCommit(i);
};
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
document.addEventListener('keydown', (ev) => {
  if (!(ev.target as Element).closest?.('#ring svg.rint')) return;
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(ev.key)) return;
  ev.preventDefault();
  step(ev.key === 'ArrowLeft' || ev.key === 'ArrowDown' ? -1 : 1);
  requestAnimationFrame(() => document.querySelector<SVGSVGElement>('#ring svg.rint')?.focus());
});
function step(dir: number) {
  const m = model(S.state, S.a);
  if (!m) return;
  // Dans la fiche : elle seule change de jour, l'accueil reste sur aujourd'hui.
  const sh = S.sheets[S.sheets.length - 1] as any;
  if (sh?.type === 'cycleday') { sh.d = m.dates[Math.max(0, Math.min(m.dates.length - 1, sheetIdx(sh, m) + dir))]; render(); return; }
  const i = Math.max(0, Math.min(m.dates.length - 1, selIndex(m) + dir));
  S.ringSel = i === m.todayIdx ? '' : m.dates[i];
  render();
}
on('ring-step', (el) => step(Number(el.dataset.v)));
on('ring-today', () => { S.ringSel = ''; render(); });
on('ring-pick', (el) => { const m = model(S.state, S.a); if (!m) return; const i = Number(el.dataset.v); S.ringSel = i === m.todayIdx ? '' : m.dates[i]; render(); });

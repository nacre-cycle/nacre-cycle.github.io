// Le cercle du cycle (0.16, 2026-12-19) : anneau en relief, un segment par jour, à parcourir du doigt.
// Le panneau en dessous montre le jour choisi : phase, ce qui est prévu, ce que tu as noté ou ce que tu ressens souvent.
// Aucun calcul nouveau : tout vient de l'analyse du cycle (cycles.ts).
import { S, on, render, openSheet } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtLong, fmtDMs } from './i18n.ts';
import { flowLabel, moodLabel, painLabel, symLabel } from './labels.ts';
import type { Analysis } from './cycles.ts';
import { BLEED, type Day, type State } from './model.ts';

const VB = 300, C = 150, R = 112, W = 26, CIRC = 2 * Math.PI * R;
type Kind = 'period' | 'predicted' | 'follicular' | 'fertile' | 'ovulation' | 'luteal' | 'break' | 'active' | 'week' | 'none';

/* ---------- Ce qu'est chaque jour du cycle en cours ---------- */
export function dayKind(s: State, a: Analysis, d: string): Kind {
  if (!a.lastStart) return 'none';
  const x = s.days[d];
  if (x?.flow && BLEED.includes(x.flow)) return 'period';
  const T = today();
  const curPer = a.periods.length && a.periods[a.periods.length - 1].start === a.lastStart ? a.periods[a.periods.length - 1] : null;
  if (curPer && d >= curPer.start && d <= curPer.end) return 'period';
  if (a.inPeriod && d > T && diff(a.lastStart, d) < Math.max(a.periodLen, (a.periodDay || 0))) return 'predicted';
  if (!curPer && d >= a.lastStart && diff(a.lastStart, d) < a.periodLen && d > T) return 'predicted';
  if (a.next && d >= a.next.from) return 'predicted';
  if (a.ovuConfirmed && d === a.ovuConfirmed) return 'ovulation';
  if (a.ovulation && d >= a.ovulation.from && d <= a.ovulation.to && !a.ovuConfirmed) return 'ovulation';
  if (a.fertile && d >= a.fertile.from && d <= a.fertile.to) return 'fertile';
  const ovEnd = a.ovuConfirmed || a.ovulation?.to;
  if (ovEnd && d > ovEnd) return 'luteal';
  if (!ovEnd) return diff(a.lastStart, d) + 1 <= Math.round(a.len / 2) ? 'follicular' : 'luteal';
  return 'follicular';
}
const KIND_NAME = () => ({
  period: t('Règles'), predicted: t('Règles prévues'), follicular: t('Phase folliculaire'), fertile: t('Fenêtre fertile estimée'),
  ovulation: t('Ovulation estimée'), luteal: t('Phase lutéale'), none: '', break: t('Semaine de pause'), active: t('Comprimé actif'), week: '',
} as Record<Kind, string>);
const KIND_TEXT = () => ({
  period: t('Les hormones sont au plus bas. Fatigue et crampes sont fréquentes : la chaleur et le repos aident.'),
  predicted: t('Tes règles pourraient arriver autour de ce jour. C\'est une estimation, avec une marge.'),
  follicular: t('Les œstrogènes remontent : beaucoup de personnes ont plus d\'énergie et de motivation.'),
  fertile: t('L\'ovulation approche. Les pertes peuvent devenir plus filantes, la libido plus forte.'),
  ovulation: t('L\'ovule est libéré autour de ces jours : c\'est le moment le plus fertile du cycle, selon l\'estimation.'),
  luteal: t('La progestérone domine. En fin de phase, ballonnements, seins sensibles ou irritabilité sont fréquents.'),
} as Record<string, string>);

/* ---------- Dessin ---------- */
const COLORS: Record<Kind, string> = {
  period: 'url(#gPer)', predicted: 'url(#gPer)', fertile: 'url(#gFer)', ovulation: 'url(#gOvu)',
  follicular: 'var(--rtrack)', luteal: 'var(--rtrack2)', none: 'var(--rtrack)', break: 'url(#gPer)', active: 'url(#gFer)', week: 'url(#gFer)',
};
const pos = (i: number, n: number, r = R) => { const ang = ((i + 0.5) / n) * 2 * Math.PI - Math.PI / 2; return [C + r * Math.cos(ang), C + r * Math.sin(ang)]; };
function seg(i: number, n: number, fill: string, opacity: number, extraW = 0) {
  const gap = n > 45 ? 0.5 : 0.9; // degrés
  const len = Math.max(0.5, CIRC / n - (gap / 360) * CIRC);
  const off = -(i / n) * CIRC - ((gap / 2) / 360) * CIRC;
  const da = `${len.toFixed(2)} ${CIRC.toFixed(2)}`;
  const sw = W + extraW;
  return `<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="${fill}" stroke-width="${sw}" stroke-dasharray="${da}" stroke-dashoffset="${off.toFixed(2)}" opacity="${opacity}" transform="rotate(-90 ${C} ${C})"/>
  <circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="url(#tube)" stroke-width="${sw}" stroke-dasharray="${da}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 ${C} ${C})" pointer-events="none"/>`;
}
const sphere = (x: number, y: number, r: number, fill: string, id = '') =>
  `<g ${id ? `id="${id}"` : ''} filter="url(#sh)"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}"/><circle cx="${(x - r * 0.32).toFixed(1)}" cy="${(y - r * 0.38).toFixed(1)}" r="${(r * 0.38).toFixed(1)}" fill="#fff" opacity=".75"/></g>`;
const SPHERE_FILL: Partial<Record<Kind, string>> = { period: 'url(#sPer)', predicted: 'url(#sPer)', fertile: 'url(#sFer)', ovulation: 'url(#sFer)' };

function defs() {
  const a = (R - W / 2) / (R + W / 2);
  return `<defs>
    <linearGradient id="gPer" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6B3C5"/><stop offset="1" stop-color="#CF6585"/></linearGradient>
    <linearGradient id="gFer" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D8CBF6"/><stop offset="1" stop-color="#9C84E2"/></linearGradient>
    <linearGradient id="gOvu" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B9A2F5"/><stop offset="1" stop-color="#6F52CF"/></linearGradient>
    <radialGradient id="tube" gradientUnits="userSpaceOnUse" cx="${C}" cy="${C}" r="${R + W / 2}">
      <stop offset="${a.toFixed(3)}" stop-color="#2A1838" stop-opacity=".22"/><stop offset="${(a + 0.06).toFixed(3)}" stop-color="#2A1838" stop-opacity="0"/>
      <stop offset="${(a + 0.1).toFixed(3)}" stop-color="#fff" stop-opacity=".55"/><stop offset="${(a + 0.14).toFixed(3)}" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".93" stop-color="#2A1838" stop-opacity="0"/><stop offset="1" stop-color="#2A1838" stop-opacity=".2"/></radialGradient>
    <linearGradient id="light" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2A1838" stop-opacity=".14"/></linearGradient>
    <radialGradient id="sToday" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#F1EBF5"/><stop offset="1" stop-color="#B8AACB"/></radialGradient>
    <radialGradient id="sPer" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFD3DE"/><stop offset=".6" stop-color="#E7859F"/><stop offset="1" stop-color="#B44E6C"/></radialGradient>
    <radialGradient id="sFer" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#EDE6FF"/><stop offset=".6" stop-color="#A993E6"/><stop offset="1" stop-color="#6B50C4"/></radialGradient>
    <radialGradient id="sPlain" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#D9D0E4"/><stop offset="1" stop-color="#9B8DAE"/></radialGradient>
    <filter id="sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#3A2448" flood-opacity=".3"/></filter>
    <filter id="ringsh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#3A2448" flood-opacity=".18"/></filter>
  </defs>`;
}

/** Un anneau : n segments, aujourd'hui (repère), le jour choisi. */
function ringSvg(kinds: Kind[], todayIdx: number | null, selIdx: number | null, dimAfter: number | null, interactive: boolean, label: string) {
  const n = kinds.length;
  let segs = '';
  kinds.forEach((k, i) => { segs += seg(i, n, COLORS[k], dimAfter !== null && i > dimAfter ? (k === 'predicted' ? 0.42 : 0.6) : 1, i === selIdx ? 6 : 0); });
  // Petits points des jours, à l'intérieur.
  let ticks = '';
  if (n <= 45) for (let i = 0; i < n; i++) { const [x, y] = pos(i, n, R - W / 2 - 9); ticks += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i === todayIdx ? 2.4 : 1.1}" fill="var(--ink3)" opacity="${i === todayIdx ? 0.9 : 0.3}"/>`; }
  const mk = todayIdx !== null ? (() => { const [x, y] = pos(todayIdx, n); return sphere(x, y, 14, 'url(#sToday)') + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="#2A2530" pointer-events="none"/>`; })() : '';
  const sel = selIdx !== null && selIdx !== todayIdx ? (() => { const [x, y] = pos(selIdx, n); return `<g id="rsel">${sphere(x, y, 16, SPHERE_FILL[kinds[selIdx]] || 'url(#sPlain)')}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="none" stroke="#fff" stroke-width="2.5"/></g>`; })() : '<g id="rsel"></g>';
  const a11y = interactive ? `tabindex="0" role="slider" aria-label="${esc(label)}" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${(selIdx ?? todayIdx ?? 0) + 1}"` : 'aria-hidden="true"';
  return `<svg viewBox="0 0 ${VB} ${VB}" class="${interactive ? 'rint' : ''}" ${a11y}>${defs()}
    <circle cx="${C}" cy="${C}" r="${R + W / 2 + 14}" fill="none" stroke="var(--gb)" stroke-width="1" opacity=".7"/>
    <g filter="url(#ringsh)"><circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="var(--rbase)" stroke-width="${W + 2}"/>${segs}</g>
    <circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="url(#light)" stroke-width="${W + 6}" pointer-events="none"/>
    ${ticks}${mk}${sel}</svg>`;
}
const wrap = (svg: string, disc: string, cls = '') => `<div class="ringwrap r3d ${cls}" id="ring"><div class="tilt">${svg}<div class="disc glass" id="rdisc">${disc}</div></div></div>`;

/* ---------- Le cercle de l'accueil ---------- */
interface Model { kinds: Kind[]; dates: string[]; todayIdx: number }
function model(s: State, a: Analysis): Model | null {
  if (a.kind !== 'normal' || a.cycleDay === null || !a.lastStart) return null;
  const n = Math.max(a.len, a.cycleDay, a.next ? diff(a.lastStart, a.next.from) + 1 : 0);
  const dates: string[] = [], kinds: Kind[] = [];
  for (let i = 0; i < Math.min(n, 60); i++) { const d = addDays(a.lastStart, i); dates.push(d); kinds.push(dayKind(s, a, d)); }
  return { kinds, dates, todayIdx: Math.min(a.cycleDay - 1, dates.length - 1) };
}
const selIndex = (m: Model) => { const i = S.ringSel ? m.dates.indexOf(S.ringSel) : -1; return i >= 0 ? i : m.todayIdx; };

function discHtml(m: Model, i: number) {
  const k = m.kinds[i];
  const isToday = i === m.todayIdx;
  const a = S.a, T = today();
  let nx = '';
  if (isToday && a.next) {
    if (a.inPeriod) nx = t('Règles : jour {n}', { n: a.periodDay || 1 });
    else if (a.late > 0) nx = tn(a.late, 'Retard : {n} jour', 'Retard : {n} jours');
    else { const d1 = diff(T, a.next.from), d2 = diff(T, a.next.to); nx = d1 <= 0 ? t('Règles d\'un jour à l\'autre') : t('Règles dans {a}–{b} j', { a: d1, b: d2 }); }
  }
  return `<span class="k">${isToday ? t('Jour') : esc(fmtDMs(m.dates[i]))}</span><span class="n">${i + 1}</span>${isToday && nx ? '' : `<span class="k">${isToday ? t('de ton cycle') : `<i class="kdot ${k}"></i>${esc(shortKind(k))}`}</span>`}${isToday ? (nx ? `<span class="dnext">${esc(nx)}</span>` : '') : `<button class="rback" data-a="ring-today">${t('Aujourd\'hui')}</button>`}`;
}
const shortKind = (k: Kind) => ({ period: t('Règles'), predicted: t('Règles prévues'), follicular: t('Folliculaire'), fertile: t('Fertile'), ovulation: t('Ovulation'), luteal: t('Lutéale') } as Record<string, string>)[k] ?? '';

export function cycleRing(s: State, a: Analysis): string | null {
  const m = model(s, a);
  if (!m) return null;
  const i = selIndex(m);
  return wrap(ringSvg(m.kinds, m.todayIdx, i, m.todayIdx, true, t('Parcourir les jours du cycle')), discHtml(m, i));
}

/* ---------- Panneau du jour ---------- */
function usual(s: State, a: Analysis, d: string): string[] {
  const cs = a.cycles.filter((c) => !c.excluded).slice(-6);
  if (cs.length < 2 || !a.lastStart || !a.center) return [];
  const cd = diff(a.lastStart, d) + 1, left = diff(d, a.center);
  const first = cd <= Math.round(a.len / 2);
  const count: Record<string, number> = {};
  for (const c of cs) {
    const ref = first ? addDays(c.start, cd - 1) : addDays(c.next, -left);
    const seen = new Set<string>();
    for (let k = -1; k <= 1; k++) { const x = s.days[addDays(ref, k)]; for (const v of x?.sym || []) seen.add('s:' + v); for (const v of x?.mood || []) seen.add('m:' + v); }
    seen.forEach((v) => { count[v] = (count[v] || 0) + 1; });
  }
  const need = Math.max(2, Math.ceil(cs.length / 2));
  return Object.entries(count).filter(([, n]) => n >= need).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k]) => (k[0] === 's' ? symLabel(k.slice(2)) : moodLabel(k.slice(2))));
}
function logged(x: Day | undefined): string[] {
  if (!x) return [];
  return [x.flow ? flowLabel(x.flow) : '', x.pain ? t('Douleur {p}', { p: painLabel(x.pain).toLowerCase() }) : '', ...(x.sym || []).map(symLabel), ...(x.mood || []).map(moodLabel), x.note ? t('une note') : ''].filter(Boolean);
}
function panelHtml(s: State, a: Analysis, m: Model, i: number) {
  const d = m.dates[i], k = m.kinds[i], T = today();
  const rel = d === T ? t('Aujourd\'hui') : d > T ? tn(diff(T, d), 'Dans {n} jour', 'Dans {n} jours') : tn(diff(d, T), 'Il y a {n} jour', 'Il y a {n} jours');
  const done = logged(s.days[d]);
  const us = d >= T ? usual(s, a, d) : [];
  const fertNote = (k === 'fertile' || k === 'ovulation') && a.fertileProvisional ? `<p class="small" style="margin:6px 0 0;color:var(--ink3)">${t('Fenêtre provisoire : elle s\'affinera après 2 cycles complets notés.')}</p>` : '';
  return `<div class="row between"><button class="iconbtn sm" data-a="ring-step" data-v="-1" aria-label="${t('Jour précédent')}" ${i === 0 ? 'disabled' : ''}>${icon('left', 18)}</button>
      <p class="pdate"><b>${esc(fmtLong(d))}</b><span>${esc(rel)}</span></p>
      <button class="iconbtn sm" data-a="ring-step" data-v="1" aria-label="${t('Jour suivant')}" ${i === m.dates.length - 1 ? 'disabled' : ''}>${icon('right', 18)}</button></div>
    <h3 class="ptitle"><i class="kdot ${k}"></i>${esc(KIND_NAME()[k])}</h3>
    <p class="small" style="margin:0">${esc(KIND_TEXT()[k] || '')}</p>${fertNote}
    ${done.length ? `<p class="plab">${t('Noté ce jour-là')}</p><div class="chips">${done.map((x) => `<span class="chip sm">${esc(x)}</span>`).join('')}</div>` : ''}
    ${us.length ? `<p class="plab">${t('Souvent à ce moment de ton cycle')}</p><div class="chips">${us.map((x) => `<span class="chip sm">${esc(x)}</span>`).join('')}</div>` : ''}
    <div class="row between" style="margin-top:10px">${d <= T ? `<button class="link" data-a="open" data-sheet="day" data-date="${d}">${d === T ? t('Noter aujourd\'hui') : t('Compléter ce jour')}</button>` : '<span></span>'}<button class="link" style="color:var(--ink2);font-weight:500" data-a="open" data-sheet="info" data-page="phases">${t('Le cycle expliqué')}</button></div>`;
}
export function dayPanel(s: State, a: Analysis): string {
  const m = model(s, a);
  if (!m) return '';
  const hint = !s.settings.ringHint ? `<p class="small center rhint">${t('Fais glisser ton doigt sur le cercle')}</p>` : '';
  return `${hint}<section class="card glass daypanel" id="dpanel" aria-live="polite">${panelHtml(s, a, m, selIndex(m))}</section>`;
}

/* ---------- Gestes : glisser sur l'anneau, flèches, clavier ---------- */
let drag: { m: Model; i: number } | null = null;
function idxFromEvent(svg: SVGSVGElement, ev: PointerEvent, n: number) {
  const r = svg.getBoundingClientRect();
  const x = ev.clientX - (r.left + r.width / 2), y = ev.clientY - (r.top + r.height / 2);
  let ang = Math.atan2(y, x) + Math.PI / 2;
  if (ang < 0) ang += 2 * Math.PI;
  return { i: Math.min(n - 1, Math.floor((ang / (2 * Math.PI)) * n)), dist: Math.hypot(x, y) / (r.width / VB) };
}
function live(m: Model, i: number) {
  const svg = document.querySelector<SVGSVGElement>('#ring svg');
  const disc = document.getElementById('rdisc'), panel = document.getElementById('dpanel');
  if (!svg || !disc) return;
  const k = m.kinds[i];
  const g = svg.querySelector('#rsel');
  if (g) { if (i === m.todayIdx) g.innerHTML = ''; else { const [x, y] = pos(i, m.kinds.length); g.innerHTML = `${sphere(x, y, 16, SPHERE_FILL[k] || 'url(#sPlain)')}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="none" stroke="#fff" stroke-width="2.5"/>`; } }
  disc.innerHTML = discHtml(m, i);
  if (panel) panel.innerHTML = panelHtml(S.state, S.a, m, i);
  svg.setAttribute('aria-valuenow', String(i + 1));
}
document.addEventListener('pointerdown', (ev) => {
  const svg = (ev.target as Element).closest?.('#ring svg.rint') as SVGSVGElement | null;
  if (!svg || !S.state) return;
  const m = model(S.state, S.a);
  if (!m) return;
  const { i, dist } = idxFromEvent(svg, ev, m.kinds.length);
  if (dist < R - W / 2 - 22) return; // le centre garde son propre bouton
  ev.preventDefault();
  svg.setPointerCapture(ev.pointerId);
  drag = { m, i };
  document.getElementById('ring')?.classList.add('scrub');
  live(m, i);
  try { navigator.vibrate?.(6); } catch {}
});
document.addEventListener('pointermove', (ev) => {
  if (!drag) return;
  const svg = document.querySelector<SVGSVGElement>('#ring svg');
  if (!svg) return;
  const { i } = idxFromEvent(svg, ev, drag.m.kinds.length);
  if (i !== drag.i) { drag.i = i; live(drag.m, i); try { navigator.vibrate?.(3); } catch {} }
});
const endDrag = () => {
  if (!drag) return;
  const { m, i } = drag;
  drag = null;
  S.ringSel = i === m.todayIdx ? '' : m.dates[i];
  if (!S.state.settings.ringHint) { S.state.settings.ringHint = true; import('./store.ts').then((st) => st.save(S.state)); }
  render();
};
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
document.addEventListener('keydown', (ev) => {
  const svg = (ev.target as Element).closest?.('#ring svg.rint');
  if (!svg || (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight' && ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown')) return;
  ev.preventDefault();
  step(ev.key === 'ArrowLeft' || ev.key === 'ArrowDown' ? -1 : 1);
  requestAnimationFrame(() => (document.querySelector('#ring svg') as HTMLElement | null)?.focus());
});
function step(dir: number) {
  const m = model(S.state, S.a);
  if (!m) return;
  const i = Math.max(0, Math.min(m.dates.length - 1, selIndex(m) + dir));
  S.ringSel = i === m.todayIdx ? '' : m.dates[i];
  render();
}
on('ring-step', (el) => step(Number(el.dataset.v)));
on('ring-today', () => { S.ringSel = ''; render(); });

/* ---------- Relief : l'anneau s'incline un peu avec le téléphone (ou la souris) ---------- */
let tiltRaf = 0, tx = 0, ty = 0;
const applyTilt = () => { tiltRaf = 0; const el = document.querySelector<HTMLElement>('#ring .tilt'); if (el) el.style.transform = `rotateX(${ty.toFixed(2)}deg) rotateY(${tx.toFixed(2)}deg)`; };
const setTilt = (x: number, y: number) => { tx = Math.max(-9, Math.min(9, x)); ty = Math.max(-9, Math.min(9, y)); if (!tiltRaf) tiltRaf = requestAnimationFrame(applyTilt); };
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  window.addEventListener('deviceorientation', (e) => { if (drag || e.beta === null || e.gamma === null) return; setTilt((e.gamma || 0) / 4, -((e.beta || 0) - 45) / 6); });
  document.addEventListener('pointermove', (e) => { if (drag || e.pointerType !== 'mouse') return; const el = document.getElementById('ring'); if (!el) return; const r = el.getBoundingClientRect(); setTilt(((e.clientX - r.left) / r.width - 0.5) * 12, -((e.clientY - r.top) / r.height - 0.5) * 12); });
}

/* ---------- Les autres situations : même anneau en relief, sans exploration ---------- */
export function packRing(a: Analysis): string {
  const k = a.pack!;
  const kinds: Kind[] = Array.from({ length: 28 }, (_, i) => (i < k.active ? 'active' : 'break'));
  const disc = k.inBreak ? `<span class="k">${t('Semaine')}</span><span class="n sm">${t('de pause')}</span><span class="k">${t('jour {n}', { n: k.day - k.active })}</span>` : `<span class="k">${t('Comprimé')}</span><span class="n">${k.day}</span><span class="k">${t('sur {n}', { n: k.active })}</span>`;
  return wrap(ringSvg(kinds, k.day - 1, null, k.day - 1, false, ''), disc);
}
export function weeksRing(w: number | null, label: string, total = 41): string {
  const kinds: Kind[] = Array.from({ length: total }, (_, i) => (w !== null && i < w ? 'week' : 'none'));
  const disc = w !== null ? `<span class="k">${t('Semaine')}</span><span class="n">${w}</span><span class="k">${label}</span>` : `<span class="n sm">${label}</span>`;
  return wrap(ringSvg(kinds, w !== null ? Math.min(total - 1, Math.max(0, w - 1)) : null, null, null, false, ''), disc);
}
export function plainRing(disc: string): string {
  return wrap(ringSvg(Array.from({ length: 28 }, () => 'none' as Kind), null, null, null, false, ''), disc);
}
void openSheet;

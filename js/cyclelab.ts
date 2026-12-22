// « Le cycle, jour par jour » (0.75, gratuit) : un schéma vivant (utérus, ovaires, hormones) qu'on fait défiler au doigt.
// Dessins maison, courbe type recalée sur la durée de cycle de la personne. Rien n'est redessiné hors de la fiche
// pendant le défilement : seules les parties mobiles du schéma changent, pour rester fluide.
// Repères : Reed & Carr, « The Normal Menstrual Cycle and the Control of Ovulation » (Endotext, NCBI) ; Wilcox 1995 (fenêtre fertile).
import { S, on, onInput, sheetView } from './app.ts';
import { addDays, clamp, diff, esc } from './core.ts';
import { icon } from './icons.ts';
import { t, fmtDM } from './i18n.ts';
import { moodLabel, symLabel } from './labels.ts';
import { HORMONAL } from './model.ts';
import { hormones, usualKeys } from './ringtouch.ts';
import { phaseKnown } from './when.ts';

interface Model { len: number; ov: number; per: number } // durée du cycle, jour d'ovulation (1 = premier jour des règles), durée des règles
function model(): Model {
  const a = S.a, own = a.kind === 'normal' && a.lastStart && phaseKnown(S.state, a);
  const len = own ? clamp(a.len, 18, 100) : 28;
  const ov = own && a.ovulation ? clamp(diff(a.lastStart!, a.ovulation.from) + Math.round(diff(a.ovulation.from, a.ovulation.to) / 2) + 1, 8, len - 9) : len - 13;
  return { len, ov, per: clamp(own ? a.periodLen : 5, 2, 8) };
}
const ease = (x: number) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Moment du cycle : 0 premiers jours … 7 veille des règles. */
function stage(m: Model, d: number) {
  if (d <= Math.min(2, m.per)) return 0;
  if (d <= m.per) return 1;
  if (d < m.ov - 5) return 2;
  if (d < m.ov) return 3;
  if (d < m.ov + 1) return 4;
  if (d < m.ov + 4) return 5;
  return d < m.len - 4 ? 6 : 7;
}
const STAGES = (): [string, string, string][] => [
  [t('Début des règles'), t('Sans grossesse, les hormones chutent : la muqueuse de l\'utérus se détache et s\'écoule. L\'utérus se contracte pour l\'aider à sortir.'), t('Crampes, fatigue, mal de dos : c\'est souvent le moment le plus inconfortable.')],
  [t('Fin des règles'), t('Le saignement diminue. Dans les ovaires, plusieurs follicules commencent déjà à grandir.'), t('Les crampes s\'apaisent, l\'énergie revient peu à peu.')],
  [t('Un follicule prend de l\'avance'), t('Un follicule devient dominant et fabrique des œstrogènes. La muqueuse de l\'utérus se reconstruit et s\'épaissit.'), t('Beaucoup de personnes se sentent plus en forme et de meilleure humeur.')],
  [t('L\'ovulation approche'), t('Les œstrogènes atteignent leur pic. La glaire devient claire et filante : les spermatozoïdes peuvent y survivre jusqu\'à 5 jours.'), t('Pertes plus abondantes, libido parfois plus forte.')],
  [t('Ovulation'), t('Un pic de LH, l\'hormone qui déclenche l\'ovulation, fait libérer l\'ovule. La trompe le recueille. Il ne vit que 12 à 24 heures.'), t('Certaines personnes sentent une petite douleur d\'un côté du ventre.')],
  [t('Le voyage de l\'ovule'), t('Le follicule vide devient le corps jaune et fabrique de la progestérone. L\'ovule avance vers l\'utérus ; sans fécondation, il disparaît.'), t('La température au réveil monte légèrement, de 0,2 à 0,5 °C.')],
  [t('Phase lutéale'), t('La progestérone est au plus haut : la muqueuse est épaisse, prête à accueillir une grossesse.'), t('Plus de calme ou plus de fatigue, digestion parfois ralentie.')],
  [t('Avant les règles'), t('Sans grossesse, le corps jaune s\'éteint. Œstrogènes et progestérone chutent : la muqueuse va bientôt se détacher.'), t('Seins sensibles, ballonnements, irritabilité : le syndrome prémenstruel, s\'il existe chez toi, se montre ici.')],
];

/* ---------- Le schéma ---------- */
// Trajet de l'ovule : de l'ovaire de droite au fond de l'utérus, par la trompe.
const PATH = 'M262 104C274 84 268 58 240 54C214 50 200 58 184 70';
const OVARY_R = { x: 248, y: 122 }, OVARY_L = { x: 72, y: 122 };
function parts(m: Model, d: number) {
  const bleed = d <= m.per + 0.5 ? clamp(1 - (d - 1) / m.per, 0.15, 1) : 0;
  // Épaisseur de la muqueuse : se détache pendant les règles, se reconstruit, maximale en phase lutéale.
  const end = d < m.per + 1 ? mix(0.85, 0.16, ease((d - 1) / m.per)) : d < m.ov ? mix(0.16, 0.72, ease((d - m.per - 1) / Math.max(1, m.ov - m.per - 1))) : d < m.len - 2 ? mix(0.72, 1, ease((d - m.ov) / 5)) : mix(1, 0.85, ease((d - m.len + 2) / 2));
  const fol = d < m.ov ? mix(2.2, 11, ease((d - 3) / Math.max(1, m.ov - 3))) : 0;
  const small = d < m.ov ? clamp(1 - (d - m.per - 2) / 5, 0.25, 1) : 0.35;
  const lut = d >= m.ov + 0.4 ? (d < m.ov + 7 ? mix(4, 10, ease((d - m.ov) / 4)) : mix(10, 3.5, ease((d - m.ov - 7) / Math.max(1, m.len - m.ov - 7)))) : 0;
  const trip = d >= m.ov && d <= m.ov + 5 ? (d - m.ov) / 5 : -1;
  const mucus = clamp(1 - Math.abs(d - (m.ov - 1)) / 4, 0, 1);
  return { bleed, end, fol, small, lut, trip, mucus };
}
let pathEl: SVGPathElement | null = null;
/** Point du trajet de l'ovule (0 à 1). */
function onPath(k: number) {
  if (!pathEl) { pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pathEl.setAttribute('d', PATH); }
  return pathEl.getPointAtLength(pathEl.getTotalLength() * k);
}
function scene(m: Model, d: number): string {
  const p = parts(m, d);
  const w = 4 + p.end * 13; // demi-largeur de la muqueuse
  const drops = p.bleed ? [0, 1, 2].map((i) => { const y = ((d * 1.7 + i / 3) % 1) * 16; return `<path d="M${160 + (i - 1) * 5} ${186 + y}c3 4 4.5 6 4.5 8.5a4.5 4.5 0 0 1-9 0c0-2.5 1.500-4.500 4.500-8.500Z" fill="var(--rose)" opacity="${(p.bleed * (1 - y / 20)).toFixed(2)}"/>`; }).join('') : '';
  const egg = p.trip >= 0 ? (() => { const q = onPath(p.trip); const live = d < m.ov + 1; return `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="9" fill="var(--lilac)" opacity="${live ? 0.25 : 0}"/><circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="4.6" fill="#fff" stroke="var(--lilac)" stroke-width="2.400" opacity="${live ? 1 : clamp(1 - (p.trip - 0.2) / 0.8, 0, 1).toFixed(2)}"/>`; })() : '';
  return `<path d="M160 70C${160 - w * 1.7} 66 ${160 - w * 2.1} 82 ${160 - w * 1.5} 104C${160 - w} 124 ${160 - w * 0.5} 138 158 150L162 150C${160 + w * 0.5} 138 ${160 + w} 124 ${160 + w * 1.5} 104C${160 + w * 2.1} 82 ${160 + w * 1.7} 66 160 70Z" fill="var(--rose)" opacity="${(0.45 + p.end * 0.4).toFixed(2)}"/>
    ${p.bleed ? `<path d="M160 96L158.500 184H161.500Z" fill="var(--rose)" opacity="${p.bleed.toFixed(2)}"/>` : ''}${drops}
    ${p.mucus > 0.05 ? `<path d="M156 152q-3 12 1 20t0 16M164 152q3 12-1 20t0 16" fill="none" stroke="var(--lilac)" stroke-width="2" stroke-linecap="round" opacity="${(p.mucus * 0.8).toFixed(2)}"/>` : ''}
    ${[[-9, 3, 3], [-2, 9, 2.4], [8, 7, 2.800]].map(([x, y, r]) => `<circle cx="${OVARY_R.x + x}" cy="${OVARY_R.y + y}" r="${(r * (0.6 + p.small * 0.6)).toFixed(1)}" class="cl-f" opacity="${p.small.toFixed(2)}"/>`).join('')}
    ${p.fol ? `<circle cx="${OVARY_R.x + 6}" cy="${OVARY_R.y - 6}" r="${p.fol.toFixed(1)}" class="cl-f big"/>${p.fol > 5 ? `<circle cx="${OVARY_R.x + 7.500}" cy="${OVARY_R.y - 4}" r="2.200" fill="var(--lilac)"/>` : ''}` : ''}
    ${p.lut ? `<circle cx="${OVARY_R.x + 4}" cy="${OVARY_R.y - 3}" r="${p.lut.toFixed(1)}" fill="#E9B84E" opacity=".9"/><circle cx="${OVARY_R.x + 4}" cy="${OVARY_R.y - 3}" r="${(p.lut * 0.42).toFixed(1)}" fill="#F7DE9E"/>` : ''}
    ${egg}`;
}
const STATIC = `<g class="cl-body">
  <path d="M138 78C110 56 84 48 62 58C44 66 40 86 52 100" class="cl-tube"/><path d="M182 78C210 56 236 48 258 58C276 66 280 86 268 100" class="cl-tube"/>
  <path d="M160 48C190 46 206 60 203 82C200 108 182 122 178 144L177 192H143L142 144C138 122 120 108 117 82C114 60 130 46 160 48Z" class="cl-ut"/>
  <path d="M52 100l-7 5M52 100l-1 9M52 100l6 7M268 100l7 5M268 100l1 9M268 100l-6 7" class="cl-fim"/>
  <ellipse cx="${OVARY_L.x}" cy="${OVARY_L.y}" rx="23" ry="16" class="cl-ov"/><ellipse cx="${OVARY_R.x}" cy="${OVARY_R.y}" rx="24" ry="17.500" class="cl-ov"/></g>
  ${[[-7, 2, 2.4], [3, 5, 2], [7, -4, 2.6]].map(([x, y, r]) => `<circle cx="${OVARY_L.x + x}" cy="${OVARY_L.y + y}" r="${r}" class="cl-f" opacity=".5"/>`).join('')}`;

/** Ce que la personne note souvent autour de ce jour. */
function mine(d: number): string {
  const a = S.a;
  if (a.kind !== 'normal' || !a.lastStart) return '';
  const ks = usualKeys(S.state, a, addDays(a.lastStart, Math.round(d) - 1)).slice(0, 4);
  return ks.length ? `<p class="cl-me">${icon('heart', 16)}<span><b>${t('Toi, autour de ce jour :')}</b> ${esc(ks.map((k) => (k[0] === 's' ? symLabel(k.slice(2)) : moodLabel(k.slice(2)))).join(', '))}</span></p>` : '';
}
function info(m: Model, d: number): string {
  const [title, body, feel] = STAGES()[stage(m, d)];
  // L'ovulation est une fourchette partout ailleurs ; le schéma, lui, doit choisir un jour : on le dit.
  const a = S.a, o = a.kind === 'normal' && a.lastStart && phaseKnown(S.state, a) ? a.ovulation : null, day = o ? addDays(a.lastStart!, Math.floor(d) - 1) : '';
  const about = o && day >= addDays(o.from, -1) && day <= addDays(o.to, 2) ? `<p class="small">${t('Chez toi, l\'ovulation est estimée entre le {a} et le {b} : le jour montré ici est un exemple.', { a: fmtDM(o.from), b: fmtDM(o.to) })}</p>` : '';
  return `<h3>${title}</h3><p>${body}</p>${about}<p class="cl-feel"><b>${t('Ce que tu peux ressentir :')}</b> ${feel}</p>${mine(d)}`;
}
const cursor = (m: Model, d: number) => hormones(m.len, m.ov - 1).x(d - 1).toFixed(1);

sheetView('cyclelab', (sh) => {
  stop();
  const m = model(), a = S.a;
  const now = a.kind === 'normal' && a.cycleDay !== null && a.cycleDay <= m.len ? a.cycleDay : null;
  const d: number = sh.d ?? now ?? 1;
  sh.d = d;
  const h = hormones(m.len, m.ov - 1);
  const pill = HORMONAL.includes(S.state.profile.contra) || S.state.profile.mode === 'hormone';
  return `<h2>${t('Le cycle, jour par jour')}</h2>
    <div class="cl-head"><span class="cl-day" id="cl-day">${t('Jour {n}', { n: Math.floor(d) })}</span>${now ? `<button class="link" data-a="cl-now" data-v="${now}">${t('Aujourd\'hui')}</button>` : ''}</div>
    <svg class="cl-svg" viewBox="22 40 276 170" role="img" aria-label="${t('Schéma de l\'utérus et des ovaires au fil du cycle')}">${STATIC}<g id="cl-scene">${scene(m, d)}</g></svg>
    <svg class="cl-horm" viewBox="0 0 ${h.W} ${h.H}" width="100%" aria-hidden="true"><rect x="${h.x(0)}" y="0" width="${(h.x(m.per - 1) - h.x(0)).toFixed(1)}" height="${h.H}" rx="6" fill="var(--rose)" opacity=".12"/><rect x="${h.x(m.ov - 6).toFixed(1)}" y="0" width="${(h.x(m.ov) - h.x(m.ov - 6)).toFixed(1)}" height="${h.H}" rx="6" fill="var(--lilac)" opacity=".14"/>${h.svg}<line id="cl-cur" x1="${cursor(m, d)}" x2="${cursor(m, d)}" y1="1" y2="${h.H - 1}" class="hNow"/></svg>
    <div class="cl-ctl"><button class="iconbtn" id="cl-play" data-a="cl-play" aria-label="${t('Lancer l\'animation')}">${PLAY}</button><input type="range" id="cl-range" min="1" max="${m.len}" step="1" value="${Math.round(d)}" data-in="cl-range" aria-label="${t('Jour du cycle')}" aria-valuetext="${t('Jour {n}', { n: Math.floor(d) })}"></div>
    <p class="hleg small"><span><i class="hE"></i>${t('Œstrogènes')}</span><span><i class="hP"></i>${t('Progestérone')}</span><span><i class="hL"></i>${t('LH')}</span></p>
    <section class="card glass cl-info" id="cl-info" aria-live="polite">${info(m, d)}</section>
    <p class="small">${pill ? t('Ce schéma montre un cycle sans traitement hormonal. Avec le tien, il peut être très différent : selon la méthode, l\'ovulation peut être bloquée.') : a.kind === 'normal' && a.lastStart && phaseKnown(S.state, a) ? t('Recalé sur ta durée de cycle ({n} jours). Schéma simplifié et courbe type : ce ne sont pas tes valeurs.', { n: m.len }) : t('Exemple d\'un cycle de 28 jours. Schéma simplifié et courbe type : chaque corps varie.')}</p>
    <button class="btn soft" data-a="open" data-sheet="info" data-page="phases">${icon('book', 18)} ${t('Lire l\'article')}</button>`;
});
const PLAY = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.500v13a1 1 0 0 0 1.500.86l10.500-6.500a1 1 0 0 0 0-1.720L9.500 4.640A1 1 0 0 0 8 5.500Z"/></svg>';
const PAUSE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.500" y="5" width="4" height="14" rx="1.500"/><rect x="13.500" y="5" width="4" height="14" rx="1.500"/></svg>';

let raf = 0, shown = -1;
function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  const b = document.getElementById('cl-play');
  if (b) { b.innerHTML = PLAY; b.setAttribute('aria-label', t('Lancer l\'animation')); }
  document.getElementById('cl-info')?.setAttribute('aria-live', 'polite');
}
/** Met à jour seulement ce qui bouge. */
function draw(m: Model, d: number, slider = true) {
  const g = document.getElementById('cl-scene');
  if (!g) { stop(); return; }
  const sh = S.sheets[S.sheets.length - 1]; if (sh) sh.d = d;
  g.innerHTML = scene(m, d);
  const c = document.getElementById('cl-cur'); c?.setAttribute('x1', cursor(m, d)); c?.setAttribute('x2', cursor(m, d));
  const lab = t('Jour {n}', { n: Math.floor(d) });
  document.getElementById('cl-day')!.textContent = lab;
  const r = document.getElementById('cl-range') as HTMLInputElement | null;
  if (r) { if (slider) r.value = String(d); r.setAttribute('aria-valuetext', lab); }
  if (Math.floor(d) !== shown) { shown = Math.floor(d); const el = document.getElementById('cl-info'); const html = info(m, d); if (el && el.innerHTML !== html) el.innerHTML = html; }
}
onInput('cl-range', (el) => { stop(); shown = -1; draw(model(), Number((el as HTMLInputElement).value), false); });
on('cl-now', (el) => { stop(); shown = -1; draw(model(), Number(el.dataset.v)); });
on('cl-play', (el) => {
  if (raf) { stop(); return; }
  const m = model();
  let d = Number((document.getElementById('cl-range') as HTMLInputElement).value), last = 0;
  if (d >= m.len - 0.2) d = 1;
  el.innerHTML = PAUSE; document.getElementById('cl-info')?.setAttribute('aria-live', 'off'); el.setAttribute('aria-label', t('Mettre en pause'));
  shown = -1;
  const step = (ts: number) => {
    if (!document.getElementById('cl-scene')) { raf = 0; return; }
    d += last ? Math.min(0.1, (ts - last) / 1000) * 1.500 : 0; // un jour toutes les 0,7 s
    last = ts;
    if (d >= m.len) { draw(m, m.len); stop(); return; }
    draw(m, d);
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
});

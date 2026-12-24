// Nacre+ (0.17.0, nuit du 2026-12-21) : l'offre payante, faite seulement de fonctions NOUVELLES.
// Règle : une fonction gratuite aujourd'hui ne deviendra jamais payante.
// Pas de paiement pour l'instant (l'app ne fait aucun appel réseau) : un réglage de test active Nacre+.
import { beforeOnly, noCyc } from './bleeds.ts';
import { S, on, sheetView, commit, openSheet, render } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtDMs, colon } from './i18n.ts';
import { symLabel } from './labels.ts';
import { BLEED } from './model.ts';
import { ovuKnown } from './when.ts';
import { periodScore } from './flow.ts';
import type { Period } from './cycles.ts';

export const isPlus = () => !!S.state?.settings.plus;

/** Ce que contient Nacre+ (affiché dans la fiche, dans l'ordre). */
export const PLUS_FEATURES = () => [
  { ic: 'sun', title: t('Couleurs de l\'app'), sub: t('Cinq ambiances : Perle, Lagon, Sauge, Aurore, Nuit') },
  { ic: 'history', title: t('Comparer mes cycles sur 2 ans'), sub: t('Un symptôme mis en évidence, la courbe de ton flux (les 6 derniers cycles restent gratuits)') },
  { ic: 'spark', title: t('Bilan du cycle'), sub: t('À la fin de chaque cycle : ce qui a changé, ce qui revient') },
  { ic: 'pulse', title: t('Ce qui va avec quoi'), sub: t('Liens entre sommeil, stress, étiquettes et symptômes') },
  { ic: 'calendar', title: t('Mes moments'), sub: t('Vacances, compétition, examen : savoir à l\'avance si tes règles risquent de tomber dessus') },
  { ic: 'file', title: t('Carnet de consultation'), sub: t('Tes questions prêtes avant un rendez-vous, et ce qu\'on t\'a dit après') },
  { ic: 'pill', title: t('Avant / après'), sub: t('Tes cycles avant et après un traitement ou une nouvelle contraception') },
  { ic: 'temp', title: t('Courbe de température détaillée'), sub: t('Ligne de base, mesures exclues, glaire et tests, cycles précédents, export en image') },
  { ic: 'print', title: t('Rapport complet'), sub: t('Plus de cycles, symptômes par phase, courbes') },
];

/** Petit badge « Nacre+ ». */
export const plusBadge = () => `<span class="plusb">${t('Nacre+')}</span>`;
/** Carte qui remplace une fonction Nacre+ quand elle n'est pas active. */
export const plusLock = (title: string, sub: string) => `<button class="card glass pluslock" data-a="open" data-sheet="plus">
  <span class="plk">${icon('lock', 18)}</span><span class="lt"><b>${esc(title)} ${plusBadge()}</b><small>${esc(sub)}</small></span>${icon('chev', 18, 'chev')}</button>`;

sheetView('plus', () => {
  const on_ = isPlus();
  return `<div class="plushero"><span class="plusgem" aria-hidden="true"></span><h2>${t('Nacre+')}</h2>
    <p class="muted">${t('Des fonctions en plus pour aller plus loin. Tout reste sur ton téléphone, chiffré, sans pub.')}</p></div>
  <div class="list glass">${PLUS_FEATURES().map((f) => `<div class="li">${icon(f.ic)}<span class="lt"><b>${f.title}</b><small>${f.sub}</small></span>${on_ ? icon('check', 18) : ''}</div>`).join('')}</div>
  <p class="small" style="margin:12px 2px">${t('Promesse : ce qui est gratuit aujourd\'hui le restera toujours. Nacre+ ne contient que des fonctions nouvelles.')}</p>
  ${on_
    ? `<p class="small center" style="color:var(--mint-tx);font-weight:600">${t('Nacre+ est activé sur ce téléphone.')}</p><button class="btn soft" data-a="plus-off">${t('Désactiver (test)')}</button>`
    : `<button class="btn" data-a="plus-on">${t('Essayer Nacre+')}</button><p class="small center muted" style="margin-top:8px">${t('Version de test : gratuit pendant le développement de l\'app.')}</p>`}
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});
on('plus-on', () => commit((s) => { s.settings.plus = true; }));
on('plus-off', () => commit((s) => { s.settings.plus = false; s.settings.palette = 'perle'; }));

/* ---------- Couleurs de l'app ---------- */
export const PALETTES = () => [
  { k: 'perle', name: t('Perle'), a: '#CF6585', b: '#8F76DA' },
  { k: 'lagon', name: t('Lagon'), a: '#E0675E', b: '#2E9C9A' },
  { k: 'sauge', name: t('Sauge'), a: '#C46A4E', b: '#5E8F6E' },
  { k: 'aurore', name: t('Aurore'), a: '#D2557A', b: '#C9921E' },
  { k: 'nuit', name: t('Nuit'), a: '#D35D8A', b: '#4F7BD9' },
];
export function paletteRow() {
  const cur = S.state.settings.palette || 'perle';
  const plus = isPlus();
  return `<div class="pals">${PALETTES().map((p) => `<button class="pal" data-a="${plus || p.k === 'perle' ? 'set-pal' : 'open'}" data-sheet="plus" data-v="${p.k}" aria-pressed="${cur === p.k}">
    <span class="pdisc" style="background:conic-gradient(${p.a} 0 50%, ${p.b} 50% 100%)">${!plus && p.k !== 'perle' ? icon('lock', 14) : ''}</span><small>${p.name}</small></button>`).join('')}</div>`;
}
on('set-pal', (el) => commit((s) => { s.settings.palette = el.dataset.v as any; }));

/* ---------- Comparer mes cycles ---------- */
type Cell = 'p' | 'f' | 's' | '';
function cycleCells(start: string, len: number): { cells: Cell[]; sym: number[] } {
  const s = S.state;
  const cells: Cell[] = [], sym: number[] = [];
  for (let i = 0; i < len; i++) {
    const x = s.days[addDays(start, i)];
    cells.push(x?.flow && BLEED.includes(x.flow) ? 'p' : x?.flow === 'spotting' ? 's' : '');
    sym.push((x?.sym?.length || 0) + (x?.pain ? 1 : 0));
  }
  return { cells, sym };
}
/** Score de flux (PBAC) des règles de chaque cycle, du plus ancien au plus récent : voir si les règles deviennent plus abondantes. */
function flowTrend(cs: { start: string; period: Period }[]): string {
  const pts = [...cs].reverse().map((c) => ({ d: c.start, n: periodScore(S.state, c.period) })).filter((p): p is { d: string; n: number } => p.n !== null);
  if (pts.length < 2) return '';
  const W = 300, H = 110, max = Math.max(120, ...pts.map((p) => p.n));
  const x = (i: number) => 16 + (i / (pts.length - 1)) * (W - 32), y = (v: number) => H - 18 - (v / max) * (H - 30);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.n).toFixed(1)}`).join(' ');
  return `<section class="card glass" style="margin-top:14px"><h3>${t('Score de flux par règles')}</h3>
    <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${t('Score de flux des dernières règles')}">
      <line x1="10" x2="${W - 10}" y1="${y(100).toFixed(1)}" y2="${y(100).toFixed(1)}" stroke="var(--danger)" stroke-dasharray="4 4" opacity=".6"/>
      <text x="10" y="${(y(100) - 4).toFixed(1)}" font-size="9" fill="var(--danger)">100</text>
      <path d="${path}" fill="none" stroke="var(--rose)" stroke-width="2"/>
      ${pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.n).toFixed(1)}" r="3.5" fill="${p.n >= 100 ? 'var(--danger)' : 'var(--rose)'}"/><text x="${x(i).toFixed(1)}" y="${H - 4}" font-size="9" fill="var(--ink3)" text-anchor="middle">${esc(fmtDMs(p.d))}</text>`).join('')}
    </svg>
    <p class="small">${t('À partir des protections comptées dans la fiche du jour. 100 ou plus est un repère de règles abondantes : parles-en si c\'est souvent le cas.')}</p></section>`;
}
on('cmp-span', (el) => { const sh = S.sheets[S.sheets.length - 1]; sh.span = Number(el.dataset.v); render(); });

sheetView('compare', (sh) => {
  const a = noCyc(S.state, S.a) ? { ...beforeOnly(S.state, S.a), lastStart: null } : S.a; // contraception sans cycle : seuls ceux d'avant se comparent
  // Gratuit : les 6 derniers cycles. Nacre+ : 8 cycles ou 2 ans, filtre par symptôme, courbe du score de flux.
  const plus = isPlus();
  const span = !plus ? 6 : sh.span === 24 ? 24 : 8; // 8 derniers cycles, ou la frise de 2 ans (environ 24 cycles)
  const cs = a.cycles.slice(-span).reverse();
  const rows = [...(a.lastStart && a.cycleDay && a.cycleDay <= 90 ? [{ start: a.lastStart, length: a.cycleDay, cur: true, excluded: false, ovu: false }] : []), ...cs.map((c) => ({ start: c.start, length: c.length, cur: false, excluded: c.excluded, ovu: ovuKnown(S.state, c) }))];
  const maxL = Math.max(28, ...rows.map((r) => r.length));
  const focus = plus ? sh.sym || '' : '';
  // Symptômes notés au moins une fois dans ces cycles, pour filtrer.
  const symCount: Record<string, number> = {};
  for (const r of rows) for (let i = 0; i < r.length; i++) for (const v of S.state.days[addDays(r.start, i)]?.sym || []) symCount[v] = (symCount[v] || 0) + 1;
  const syms = Object.entries(symCount).sort((x, y) => y[1] - x[1]).slice(0, 6);
  const grid = rows.map((r) => {
    const { cells } = cycleCells(r.start, r.length);
    const dots = cells.map((c, i) => {
      const x = S.state.days[addDays(r.start, i)];
      const hit = focus ? x?.sym?.includes(focus) : false;
      const ov = r.ovu && !c && i === r.length - 14; // ovulation estimée : environ 14 jours avant les règles suivantes
      return `<i class="cc ${c}${ov ? ' o' : ''}${hit ? ' hit' : ''}${r.cur && i === r.length - 1 ? ' now' : ''}"></i>`;
    }).join('');
    return `<div class="cmprow${r.excluded ? ' ex' : ''}" role="img" aria-label="${esc(`${fmtDMs(r.start)}${colon()} ${r.cur ? t('en cours') : tn(r.length, '{n} jour', '{n} jours')}, ${t('Durée des règles')} ${tn(cells.filter((c) => c === 'p').length, '{n} jour', '{n} jours')}`)}"><span class="cml"><b>${esc(fmtDMs(r.start))}</b><small>${r.cur ? t('en cours') : tn(r.length, '{n} jour', '{n} jours')}</small></span>
      <span class="cmcells" style="grid-template-columns:repeat(${maxL},1fr)">${dots}</span></div>`;
  }).join('');
  const lens = cs.filter((c) => !c.excluded && !c.flagged).map((c) => c.length);
  const pl = cs.filter((c) => !c.excluded && !c.flagged).map((c) => c.period.len);
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((p, c) => p + c, 0) / xs.length) : 0);
  const spread = lens.length ? Math.max(...lens) - Math.min(...lens) : 0;
  return `<h2>${t('Comparer mes cycles')}</h2>
  <p class="muted" style="margin-top:4px">${t('Chaque ligne est un cycle, aligné sur le jour 1. Les plus récents en haut.')}</p>
  ${plus && a.cycles.length > 8 ? `<div class="seg" style="margin:10px 0 2px"><button data-a="cmp-span" data-v="8" aria-pressed="${span === 8}">${t('8 derniers cycles')}</button><button data-a="cmp-span" data-v="24" aria-pressed="${span === 24}">${t('2 ans')}</button></div>` : ''}
  ${rows.length < 2 ? `<p class="card glass small">${t('Il faut au moins un cycle complet pour comparer.')}</p>` : `
  <div class="card glass cmp">
    <div class="cmphead"><span></span><span class="cmscale" style="grid-template-columns:repeat(${maxL},1fr)">${[1, 7, 14, 21, 28, 35, 42].filter((n) => n <= maxL).map((n) => `<b style="grid-column:${n}">${n}</b>`).join('')}</span></div>
    ${grid}
    <p class="small cmleg"><span><i class="cc p"></i>${t('Règles')}</span><span><i class="cc s"></i>${t('Traces de sang')}</span>${rows.some((r) => r.ovu) ? `<span><i class="cc o"></i>${t('Ovulation estimée')}</span>` : ''}${focus ? `<span><i class="cc hit"></i>${esc(symLabel(focus))}</span>` : ''}</p>
  </div>
  ${plus ? flowTrend(cs) : `<button class="li plusmini" data-a="open" data-sheet="plus" style="margin-top:14px">${icon('spark')}<span class="lt"><b>${t('Aller plus loin')} ${plusBadge()}</b><small>${t('2 ans de cycles, un symptôme mis en évidence, la courbe de ton flux')}</small></span>${icon('chev', 18, 'chev')}</button>`}
  ${plus && syms.length ? `<p class="plab" style="margin:14px 2px 6px">${t('Montrer un symptôme')}</p><div class="chips">${syms.map(([k]) => `<button class="chip sm" data-a="cmp-sym" data-v="${esc(k)}" aria-pressed="${focus === k}">${esc(symLabel(k))}</button>`).join('')}</div>` : ''}
  ${lens.length ? `<div class="stats three" style="margin-top:14px">
    <div class="stat glass"><b>${avg(lens)}</b><span>${t('jours en moyenne')}</span></div>
    <div class="stat glass"><b>${spread}</b><span>${spread === 1 ? t('jour d\'écart max') : t('jours d\'écart max')}</span></div>
    <div class="stat glass"><b>${avg(pl)}</b><span>${t('jours de règles')}</span></div></div>
    <p class="small" style="margin-top:10px">${spread <= 7 ? t('Tes cycles sont réguliers : moins de 8 jours d\'écart entre le plus court et le plus long.') : spread <= 9 ? t('Tes cycles varient un peu, ce qui reste courant.') : t('Tes cycles varient de plus de 9 jours. C\'est fréquent à certaines périodes (stress, après une contraception, adolescence, périménopause). Si c\'est nouveau et que ça dure, parles-en à un ou une professionnelle de santé.')}</p>` : ''}`}
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});
on('cmp-sym', (el) => { const sh = S.sheets[S.sheets.length - 1]; sh.sym = sh.sym === el.dataset.v ? '' : el.dataset.v; render(); });

void diff; void today; void openSheet;

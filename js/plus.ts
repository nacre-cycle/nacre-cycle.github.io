// Nacre+ (0.17.0, nuit du 2026-12-21) : l'offre payante, faite seulement de fonctions NOUVELLES.
// Règle : une fonction gratuite aujourd'hui ne deviendra jamais payante.
// Pas de paiement pour l'instant (l'app ne fait aucun appel réseau) : un réglage de test active Nacre+.
import { S, on, sheetView, commit, openSheet, render } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtDMs } from './i18n.ts';
import { symLabel } from './labels.ts';
import { BLEED } from './model.ts';

export const isPlus = () => !!S.state?.settings.plus;

/** Ce que contient Nacre+ (affiché dans la fiche, dans l'ordre). */
export const PLUS_FEATURES = () => [
  { ic: 'sun', title: t('Couleurs de l\'app'), sub: t('Cinq ambiances : Perle, Lagon, Sauge, Aurore, Nuit') },
  { ic: 'history', title: t('Comparer mes cycles'), sub: t('Tes derniers cycles côte à côte, jour par jour') },
  { ic: 'spark', title: t('Bilan du cycle'), sub: t('À la fin de chaque cycle : ce qui a changé, ce qui revient') },
  { ic: 'pulse', title: t('Ce qui va avec quoi'), sub: t('Liens entre sommeil, stress, étiquettes et symptômes') },
  { ic: 'print', title: t('Rapport santé complet'), sub: t('Plus de cycles, symptômes par phase, courbes') },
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
    ? `<p class="small center" style="color:var(--mint);font-weight:600">${t('Nacre+ est activé sur ce téléphone.')}</p><button class="btn soft" data-a="plus-off">${t('Désactiver (test)')}</button>`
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
sheetView('compare', (sh) => {
  const a = S.a;
  if (!isPlus()) return `<h2>${t('Comparer mes cycles')}</h2>${plusLock(t('Comparer mes cycles'), t('Tes derniers cycles côte à côte, jour par jour'))}<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const cs = a.cycles.slice(-8).reverse();
  const rows = [...(a.lastStart && a.cycleDay ? [{ start: a.lastStart, length: a.cycleDay, cur: true, excluded: false }] : []), ...cs.map((c) => ({ start: c.start, length: c.length, cur: false, excluded: c.excluded }))];
  const maxL = Math.max(28, ...rows.map((r) => r.length));
  const focus = sh.sym || '';
  // Symptômes notés au moins une fois dans ces cycles, pour filtrer.
  const symCount: Record<string, number> = {};
  for (const r of rows) for (let i = 0; i < r.length; i++) for (const v of S.state.days[addDays(r.start, i)]?.sym || []) symCount[v] = (symCount[v] || 0) + 1;
  const syms = Object.entries(symCount).sort((x, y) => y[1] - x[1]).slice(0, 6);
  const grid = rows.map((r) => {
    const { cells } = cycleCells(r.start, r.length);
    const dots = cells.map((c, i) => {
      const x = S.state.days[addDays(r.start, i)];
      const hit = focus ? x?.sym?.includes(focus) : false;
      const ov = !r.cur && !c && i === r.length - 14; // ovulation estimée : environ 14 jours avant les règles suivantes
      return `<i class="cc ${c}${ov ? ' o' : ''}${hit ? ' hit' : ''}${r.cur && i === r.length - 1 ? ' now' : ''}"></i>`;
    }).join('');
    return `<div class="cmprow${r.excluded ? ' ex' : ''}"><span class="cml"><b>${esc(fmtDMs(r.start))}</b><small>${r.cur ? t('en cours') : tn(r.length, '{n} jour', '{n} jours')}</small></span>
      <span class="cmcells" style="grid-template-columns:repeat(${maxL},1fr)">${dots}</span></div>`;
  }).join('');
  const lens = cs.filter((c) => !c.excluded).map((c) => c.length);
  const pl = cs.filter((c) => !c.excluded).map((c) => c.period.len);
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((p, c) => p + c, 0) / xs.length) : 0);
  const spread = lens.length ? Math.max(...lens) - Math.min(...lens) : 0;
  return `<h2>${t('Comparer mes cycles')}</h2>
  <p class="muted" style="margin-top:4px">${t('Chaque ligne est un cycle, aligné sur le jour 1. Les plus récents en haut.')}</p>
  ${rows.length < 2 ? `<p class="card glass small">${t('Il faut au moins un cycle complet pour comparer.')}</p>` : `
  <div class="card glass cmp">
    <div class="cmphead"><span></span><span class="cmscale" style="grid-template-columns:repeat(${maxL},1fr)">${[1, 7, 14, 21, 28, 35, 42].filter((n) => n <= maxL).map((n) => `<b style="grid-column:${n}">${n}</b>`).join('')}</span></div>
    ${grid}
    <p class="small cmleg"><i class="cc p"></i>${t('Règles')} <i class="cc s"></i>${t('Spotting')} <i class="cc o"></i>${t('Ovulation estimée')} ${focus ? `<i class="cc hit"></i>${esc(symLabel(focus))}` : ''}</p>
  </div>
  ${syms.length ? `<p class="plab" style="margin:14px 2px 6px">${t('Montrer un symptôme')}</p><div class="chips">${syms.map(([k]) => `<button class="chip sm" data-a="cmp-sym" data-v="${k}" aria-pressed="${focus === k}">${esc(symLabel(k))}</button>`).join('')}</div>` : ''}
  ${lens.length ? `<div class="stats three" style="margin-top:14px">
    <div class="stat glass"><b>${avg(lens)}</b><span>${t('jours en moyenne')}</span></div>
    <div class="stat glass"><b>${spread}</b><span>${t('jours d\'écart max')}</span></div>
    <div class="stat glass"><b>${avg(pl)}</b><span>${t('jours de règles')}</span></div></div>
    <p class="small" style="margin-top:10px">${spread <= 7 ? t('Tes cycles sont réguliers : moins de 8 jours d\'écart entre le plus court et le plus long.') : spread <= 9 ? t('Tes cycles varient un peu, ce qui reste courant.') : t('Tes cycles varient de plus de 9 jours. C\'est fréquent à certaines périodes (stress, après une contraception, adolescence, périménopause). Si c\'est nouveau et que ça dure, parles-en à un ou une professionnelle de santé.')}</p>` : ''}`}
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});
on('cmp-sym', (el) => { const sh = S.sheets[S.sheets.length - 1]; sh.sym = sh.sym === el.dataset.v ? '' : el.dataset.v; render(); });

void diff; void today; void openSheet;

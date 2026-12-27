// « Ce qui a changé » et « Nacre a remarqué » (0.107) : des phrases, pas seulement des chiffres. Les calculs sont dans changes.ts et links.ts.
import { S, on, commit } from './app.ts';
import { diff, esc, today } from './core.ts';
import { changes, comparable, MIN, type Change } from './changes.ts';
import type { Analysis } from './cycles.ts';
import { t, tn, fmtNum } from './i18n.ts';
import { icon } from './icons.ts';
import { moodLabel, symLabel } from './labels.ts';
import { pearl } from './glyphs.ts';
import { findLinks, linkLine } from './links.ts';
import { isPlus } from './plus.ts';
import * as store from './store.ts';
import type { State } from './model.ts';

const one = (n: number) => fmtNum(Math.round(n * 10) / 10);
const name = (id = '') => esc(id[0] === 's' ? symLabel(id.slice(2)) : moodLabel(id.slice(2)));
/** Le titre en gras, puis le fait et ses nombres. */
export function changeText(c: Change): [string, string] {
  const often = t('{a} fois sur {n}, contre {b} sur {m} avant.', { a: c.a, n: c.na, b: c.b, m: c.nb });
  if (c.k === 'len') return [c.up ? t('Tes cycles s\'allongent') : t('Tes cycles raccourcissent'), t('{a} jours en moyenne sur les {n} derniers, {b} avant.', { a: one(c.a), n: c.na, b: one(c.b) })];
  if (c.k === 'plen') return [c.up ? t('Tes règles durent plus longtemps') : t('Tes règles durent moins longtemps'), t('{a} jours en moyenne sur les {n} dernières, {b} avant.', { a: one(c.a), n: c.na, b: one(c.b) })];
  if (c.k === 'vary') return [c.up ? t('Tes cycles varient plus qu\'avant') : t('Tes cycles varient moins qu\'avant'), t('De {a} à {b} jours sur les {n} derniers, de {c} à {d} avant.', { a: c.a, b: c.b, n: c.na, c: c.c!, d: c.d! })];
  if (c.k === 'pain') return [c.up ? t('Tes règles font plus mal') : t('Tes règles font moins mal'), t('Douleur forte : {x}', { x: often })];
  if (c.k === 'flow') return [c.up ? t('Tes règles sont plus abondantes') : t('Tes règles sont moins abondantes'), t('Deux jours abondants ou plus : {x}', { x: often })];
  return [c.up ? t('{x} : plus souvent', { x: name(c.id) }) : t('{x} : moins souvent', { x: name(c.id) }), t('Dans {a} de tes {n} derniers cycles, contre {b} sur {m} avant.', { a: c.a, n: c.na, b: c.b, m: c.nb })];
}
const mark = (c: Change) => (c.id ? pearl(c.id.slice(2), 34) : `<span class="prl t-${c.k === 'pain' ? 'rose' : c.k === 'len' || c.k === 'vary' ? 'lilac' : 'red'}" style="--s:34px" aria-hidden="true">${icon(c.k === 'pain' ? 'pulse' : c.k === 'len' || c.k === 'vary' ? 'today' : 'drop', 18)}</span>`);
/** Écart entre le plus court et le plus long, sur les cycles comparés : au-delà de 9 jours, dire « la durée ressemble à avant » contredirait le graphique. */
const spread = (s: State, a: Analysis) => { const v = comparable(s, a).slice(-12).map((c) => c.length); return v.length ? Math.max(...v) - Math.min(...v) : 0; };
/** En tête de l'historique, dès 10 cycles. Rien de net : on le dit aussi. */
export function changesCard(s: State, a: Analysis): string {
  const r = changes(s, a), n = comparable(s, a).length;
  if (!r.enough) return n >= 6 ? `<section class="card glass small chg-wait">${tn(MIN - n, 'Encore {n} cycle, et Nacre te dira ce qui a changé depuis le début.', 'Encore {n} cycles, et Nacre te dira ce qui a changé depuis le début.')}</section>` : '';
  const care = r.list.some((c) => c.up && ['pain', 'flow', 'plen'].includes(c.k)) || r.list.some((c) => c.k === 'len' || (c.k === 'vary' && c.up));
  return `<section class="card glass chg"><p class="eyebrow">${t('Tes 6 derniers cycles, comparés à ceux d\'avant')}</p><h2>${t('Ce qui a changé')}</h2>
    ${r.list.length ? r.list.map((c) => { const [b, x] = changeText(c); return `<div class="chg-r">${mark(c)}<p><b>${b}</b><br>${x}</p></div>`; }).join('') : `<p class="muted" style="margin:4px 0 0">${spread(s, a) > 9 ? t('Tes cycles sont trop variables pour comparer leur durée. Pour la douleur, le flux et les signes, rien de net.') : t('Rien de net : durée, douleur, flux et signes ressemblent à ceux d\'avant.')}</p>`}
    ${care ? `<div class="row" style="gap:18px;margin-top:8px"><button class="link" data-a="open" data-sheet="report">${t('Préparer le rapport')}</button><button class="link" data-a="open" data-sheet="consult">${t('Quand consulter ?')}</button></div>` : ''}</section>`;
}

/* ---------- Une phrase sur l'accueil ---------- */
interface Note { id: string; html: string; sheet: string }
function notes(s: State, a: Analysis): Note[] {
  const out: Note[] = changes(s, a).list.map((c) => { const [b, x] = changeText(c); return { id: `c:${c.k}:${c.id || ''}:${c.up ? 1 : 0}`, html: `${mark(c)}<p><b>${b}</b><br>${x}</p>`, sheet: 'tab:history' }; });
  if (isPlus()) for (const l of findLinks(s).slice(0, 4)) out.push({ id: `l:${l.f.id}:${l.o.id}`, html: `${/^[sm]:/.test(l.o.id) ? pearl(l.o.id.slice(2), 34) : pearl('cramps', 34)}<p>${linkLine(l)}<br><span class="small">${t('Un lien dans tes notes, pas une cause prouvée.')}</span></p>`, sheet: 'links' });
  return out;
}
const SHOW = 7, REST = 60;
/** La phrase calculée, pas encore comptée comme vue. */
let fresh = '';
/** À appeler quand la carte est vraiment à l'écran : c'est là que ses 7 jours commencent. */
export function noticeShown() { if (!fresh) return; const s = S.state; s.settings.noticeSeen = { ...Object.fromEntries(Object.entries(s.settings.noticeSeen || {}).slice(-30)), [fresh]: today() }; fresh = ''; store.save(s); }
/** La même phrase pendant 7 jours, puis une autre ; elle peut revenir deux mois après. « Pas utile » l'écarte pour de bon. */
export function noticedCard(s: State, a: Analysis): string {
  if (a.kind === 'pregnancy' || a.ptest || a.kind === 'postpartum' || (a.lossAt && diff(a.lossAt, today()) <= 60)) return '';
  const T = today(), seen = s.settings.noticeSeen || {}, off = s.settings.noticeOff || [], xs = notes(s, a).filter((x) => !off.includes(x.id));
  const age = (x: Note) => (seen[x.id] ? diff(seen[x.id], T) : -1);
  const x = xs.find((y) => age(y) >= 0 && age(y) < SHOW) || xs.find((y) => age(y) < 0) || xs.find((y) => age(y) >= REST);
  if (!x) return '';
  fresh = age(x) < 0 || age(x) >= REST ? x.id : '';
  return `<section class="card glass ntc"><p class="eyebrow">${t('Nacre a remarqué')}</p><div class="chg-r">${x.html}</div><div class="row between"><button class="link" data-a="${x.sheet.startsWith('tab:') ? 'tab' : 'open'}" ${x.sheet.startsWith('tab:') ? 'data-tab="history" data-part="cycles"' : `data-sheet="${x.sheet}"`}>${t('Voir le détail')}</button><button class="link" style="color:var(--ink2)" data-a="ntc-off" data-v="${esc(x.id)}">${t('Pas utile')}</button></div></section>`;
}
on('ntc-off', (el) => commit((s) => { s.settings.noticeOff = [...new Set([...(s.settings.noticeOff || []), el.dataset.v!])].slice(-60); }));

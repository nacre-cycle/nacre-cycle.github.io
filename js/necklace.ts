// « Ton cycle en perles » (0.107) : le fil du cycle, une perle par jour. Les règles en rose foncé comme sur le collier de l'accueil, sinon la couleur de l'humeur notée ; un jour sans note reste un petit anneau, sans reproche.
import { S } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { t, tn, fmtDM } from './i18n.ts';
import { moodLabel } from './labels.ts';
import { shownMood, BLEED } from './model.ts';
import { tintOf } from './glyphs.ts';

const TONE: Record<string, [string, string]> = { per: ['#E48DA3', '#B8416A'], red: ['#EE9A8D', '#C75845'], rose: ['#F9CEDB', '#DD8BA6'], peach: ['#F6C6A6', '#CF8550'], gold: ['#F3D68C', '#BD8F2C'], mint: ['#A9DDCF', '#4C9A87'], blue: ['#AFCBF0', '#4F80C2'], lilac: ['#CDBCF5', '#8468D6'], grey: ['#CFC9D6', '#8A8296'] };
const N = 10, W = 330, GAP = 30, ROW = 40;
const at = (i: number): [number, number] => { const r = Math.floor(i / N), c = i % N, x = 30 + (r % 2 ? N - 1 - c : c) * GAP; return [x, 20 + r * ROW + Math.sin(i * 0.7) * 3]; };
/** `next` : fin du cycle (exclue) ; les jours à venir sont des anneaux en pointillé. */
export function necklace(from: string, next: string): string {
  const n = Math.min(60, Math.max(1, diff(from, next))), T = today(), H = 40 + Math.floor((n - 1) / N) * ROW;
  let path = '', dots = '', bled = 0, mood = 0;
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i), d = addDays(from, i), day = S.state.days[d];
    if (!i) path = `M${x} ${y.toFixed(1)}`;
    else if (i % N === 0) { const [px, py] = at(i - 1), o = Math.floor(i / N) % 2 ? 24 : -24; path += `C${px + o} ${py.toFixed(1)} ${x + o} ${y.toFixed(1)} ${x} ${y.toFixed(1)}`; } else path += `L${x} ${y.toFixed(1)}`;
    const m = shownMood(day?.mood)[0], b = !!day?.flow && BLEED.includes(day.flow), fut = d > T;
    if (b) bled++; else if (m) mood++;
    const label = `${fmtDM(d)}${b ? ', ' + t('Règles') : ''}${m ? ', ' + moodLabel(m) : ''}`;
    dots += `<g ${fut ? '' : `data-a="open" data-sheet="day" data-date="${d}" class="nk-d"`}><title>${esc(label)}</title>${fut ? '' : `<circle cx="${x}" cy="${y.toFixed(1)}" r="15" fill="transparent"/>`}${b || m ? `<circle cx="${x}" cy="${y.toFixed(1)}" r="${b ? 9.5 : 8.5}" fill="url(#nk-${b ? 'per' : tintOf(m)})"/>` : `<circle cx="${x}" cy="${y.toFixed(1)}" r="4" fill="${fut ? 'none' : 'var(--ink3)'}" fill-opacity=".35" stroke="var(--ink3)" stroke-opacity="${fut ? 0.35 : 0.6}" stroke-width="1.2"${fut ? ' stroke-dasharray="1.5 2"' : ''}/>`}${d === T ? `<circle cx="${x}" cy="${y.toFixed(1)}" r="13" fill="none" stroke="var(--ink)" stroke-width="1.6"/>` : ''}</g>`;
  }
  const say = t('Ton cycle en perles : {a}, {b}.', { a: tn(bled, '{n} jour de règles', '{n} jours de règles'), b: tn(mood, '{n} jour avec une humeur notée', '{n} jours avec une humeur notée') });
  return `<svg class="nk" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(say)}"><defs>${Object.entries(TONE).map(([k, [a, b]]) => `<radialGradient id="nk-${k}" cx=".33" cy=".27" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('')}</defs><path d="${path}" fill="none" stroke="var(--ink3)" stroke-opacity=".35" stroke-width="1.2"/>${dots}</svg>`;
}
/** Sous le fil : ce que veut dire chaque couleur présente (joie et irritable partagent le jaune : les deux noms sont écrits). */
function key(from: string): string {
  const by: Record<string, Set<string>> = {}; let bled = false;
  for (let d = from; d <= today(); d = addDays(d, 1)) { const x = S.state.days[d]; if (x?.flow && BLEED.includes(x.flow)) { bled = true; continue; } const m = shownMood(x?.mood)[0]; if (m) (by[tintOf(m)] ??= new Set()).add(moodLabel(m)); }
  const it = (c: string, label: string) => `<span><i style="background:radial-gradient(circle at 33% 27%, #fff, ${TONE[c][0]} 45%, ${TONE[c][1]})"></i>${esc(label)}</span>`;
  const rows = [...(bled ? [it('per', t('Règles'))] : []), ...Object.keys(by).map((k) => it(k, [...by[k]].join(', ')))];
  return rows.length ? `<div class="nk-k">${rows.join('')}</div>` : '';
}
export const necklaceCard = (from: string, next: string, title: string, eyebrow: string) => `<section class="card glass"><p class="eyebrow">${eyebrow}</p><h3 class="nk-h">${title}</h3>${necklace(from, next)}${key(from)}<p class="small" style="margin:6px 0 0">${t('Touche une perle pour ouvrir le jour.')}</p></section>`;

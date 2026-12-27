// Une tuile d'outil (0.107) : une perle, un nom. La perle dit la famille : rose la santé, lilas les traitements, menthe les examens, or apprendre, bleu se reposer, pêche garder une trace.
import { icon } from './icons.ts';
import { obj, objOf } from './obj.ts';
import { soft } from './glyphs.ts';
import { isPlus, plusBadge } from './plus.ts';
export type Tone = 'rose' | 'red' | 'peach' | 'gold' | 'mint' | 'blue' | 'lilac' | 'grey';
export const tool = (sheet: string, ic: string, tone: Tone, name: string, sub = '', plus = false, extra = '') =>
  `<button class="tl glass" data-a="open" data-sheet="${sheet}" ${extra}>${objOf(sheet) ? obj(objOf(sheet)!) : `<span class="prl t-${tone}" style="--s:38px" aria-hidden="true">${icon(ic, 20)}</span>`}<span class="tl-t"><b>${soft(name)}${plus && !isPlus() ? ' ' + plusBadge() : ''}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
export const tools = (title: string, xs: string[]) => (xs.length ? `<p class="section-title" role="heading" aria-level="2">${title}</p><div class="tls">${xs.join('')}</div>` : '');

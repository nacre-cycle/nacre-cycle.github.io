// « Rien à signaler » (0.118) : un jour calme se note en un appui, et les jours oubliés se rattrapent.
// Un jour calme s'enregistre comme « Douleur : Aucune » : rien de nouveau dans les données, et les analyses ont de vrais jours sans signe à comparer.
import { S, commit, offerUndo, on, openSheet } from './app.ts';
import { addDays, diff, today } from './core.ts';
import { icon } from './icons.ts';
import { endsDM, t } from './i18n.ts';
import type { Analysis } from './cycles.ts';
import { isEmptyDay, type State } from './model.ts';

/** Deux à sept jours de suite sans rien, juste avant aujourd'hui, chez quelqu'un qui note d'habitude. Jamais pendant les règles, ni quand elles sont attendues : un oubli peut y cacher un saignement. */
export function quietGap(s: State, a: Analysis): { from: string; to: string; n: number } | null {
  const T = a.today, to = addDays(T, -1); let n = 0;
  while (n < 8 && isEmptyDay(s.days[addDays(to, -n)])) n++;
  if (n < 2 || n > 7) return null;
  const from = addDays(to, 1 - n); let used = 0;
  for (let i = 1; i <= 14; i++) if (!isEmptyDay(s.days[addDays(from, -i)])) used++;
  if (used < 5 || a.inPeriod || a.late > 0 || a.ptest || a.lossAt || (a.lastStart && diff(a.lastStart, from) < 8)) return null;
  if (a.kind === 'normal' && a.next && a.next.from <= T) return null;
  // Plaquette, anneau, patch : une pause dans ces jours-là, c'est un saignement qui a pu être oublié.
  const p0 = s.profile.packStart; if (a.kind === 'pack' && a.pack && p0) for (let i = 0; i <= n; i++) if (((((diff(p0, addDays(from, i)) % 28) + 28) % 28) + 1) > a.pack.active) return null;
  return { from, to, n };
}
export function quietCard(s: State, a: Analysis): string {
  const g = quietGap(s, a); if (!g || (s.settings.gapSeen || '') >= g.to) return '';
  return `<section class="card glass alert info"><div class="row between"><b>${t(g.n === 2 ? '{a} et {b} : rien à signaler ?' : 'Du {a} au {b} : rien à signaler ?', endsDM(g.from, g.to))}</b><button class="iconbtn sm" data-a="qd-hide" data-v="${g.to}" aria-label="${t('Masquer')}">${icon('close', 16)}</button></div><p class="small" style="margin:4px 0 8px">${t('Des jours calmes notés aident à voir ce qui change vraiment avec ton cycle.')}</p><div class="chips"><button class="chip" data-a="qd-yes" data-from="${g.from}" data-to="${g.to}">${icon('check', 16)} ${t('Rien à signaler')}</button><button class="chip" data-a="qd-fill" data-date="${g.from}">${t('Compléter')}</button></div></section>`;
}
/** Le bouton de l'accueil, tant que la journée est vide. */
export const fineBtn = (d: unknown) => (isEmptyDay(d as any) ? `<button class="chip fine" data-a="q-fine">${icon('check', 16)} ${t('Rien à signaler')}</button>` : '');
const calm = (dates: string[]) => { const snap = JSON.stringify(S.state); commit((s) => { for (const d of dates) if (isEmptyDay(s.days[d])) s.days[d] = { ...(s.days[d] || {}), pain: 0, u: 1 }; /* « u » au plus bas : sur un autre appareil, une vraie saisie de ce jour-là gagne toujours */ }); offerUndo(snap, t('C\'est noté.')); };
on('q-fine', () => calm([today()]));
on('ev-fine', (el) => calm([el.dataset.date || today()]));
on('qd-yes', (el) => { const out: string[] = []; for (let d = el.dataset.from!; d <= el.dataset.to!; d = addDays(d, 1)) out.push(d); calm(out); });
on('qd-fill', (el) => openSheet({ type: 'day', date: el.dataset.date }));
on('qd-hide', (el) => commit((s) => { s.settings.gapSeen = el.dataset.v; }));

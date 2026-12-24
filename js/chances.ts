// « Jour par jour » (0.71) : les chances que les règles commencent, mises à jour chaque matin.
import { lastRisk } from './risk.ts';
import { S } from './app.ts';
// Toujours en ordre de grandeur (« 6 chances sur 10 ») : jamais une date affirmée.
import { addDays, diff, today } from './core.ts';
import { chanceWithin, type Analysis } from './cycles.ts';
import { getLang, t, fmtDM, fmtLong, fmtRange, fmtWd } from './i18n.ts';

/** Fourchette des prochaines règles, la même partout : « Entre le 3 et le 7 », ou « D'ici le 7 » quand son début est déjà passé. */
export const nextText = (a: Analysis) => (a.late === 0 && !a.inPeriod && a.next!.from <= a.today && a.next!.to > a.today ? t('D\'ici le {d}', { d: fmtDM(a.next!.to) }) : fmtRange(a.next!.from, a.next!.to));

/** Le moment où les règles deviennent vraisemblables : un quart de la fourchette, pas son tout premier jour (0.118). Le rappel et la notification partent de là. */
export const likely = (a: Analysis) => addDays(a.next!.from, a.center ? Math.max(0, Math.round(diff(a.next!.from, a.center) / 2)) : 0);
/** Probabilité de concevoir selon l'écart entre le rapport et l'ovulation, de 0 à 5 jours avant (Wilcox et coll., N Engl J Med 1995) : rien après l'ovulation, le mieux les deux jours d'avant et le jour même. */
const DAYFEC = [0.33, 0.31, 0.27, 0.14, 0.16, 0.1];
/** Projet bébé : ce jour-là par rapport au meilleur jour du cycle (0 à 1), en tenant compte de l'incertitude sur la date d'ovulation (0.129).
 *  Avant, « élevées » se calait sur la fin de la fenêtre : la marge d'incertitude d'après l'ovulation passait pour les meilleurs jours. */
export function conceptionShare(a: Pick<Analysis, 'ovulation'>, d: string): number {
  const o = a.ovulation; if (!o) return 0;
  const half = diff(o.from, o.to) / 2, mid = half, sd = Math.max(0.6, half * 0.55), ks = Array.from({ length: Math.round(2 * half) + 7 }, (_, i) => i - 3), w = ks.map((k) => Math.exp(-0.5 * ((k - mid) / sd) ** 2));
  const at = (x: number) => ks.reduce((n, k, i) => n + (k - x >= 0 && k - x <= 5 ? w[i] * DAYFEC[k - x] : 0), 0);
  let top = 0; for (let x = -8; x <= 2 * half + 3; x++) top = Math.max(top, at(x));
  return top ? at(diff(o.from, d)) / top : 0;
}
/** « environ 6 chances sur 10 », sans fausse précision aux extrêmes. */
export const odds = (p: number) => {
  const n = Math.round(p * 10);
  return p < 0.1 ? t('moins d\'une chance sur 10') : n >= 10 ? t('plus de 9 chances sur 10') : n === 5 ? t('environ une chance sur deux') : n === 1 ? t('environ une chance sur 10') : t('environ {n} chances sur 10', { n });
};
/** Jour en minuscule dans une phrase, sauf dans les langues où il prend une majuscule. */
const lowDay = (x: string) => (['en', 'de'].includes(getLang()) ? x : x.charAt(0).toLowerCase() + x.slice(1));
const pct = (p: number) => (p < 0.01 ? '<1' : String(Math.round(p * 100)));

/** Barres des 7 prochains jours, à partir d'aujourd'hui. */
export function weekChances(a: Analysis): string {
  const T = today();
  if (a.kind !== 'normal' || a.inPeriod || !a.dist || !a.next || !a.lastStart) return '';
  if (diff(T, a.next.from) > 6) return '';
  const g = diff(a.lastStart, T);
  const ps = [0, 1, 2, 3, 4, 5, 6].map((i) => a.dist![g + i] || 0);
  const top = Math.max(...ps, 0.12);
  const best = ps.indexOf(Math.max(...ps));
  const w = chanceWithin(a, 7)!;
  const txt = t('D\'ici {d} : {o}.', { d: lowDay(fmtLong(addDays(T, 6))), o: odds(w) });
  return `<div class="sep chw" role="img" aria-label="${t('Chances que tes règles commencent, jour par jour.')} ${txt}">
    <p class="small" style="margin:0 0 8px" aria-hidden="true">${t('Chances que tes règles commencent')}</p>
    <div class="chw-bars" aria-hidden="true">${ps.map((p, i) => `<span class="${i === best ? 'best' : ''}"><em>${pct(p)}<small>%</small></em><i style="height:${Math.max(3, Math.round((p / top) * 44))}px"></i><b>${i ? fmtWd(addDays(T, i)) : t('Auj.')}</b></span>`).join('')}</div>
    <p class="small" style="margin:8px 0 0" aria-hidden="true">${txt}${a.late > 0 || S.state.profile.mode === 'conception' || !!lastRisk(S.state, a) ? ' ' + t('Calcul mis à jour chaque jour, valable hors grossesse.') : ''}</p></div>`;
}

/** Phrase quand l'ovulation repérée ce cycle a servi à la prévision. */
export function signalLine(a: Analysis): string {
  if (!a.signal || a.kind !== 'normal') return '';
  const d = fmtDM(a.signal.date);
  return a.signal.kind === 'temp'
    ? t('Prévision affinée par ta température : ovulation probable vers le {d}.', { d })
    : t('Prévision affinée par ton test d\'ovulation : ovulation attendue vers le {d}.', { d });
}

/** Toute la courbe, pour « Pourquoi ces dates ? » : la fourchette affichée est pleine, le reste est clair. */
export function fullChances(a: Analysis): string {
  if (a.kind !== 'normal' || !a.dist || !a.next || !a.lastStart) return '';
  const T = today();
  const first = a.next.from > T ? addDays(a.next.from, -3) : T, from = first < T ? T : first;
  const end = addDays(a.late > 0 ? addDays(T, 10) : a.next.to, 4);
  const n = Math.min(34, diff(from, end) + 1);
  if (n < 5) return '';
  const g = diff(a.lastStart, from);
  const ps = Array.from({ length: n }, (_, i) => a.dist![g + i] || 0);
  const top = Math.max(...ps);
  const W = 320, H = 92, bw = W / n;
  const bars = ps.map((p, i) => {
    const d = addDays(from, i), h = Math.max(2, (p / top) * (H - 6)), on = d >= a.next!.from && d <= a.next!.to;
    return `<rect x="${(i * bw + bw * 0.14).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${(bw * 0.72).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4, bw * 0.3).toFixed(1)}" fill="var(--rose)" opacity="${on ? 1 : 0.35}"/>`;
  }).join('');
  return `<figure class="chf"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('Chances jour par jour, du {a} au {b}.', { a: fmtDM(from), b: fmtDM(addDays(from, n - 1)) })}">${bars}</svg>
    <div class="row between small"><span>${fmtDM(from)}</span><span>${fmtDM(addDays(from, n - 1))}</span></div>
    <figcaption class="small">${a.late > 0 ? t('Chaque barre : la chance que tes règles commencent ce jour-là, sachant qu\'elles ne sont pas encore arrivées. Valable hors grossesse.') : a.wide ? t('Chaque barre : la chance que tes règles commencent ce jour-là. En foncé, la fourchette affichée. Avec des cycles aussi variables, elles peuvent arriver en dehors.') : t('Chaque barre : la chance que tes règles commencent ce jour-là. En foncé, la fourchette affichée : elles y tombent environ 3 fois sur 4.')}</figcaption></figure>`;
}

// « Ce qui va avec quoi » (Nacre+, 0.24.0, nuit du 2026-12-21) : liens entre habitudes et symptômes.
// Méthode simple et honnête : on compare la fréquence d'un symptôme les jours AVEC et SANS un facteur
// (même jour ou lendemain), seulement s'il y a assez de jours des deux côtés. Une association n'est pas une cause.
import { fisher } from './stat.ts';
import { S, onLock, sheetView } from './app.ts';
import { addDays, diff, esc } from './core.ts';
import { periods } from './cycles.ts';
import { t, getLang } from './i18n.ts';
import { moodLabel, symLabel } from './labels.ts';
import { symsOf, shownMood, type Day, type State } from './model.ts';
import { isPlus, plusLock } from './plus.ts';

interface Factor { id: string; label: string; test: (d: Day) => boolean | null; lag: 0 | 1 }
interface Outcome { id: string; label: string; test: (d: Day) => boolean }
export interface Link { f: Factor; o: Outcome; withF: number; nF: number; without: number; nNo: number; p: number }

function factors(s: State): Factor[] {
  const out: Factor[] = [
    { id: 'sleep', label: t('nuit de 6 h ou moins'), test: (d) => (d.sleepH ? d.sleepH <= 6 : null), lag: 0 },
    { id: 'stress', label: t('stress élevé'), test: (d) => (d.stress ? d.stress === 3 : null), lag: 0 },
    { id: 'act', label: t('activité physique'), test: (d) => !!d.act?.length, lag: 0 },
    { id: 'water', label: t('peu d\'eau (3 verres ou moins)'), test: (d) => (d.water !== undefined ? d.water <= 3 : null), lag: 0 },
  ];
  const tags = new Set<string>();
  for (const k in s.days) for (const x of s.days[k].tags || []) tags.add(x);
  for (const x of tags) out.push({ id: 'tag:' + x, label: t('« {x} »', { x }), test: (d) => !!d.tags?.includes(x), lag: 1 });
  return out;
}
function outcomes(s: State): Outcome[] {
  const syms = new Set<string>(), moods = new Set<string>();
  for (const k in s.days) { for (const x of symsOf(s.days[k])) syms.add(x); for (const x of shownMood(s.days[k].mood)) moods.add(x); }
  return [
    { id: 'pain', label: t('douleur moyenne ou forte'), test: (d) => (d.pain || 0) >= 2 },
    ...[...syms].map((x) => ({ id: 's:' + x, label: symLabel(x).toLowerCase(), test: (d: Day) => symsOf(d).includes(x) })),
    ...[...moods].map((x) => ({ id: 'm:' + x, label: moodLabel(x).toLowerCase(), test: (d: Day) => !!d.mood?.includes(x) })),
  ];
}

/** Un jour où l'on a dit comment on allait : c'est seulement là que « rien noté » veut dire quelque chose. */
const told = (d: Day | undefined) => !!d && (!!symsOf(d).length || d.hot === 0 || !!d.mood?.length || d.pain !== undefined);
/** Moment du cycle : règles, semaine d'avant, reste. Une nuit courte et des ballonnements peuvent tous deux venir avant les règles : ce n'est pas un lien entre eux. */
function strata(s: State): (d: string) => number {
  const ps = periods(s.days), at = (d: string) => { for (const p of ps) { if (d >= p.start && d <= p.end) return 1; if (p.start > d) return diff(d, p.start) <= 7 ? 2 : 0; } return 0; };
  const memo: Record<string, number> = {}; return (d) => (memo[d] ??= at(d));
}
/** Gardé tant que rien ne change : l'accueil est redessiné à chaque appui, et ce calcul prend jusqu'à une seconde sur un vieux téléphone. */
let memoKey = '', memoVal: Link[] = [];
export function findLinks(s: State): Link[] {
  const key = getLang() + JSON.stringify([s.days, s.settings.tags, s.settings.customSym, s.settings.customMood, s.settings.show]);
  if (key !== memoKey) { memoVal = computeLinks(s); memoKey = key; }
  return memoVal;
}
// Carnet verrouillé : ces copies déchiffrées s'effacent avec les autres.
onLock(() => { memoKey = ''; memoVal = []; });
function computeLinks(s: State): Link[] {
  const days = Object.keys(s.days).sort().slice(-365).filter((d) => told(s.days[d]));
  const res: (Link & { z: number; adj: number })[] = [], when = strata(s);
  let tried = 0;
  for (const f of factors(s)) for (const o of outcomes(s)) {
    let nF = 0, withF = 0, nNo = 0, without = 0;
    const tab = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; // par moment : [avec, avec et signe, sans, sans et signe]
    for (const d of days) {
      const x = s.days[d];
      // Facteur noté ce jour-là ; symptôme regardé le jour même (habitudes) ou le jour même ET le lendemain (étiquettes).
      const v = f.test(x);
      if (v === null) continue;
      const nx = f.lag ? s.days[addDays(d, 1)] : undefined;
      const hit = o.test(x) || (!!nx && o.test(nx));
      const g = tab[when(d)];
      if (v) { nF++; g[0]++; if (hit) { withF++; g[1]++; } } else { nNo++; g[2]++; if (hit) { without++; g[3]++; } }
    }
    if (nF < 5 || nNo < 5) continue;
    tried++;
    const pF = withF / nF, pNo = without / nNo;
    // À moment égal (Cochran, Mantel et Haenszel) : ce qu'on attendrait sans lien, moment par moment, contre ce qui est noté.
    let exp = 0, va = 0; for (const [a, x, b, y] of tab) { const N = a + b, K = x + y; if (N < 2 || !a || !b) { exp += x; continue; } exp += (a * K) / N; va += (a * b * K * (N - K)) / (N * N * (N - 1)); }
    const z = va > 0 ? (withF - exp - 0.5) / Math.sqrt(va) : 0, adj = (withF - exp) / nF;
    if (withF >= 5 && pF - pNo >= 0.2 && pF >= 1.5 * Math.max(pNo, 0.05)) res.push({ f, o, withF, nF, without, nNo, p: fisher(withF, nF, without, nNo), z, adj });
  }
  // Des dizaines de couples sont essayés : sans cette exigence, le hasard en ferait toujours sortir quelques-uns.
  // (Les jours se ressemblent d'un jour à l'autre : on demande un peu plus que le seuil habituel de 5 %.)
  return res.filter((l) => l.p < 0.02 / Math.max(1, tried) && l.z >= 3 && l.adj >= 0.1).sort((a, b) => b.withF / b.nF - b.without / b.nNo - (a.withF / a.nF - a.without / a.nNo)).slice(0, 8);
}

/** « Avec une nuit de 6 h ou moins, tu notes plus souvent : maux de tête » en une ligne, avec ses nombres. */
export const linkLine = (l: Link) => `<b>${esc(t('Avec {f}, tu notes plus souvent : {o}', { f: l.f.label, o: l.o.label }))}.</b> ${t('{a} % des jours, contre {b} % sinon.', { a: pct(l.withF, l.nF), b: pct(l.without, l.nNo) })}`;
const pct = (a: number, n: number) => Math.round((a / n) * 100);
sheetView('links', () => {
  if (!isPlus()) return `<h2>${t('Ce qui va avec quoi')}</h2>${plusLock(t('Ce qui va avec quoi'), t('Liens entre ton sommeil, ton stress, tes étiquettes et tes symptômes'))}<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const ls = findLinks(S.state);
  const rows = ls.map((l) => `<section class="card glass lk">
    <p class="lkt">${esc(t('Avec {f}, tu notes plus souvent : {o}', { f: l.f.label, o: l.o.label }))}</p>
    <div class="lkb"><span>${t('Avec')}</span><i style="--w:${pct(l.withF, l.nF)}%"></i><b>${pct(l.withF, l.nF)} %</b></div>
    <div class="lkb no"><span>${t('Sans')}</span><i style="--w:${pct(l.without, l.nNo)}%"></i><b>${pct(l.without, l.nNo)} %</b></div>
    <p class="small muted" style="margin:6px 0 0">${t('Sur {a} jours avec et {b} jours sans{lag}.', { a: l.nF, b: l.nNo, lag: l.f.lag ? t(' (le jour même ou le lendemain)') : '' })}</p></section>`).join('');
  return `<h2>${t('Ce qui va avec quoi')}</h2>
  <p class="muted" style="margin-top:4px">${t('Nacre compare les jours avec et sans une habitude ou une étiquette. Ce sont des liens repérés dans tes notes, pas des causes prouvées.')}</p>
  ${rows || `<section class="card glass small">${t('Pas de lien net pour l\'instant. Nacre n\'en affiche un que si le hasard l\'explique très mal : il faut souvent plusieurs mois de notes (sommeil, stress, étiquettes comme alcool, sport ou café).')}</section>`}
  <p class="small" style="margin:10px 2px">${t('Pour activer le sommeil, le stress ou l\'eau : Réglages, Ce que je note.')}</p>
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});

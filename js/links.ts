// « Ce qui va avec quoi » (Nacre+, 0.24.0, nuit du 2026-12-21) : liens entre habitudes et symptômes.
// Méthode simple et honnête : on compare la fréquence d'un symptôme les jours AVEC et SANS un facteur
// (même jour ou lendemain), seulement s'il y a assez de jours des deux côtés. Une association n'est pas une cause.
import { S, sheetView } from './app.ts';
import { addDays, esc } from './core.ts';
import { t } from './i18n.ts';
import { moodLabel, symLabel } from './labels.ts';
import type { Day, State } from './model.ts';
import { isPlus, plusLock } from './plus.ts';

interface Factor { id: string; label: string; test: (d: Day) => boolean | null; lag: 0 | 1 }
interface Outcome { id: string; label: string; test: (d: Day) => boolean }
interface Link { f: Factor; o: Outcome; withF: number; nF: number; without: number; nNo: number }

function factors(s: State): Factor[] {
  const out: Factor[] = [
    { id: 'sleep', label: t('nuit de 6 h ou moins'), test: (d) => (d.sleepH ? d.sleepH <= 6 : null), lag: 0 },
    { id: 'stress', label: t('stress élevé'), test: (d) => (d.stress ? d.stress === 3 : null), lag: 0 },
    { id: 'act', label: t('activité physique'), test: (d) => (d.act ? d.act.length > 0 : null), lag: 0 },
    { id: 'water', label: t('peu d\'eau (3 verres ou moins)'), test: (d) => (d.water !== undefined ? d.water <= 3 : null), lag: 0 },
  ];
  const tags = new Set<string>();
  for (const k in s.days) for (const x of s.days[k].tags || []) tags.add(x);
  for (const x of tags) out.push({ id: 'tag:' + x, label: t('« {x} »', { x }), test: (d) => !!d.tags?.includes(x), lag: 1 });
  return out;
}
function outcomes(s: State): Outcome[] {
  const syms = new Set<string>(), moods = new Set<string>();
  for (const k in s.days) { for (const x of s.days[k].sym || []) syms.add(x); for (const x of s.days[k].mood || []) moods.add(x); }
  return [
    { id: 'pain', label: t('douleur moyenne ou forte'), test: (d) => (d.pain || 0) >= 2 },
    ...[...syms].map((x) => ({ id: 's:' + x, label: symLabel(x).toLowerCase(), test: (d: Day) => !!d.sym?.includes(x) })),
    ...[...moods].map((x) => ({ id: 'm:' + x, label: moodLabel(x).toLowerCase(), test: (d: Day) => !!d.mood?.includes(x) })),
  ];
}

export function findLinks(s: State): Link[] {
  const days = Object.keys(s.days).sort().slice(-365);
  const res: Link[] = [];
  for (const f of factors(s)) for (const o of outcomes(s)) {
    let nF = 0, withF = 0, nNo = 0, without = 0;
    for (const d of days) {
      const x = s.days[d];
      // Facteur noté ce jour-là ; symptôme regardé le jour même (habitudes) ou le jour même ET le lendemain (étiquettes).
      const v = f.test(x);
      if (v === null) continue;
      const nx = f.lag ? s.days[addDays(d, 1)] : undefined;
      const hit = o.test(x) || (!!nx && o.test(nx));
      if (v) { nF++; if (hit) withF++; } else { nNo++; if (hit) without++; }
    }
    // Les étiquettes n'ont pas de « non » explicite : les jours notés sans l'étiquette servent de comparaison.
    if (f.id.startsWith('tag:')) { nNo = 0; without = 0; for (const d of days) { const x = s.days[d]; if (f.test(x)) continue; const nx = s.days[addDays(d, 1)]; nNo++; if (o.test(x) || (!!nx && o.test(nx))) without++; } }
    if (nF < 5 || nNo < 5) continue;
    const pF = withF / nF, pNo = without / nNo;
    if (pF - pNo >= 0.2 && pF >= 1.5 * Math.max(pNo, 0.05)) res.push({ f, o, withF, nF, without, nNo });
  }
  return res.sort((a, b) => b.withF / b.nF - b.without / b.nNo - (a.withF / a.nF - a.without / a.nNo)).slice(0, 8);
}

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
  ${rows || `<section class="card glass small">${t('Pas encore de lien net. Il faut au moins 5 jours avec et 5 jours sans un facteur : note ton sommeil, ton stress ou des étiquettes (alcool, sport, café…) quelques semaines.')}</section>`}
  <p class="small" style="margin:10px 2px">${t('Pour activer le sommeil, le stress ou l\'eau : Réglages, Ce que je note.')}</p>
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});

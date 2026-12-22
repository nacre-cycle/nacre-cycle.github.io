// Résumé de fin de règles (gratuit, 0.49.0) : une seule carte, les 3 jours qui suivent la fin des règles.
// Durée, flux le plus fort, douleur la plus forte, comparaison avec les règles précédentes (les prochaines dates sont dans la carte suivante).
import { S, on, commit } from './app.ts';
import { diff, today } from './core.ts';
import { maxFlow, maxPain, painTold } from './cycles.ts';
import { periodScore } from './flow.ts';
import { icon } from './icons.ts';
import { t, tn, fmtDMs } from './i18n.ts';
import { painLabel } from './labels.ts';

const FLOW_WORD = () => [t('léger'), t('léger'), t('moyen'), t('abondant'), t('très abondant')];

export function periodRecap(): string {
  const s = S.state, a = S.a, T = today();
  if (a.kind !== 'normal' || a.inPeriod || a.periods.length < 1) return '';
  const p = a.periods[a.periods.length - 1];
  const since = diff(p.end, T);
  if (p.len === 1 && s.periodDone !== p.start) return ''; // un seul jour noté : durée inconnue
  if (since < 1 || since > 3 || s.settings.recapSeen === p.start) return '';
  const prev = a.periods.length > 1 ? a.periods[a.periods.length - 2] : null;
  const fl = maxFlow(s, p), pain = maxPain(s, p.start, p.end);
  const facts: string[] = [];
  facts.push(tn(p.len, 'Règles de {n} jour', 'Règles de {n} jours'));
  facts.push(t('flux jusqu\'à {f}', { f: FLOW_WORD()[fl] || FLOW_WORD()[2] }));
  if (pain > 0) facts.push(t('douleur jusqu\'à {p}', { p: painLabel(pain).toLowerCase() }));
  const cmp: string[] = [];
  if (prev) {
    const dl = p.len - prev.len;
    cmp.push(dl === 0 ? t('aussi longues que la dernière fois') : dl > 0 ? tn(dl, '{n} jour de plus que la dernière fois', '{n} jours de plus que la dernière fois') : tn(-dl, '{n} jour de moins que la dernière fois', '{n} jours de moins que la dernière fois'));
    const pp = maxPain(s, prev.start, prev.end);
    const both = painTold(s.days, p.start, p.end) && painTold(s.days, prev.start, prev.end);
    if (both && pain < pp) cmp.push(t('moins douloureuses'));
    else if (both && pain > pp) cmp.push(t('plus douloureuses'));
  }
  const sc = periodScore(s, p);
  return `<section class="card glass recap">
    <div class="row between"><p class="eyebrow" style="margin:0">${t('Tes règles du {d}', { d: fmtDMs(p.start) })}</p><button class="iconbtn sm" data-a="recap-hide" data-v="${p.start}" aria-label="${t('Masquer')}">${icon('close', 16)}</button></div>
    <p class="recap-main">${facts.join(', ')}.</p>
    ${cmp.length ? `<p class="small" style="margin:4px 0 0">${t('Par rapport aux précédentes : {x}.', { x: cmp.join(', ') })}</p>` : ''}
    ${sc !== null ? `<p class="small" style="margin:4px 0 0">${t('Score de flux : {n}.', { n: sc })}${sc >= 100 ? ' ' + t('C\'est élevé : parles-en si ça se répète.') : ''}</p>` : ''}
    <button class="link" data-a="open" data-sheet="endday" style="margin-top:6px">${t('Corriger la fin')}</button>
  </section>`;
}
on('recap-hide', (el) => commit((s) => { s.settings.recapSeen = el.dataset.v; }));

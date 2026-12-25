// Périménopause (0.80, gratuit) : le compteur des 12 mois sans règles, et l'évolution des signes mois par mois.
// Pas de « stade » ni de score : seul un ou une professionnelle peut situer la transition. Repères : NHS, OMS (ménopause = 12 mois sans règles).
import { S, sheetView } from './app.ts';
import { icon } from './icons.ts';
import { t, tn, fmtMon, fmtMY, fmtShort, colon } from './i18n.ts';
import { diff, esc } from './core.ts';
import type { State } from './model.ts';
import type { Analysis } from './cycles.ts';
import { periSummary, type Peri, type PeriMonth } from './perisum.ts';

/** Douze segments, un par mois sans règles. */
const dots = (n: number) => `<div class="pe-dots" role="img" aria-label="${t('{n} mois sans règles sur 12', { n: Math.min(12, n) })}">${Array.from({ length: 12 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
const pausedBy = () => { const c = S.state.profile.contra; return ['pill', 'hiud', 'implant', 'injection', 'ring', 'patch', 'other_h'].includes(c); };
function counter(p: Peri): string {
  if (p.days === null) return `<p class="muted" style="margin:0">${t('Note tes dernières règles pour lancer le compteur.')}</p>`;
  if ((S.a.dry || (S.a.drySince && diff(S.a.drySince, S.a.today) < 90)) && !p.back) return `<p class="muted" style="margin:0">${t('Avec ton traitement, l\'absence de règles ne dit rien de la ménopause : le compteur n\'est pas utilisé.')}</p>`;
  if (pausedBy()) return `<p class="muted" style="margin:0">${t('Avec une contraception hormonale, l\'absence de règles ne dit rien de la ménopause : le compteur n\'est pas utilisé.')}</p>`;
  if (p.back) return `<h2>${t('Un saignement après 12 mois sans règles')}</h2><p class="muted" style="margin:0">${t('Ce n\'est pas un retour de règles ordinaire. C\'est souvent sans gravité, mais il faut toujours en chercher la cause : prends rendez-vous rapidement, même si le saignement était léger.')}</p>`;
  if (p.full) return `<h2>${t('12 mois sans règles, ou plus')}</h2>${dots(12)}<p class="muted" style="margin:0">${t('C\'est ce qu\'on appelle la ménopause, si rien d\'autre n\'explique l\'arrêt des règles. Un bilan avec un ou une professionnelle de santé est une bonne idée.')}</p><p class="small" style="margin:8px 0 0"><b>${t('À partir de maintenant, tout saignement, même léger, doit être signalé rapidement.')}</b></p>`;
  return `<h2>${p.months >= 3 ? tn(p.months, '{n} mois sans règles', '{n} mois sans règles|pluriel') : tn(p.days, '{n} jour sans règles', '{n} jours sans règles')}</h2>${dots(p.months)}<p class="muted" style="margin:0">${t('On parle de ménopause après 12 mois consécutifs sans règles. Si elles reviennent, le compteur repart de zéro : c\'est fréquent.')}</p>`;
}
/** Faut-il montrer cette carte à la place de « Prochaines règles » ? */
export const periFirst = () => S.state.profile.mode === 'perimenopause' && (periSummary(S.state, S.a).back || (!S.a.dry && !S.a.inPeriod && (S.a.daysSinceLast ?? 0) >= 60));
/** Accueil : remplace « Prochaines règles » quand les règles se sont espacées (un « retard » n'a plus de sens). */
export function periCard(): string {
  const p = periSummary(S.state, S.a);
  return `<section class="card glass"><p class="eyebrow">${t('Périménopause')}</p>${counter(p)}<div class="row between" style="margin-top:8px"><span class="small">${S.a.lastStart ? t('Dernières règles le {d}.', { d: fmtShort(S.a.lastStart) }) : ''}</span><button class="link" style="flex:none" data-a="open" data-sheet="perilog">${t('Ma périménopause')}</button></div></section>`;
}
const SIGNS = (): [keyof PeriMonth, string][] => [['hot', t('Bouffées de chaleur')], ['night', t('Sueurs nocturnes')], ['sleep', t('Mauvais sommeil')], ['mood', t('Humeur difficile')]];
sheetView('perilog', () => {
  const p = periSummary(S.state, S.a);
  const rows = SIGNS().map(([k, label]) => {
    const v = p.rows.map((r) => r[k] as number), mx = Math.max(...v);
    return mx ? `<div class="pe-s"><b>${label}</b><div class="pe-b" role="img" aria-label="${label}${colon()} ${p.rows.map((r, i) => `${fmtMon(r.m + '-01')} ${v[i]}`).join(', ')}">${v.map((n, i) => `<span><em>${n || ''}</em><i style="height:${n ? Math.round((n / Math.max(mx, 5)) * 40) + 3 : 2}px"></i><small>${fmtMon(p.rows[i].m + '-01')}</small></span>`).join('')}</div></div>` : '';
  }).join('');
  const g = p.gaps, spread = Math.max(p.jump, g.length && Math.max(...g) - Math.min(...g) >= 14 ? 14 : 0); // écart entre deux cycles qui se suivent
  return `<h2>${t('Ma périménopause')}</h2>
    <section class="card glass">${counter(p)}</section>
    ${g.length >= 2 ? `<section class="card glass"><h3>${t('Tes cycles')}</h3><p class="muted" style="margin:0">${t('Durée des derniers : {l} jours.', { l: g.join(', ') })} ${spread >= 7 ? t('Des cycles dont la durée change beaucoup sont typiques de cette période.') : t('Ils restent assez réguliers.')}</p></section>` : ''}
    <section class="card glass"><h3>${t('Mes signes, mois par mois')}</h3>${rows ? `${rows}<p class="small" style="margin:10px 0 0">${t('Nombre de jours notés avec ce signe.')}</p>` : `<p class="muted" style="margin:0">${t('Note tes bouffées de chaleur, ton sommeil et ton humeur : tu verras ici ce qui s\'améliore ou s\'installe.')}</p>`}</section>
    <section class="card glass"><h3>${t('Ce qui peut aider')}</h3><p class="muted" style="margin:0">${t('Si ces signes gênent ton quotidien, ne reste pas sans solution : traitement hormonal, autres médicaments, aide pour le sommeil. Le choix se fait avec un ou une professionnelle de santé, selon tes antécédents.')}</p><p class="small" style="margin:8px 0 0">${t('Une grossesse reste possible pendant la périménopause : garde une contraception si tu ne souhaites pas de grossesse.')}</p>
      <div class="row" style="gap:16px;margin-top:4px"><button class="link" data-a="art-open" data-page="menopause">${t('Lire l\'article')}</button><button class="link" data-a="open" data-sheet="report">${t('Préparer le rapport')}</button></div></section>
    <button class="btn" data-a="open" data-sheet="day" data-date="${S.a.today}">${icon('plus', 20)} ${t('Noter aujourd\'hui')}</button>`;
});

/** Rapport de consultation : bouffées de chaleur, sueurs, sommeil et humeur, mois par mois, avec le début des traitements notés. */
export function reportPeri(s: State, a: Analysis): string {
  if (s.profile.mode !== 'perimenopause') return '';
  const began = (m: string) => (s.settings.treat || []).filter((x) => x.from.slice(0, 7) === m).map((x) => esc(x.name)).join(', ');
  const rows = periSummary(s, a, 6).rows.filter((r) => r.logged || began(r.m));
  if (!rows.some((r) => r.hot || r.night || r.sleep || r.mood)) return '';
  return `<h2>${t('Signes de la périménopause, en jours par mois')}</h2><table><thead><tr><th>${t('Mois')}</th><th>${t('Bouffées de chaleur')}</th><th>${t('Sueurs nocturnes')}</th><th>${t('Mauvais sommeil')}</th><th>${t('Humeur difficile')}</th><th>${t('Jours notés')}</th></tr></thead><tbody>${rows.reverse().map((r) => `<tr><td>${fmtMY(r.m + '-01')}${began(r.m) ? ` (${t('début : {x}', { x: began(r.m) })})` : ''}</td><td>${r.hot}</td><td>${r.night}</td><td>${r.sleep}</td><td>${r.mood}</td><td>${r.logged}</td></tr>`).join('')}</tbody></table>`;
}

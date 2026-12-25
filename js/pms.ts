// « Avant mes règles » (0.78, gratuit), l'écran. Des repères, jamais un diagnostic.
import { hardLead, hardTog, hitLine } from './moodcard.ts';
import { S, sheetView } from './app.ts';
import { esc } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtDMs } from './i18n.ts';
import { moodLabel, symLabel } from './labels.ts';
import { pmsSummary, type Pms } from './pmssum.ts';

const name = (k: string) => (k[0] === 's' ? symLabel(k.slice(2)) : moodLabel(k.slice(2)));
const pc = (x: number) => Math.round(x * 100);
function verdict(p: Pms): string {
  const n = p.cycles.length;
  if (p.verdict === 'pre') return `<section class="card glass alert info"><h3>${t('Un rythme net avant tes règles')}</h3><p class="muted" style="margin:0">${t('Sur {a} de tes {n} derniers cycles suivis, les jours difficiles se regroupent avant les règles puis s\'apaisent. Ça ressemble au rythme d\'un syndrome prémenstruel.', { a: p.clear, n })}</p><p class="small" style="margin:8px 0 0">${t('Si ça pèse sur ton travail, tes relations ou ton moral, parles-en : des traitements existent, y compris pour sa forme sévère, le trouble dysphorique prémenstruel.')} <button class="link" data-a="art-open" data-page="pms">${t('Lire l\'article')}</button> · <button class="link" data-a="open" data-sheet="info" data-page="help">${t('Ressources d\'aide')}</button></p></section>`;
  if (p.verdict === 'more') return `<section class="card glass alert"><h3>${t('Présents tout le cycle, plus marqués avant les règles')}</h3><p class="muted" style="margin:0">${t('Tu notes des jours difficiles à tout moment, et davantage avant tes règles. Le cycle semble amplifier quelque chose qui existe aussi en dehors.')}</p><p class="small" style="margin:8px 0 0">${t('Ça mérite d\'en parler à un ou une médecin, quel que soit le moment du cycle.')} <button class="link" data-a="open" data-sheet="info" data-page="help">${t('Ressources d\'aide')}</button></p></section>`;
  if (p.verdict === 'after') return `<section class="card glass"><h3>${t('Plutôt après tes règles')}</h3><p class="muted" style="margin:0">${t('Tu notes davantage de jours difficiles la semaine après tes règles que la semaine avant. Ce n\'est pas le rythme d\'un syndrome prémenstruel.')}</p></section>`;
  if (p.verdict === 'always') return `<section class="card glass alert"><h3>${t('Des jours difficiles à tout moment')}</h3><p class="muted" style="margin:0">${t('Tu notes autant de jours difficiles après tes règles qu\'avant. Le cycle n\'explique donc sans doute pas tout.')}</p><p class="small" style="margin:8px 0 0">${t('Ça mérite d\'en parler à un ou une médecin, quel que soit le moment du cycle.')} <button class="link" data-a="open" data-sheet="info" data-page="help">${t('Ressources d\'aide')}</button></p></section>`;
  return `<section class="card glass"><h3>${t('Pas de rythme marqué')}</h3><p class="muted" style="margin:0">${t('Tes jours difficiles ne se regroupent pas nettement avant tes règles.')}</p></section>`;
}
sheetView('pms', () => {
  const p = pmsSummary(S.state, S.a);
  const head = `<h2>${t('Avant mes règles')}</h2><p class="muted">${t('La semaine avant tes règles, comparée à la semaine d\'après.')}</p>`;
  if (p.verdict === 'few') return `${head}<section class="card glass"><h3>${t('Encore un peu de suivi')}</h3><p class="muted" style="margin:0">${tn(Math.max(1, 2 - p.cycles.length), 'Il faut encore {n} cycle suivi pour comparer.', 'Il faut encore {n} cycles suivis pour comparer.')}</p><p class="small" style="margin:8px 0 0">${t('Note ton humeur quelques jours avant et quelques jours après tes règles, même quand tout va bien (« Calme », « Joie ») : c\'est la comparaison qui renseigne. Au moins 3 jours de chaque côté.')}</p></section>
    <button class="btn" data-a="open" data-sheet="say">${icon('plus', 20)} ${t('Noter aujourd\'hui')}</button>`;
  const bar = (v: number, cls: string) => `<span class="pm-b"><i class="${cls}" style="width:${Math.max(2, pc(v))}%"></i></span><em>${pc(v)} %</em>`;
  const items = p.items.map((x) => `<div class="pm-i"><b>${esc(name(x.k))}</b><div>${bar(x.pre, 'pre')}</div><div>${bar(x.post, 'post')}</div></div>`).join('');
  const cyc = p.cycles.map((c) => `<li><span>${fmtDMs(c.start)}</span><span>${t('avant {a} sur {n}', { a: c.pre.hard, n: c.pre.days })}</span><span>${t('après {a} sur {n}', { a: c.post.hard, n: c.post.days })}</span></li>`).join('');
  return `${head}${verdict(p)}
    ${items ? `<section class="card glass"><h3>${t('Signe par signe')}</h3><p class="small pm-l"><span><i class="pre"></i>${t('semaine avant')}</span><span><i class="post"></i>${t('semaine après')}</span></p>${items}<p class="small" style="margin:10px 0 0">${t('Part des jours notés où le signe est présent.')}</p></section>` : ''}
    <section class="card glass"><h3>${t('Jours difficiles, règles par règles')}</h3><ul class="pm-c">${cyc}</ul><p class="small" style="margin:8px 0 0">${t('Jour difficile : humeur basse, irritable, anxieuse ou sensible, stress élevé, ou au moins 3 symptômes.')}</p></section>
    ${p.verdict === 'pre' && hardLead(S.state, S.a) ? hardTog() : ''}
    <button class="btn soft" data-a="open" data-sheet="report">${icon('share', 18)} ${t('Préparer le rapport')}</button>`;
});
/** Partie du rapport (gratuite), seulement si la comparaison dit quelque chose. */
export function reportPms(): string {
  const p = pmsSummary(S.state, S.a);
  const hit = hitLine(S.state, S.a), hitP = hit ? `<p>${esc(hit)}</p>` : '', rows = p.items.filter((x) => x.k !== 'm:dark'); // idées noires : à part, et seulement avec l'accord de la personne (moodcard.ts)
  if (p.verdict === 'few' || p.verdict === 'none') return hit ? `<h2>${t('Humeur et symptômes, avant et après les règles')}</h2>${hitP}` : '';
  return `<h2>${t('Humeur et symptômes, avant et après les règles')}</h2><p>${p.verdict === 'pre' ? t('Jours difficiles regroupés avant les règles sur {a} cycles suivis sur {n}.', { a: p.clear, n: p.cycles.length }) : p.verdict === 'more' ? t('Jours difficiles tout au long du cycle, plus fréquents avant les règles ({n} cycles suivis).', { n: p.cycles.length }) : p.verdict === 'after' ? t('Jours difficiles plus fréquents après les règles qu\'avant ({n} cycles suivis).', { n: p.cycles.length }) : t('Jours difficiles aussi fréquents après les règles qu\'avant ({n} cycles suivis).', { n: p.cycles.length })}</p>
  ${hitP}${!rows.length ? '' : `<table><thead><tr><th>${t('Signe')}</th><th>${t('7 jours avant')}</th><th>${t('Semaine après')}</th></tr></thead><tbody>${rows.map((x) => `<tr><td>${esc(name(x.k))}</td><td>${pc(x.pre)} %</td><td>${pc(x.post)} %</td></tr>`).join('')}</tbody></table>`}`;
}

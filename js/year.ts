// Vue année du calendrier et prévisions sur 12 cycles (0.21.0, nuit du 2026-12-21).
// Plus on regarde loin, plus la marge grandit : chaque cycle à venir ajoute de l'incertitude.
import { noWomb } from './womb.ts';
import { tell } from './live.ts';
import { S, on, render } from './app.ts';
import { addDays, parse, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtRange, fmtMon } from './i18n.ts';
import type { Analysis } from './cycles.ts';
import { bleedChance, forecast } from './when.ts';
import { bleedKey, noForecast, noNext } from './bleedword.ts';
import { tintOf, pearl } from './glyphs.ts';
import { moodLabel } from './labels.ts';
import { shownMood } from './model.ts';
import { esc } from './core.ts';
export { forecast } from './when.ts';

function kind(d: string, a: Analysis) {
  const x = S.state.days[d];
  if (x?.flow && x.flow !== 'spotting') return 'b';
  if (d > today() && !noForecast(S.state, a, d)) {
    // Mêmes chances que la vue mois (0.81.1).
    const p = bleedChance(a, d);
    if (p >= 0.45) return 'p';
    if (p >= 0.2) return 'm';
  }
  if (a.fertile && !noNext(S.state, a) && d >= a.fertile.from && d <= a.fertile.to) return 'f';
  return '';
}

/** Combien de jours avec une humeur, cette année-là. */
const moodDays = (y: number) => Object.keys(S.state.days).filter((d) => d.startsWith(`${y}-`) && shownMood(S.state.days[d].mood).length);
export function yearView(): string {
  const a = S.a;
  const y = S.calYear || Number(today().slice(0, 4));
  const noted = moodDays(y), moody = S.calMood && noted.length > 0;
  const none = noNext(S.state, a), fc = none ? [] : forecast(a);
  const T = today();
  let months = '';
  for (let mo = 1; mo <= 12; mo++) {
    const m = `${y}-${String(mo).padStart(2, '0')}`;
    const first = m + '-01';
    const lead = (parse(first).getDay() + 6) % 7;
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<i></i>';
    for (let d = first; d.slice(0, 7) === m; d = addDays(d, 1)) { const k = moody ? shownMood(S.state.days[d]?.mood)[0] : ''; cells += `<i class="${moody ? (k ? 'mo t-' + tintOf(k) : 'no') : kind(d, a)}${d === T ? ' t' : ''}"></i>`; }
    const name = fmtMon(first);
    months += `<button class="ym" data-a="cal-go" data-m="${m}" data-view="month"><b>${name}</b><span class="ymg">${cells}</span></button>`;
  }
  const rows = fc.filter((w) => w.to >= T).slice(0, 12).map((w) => `<div class="li"><span class="ydot" style="opacity:${Math.max(0.35, 1 - w.k * 0.06)}"></span><span class="lt"><b>${fmtRange(w.from, w.to)}</b><small>${w.k === 0 ? t('Prochaines règles') : tn(w.k, 'Dans {n} cycle', 'Dans {n} cycles')}</small></span></div>`);
  // Les trois premières suffisent d'un coup d'œil ; la suite se déplie (0.189).
  const list = rows.slice(0, 3).join('') + (rows.length > 3 ? `<details class="ymore"><summary>${t('Tout voir')}</summary>${rows.slice(3).join('')}</details>` : '');
  return `<section class="card glass">
    <div class="calhead"><button class="iconbtn" data-a="cal-year" data-same="year-prev" data-v="${y - 1}" aria-label="${t('Année précédente')}">${icon('left')}</button><h2>${y}</h2><button class="iconbtn" data-a="cal-year" data-same="year-next" data-v="${y + 1}" aria-label="${t('Année suivante')}">${icon('right')}</button></div>
    ${noted.length >= 3 ? `<div class="chips" style="margin:0 0 12px" role="group" aria-label="${t('Afficher dans le calendrier')}"><button class="chip sm" data-a="cal-mood" data-v="" aria-pressed="${!moody}">${bleedKey(S.state, a) ? t('Saignement') : t('Règles')}</button><button class="chip sm" data-a="cal-mood" data-v="1" aria-pressed="${moody}">${pearl('happy', 22)}${t('Mes humeurs')}</button></div>` : ''}
    <div class="year">${months}</div>
    ${moody ? `${yearMoods(noted)}` : `<div class="callegend"><span><i class="yk b"></i>${bleedKey(S.state, a) ? t('Saignement noté') : t('Règles notées')}</span>${none || noWomb(S.state.profile) ? '' : `<span><i class="yk p"></i>${t('Règles prévues')}</span><span><i class="yk m"></i>${t('Marge possible')}</span>`}${a.fertile && !none ? `<span><i class="yk f"></i>${t('Fenêtre fertile estimée')}</span>` : ''}</div>`}
  </section>
  ${list && !moody ? `<p class="section-title" role="heading" aria-level="3">${t('Prévisions sur un an')}</p><section class="list glass">${list}</section>
  <p class="small" style="margin:8px 4px">${t('Plus la date est lointaine, plus la marge est grande. Ces dates bougeront à mesure que tu notes tes règles.')}</p>` : ''}`;
}
/** L'année en humeurs : combien de jours de chaque, et ce qui revient le plus. */
function yearMoods(days: string[]): string {
  const n: Record<string, number> = {};
  for (const d of days) for (const k of shownMood(S.state.days[d].mood)) n[k] = (n[k] || 0) + 1;
  const xs = Object.entries(n).sort((p, q) => q[1] - p[1]).slice(0, 8);
  return `<div class="mcount">${xs.map(([k, c]) => `<span>${pearl(k, 24)}${esc(moodLabel(k))} <b>${c}</b></span>`).join('')}</div><p class="small" style="margin:10px 0 0">${tn(days.length, '{n} jour avec une humeur notée. Une couleur par famille d\'humeurs.', '{n} jours avec une humeur notée. Une couleur par famille d\'humeurs.')}</p>`;
}
on('cal-mood', (el) => { S.calMood = !!el.dataset.v; render(); });
on('cal-year', (el) => { S.calYear = Number(el.dataset.v); render(); tell(String(S.calYear)); });
on('cal-view', (el) => { S.calView = el.dataset.v as 'month' | 'year'; if (S.calView === 'year') S.calYear = Number(S.month.slice(0, 4)); render(); });

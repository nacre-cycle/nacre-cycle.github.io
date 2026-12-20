// Vue année du calendrier et prévisions sur 12 cycles (0.21.0, nuit du 2026-12-21).
// Plus on regarde loin, plus la marge grandit : chaque cycle à venir ajoute de l'incertitude.
import { S, on, render } from './app.ts';
import { addDays, parse, today } from './core.ts';
import { icon } from './icons.ts';
import { t, fmtRange, fmtMon } from './i18n.ts';
import type { Analysis } from './cycles.ts';

/** Fenêtres des 12 prochaines règles : centre + n × durée, marge qui s'élargit (2 jours par cycle, plafonnée à 10). */
export function forecast(a: Analysis, n = 12) {
  if (!a.center || a.kind !== 'normal') return [];
  const out: { k: number; from: string; to: string; center: string }[] = [];
  for (let k = 0; k < n; k++) {
    const c = addDays(a.center, k * a.len);
    const h = Math.min(10, a.half + 2 * k);
    out.push({ k, from: addDays(c, -h), to: addDays(c, h), center: c });
  }
  return out;
}

function kind(d: string, a: Analysis, fc: ReturnType<typeof forecast>) {
  const x = S.state.days[d];
  if (x?.flow && x.flow !== 'spotting') return 'b';
  if (d > today()) {
    for (const w of fc) if (d >= addDays(w.center, -1) && d <= addDays(w.center, 1 + Math.max(0, a.periodLen - 3))) return 'p';
    for (const w of fc) if (d >= w.from && d <= w.to) return 'm';
  }
  if (a.fertile && d >= a.fertile.from && d <= a.fertile.to) return 'f';
  return '';
}

export function yearView(): string {
  const a = S.a;
  const y = S.calYear || Number(today().slice(0, 4));
  const fc = forecast(a);
  const T = today();
  let months = '';
  for (let mo = 1; mo <= 12; mo++) {
    const m = `${y}-${String(mo).padStart(2, '0')}`;
    const first = m + '-01';
    const lead = (parse(first).getDay() + 6) % 7;
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<i></i>';
    for (let d = first; d.slice(0, 7) === m; d = addDays(d, 1)) cells += `<i class="${kind(d, a, fc)}${d === T ? ' t' : ''}"></i>`;
    const name = fmtMon(first);
    months += `<button class="ym" data-a="cal-go" data-m="${m}" data-view="month"><b>${name}</b><span class="ymg">${cells}</span></button>`;
  }
  const list = fc.filter((w) => w.to >= T).slice(0, 12).map((w) => `<div class="li"><span class="ydot" style="opacity:${Math.max(0.35, 1 - w.k * 0.06)}"></span><span class="lt"><b>${fmtRange(w.from, w.to)}</b><small>${w.k === 0 ? t('Prochaines règles') : t('Dans {n} cycles', { n: w.k })}</small></span></div>`).join('');
  return `<section class="card glass">
    <div class="calhead"><button class="iconbtn" data-a="cal-year" data-v="${y - 1}" aria-label="${t('Année précédente')}">${icon('left')}</button><h2>${y}</h2><button class="iconbtn" data-a="cal-year" data-v="${y + 1}" aria-label="${t('Année suivante')}">${icon('right')}</button></div>
    <div class="year">${months}</div>
    <div class="callegend"><span><i class="sw bleed"></i>${t('Règles notées')}</span><span><i class="yk p"></i>${t('Règles prévues')}</span><span><i class="yk m"></i>${t('Marge possible')}</span></div>
  </section>
  ${list ? `<p class="section-title">${t('Prévisions sur un an')}</p><section class="list glass">${list}</section>
  <p class="small" style="margin:8px 4px">${t('Plus la date est lointaine, plus la marge est grande. Ces dates bougeront à mesure que tu notes tes règles.')}</p>` : ''}`;
}
on('cal-year', (el) => { S.calYear = Number(el.dataset.v); render(); });
on('cal-view', (el) => { S.calView = el.dataset.v as 'month' | 'year'; if (S.calView === 'year') S.calYear = Number(S.month.slice(0, 4)); render(); });

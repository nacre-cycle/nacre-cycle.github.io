// Règles abondantes (0.148) : la phrase d'urgence sous le compteur, et la journée perdue à cause du saignement. Ni health.ts ni pain.ts ici : js/flow.ts charge ce fichier tôt.
import { S, on, commit } from './app.ts';
import { diff, today } from './core.ts';
import { icon } from './icons.ts';
import { t, colon, fmtShort } from './i18n.ts';
import { isEmptyDay, type Day, type State } from './model.ts';
import { lostDays, soaked } from './soak.ts';

const dayOf = (): string => (S.sheets[S.sheets.length - 1]?.date as string) || today();
/** Sous le compteur, aujourd'hui et hier : une condition, jamais un verdict. */
export const soakNote = (d: Day): string => (soaked(d) && diff(dayOf(), today()) <= 1 ? `<div class="card glass alert" role="note" style="margin-top:10px"><p class="small" style="margin:0 0 4px">${t('Une protection trempée chaque heure pendant plusieurs heures, une grande faiblesse, des vertiges ou le souffle court : appelle le 15 ou le 112.')}</p><button class="link" data-a="open" data-sheet="info" data-page="emergency">${t('Signes d\'urgence')}</button></div>` : '');

/** « J'ai dû annuler des choses » sans avoir mal : un champ à part, pour ne pas fausser « Ma douleur ». */
export const lostChip = (d: Day): string => (d.bleedOff || ['heavy', 'xheavy'].includes(d.flow || '') ? `<div class="chips" style="margin-top:10px"><button class="chip" data-a="bl-off" aria-pressed="${!!d.bleedOff}">${d.bleedOff ? icon('check', 15) : ''}${t('J\'ai dû annuler des choses à cause du saignement')}</button></div>` : '');
on('bl-off', () => { const date = dayOf(); commit((s) => { const d: Day = { ...(s.days[date] || {}) }; if (d.bleedOff) delete d.bleedOff; else d.bleedOff = 2; d.u = Date.now(); if (isEmptyDay(d)) delete s.days[date]; else s.days[date] = d; }); });
/** Rapport de consultation. */
export function reportLost(s: State): string {
  const xs = lostDays(s, today()); if (!xs.length) return '';
  return `<h2>${t('Journées perturbées par le saignement, 6 derniers mois')}</h2><ul>${xs.slice(0, 15).map((d) => `<li>${fmtShort(d)}${colon()} ${s.days[d].bleedOff! >= 3 ? t('Au lit') : t('J\'ai dû annuler des choses')}</li>`).join('')}</ul>${xs.length > 15 ? '<p>…</p>' : ''}`;
}

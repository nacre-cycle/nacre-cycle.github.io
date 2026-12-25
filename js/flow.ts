// Score de flux (PBAC, 0.23.0, nuit du 2026-12-21) : compter ses protections pour mesurer des règles abondantes.
// Méthode de Higham et coll. (1990) : serviette peu / moyennement / très imbibée = 1 / 5 / 20 points,
// tampon = 1 / 5 / 10, petit caillot = 1, gros caillot = 5, débordement = 5. Un total de 100 ou plus sur des règles
// est souvent utilisé comme repère de règles abondantes (NICE NG88 rappelle que c'est le vécu qui compte d'abord).
import { S, on, commit } from './app.ts';
import { esc, today } from './core.ts';
import { t, colon } from './i18n.ts';
import type { Period } from './cycles.ts';
import type { Day, State } from './model.ts';

export type Pbac = Partial<Record<'pl' | 'pm' | 'ph' | 'tl' | 'tm' | 'th' | 'cs' | 'cl' | 'fl', number>>;
const PTS: Record<keyof Pbac, number> = { pl: 1, pm: 5, ph: 20, tl: 1, tm: 5, th: 10, cs: 1, cl: 5, fl: 5 };
export const dayScore = (p: Pbac | undefined) => (p ? (Object.keys(p) as (keyof Pbac)[]).reduce((s, k) => s + (p[k] || 0) * PTS[k], 0) : 0);
/** Score des règles : null si aucun jour n'a été compté. */
export function periodScore(s: State, p: Period): number | null {
  let n = 0, any = false;
  for (const d of p.days) { const x = s.days[d]?.pbac; if (x) { any = true; n += dayScore(x); } }
  return any ? n : null;
}

/** Total des règles dont ce jour fait partie. */
export const pbacTotal = (date: string): number | null => { const p = [...(S.a?.periods || []), ...(S.a?.between || [])].find((x: Period) => x.days.includes(date) || (date >= x.start && date <= x.end)); return p ? periodScore(S.state, p) : null; };
const cell = (k: keyof Pbac, v: number, label: string) => `<div class="pbc"><small>${label}</small><span class="stepper"><button data-a="pb-step" data-k="${k}" data-v="-1" aria-label="${esc(t('Moins'))}${colon()} ${esc(label)}" ${v ? '' : 'disabled'}>−</button><b>${v}</b><button data-a="pb-step" data-k="${k}" data-v="1" aria-label="${esc(t('Plus'))}${colon()} ${esc(label)}">+</button></span></div>`;
/** Bloc de la fiche du jour (repliable), affiché les jours de règles. */
export function pbacBlock(d: Day, open: boolean, total: number | null = null): string {
  const p = (d.pbac || {}) as Pbac;
  const sc = dayScore(p);
  const L = [t('Peu'), t('Moyen'), t('Très')];
  const row = (title: string, ks: (keyof Pbac)[], labels: string[]) => `<p class="plab">${title}</p><div class="pbg">${ks.map((k, i) => cell(k, p[k] || 0, labels[i])).join('')}</div>`;
  return `<details class="pbac" ${open ? 'open' : ''}><summary>${t('Compter mes protections')}${sc ? ` · <b>${t('{n} points', { n: sc })}</b>` : ''}</summary>
    <p class="small muted" style="margin:6px 0 4px">${t('Pour mesurer ton flux (score PBAC) : note chaque protection changée, selon à quel point elle était imbibée. Une culotte menstruelle compte comme une serviette.')}</p>
    ${row(t('Serviettes ou culottes imbibées'), ['pl', 'pm', 'ph'], L)}
    ${row(t('Tampons imbibés'), ['tl', 'tm', 'th'], L)}
    ${row(t('Caillots et débordements'), ['cs', 'cl', 'fl'], [t('Petits'), t('Gros (2 € ou plus)'), t('Débordés')])}
    ${total ? `<p class="pb-t${total >= 100 ? ' hi' : ''}" data-say><b>${t('{n} points pour ces règles', { n: total })}</b> ${total >= 100 ? t('À partir de 100, on parle souvent de règles abondantes. Parles-en en consultation : il existe des solutions, et un manque de fer se vérifie par une prise de sang.') : t('À partir de 100 sur des règles entières, on parle souvent de règles abondantes. Ton ressenti compte aussi.')}</p>` : ''}
  </details>`;
}
on('pb-step', (el) => {
  const date = (S.sheets[S.sheets.length - 1]?.date as string) || today();
  const k = el.dataset.k as keyof Pbac, v = Number(el.dataset.v);
  S.sheets[S.sheets.length - 1].pbOpen = true;
  commit((s) => {
    const d: Day = { ...(s.days[date] || {}) };
    const p: Pbac = { ...(d.pbac || {}) };
    p[k] = Math.max(0, (p[k] || 0) + v);
    if (!p[k]) delete p[k];
    if (Object.keys(p).length) d.pbac = p; else delete d.pbac;
    d.u = Date.now();
    s.days[date] = d;
  });
});

/** Ligne pour l'historique d'un cycle. */
export const scoreLine = (s: State, p: Period) => {
  const n = periodScore(s, p);
  return n === null ? '' : `<span class="pbs${n >= 100 ? ' hi' : ''}">${esc(t('Score de flux : {n}', { n }))}</span>`;
};

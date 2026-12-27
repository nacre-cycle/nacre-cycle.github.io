// Mes rappels : des rappels choisis par la personne (rendez-vous, médicament, test…), gratuits.
// Une fois, chaque semaine, chaque mois, ou un jour donné du cycle. Le libellé reste chiffré dans le carnet :
// les notifications n'affichent jamais que le texte neutre (voir tools.ts).
import { stepName } from './live.ts';
import { S, on, onInput, sheetView, commit, render } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, fmtDM, fmtLong } from './i18n.ts';
import type { Analysis } from './cycles.ts';
import { occursOn, type MyRem, type RemRep } from './when.ts';
export type { MyRem } from './when.ts';

export const repLabel = (r: MyRem) => r.rep === 'none' ? t('Le {d}', { d: fmtDM(r.date) })
  : r.rep === 'week' ? t('Chaque semaine')
    : r.rep === 'month' ? t('Chaque mois, le {n}', { n: Number(r.date.slice(8)) })
      : t('Au jour {n} de chaque cycle', { n: r.cd || 1 });

/** Les rappels à afficher aujourd'hui (et un rappel unique oublié, pendant 3 jours). */
/** Un rappel daté, demain ou après-demain : dit à l'avance, une ligne. */
const soon = () => (S.state.settings.myRem || []).filter((r) => r.rep === 'none' && r.date > today() && diff(today(), r.date) <= 2 && !r.done?.includes(r.date)).sort((a, b) => (a.date < b.date ? -1 : 1));
export function dueToday(): { r: MyRem; late: boolean }[] {
  const s = S.state, T = today();
  return (s.settings.myRem || []).flatMap((r): { r: MyRem; late: boolean }[] => {
    if (occursOn(r, T, S.a) && !r.done?.includes(T)) return [{ r, late: false }];
    if (r.rep === 'none' && r.date < T && diff(r.date, T) <= 3 && !r.done?.includes(r.date)) return [{ r, late: true }];
    return [];
  });
}

export function myRemCards(): string {
  const due = dueToday(), next = soon(), ahead = next.map((r) => `<div class="mrrow"><span class="grow"><b>${esc(r.label)}</b><small>${diff(today(), r.date) === 1 ? t('Demain') : fmtLong(r.date)}</small></span></div>`).join('');
  if (!due.length) return next.length ? `<section class="card glass alert info myrem"><div class="row"><b class="grow">${t('À venir')}</b><button class="link small" data-a="open" data-sheet="myrem" style="color:var(--ink2)">${t('Modifier')}</button></div>${ahead}</section>` : '';
  const rows = due.map(({ r, late }) => `<div class="mrrow"><span class="grow"><b>${esc(r.label)}</b>${late ? `<small>${t('Prévu le {d}', { d: fmtDM(r.date) })}</small>` : ''}</span>
    <button class="chip sm" data-a="mr-done" data-id="${r.id}" data-d="${late ? r.date : today()}">${icon('check', 16)}${t('Fait')}</button></div>`).join('');
  return `<section class="card glass alert info myrem"><div class="row"><b class="grow">${due.length > 1 ? t('Tes rappels du jour') : t('Ton rappel du jour')}</b><button class="link small" data-a="open" data-sheet="myrem" style="color:var(--ink2)">${t('Modifier')}</button></div>${rows}${ahead}</section>`;
}

/** Les dates où une notification est utile (21 jours). */
export function myRemDates(a: Analysis | null): string[] {
  const T = today(), out: string[] = [];
  for (const r of S.state?.settings.myRem || []) for (let i = 0; i < 21; i++) { const d = addDays(T, i); if (occursOn(r, d, a) && !r.done?.includes(d)) out.push(d); }
  return out;
}

/** La prochaine date de chaque rappel, sur trois mois, dans l'ordre. */
export const comingRem = (): { r: MyRem; d: string }[] => (S.state.settings.myRem || []).flatMap((r) => { for (let i = 0; i < 92; i++) { const d = addDays(today(), i); if (occursOn(r, d, S.a) && !r.done?.includes(d)) return [{ r, d }]; } return []; }).sort((x, y) => (x.d < y.d ? -1 : 1));

const REPS = (): [RemRep, string][] => [['none', t('Une fois')], ['week', t('Chaque semaine')], ['month', t('Chaque mois')], ['cycle', t('Jour du cycle')]];

sheetView('myrem', (sh) => {
  const list = S.state.settings.myRem || [];
  const rep: RemRep = sh.rep || 'none';
  const T = today();
  const canCycle = S.a?.kind === 'normal';
  const items = list.length ? `<section class="list glass" style="margin-top:12px">${list.map((r) => `<div class="li">${icon('bell')}<span class="lt"><b>${esc(r.label)}</b><small>${repLabel(r)}${r.rep === 'cycle' && !(S.a?.kind === 'normal' && S.a.lastStart) ? ' · ' + t('en pause') : ''}</small></span><button class="iconbtn" data-a="mr-del" data-id="${r.id}" aria-label="${t('Supprimer {x}', { x: esc(r.label) })}">${icon('trash', 18)}</button></div>`).join('')}</section>` : '';
  return `<h2>${t('Mes rappels')}</h2>
  <p class="muted">${t('Un rendez-vous, un médicament, un test : Nacre te le rappelle sur l\'accueil. Les notifications restent neutres, sans ton texte.')}</p>
  ${items}
  <p class="section-title" role="heading" aria-level="3">${t('Nouveau rappel')}</p>
  <section class="card glass mrform">
    <label class="lab" for="mr-l">${t('Quoi ?')}</label>
    <input class="field" id="mr-l" maxlength="60" placeholder="${t('Ex. : rendez-vous gynéco, fer, test d\'ovulation')}" value="${esc(sh.l || '')}" data-in="mr-l" autocomplete="off">
    <label class="lab">${t('Quand ?')}</label>
    <div class="chips">${REPS().filter(([k]) => k !== 'cycle' || canCycle).map(([k, l]) => `<button class="chip sm" data-a="mr-rep" data-v="${k}" aria-pressed="${rep === k}">${l}</button>`).join('')}</div>
    ${rep === 'cycle'
    ? `<div class="stepper" style="margin-top:12px"><button class="glass" data-a="mr-cd" data-d="-1" aria-label="${stepName(t('Jour du cycle'), t('Moins'))}">−</button><output aria-live="off" aria-label="${t('Jour {n}', { n: sh.cd || 1 })}">${sh.cd || 1}</output><button class="glass" data-a="mr-cd" data-d="1" aria-label="${stepName(t('Jour du cycle'), t('Plus'))}">+</button></div>`
    : `<input class="field" type="date" id="mr-date" min="${T}" value="${sh.date || (sh.pick ? '' : T)}" data-in="mr-date" data-on="change" style="margin-top:12px" aria-label="${rep === 'none' ? t('Date') : t('À partir du')}">`}
    ${sh.err ? `<p class="small" data-err style="color:var(--danger);margin:8px 0 0">${sh.err}</p>` : ''}
    <button class="btn" data-a="mr-add" style="margin-top:14px">${t('Ajouter le rappel')}</button>
  </section>
  <button class="btn soft" data-a="sheet-close">${t('Terminé')}</button>`;
});

const top = () => S.sheets[S.sheets.length - 1];
onInput('mr-l', (el) => { top().l = (el as HTMLInputElement).value; });
onInput('mr-date', (el) => { top().date = (el as HTMLInputElement).value; });
on('mr-rep', (el) => { const sh = top(); sh.rep = el.dataset.v; sh.err = ''; render(); });
on('mr-cd', (el) => { const sh = top(); sh.cd = Math.min(45, Math.max(1, (sh.cd || 1) + Number(el.dataset.d))); render(); });
on('mr-add', () => {
  const sh = top();
  const label = String(sh.l || '').trim();
  if (!label) { sh.err = t('Écris d\'abord ce qu\'il faut te rappeler.'); return render(); }
  if ((sh.rep || 'none') === 'none' && !sh.date && sh.pick) { sh.err = t('Choisis la date.'); return render(); }
  if ((sh.rep || 'none') === 'none' && sh.date && sh.date < today()) { sh.err = t('Cette date est déjà passée.'); return render(); }
  const r: MyRem = { id: Date.now().toString(36), label, rep: sh.rep || 'none', date: sh.date || today() };
  if (r.rep === 'cycle') r.cd = sh.cd || 1;
  sh.l = ''; sh.err = ''; sh.date = ''; sh.cd = 1;
  commit((s) => { s.settings.myRem = [...(s.settings.myRem || []), r]; });
});
on('mr-del', (el) => commit((s) => { s.settings.myRem = (s.settings.myRem || []).filter((r) => r.id !== el.dataset.id); }));
on('mr-done', (el) => commit((s) => {
  const r = (s.settings.myRem || []).find((x) => x.id === el.dataset.id);
  if (r) r.done = [...(r.done || []), el.dataset.d!].slice(-30);
}));

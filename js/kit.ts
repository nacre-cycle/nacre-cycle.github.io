// Mon kit des règles (gratuit, 0.54.0, nuit du 2026-12-21) : une petite liste personnelle à préparer avant les règles.
// La carte « Petit rappel » de l'accueil montre le kit à cocher ; les cases se remettent à zéro à chaque cycle.
import { S, on, onInput, sheetView, commit, render } from './app.ts';
import { esc } from './core.ts';
import { icon } from './icons.ts';
import { t } from './i18n.ts';

const SUGGEST = () => [t('Protections'), t('Protections de rechange dans le sac'), t('Antidouleur'), t('Bouillotte'), t('Culotte de rechange'), t('Tisane ou en-cas')];

/** Cases du kit pour le cycle attendu (clé = début estimé des prochaines règles). */
export function kitCard(cycleKey: string): string {
  const k = S.state.settings.kit;
  if (!k?.items.length) return `<button class="link" data-a="open" data-sheet="kit" style="margin-top:4px">${t('Préparer mon kit des règles')}</button>`;
  const done = k.for === cycleKey ? k.done : [];
  const n = k.items.filter((x) => done.includes(x)).length;
  return `<div class="kit" role="group" aria-label="${t('Mon kit des règles')}">${k.items.map((x) => `<button class="chip sm" data-a="kit-tog" data-k="${esc(cycleKey)}" data-v="${esc(x)}" aria-pressed="${done.includes(x)}">${done.includes(x) ? icon('check', 16) : ''}${esc(x)}</button>`).join('')}</div>
  <div class="row" style="justify-content:space-between;margin-top:6px"><span class="small">${n === k.items.length ? t('Kit prêt.') : t('{a} sur {b} prêts', { a: n, b: k.items.length })}</span><button class="link" data-a="open" data-sheet="kit">${t('Modifier')}</button></div>`;
}

on('kit-tog', (el) => {
  const key = el.dataset.k!, v = el.dataset.v!;
  commit((s) => {
    const k = s.settings.kit!;
    if (k.for !== key) { k.for = key; k.done = []; }
    k.done = k.done.includes(v) ? k.done.filter((x) => x !== v) : [...k.done, v];
  });
});

sheetView('kit', (sh) => {
  const items = S.state.settings.kit?.items || [];
  const sugg = SUGGEST().filter((x) => !items.includes(x));
  return `<h2>${t('Mon kit des règles')}</h2>
  <p class="muted">${t('Ce que tu veux avoir sous la main quand tes règles approchent. Le kit apparaît dans le rappel de l\'accueil, quelques jours avant.')}</p>
  ${items.length ? `<section class="list glass" style="margin-top:12px">${items.map((x) => `<div class="li">${icon('check')}<span class="lt"><b>${esc(x)}</b></span><button class="iconbtn" data-a="kit-del" data-v="${esc(x)}" aria-label="${t('Supprimer {x}', { x: esc(x) })}">${icon('trash', 18)}</button></div>`).join('')}</section>` : ''}
  ${sugg.length ? `<p class="section-title" role="heading" aria-level="3">${t('Suggestions')}</p><div class="chips">${sugg.map((x) => `<button class="chip sm" data-a="kit-add" data-v="${esc(x)}">+ ${esc(x)}</button>`).join('')}</div>` : ''}
  <p class="section-title" role="heading" aria-level="3">${t('Autre chose')}</p>
  <div class="vadd"><input class="field" maxlength="40" placeholder="${t('Ex. : lingettes')}" value="${esc(sh.v || '')}" data-in="kit-v" data-enter="kit-add-own" aria-label="${t('Autre chose')}" autocomplete="off"><button class="btn sm" data-a="kit-add-own" aria-label="${t('Ajouter')}">${icon('plus', 18)}</button></div>
  ${S.state.settings.remind.period ? '' : `<p class="small" style="margin:12px 2px">${t('Le rappel « règles bientôt » est désactivé : active-le dans Réglages › Rappels pour voir ton kit sur l\'accueil.')}</p>`}
  <button class="btn soft" data-a="sheet-close" style="margin-top:14px">${t('Terminé')}</button>`;
});
const add = (v: string) => {
  v = v.trim();
  if (!v) return;
  commit((s) => { const k = (s.settings.kit ||= { items: [], done: [], for: '' }); if (!k.items.includes(v) && k.items.length < 12) k.items.push(v); });
};
on('kit-add', (el) => add(el.dataset.v!));
onInput('kit-v', (el) => { S.sheets[S.sheets.length - 1].v = (el as HTMLInputElement).value; });
on('kit-add-own', () => { const sh = S.sheets[S.sheets.length - 1]; const v = sh.v || ''; sh.v = ''; add(v); });
on('kit-del', (el) => commit((s) => { const k = s.settings.kit!; k.items = k.items.filter((x) => x !== el.dataset.v); k.done = k.done.filter((x) => x !== el.dataset.v); }));
void render;

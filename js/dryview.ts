// Un traitement qui arrête les règles (0.148), à l'écran : la question dans la fiche du traitement, la carte de l'accueil, la réponse de « Dis-le ». Le calcul est dans js/dry.ts.
import { S, on, render } from './app.ts';
import { today } from './core.ts';
import { icon } from './icons.ts';
import { t } from './i18n.ts';
import { HORMONAL } from './model.ts';
import { dryName, dryNow, steady, stops } from './dry.ts';
import type { Treat } from './treat.ts';

const trying = () => S.state.profile.mode === 'conception';
const notContra = () => (trying() ? '' : t('Ne compte pas dessus comme contraception, sauf si on te l\'a dit.') + ' ') + t('Si une grossesse est possible, fais un test.');
export const dryText = () => t('Ton traitement peut arrêter tes règles : c\'est attendu. Nacre ne donne plus de date et ne parle plus de retard.');
/** Pour « Dis-le » : l'essentiel en un paragraphe. */
export const drySays = () => `${dryText()} ${notContra()}`;
/** Terminé : la pause continue, avec ses mots. */
export const dryBack = () => t('Ce traitement est fini : tes règles peuvent mettre plusieurs semaines à revenir.');
const mine = () => `<button class="link" data-a="open" data-sheet="treat">${t('Mes traitements')}</button>`;
/** Diénogest, ou un nom que Nacre ne connaît pas : des saignements irréguliers peuvent en faire partie. */
const bleeds = () => { const x = dryNow(S.state, today()); return x && steady(x) ? t('Si tu saignes, note-le. Après le premier mois de traitement, dis-le aussi à la personne qui te suit.') : t('Si tu saignes, note-le. Si c\'est abondant, si ça dure ou si ça te gêne, dis-le à la personne qui te suit.'); };
export const dryCard = () => `<section class="card glass"><p class="eyebrow">${t('Prochaines règles')}</p><h3>${t('Prévisions en pause')}</h3><p class="muted">${dryText()} ${bleeds()}</p><p class="small" style="margin-top:8px"><b>${t('À savoir :')}</b> ${notContra()}</p>${mine()}</section>`;

/** La question de la fiche, cochée d'avance pour les noms connus. Enceinte, sous testostérone ou sous contraception hormonale, les prévisions suivent déjà autre chose. */
export function dryRow(sh: any, d: Treat): string {
  sh.dk = dryName(d.name); const p = S.state.profile; if (['pregnancy', 'hormone'].includes(p.mode) || HORMONAL.includes(p.contra)) return '';
  const yes = stops(d, trying());
  return `<p class="lab">${t('Tes règles')}</p><div class="chips"><button class="chip" data-a="tr-dry" aria-pressed="${yes}">${yes ? icon('check', 15) : ''}${t('Ce traitement arrête mes règles')}</button></div>${yes ? `<p class="small">${t('Nacre met ses prévisions en pause tant qu\'il est en cours.')} ${notContra()}</p>${d.every ? `<label class="lab" for="tr-s">${t('Depuis le')}</label><input class="field" type="date" id="tr-s" max="${today()}" value="${d.since || d.from}" data-in="tr-f" data-f="since" data-on="change">` : ''}` : ''}`;
}
/** Le nom vient de changer, et la réponse d'avance avec lui. */
export const dryTyped = (sh: any): boolean => sh.dk !== undefined && sh.dk !== dryName(sh.d?.name || '');
on('tr-dry', () => { const d = S.sheets[S.sheets.length - 1].d as Treat; d.dry = !stops(d, trying()); render(); });

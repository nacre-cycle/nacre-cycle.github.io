// Un traitement qui arrête les règles (0.148), à l'écran : la question dans la fiche du traitement, la carte de l'accueil, la réponse de « Dis-le ». Le calcul est dans js/dry.ts.
import { S, on, openSheet, render, toast, undoable } from './app.ts';
import { esc, today } from './core.ts';
import { icon } from './icons.ts';
import { fmtDM, t } from './i18n.ts';
import { HORMONAL } from './model.ts';
import { dryAsk, dryName, dryNow, steady, stops } from './dry.ts';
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
/* « Prends-tu toujours … ? » (0.155) : plus aucune prise notée depuis longtemps. Une question, pas une alerte ; en mode discret, sans le nom. */
const askTitle = (x: Treat) => (S.state.settings.discreet ? t('Prends-tu toujours ton traitement ?') : t('Prends-tu toujours « {n} » ?', { n: esc(x.name) }));
const askText = (last: string) => `${t('Aucune prise notée depuis le {d}.', { d: fmtDM(last) })} ${t('Si tu ne le prends plus, Nacre recommence à suivre le retour de tes règles.')}`;
const askChips = (x: Treat) => `<div class="chips" style="margin-top:10px"><button class="chip" data-a="dry-yes" data-id="${x.id}">${t('Oui')}</button><button class="chip" data-a="dry-no" data-id="${x.id}">${t('Non')}</button></div>`;
const askCard = () => { const q = dryAsk(S.state, today()); return q ? `<section class="card glass"><h3>${askTitle(q.x)}</h3><p class="muted" style="margin:0">${askText(q.last)}</p>${askChips(q.x)}</section>` : ''; };
/** La même question, sous une réponse de « Dis-le ». */
export const dryMore = (): string => { const q = dryAsk(S.state, today()); return q ? `<p style="margin:12px 0 0"><b>${askTitle(q.x)}</b></p><p class="muted" style="margin:0">${askText(q.last)}</p>${askChips(q.x)}` : ''; };
on('dry-yes', (el) => undoable(t('C\'est noté.'), (s) => { const x = s.settings.treat?.find((y) => y.id === el.dataset.id); if (x) x.seen = today(); }));
/** Non : la fin est la dernière prise notée. Rien noté, ou « oui » répondu depuis : la personne dit la date. */
on('dry-no', (el) => {
  const q = dryAsk(S.state, today()); if (!q || q.x.id !== el.dataset.id) return;
  if (!q.end) { openSheet({ type: 'treatedit', id: q.x.id, d: { ...structuredClone(q.x), to: today() } }); toast(t('Choisis sa date de fin.')); return; }
  undoable(t('Noté : fini le {d}. Tu peux changer cette date dans « Mes traitements ».', { d: fmtDM(q.end) }), (s) => { const x = s.settings.treat?.find((y) => y.id === q.x.id); if (x) x.to = q.end; });
});
/** Sa fiche vient d'être enregistrée : il est toujours pris, la question attend. */
export const drySeen = (d: Treat): void => { if (!d.every && !d.to && stops(d, trying())) d.seen = today(); };
export const dryCard = () => askCard() + `<section class="card glass"><p class="eyebrow">${t('Prochaines règles')}</p><h3>${t('Prévisions en pause')}</h3><p class="muted">${dryText()} ${bleeds()}</p><p class="small" style="margin-top:8px"><b>${t('À savoir :')}</b> ${notContra()}</p>${mine()}</section>`;

/** La question de la fiche, cochée d'avance pour les noms connus. Enceinte, sous testostérone ou sous contraception hormonale, les prévisions suivent déjà autre chose. */
export function dryRow(sh: any, d: Treat): string {
  sh.dk = dryName(d.name); const p = S.state.profile; if (['pregnancy', 'hormone'].includes(p.mode) || HORMONAL.includes(p.contra)) return '';
  const yes = stops(d, trying());
  return `<p class="lab">${t('Tes règles')}</p><div class="chips"><button class="chip" data-a="tr-dry" aria-pressed="${yes}">${yes ? icon('check', 15) : ''}${t('Ce traitement arrête mes règles')}</button></div>${yes ? `<p class="small">${t('Nacre met ses prévisions en pause tant qu\'il est en cours.')} ${notContra()}</p>${d.every ? `<label class="lab" for="tr-s">${t('Depuis le')}</label><input class="field" type="date" id="tr-s" max="${today()}" value="${d.since || d.from}" data-in="tr-f" data-f="since" data-on="change">` : ''}` : ''}`;
}
/** Le nom vient de changer, et la réponse d'avance avec lui. */
export const dryTyped = (sh: any): boolean => sh.dk !== undefined && sh.dk !== dryName(sh.d?.name || '');
on('tr-dry', () => { const d = S.sheets[S.sheets.length - 1].d as Treat; d.dry = !stops(d, trying()); render(); });

// Accompagner sans rien supposer (0.102, gratuit) : « Après, étape par étape » (fausse couche, grossesse arrêtée, IVG) et « Mes premières règles ».
import { S, on, onRender, sheetView, replaceSheet, toast, undoable } from './app.ts';
import * as store from './store.ts';
import { diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t } from './i18n.ts';
import { content, md, mdLine, srcHtml } from './content.ts';
import { getAge } from './cycles.ts';

interface Step { from: number; to: number; t: string; body: string; mood: string; do: string; watch: string }
interface Msg { to: string; m: string }
const loss = (): { steps: Step[]; say: Msg[] } => content()?.loss || { steps: [], say: [] };
/** Jours depuis la fin de la grossesse (premier saignement, comme sur le cercle) ; -1 si aucune, si un bébé est né depuis, ou si une autre grossesse a commencé. Un test encore positif dans les 6 semaines n'en est pas une. */
const since = () => { const p = S.state.profile, d = S.a?.lossAt, n = d && d <= today() && p.mode !== 'pregnancy' && p.mode !== 'postpartum' ? diff(d, today()) : -1; return S.a?.ptest && n > 42 ? -1 : n; };
/** Au-delà de 22 semaines, « Suivre mon cycle » choisi après la grossesse veut souvent dire une naissance. */
const late = () => { const p = S.state.profile; return !!p.pregStart && !!p.pregEnd && diff(p.pregStart, p.pregEnd) > 154; };
/** Accueil : pendant 12 semaines, puis dans Explorer. Se masque d'un geste (mode choisi par erreur, ou simplement pas envie). */
export function lossCard(): string {
  const n = since(), x = n < 0 || n > 83 || S.state.settings.lossOff === S.a?.lossAt ? null : loss().steps.find((y) => n >= y.from && n <= y.to);
  if (!x) return '';
  const hide = `<button class="link" data-a="ls-off" style="color:var(--ink2)">${t('Ne plus afficher')}</button>`;
  if (late()) return `<section class="card glass alert info"><b>${t('Ta grossesse est terminée')}</b><p class="small" style="margin:4px 0 8px">${t('Si ton bébé est né, dis-le dans « Ma situation » : Nacre s\'adaptera. Sinon, un accompagnement étape par étape est là si tu en as envie.')}</p><div class="row"><button class="link" data-a="open" data-sheet="mode">${t('Ma situation')}</button><button class="link" data-a="open" data-sheet="loss">${t('Prendre soin de toi')}</button>${hide}</div></section>`;
  return `<section class="card glass alert info"><p class="eyebrow">${t('Prendre soin de toi, étape par étape')}</p><b>${esc(x.t)}</b><div class="row"><button class="link" data-a="open" data-sheet="loss">${t('Ouvrir')}</button>${hide}</div></section>`;
}
on('ls-off', () => undoable(t('Carte masquée. Elle reste dans Explorer.'), (s) => { s.settings.lossOff = S.a?.lossAt || undefined; }));
export const hasLoss = () => since() >= 0 && since() <= 366;
const msgs = (xs: Msg[]) => (xs.length ? `<p class="section-title" role="heading" aria-level="3">${t('Des mots tout prêts')}</p>${xs.map((x) => `<section class="card glass msg"><small>${esc(x.to)}</small><p>${esc(x.m)}</p><button class="chip sm" data-a="msg-send" data-m="${esc(x.m)}" aria-label="${t('Envoyer ou copier')} : ${esc(x.to)}">${icon('share', 15)} ${t('Envoyer ou copier')}</button></section>`).join('')}` : '');
on('msg-send', async (el) => {
  const text = el.dataset.m!;
  if (text.includes('[')) { try { await navigator.clipboard.writeText(text); toast(t('Message copié : complète ce qui est entre crochets.')); } catch { toast(t('Copie impossible sur ce navigateur.')); } return; }
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e: any) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast(t('Message copié : colle-le dans ta messagerie.')); } catch { toast(t('Copie impossible sur ce navigateur.')); }
});
sheetView('loss', (sh) => {
  const { steps: xs, say } = loss(), n = since(), now = xs.findIndex((y) => n >= y.from && n <= y.to), i = Math.min(xs.length - 1, Math.max(0, sh.i !== undefined ? Number(sh.i) : now)), x = xs[i];
  if (!x) return `<h2>${t('Prendre soin de toi, étape par étape')}</h2><p class="muted">${t('Rien à lire pour l\'instant.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const when = x.to > 9000 ? t('après {n} semaines', { n: Math.round(x.from / 7) }) : x.to < 42 ? t('jours {a} à {b}', { a: x.from, b: x.to }) : t('semaines {a} à {b}', { a: Math.floor(x.from / 7), b: Math.ceil((x.to + 1) / 7) });
  const row = (ic: string, title: string, txt: string) => `<h3>${icon(ic, 18)}${title}</h3><p>${mdLine(txt)}</p>`;
  return `<div class="shead"><button class="iconbtn" data-a="ls-go" data-v="${i - 1}" ${i ? '' : 'disabled style="opacity:.3"'} aria-label="${t('Étape précédente')}">${icon('left')}</button><h2 class="center" style="font-size:18px">${esc(x.t)}<small class="pw-d">${i === now ? t('En ce moment') : when}</small></h2><button class="iconbtn" data-a="ls-go" data-v="${i + 1}" ${i < xs.length - 1 ? '' : 'disabled style="opacity:.3"'} aria-label="${t('Étape suivante')}">${icon('right')}</button></div>
    ${row('heart', t('Ton corps'), x.body)}${row('smile', t('Ton moral'), x.mood)}${row('check', t('Ce qui peut aider'), x.do)}
    <div class="prose"><p class="call urg">${mdLine(x.watch)}</p></div>
    ${msgs(say)}
    <button class="btn soft" data-a="open" data-sheet="info" data-page="help">${t('Trouver quelqu\'un à qui parler')}</button>
    <p class="small">${t('Des repères moyens. Il n\'y a pas de bonne façon de vivre ce moment, ni de délai à respecter.')}</p>${srcHtml('perte')}`;
});
on('ls-go', (el) => replaceSheet({ type: 'loss', i: Number(el.dataset.v) }));

/* ---------- Mes premières règles ---------- */
interface First { ok: [string, string][]; talk: [string, string, string][]; words: [string, string][]; say: Msg[]; how: [string, string][] }
const first = (): First | null => content()?.first || null;
/** Proposé d'office avant 15 ans ; ensuite, toujours trouvable par la recherche. */
export const young = () => { const y = getAge(S.state, today()), p = S.state.profile; return y !== null && y < 15 && p.mode === 'standard' && !p.birth && !p.loss && !S.a?.lossAt && !S.a?.ptest; };
export function firstCard(): string {
  const seen = S.state.settings.read || [];
  return first() && young() && !seen.includes('_first') ? `<button class="card glass selfcare" data-a="open" data-sheet="first"><span class="bdot" aria-hidden="true"></span><span class="lt"><b>${t('Mes premières règles')}</b><small>${t('Ce qui est normal, quoi faire, quoi dire')}</small></span>${icon('chev', 18, 'chev')}</button>` : '';
}
// Ouverte une fois, d'où que ce soit : la carte de l'accueil a fait son travail.
onRender(() => { if (S.sheets[S.sheets.length - 1]?.type === 'first' && !S.locked && !(S.state.settings.read || []).includes('_first')) { S.state.settings.read = [...(S.state.settings.read || []), '_first']; store.save(S.state); } });
sheetView('first', (sh) => {
  const f = first(), tab = sh.tab || 'ok';
  if (!f) return `<h2>${t('Mes premières règles')}</h2><p class="muted">${t('Rien à lire pour l\'instant.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const tabs: [string, string][] = [['ok', t('C\'est normal')], ['talk', t('J\'en parle')], ['how', t('Comment faire')], ['words', t('Les mots')], ['say', t('Quoi dire')]];
  const li = (a: string, b: string, c = '') => `<details class="card glass fst"><summary>${esc(a)}${c ? `<small>${esc(c)}</small>` : ''}</summary>${md(b)}</details>`;
  const body = tab === 'ok' ? f.ok.map(([a, b]) => li(a, b)).join('') : tab === 'talk' ? f.talk.map(([a, b, c]) => li(a, b, c)).join('') + `<button class="btn soft" data-a="open" data-sheet="info" data-page="help">${t('Des numéros gratuits')}</button>`
    : tab === 'how' ? f.how.map(([a, b]) => li(a, b)).join('') + `<button class="btn soft" data-a="open" data-sheet="kit">${t('Préparer mon kit des règles')}</button>` : tab === 'words' ? f.words.map(([a, b]) => li(a, b)).join('') : msgs(f.say);
  return `<h2>${t('Mes premières règles')}</h2><p class="muted">${t('Tu n\'as rien à savoir d\'avance. Ouvre ce qui t\'intéresse.')}</p>
    <div class="chips fst-t" role="group" aria-label="${t('Mes premières règles')}">${tabs.map(([k, l]) => `<button class="chip" data-a="fr-tab" data-v="${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}</div>
    ${body}${srcHtml('premieres')}`;
});
on('fr-tab', (el) => replaceSheet({ type: 'first', tab: el.dataset.v }));

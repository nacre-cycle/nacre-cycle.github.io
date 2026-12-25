// L'humeur avant les règles (0.152) : les réponses de « Dis-le », la journée perturbée par le moral, les idées noires dans le rapport (seulement si la personne le choisit), et un rappel avant les jours difficiles.
import { S, on, onLock, onRender, render } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { getLang, t, tn, fmtDM } from './i18n.ts';
import { answerTo, type Rep } from './answers.ts';
import { content, mdLine } from './content.ts';
import { articleTitle } from './library.ts';
import { netLine, safety, tels } from './care.ts';
import { likely } from './chances.ts';
import { impactLabel } from './pain.ts';
import { hard, HARD_MOODS, pmsSummary } from './pmssum.ts';
import type { Analysis } from './cycles.ts';
import type { Day, State } from './model.ts';
import { badSaid, drugSaid, lowBefore, lowOnly, pmddSaid, reliefSaid, warnSaid, whenLow } from './moodw.ts';

const chip = (label: string, attrs: string, ic: string) => `<button class="chip wrapc" ${attrs}>${icon(ic, 18)} ${label}</button>`;
const card = (title: string, text: string, chips: string[]) => `<section class="card glass say-ans" data-say><h3>${title}</h3><p class="muted" style="margin:0">${text}</p><div class="chips" style="margin-top:10px">${chips.filter(Boolean).join('')}</div></section>`;
const art = (id: string) => (articleTitle(id) ? chip(esc(articleTitle(id)), `data-a="art-open" data-page="${id}"`, 'book') : '');
const pms = () => (S.a?.kind === 'normal' ? chip(t('Avant mes règles'), 'data-a="open" data-sheet="pms"', 'moon') : '');
const ASK: Record<string, [string, string]> = { fr: ['humeur regles', 'tdpm'], en: ['mood period', 'pmdd'], es: ['humor regla', 'tdpm'], pt: ['humor menstruacao', 'tdpm'], de: ['stimmung periode', 'pmdd'], it: ['umore mestruazioni', 'tdpm'] };
/** Une réponse déjà écrite et sourcée (js/content/<langue>/reponses.ts). */
const written = (page: string, k: 0 | 1): Rep | null => answerTo((ASK[getLang()] || ASK.fr)[k], ((content()?.answers || []) as Rep[]).filter((x) => x.art === page));

const STRONG = () => t('Si tu penses à mourir ou à te faire du mal, parle à quelqu\'un maintenant : ces personnes sont là pour écouter, sans juger. En danger immédiat, appelle le 15 ou le 112.');
/** Ce que « Dis-le » ajoute sous l'aide. `shown` : la réponse déjà affichée, pour ne pas la dire deux fois. `alone` : cette réponse est la bonne, celle d'à côté peut se taire ; `quiet` : la liste « À lire » n'ajoute rien ; `open` : la phrase dit autre chose encore, tous les numéros restent dessous. */
export function moodSay(q: string, care: string, shown: string): { html: string; alone?: boolean; quiet?: boolean; open?: boolean } {
  const none = { html: '' }; if (S.state.profile.mode === 'pregnancy' || S.a?.ptest || /data-page="(?:emergency|afterbirth)"/.test(care) || care.includes(tels('v')) || care.includes(STRONG())) return none; // une envie de mourir : l'aide, et rien d'autre
  const rep = (page: string, k: 0 | 1, more: string[]) => { const r = written(page, k); return !r || shown.includes(`<h3>${esc(r.q)}</h3>`) ? '' : card(esc(r.q), mdLine(r.a), more); };
  if (warnSaid(q)) return { html: card(t('Mes jours difficiles'), t('Nacre peut te prévenir 2 jours avant qu\'ils reviennent d\'habitude, dès que tes notes montrent un rythme net.'), [chip(t('Rappels'), 'data-a="open" data-sheet="reminders"', 'bell'), pms()]), alone: true, quiet: true };
  if (whenLow(q)) { const d = hardStart(S.state, S.a); return { html: card(t('Mes jours difficiles'), d ? t('Tes jours difficiles commencent souvent vers le {d}.', { d: fmtDM(d) }) : t('Pas encore de rythme net dans tes notes. Note ton humeur quelques jours avant et après tes règles : Nacre compare les deux.'), [pms(), d ? chip(t('Rappels'), 'data-a="open" data-sheet="reminders"', 'bell') : '']), alone: true, quiet: true }; }
  if (pmddSaid(q)) return { html: rep('pms', 1, [pms(), art('pmdd')]), open: true };
  if (drugSaid(q)) return { html: card(t('Antidépresseur et règles'), t('Certains antidépresseurs peuvent dérégler les règles. N\'arrête pas ton traitement d\'un coup : parles-en d\'abord à la personne qui te le prescrit, ou en pharmacie. Noter tes règles ici aide à voir ce qui change.'), [chip(t('Mes traitements'), 'data-a="open" data-sheet="treat"', 'pill')]), quiet: true };
  if (reliefSaid(q)) return { html: rep('mood', 0, [pms(), art('mood')]), alone: true, quiet: true };
  return lowBefore(q) ? { html: rep('mood', 0, [pms(), art('mood')]), open: !lowOnly(q) } : none;
}
/** « Je vais mal », et rien d'autre : la carte douce, au lieu de « Rien à cocher ». Un malaise se dit aussi comme ça : les numéros d'urgence restent dessous. */
export const badCard = (q: string): string => (badSaid(q) ? `<section class="card glass alert say-care" data-say><h3>${t('Tu n\'as pas à affronter ça sans aide')}</h3><p class="muted" style="margin:0 0 10px">${t('Si ça ne va vraiment pas, tu peux parler à quelqu\'un maintenant, sans avoir à te justifier.')}</p>${tels('d')}<button class="btn soft" data-a="open" data-sheet="info" data-page="help">${t('Toutes les ressources d\'aide')}</button><button class="btn soft" data-a="say-asnote">${icon('note', 18)} ${t('Garder en note du jour')}</button></section>${netLine('u')}${safety(q, '', false) === netLine('v') ? netLine('v') : '' /* entendu par le calcul : il reste */}` : '');

/* ---------- Une journée perturbée par le moral, sans douleur ---------- */
/** Dans la fiche du jour, sous une humeur difficile. Avec une douleur notée, « Ma douleur » pose déjà la question. */
export const moodHitRow = (d: Day): string => (d.moodHit !== undefined || (!d.pain && d.mood?.some((k) => HARD_MOODS.includes(k)))
  ? `<div data-reveal="mhit"><p class="small" style="margin:12px 0 6px">${t('Ton moral a-t-il empêché quelque chose ?')}</p><div class="chips">${[0, 1, 2, 3].map((n) => `<button class="chip" data-a="d-num" data-f="moodHit" data-v="${n}" aria-pressed="${d.moodHit === n}">${impactLabel(n)}</button>`).join('')}</div></div>` : '');
const SPAN = 183, before = (a: Analysis, d: string) => a.periods.some((p) => d < p.start && d >= addDays(p.start, -7)), within = (s: State, f: (d: Day) => boolean) => Object.keys(s.days).filter((d) => d > addDays(today(), -SPAN) && d <= today() && f(s.days[d]));
const tell = (a: Analysis, xs: string[], first: string) => { const n = xs.filter((d) => before(a, d)).length; return first + (n ? ' ' + t('Dont, dans les 7 jours avant les règles : {n}.', { n }) : ''); };
/** Rapport : les journées annulées ou passées au lit à cause du moral. */
export function hitLine(s: State, a: Analysis): string { const xs = within(s, (d) => (d.moodHit || 0) >= 2); return xs.length ? tell(a, xs, t('Journées perturbées par le moral ces 6 derniers mois : {n}.', { n: xs.length })) : ''; }

/* ---------- Idées noires dans le rapport : seulement si la personne le choisit ---------- */
// Comme « Inclure mes rapports notés » (ttc.ts) : éteint à chaque ouverture du rapport, et au verrouillage.
let withDark = false;
onLock(() => { withDark = false; });
export const repDarkOff = () => { withDark = false; };
on('rep-dark', () => { withDark = !withDark; render(); });
const darkDays = (s: State) => within(s, (d) => !!d.mood?.includes('dark'));
const darkLine = (s: State, a: Analysis, xs = darkDays(s)) => tell(a, xs, tn(xs.length, 'Idées noires notées {n} jour ces 6 derniers mois.', 'Idées noires notées {n} jours ces 6 derniers mois.'));
export const reportDark = (): string => (withDark && darkDays(S.state).length ? `<h2>${t('Idées noires')}</h2><p>${esc(darkLine(S.state, S.a))}</p>` : '');
/** Sous le rapport, hors du document : le choix, la phrase exacte, et le numéro d'écoute dans tous les cas. */
export function darkAsk(s: State): string {
  const n = darkDays(s).length; if (!n) return '';
  return `<section class="card glass alert say-care" style="margin-top:12px"><h3>${t('En parler dans le rapport ?')}</h3><p class="small" style="margin:0 0 8px">${tn(n, 'Tu as noté des idées noires {n} jour ces 6 derniers mois.', 'Tu as noté des idées noires {n} jours ces 6 derniers mois.')} ${t('Le rapport n\'en dit rien, sauf si tu le choisis ici. Le dire en consultation peut vraiment aider.')}</p>
    <div class="chips"><button class="chip" data-a="rep-dark" aria-pressed="${withDark}">${withDark ? icon('check', 15) : ''}${t('Ajouter mes idées noires')}</button></div>
    ${withDark ? `<p class="small" data-say style="margin:8px 0 0">${t('Le rapport dira : « {x} »', { x: esc(darkLine(s, S.a)) })}</p>` : ''}${tels('d')}</section>`;
}

/* ---------- Un rappel avant les jours difficiles, choisi par la personne ---------- */
/** Combien de jours avant les règles ils commencent d'habitude (12 au plus), ou 0 sans rythme net. Une série peut sauter un jour. */
export function hardLead(s: State, a: Analysis): number {
  if (a.kind !== 'normal' || a.wide || pmsSummary(s, a).verdict !== 'pre') return 0;
  const runs = a.cycles.filter((c) => !c.excluded && !c.flagged && c.length >= 21).slice(-6).map((c) => { let k = 0; for (let i = 1; i <= 12 && i <= k + 2; i++) { const d = s.days[addDays(c.next, -i)]; if (d && hard(d)) k = i; } return k; }).filter(Boolean).sort((x, y) => x - y);
  return runs.length < 2 ? 0 : runs[Math.floor((runs.length - 1) / 2)];
}
/** Le premier jour où ils reviennent d'habitude, pour les prochaines règles. */
export function hardStart(s: State, a: Analysis): string { const k = a?.kind === 'normal' && a.next && !a.inPeriod && !(a.late > 0) && !a.ptest ? hardLead(s, a) : 0; return k ? addDays(likely(a), -k) : ''; }
const hardFrom = (s: State, a: Analysis) => (s.settings.remind.hard ? hardStart(s, a) : '');
/** Le jour de la notification (texte neutre) : une date, une carte sur l'accueil ce jour-là. */
export const hardDates = (s: State, a: Analysis): string[] => { const d = hardFrom(s, a), x = d && addDays(d, -2); return x && x >= today() && x <= addDays(today(), 20) ? [x] : []; };
export const hardCard = (s: State, a: Analysis): string => { const d = hardFrom(s, a), n = d ? diff(today(), d) : 9; return n < 0 || n > 2 ? '' : `<section class="card glass alert info"><b>${t('Mes jours difficiles')}</b><p class="small" style="margin:4px 0 8px">${t('Tes jours difficiles commencent souvent vers le {d}.', { d: fmtDM(d) })} ${t('Tu peux alléger ces jours-là, ou prévenir quelqu\'un.')}</p><button class="link" data-a="open" data-sheet="pms">${t('Avant mes règles')}</button></section>`; };
/** Dans « Avant mes règles », quand le rythme est net. */
export const hardTog = (): string => `<button class="chip" data-a="rm" data-k="hard" aria-pressed="${!!S.state.settings.remind.hard}" style="margin-top:10px">${icon('bell', 16)} ${t('Me prévenir 2 jours avant')}</button>`;

/* ---------- « Idées noires » touché : le numéro vient sous les yeux ---------- */
// Même sur un petit écran : la carte qui vient d'apparaître dans la fiche ouverte (ou sur l'accueil) est amenée au milieu.
let last: { on: unknown; card: boolean } = { on: null, card: true };
onRender(() => {
  const top = S.sheets[S.sheets.length - 1] || S.tab, xs = [...document.querySelectorAll('[data-dark]')], el = xs[xs.length - 1], here = !!el && (!S.sheets.length || !!el.closest('.sheet'));
  if (here && last.on === top && !last.card) requestAnimationFrame(() => el.scrollIntoView({ block: 'center' }));
  last = { on: top, card: here };
});

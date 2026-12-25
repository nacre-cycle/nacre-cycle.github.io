// Les mois après une naissance (0.148) : absence de règles, pilule sans pause, saignement qui dure, retour des règles, rapport de la visite des 6 à 8 semaines.
// Après la perte d'un bébé (profile.loss) : jamais un mot sur l'allaitement, sur « ton bébé » ou sur une nouvelle grossesse.
import { S, closeSheet, commit, on, render, undoable } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { colon, fmtNum, fmtShort, t, tn } from './i18n.ts';
import { inLochia, LOCHIA, lochiaEnd, type Analysis } from './cycles.ts';
import { HORMONAL, LOW_MOODS, type State } from './model.ts';

/** Jours depuis la naissance ; -1 sans date, ou enceinte de nouveau. */
export const bornN = (s: State = S.state): number => { const p = s.profile; return p.birth && p.birth <= today() && p.mode !== 'pregnancy' ? diff(p.birth, today()) : -1; };
/** Un cycle complet a-t-il suivi la naissance ? */
const fullSince = (s: State, a: Analysis): number => a.cycles.filter((c) => c.start > s.profile.birth! && !c.excluded && !c.flagged && !c.horm).length;
/** Aucune règle n'est attendue : ni date, ni « premier jour de retard ». */
export const noExpected = (): boolean => S.a?.kind === 'postpartum' || (S.a?.kind === 'suppressed' && S.state.profile.mode !== 'hormone');

/** « Pas de règles depuis l'accouchement » : attendu en allaitant ou sous hormones, la première année. Sinon, le conseil des 3 mois reste. */
export function bornDry(quit = false, lost = false): { title: string; text: string; art: string } | null {
  const p = S.state.profile, a = S.a, n = bornN();
  if (n < 0 || n > 365 || !a || a.ptest || a.lastStart || p.mode === 'hormone' || p.mode === 'perimenopause') return null;
  const loss = !!p.loss || lost, milk = !!p.breastfeeding && !loss && !quit, horm = HORMONAL.includes(p.contra);
  return { title: t('Le retour des règles ?'), art: loss ? 'late' : 'postpartum', text: [
    milk ? t('En allaitant, elles reviennent souvent après plusieurs mois : ne pas en avoir est fréquent.') : t('Après un accouchement, elles reviennent souvent en 6 à 8 semaines, parfois plus tard.'),
    horm ? t('Avec ta contraception, elles peuvent aussi être irrégulières ou ne pas venir.') : '',
    loss ? '' : t('Une grossesse est possible avant leur retour. Au moindre doute, fais un test : il est fiable 3 semaines après le rapport.'),
    milk || horm ? '' : t('Après 3 mois sans règles, un avis médical est conseillé.'),
  ].filter(Boolean).join(' ') };
}

/** La même réponse après la perte d'un bébé, à tout moment. */
export const lossBack = () => ({ title: t('Le retour des règles ?'), art: 'late', text: t('Après un accouchement, elles reviennent souvent en 6 à 8 semaines, parfois plus tard.') + ' ' + t('Après 3 mois sans règles, un avis médical est conseillé.') });
/** Pilule sans pause après une naissance, règles pas encore revenues : Nacre ne fera pas de prévision, même après un saignement. */
export const popOnly = (s: State, a: Analysis): boolean => s.profile.mode === 'postpartum' && a.kind === 'postpartum' && s.profile.contra === 'pill' && (!s.profile.regimen || s.profile.regimen === 'cont');
/** Pilule cochée ces 7 derniers jours (une case vide au plus), aucun oubli noté : la phrase « grossesse possible » n'apprend rien. Au moindre trou, elle reste. */
export const popTaken = (s: State): boolean => { let ok = 0; for (let i = 0; i <= 7; i++) { const v = s.days[addDays(today(), -i)]?.pill; if (v === 'missed') return false; if (i && v === 'taken') ok++; } return ok >= 6; };
export const POPTEXT = () => t('Avec ta pilule, les règles peuvent revenir, être irrégulières ou ne pas venir. Nacre ne fera pas de prévision.');

/** Le saignement d'après naissance continue au-delà de 6 semaines (traces à part). */
const stillBleeds = (s: State): boolean => { const T = today(), e = lochiaEnd(s); return bornN(s) > LOCHIA && !!e && e > addDays(s.profile.birth!, LOCHIA) && diff(e, T) <= 1 && [T, addDays(T, -1)].some((d) => !!s.days[d]?.flow && s.days[d].flow !== 'spotting'); };
export const stillLine = (s: State): string => (stillBleeds(s) ? `<p><b>${t('Tu saignes encore, plus de 6 semaines après l\'accouchement : dis-le à ta sage-femme ou à un ou une médecin. Si ça augmente, si ça sent mauvais ou avec de la fièvre, appelle aujourd\'hui.')}</b></p>` : '');

/** Les règles semblent revenues, ou la situation a changé : ce que disait la carte « Après l'accouchement » ne disparaît pas d'un coup. */
export function bornNote(): string {
  const s = S.state, a = S.a, p = s.profile, n = bornN();
  if (n < 0 || n > 365 || a.ptest || a.kind === 'postpartum' || inLochia(s, today())) return '';
  const fresh = !fullSince(s, a), bare = ['none', 'condom', 'other_nh'].includes(p.contra) || (p.contra === 'pill' && !popTaken(s));
  const xs = [n <= 84 ? stillLine(s) || (a.inPeriod && fresh ? `<p class="small">${t('Si ça n\'a jamais vraiment cessé depuis la naissance, dis-le à ta sage-femme.')}</p>` : '') : '',
    !p.loss && fresh && bare && (p.breastfeeding || n < 183) ? `<p class="small">${p.breastfeeding ? t('Une grossesse est possible, même en allaitant. Dès que les règles reviennent, même de simples traces, ne compte pas sur l\'allaitement pour l\'éviter.') : t('Une nouvelle grossesse est possible dès 3 semaines après l\'accouchement, même sans règles et même en allaitant.')}</p>` : ''].filter(Boolean);
  if (!xs.length && n > 84) return '';
  return `<section class="card glass"><p class="eyebrow">${t('Après l\'accouchement')}</p>${xs.join('')}<div class="row" style="flex-wrap:wrap">${n <= 84 ? `<button class="link" data-a="open" data-sheet="info" data-page="afterbirth">${t('Quand appeler ?')}</button>` : ''}${xs.length && !p.loss ? `<button class="link" data-a="art-open" data-page="postpartum">${t('En savoir plus')}</button>` : ''}</div></section>`;
}

/** Deux cycles revenus, ou un an après : proposer la situation ordinaire. « Plus tard » : trois mois de calme. */
export function bornBack(): string {
  const s = S.state, a = S.a, p = s.profile, n = bornN();
  if (p.mode !== 'postpartum' || n <= LOCHIA || a.ptest) return '';
  const back = fullSince(s, a) >= 2, seen = String(s.settings.bornSeen || '');
  if ((!back && (n <= 365 || p.loss)) || (/^\d{4}-\d\d-\d\d$/.test(seen) && diff(seen, today()) < 90)) return '';
  const none = !back && !a.lastStart && !HORMONAL.includes(p.contra);
  return `<section class="card glass alert info"><b>${back ? t('Tes règles sont revenues') : t('Un an a passé depuis la naissance')}</b><p class="small" style="margin:4px 0 8px">${none ? t('Toujours pas de règles ? Parles-en à une sage-femme ou à un ou une médecin.') + ' ' : ''}${t('Tu peux passer à « Suivre mon cycle » : les alertes habituelles reprendront.')}${p.breastfeeding && !p.loss ? ' ' + t('« J\'allaite » reste dans « Ma situation ».') : ''}</p><div class="chips"><button class="chip" data-a="m-set" data-v="standard">${icon('check', 16)} ${t('Suivre mon cycle')}</button><button class="link" data-a="born-later">${t('Plus tard')}</button></div></section>`;
}
on('born-later', () => commit((s) => { s.settings.bornSeen = today(); }));

/** « J'allaite » se corrige dans toutes les situations, tant que la naissance a moins de deux ans ou que la case est cochée. */
export const milkRow = (p: State['profile']): boolean => p.mode !== 'postpartum' && p.mode !== 'pregnancy' && !p.loss && (!!p.breastfeeding || (!!p.birth && p.birth <= today() && diff(p.birth, today()) <= 730));

/** « Oubli » : un seul comprimé, pris dans le délai. La fiche dit que la protection est maintenue ; l'accueil ne doit plus dire le contraire. */
export function lateBtn(steps: string[], day: string, what?: string): string {
  const s = S.state; let n = 0; for (let i = 0; i < 7; i++) if (s.days[addDays(today(), -i)]?.pill === 'missed') n++;
  return what === 'pill' && steps[0] === 'ok' && steps.includes('covered') && s.profile.contra === 'pill' && n === 1 && s.days[day]?.pill === 'missed' ? `<p class="small" style="margin:8px 0 0">${t('Elle est notée comme oubliée. Si tu l\'as prise, corrige-le : le message de l\'accueil s\'en ira.')}</p><button class="btn soft" data-a="ug-late" data-d="${day}">${icon('check', 18)} ${t('Noter : prise en retard')}</button>` : '';
}
on('ug-late', (el) => { const d = el.dataset.d!; if (S.state.days[d]?.pill !== 'missed') return; undoable(t('C\'est noté.'), (s) => { s.days[d] = { ...s.days[d], pill: 'taken', u: Date.now() }; }); closeSheet(); });

/* ---------- Rapport ---------- */
let mood = true; // montrée dans l'aperçu, et retirée d'un geste : ce rapport peut être lu par d'autres
export const repMoodOn = () => { mood = true; };
const lowDays = (s: State): string[] => { const b = s.profile.birth!; return Object.keys(s.days).filter((d) => d >= b && d <= today() && s.days[d].mood?.some((m) => LOW_MOODS.includes(m))); };
const inRep = (s: State): boolean => { const n = bornN(s); return s.profile.mode === 'postpartum' && n >= 0 && n <= 183; };
on('rep-mood', () => { mood = !mood; render(); });
export const repMoodHtml = (s: State): string => (inRep(s) && lowDays(s).length ? `<div class="chips" style="margin:12px 0 0"><button class="chip" data-a="rep-mood" aria-pressed="${mood}">${t('Inclure mon humeur')}</button></div>` : '');
/** Ce que la visite des 6 à 8 semaines a besoin de lire : fièvre, moral, symptômes, depuis la naissance. */
export function bornFacts(s: State, syms: (from: string, to: string) => string): string {
  if (!inRep(s)) return '';
  const b = s.profile.birth!, T = today(), hot = Object.keys(s.days).filter((d) => d >= b && d <= T && (s.days[d].sym?.includes('fever') || (s.days[d].temp || 0) >= 38)).sort(), low = mood ? lowDays(s).length : 0, often = syms(b, T);
  const xs = [hot.length ? tn(hot.length, 'Fièvre notée {n} jour', 'Fièvre notée {n} jours') + colon() + ' ' + hot.slice(0, 6).map((d) => fmtShort(d) + ((s.days[d].temp || 0) >= 38 ? ` (${fmtNum(s.days[d].temp!)} °C)` : '')).join(', ') + (hot.length > 6 ? '…' : '') : '',
    low ? tn(low, 'Humeur triste, anxieuse ou sans énergie notée {n} jour', 'Humeur triste, anxieuse ou sans énergie notée {n} jours') : '', often ? `${t('Symptômes fréquents')}${colon()} ${often}` : ''].filter(Boolean);
  return xs.length ? `<h2>${t('Depuis l\'accouchement')}</h2><ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
}
/** Questions de la visite, tant que les règles ne sont pas revenues. Elles ne disent rien de l'humeur notée. */
export function bornQuestions(): string[] {
  const p = S.state.profile; if (!inRep(S.state) || S.a.kind !== 'postpartum') return [];
  return [t('Moral, sommeil, fatigue : qu\'est-ce qui est habituel après un accouchement, et quand demander de l\'aide ?'), t('Cicatrice et douleurs : est-ce que tout guérit bien ?'), t('Fuites ou sensation de poids en bas : faut-il une rééducation du périnée ?'),
    ...(p.loss ? [] : [p.breastfeeding ? t('Quelle contraception convient pendant l\'allaitement ?') : p.contra === 'none' ? t('Quelle contraception me conviendrait maintenant ?') : ''])].filter(Boolean);
}

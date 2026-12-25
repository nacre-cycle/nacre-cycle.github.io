// La température au réveil, dite avec des mots : fièvre, mesures qui manquent, désaccord avec le test d'ovulation, champ de l'accueil (essai du 25/12/2026).
import { addDays, diff } from './core.ts';
import { tempShift, type Analysis } from './cycles.ts';
import { icon } from './icons.ts';
import { t, fmtDM, colon } from './i18n.ts';
import type { Day, State } from './model.ts';
import { tempAuto, tempOff } from './tempera.ts';

type Days = Record<string, Day>;
const counted = (days: Days, from: string, to: string) => Object.keys(days).filter((d) => d >= from && d <= to && typeof days[d]?.temp === 'number' && !tempOff(days[d])).sort();
/** Une montée se voit, mais des matins sans mesure empêchent de la dater : ces matins-là. */
export function tempGap(days: Days, from: string, to: string): { from: string; to: string } | null {
  const up = tempShift(days, from, to, true); if (!up || tempShift(days, from, to)) return null;
  const at = counted(days, from, to), i = at.indexOf(up), [a, b] = [0, 1, 2].map((k) => [at[i + k - 1], at[i + k]]).sort((x, y) => diff(y[0], y[1]) - diff(x[0], x[1]))[0];
  return { from: addDays(a, 1), to: addDays(b, -1) };
}
/** Projet bébé : la température et le test d'ovulation ne disent pas la même chose, sans qu'on sache lequel se trompe. `late` : test positif après la montée. `flat` : la température n'a pas monté 6 jours après le test (avant, une montée normale ne se voit souvent pas encore). */
export function ovuClash(s: State, a: Analysis): 'late' | 'flat' | null {
  const lh = a.lhPositive, T = a.today; if (!lh || !a.lastStart || a.late > 0) return null;
  if (a.ovuConfirmed) return lh > addDays(a.ovuConfirmed, 2) ? 'late' : null;
  if (diff(lh, T) < 6) return null;
  // « Pas nettement monté » doit être vrai : ni montée durable, ni moyenne plus haute de 0,15 °C (un seul matin bas suffit à cacher une vraie montée à la règle des trois hautes).
  const at = counted(s.days, a.lastStart, T), low = at.filter((d) => d <= lh).slice(-6), up = at.filter((d) => d > addDays(lh, 2)), mean = (xs: string[]) => xs.reduce((n, d) => n + s.days[d].temp!, 0) / xs.length;
  return at.length >= 9 && low.length >= 4 && up.length >= 4 && mean(up) - mean(low) < 0.15 && !tempShift(s.days, a.lastStart, T, true) ? 'flat' : null;
}
/** Ce qui remplace « ovulation probable dans les 1 à 2 jours » quand la température dit autre chose. Vide : rien à redire. */
export function ovuNote(s: State, a: Analysis): string {
  const k = ovuClash(s, a);
  if (k === 'late') return t('Ta température a monté le {u}, et ton test d\'ovulation est positif le {d} : les deux mesures ne concordent pas. Dans le doute, garde un rapport tous les 2 à 3 jours.', { u: fmtDM(addDays(a.ovuConfirmed!, 1)), d: fmtDM(a.lhPositive!) });
  if (k === 'flat') return t('Ton test d\'ovulation est positif le {d}, mais ta température n\'a pas nettement monté : les deux mesures ne concordent pas. Cela arrive, et une courbe plate ne prouve pas l\'absence d\'ovulation. Dans le doute, garde un rapport tous les 2 à 3 jours.', { d: fmtDM(a.lhPositive!) });
  return a.ovuConfirmed && a.lhPositive && a.lhPositive > a.ovuConfirmed ? `${t('Test d\'ovulation positif')}${colon()} ${fmtDM(a.lhPositive)}` : '';
}
/** Courbe sans montée datée : des matins manquent, ou le cycle est fini. Vide : la phrase habituelle suffit. */
export function noRise(days: Days, from: string, to: string, n: number, over: boolean): string {
  const g = tempGap(days, from, to);
  if (g) return t('Il manque des mesures du {a} au {b} : on ne peut pas dire quand l\'ovulation a eu lieu.', { a: fmtDM(g.from), b: fmtDM(g.to) });
  return over && n >= 9 ? t('Pas de montée durable dans ce cycle. Cela arrive : une courbe plate ne prouve pas l\'absence d\'ovulation.') : '';
}
/** Courbe avec une montée, et un test positif plus d'un jour après elle. */
export function lateTest(days: Days, shift: string, to: string): string {
  const d = Object.keys(days).filter((x) => x > addDays(shift, 1) && x <= to && days[x].lh === 'pos').sort()[0];
  return d ? t('Ton test d\'ovulation du {d} est positif après cette montée : les deux mesures ne concordent pas.', { d: fmtDM(d) }) : '';
}

/** 37,5 °C : au-dessus des valeurs ordinaires au réveil. Seule, elle ne prouve pas une fièvre : on pose la question, sans rien écarter. Qui a souvent des valeurs aussi hautes ne la revoit pas. */
const HIGH = 37.5;
const usual = (days: Days, date: string) => Array.from({ length: 55 }, (_, i) => days[addDays(date, -6 - i)]).some((d) => (d?.temp || 0) >= HIGH && !tempOff(d));
/** Sous le champ de température, dans la fiche comme sur l'accueil. */
export function tempNote(s: State, date: string): string {
  const d = s.days[date]; if (!d?.temp) return '';
  const auto = tempAuto(d), ask = !auto && d.tempOut === undefined && d.temp >= HIGH && !usual(s.days, date);
  const p = auto ? t('Fièvre notée : cette mesure ne compte pas dans ta courbe.') : ask ? t('C\'est haut pour une température au réveil. Fièvre, nuit courte, réveil tardif ? Alors ne la compte pas : elle fausserait ta courbe.') : '';
  return `${p ? `<p class="small" style="margin:8px 0 0" role="status">${p}</p>` : ''}<div class="chips" style="margin-top:8px"><button class="chip" data-a="d-tempout" data-date="${date}"${auto ? '' : ` aria-pressed="${tempOff(d)}"`}>${auto ? t('La compter quand même') : t('Ne pas compter (fièvre, nuit courte…)')}</button></div>`;
}
/** La température se note aussi depuis l'accueil quand elle est suivie : choisie dans les réglages, ou déjà mesurée en projet bébé (la case s'y allume toute seule). */
export const homeTemp = (s: State, a: Analysis): boolean => { const p = s.profile; return !a.ptest && p.mode !== 'pregnancy' && (p.mode === 'conception' ? Object.keys(s.days).some((d) => d >= addDays(a.today, -60) && typeof s.days[d].temp === 'number') : !!s.settings.show.temp) && !(p.mode === 'postpartum' && !!p.birth && diff(p.birth, a.today) < 42); };
export function tempRow(s: State, a: Analysis): string {
  if (!homeTemp(s, a)) return '';
  const l = t('Température au réveil');
  return `<p class="qlab">${icon('temp', 15)}${l}</p><div class="row"><input class="field" id="qtemp" aria-label="${l}" type="number" inputmode="decimal" step="0.01" min="35" max="38.5" placeholder="36,50" value="${s.days[a.today]?.temp ?? ''}" data-in="d-temp" data-date="${a.today}" data-on="change" style="max-width:140px"><span class="muted">°C</span></div>${tempNote(s, a.today)}`;
}

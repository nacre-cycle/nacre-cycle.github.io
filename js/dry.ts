// Un traitement qui arrête les règles (0.148) : Zoladex, Décapeptyl, Enantone, diénogest… contre un fibrome ou l'endométriose. Calcul pur, sans écran.
// Ce n'est PAS une contraception : les prévisions se mettent en pause, mais tout ce qui parle d'un rapport non protégé ou d'un test de grossesse reste.
import { addDays, diff } from './core.ts';
import { plainQ } from './answers.ts';
import type { Alert } from './alerts.ts';
import type { Analysis } from './cycles.ts';
import type { State } from './model.ts';
import type { Treat } from './treat.ts';

/** Noms vérifiés dans des notices et des pages publiques (textes.md) : analogues de la GnRH… */
const ANALOG = /(?<![a-z])(?:zoladex|gos+er+elin[ae]?|(?:neo ?)?decapeptyl|gonapeptyl|triptor+elin[ae]?|enantone|lupron|prostap|leupror+elin[ae]?|leuprolid[ae]?|synarel|nafar+elin[ae]?)(?![a-z])/;
/** … et diénogest seul. Avec un œstrogène, c'est une pilule contraceptive et ses saignements : pas de réponse d'avance. */
const DIENO = /(?<![a-z])(?:visanne|dienogest[ea]?)(?![a-z])/, PILL = /(?<![a-z])(?:ethinyl\w*|etinil\w*|o?estradiol\w*|ee|pilules?|pills?|pilulas?|pillen?|pillol[ae]|pildoras?|qlaira|natazia|valette|jeanine|maxim)(?![a-z])/;
export const dryName = (name: string): boolean => { const f = plainQ(name); return (ANALOG.test(f) || DIENO.test(f)) && !PILL.test(f); };
/** Ce que la personne a dit dans la fiche ; sinon, d'après le nom. En projet bébé (`trying`), le nom ne suffit pas : ces piqûres servent aussi quelques semaines à la FIV, et le retard compte. */
export const stops = (x: Pick<Treat, 'name' | 'dry'>, trying = false): boolean => (typeof x.dry === 'boolean' ? x.dry : !trying && dryName(x.name));

const lastTake = (x: Treat, s: State, T: string): string => Object.keys(s.days).filter((k) => k <= T && s.days[k].tx?.[x.id]?.length).sort().pop() || '';
/** Injection espacée : la prochaine date, la même que celle de « Mes traitements » (nextDue, js/treat.ts). */
export function dueDate(x: Treat, s: State, T: string): string {
  const last = lastTake(x, s, T), nx = x.nx, w = (x.every || 0) * 7;
  return last && (!nx || (last > (nx.l || '') && (last >= nx.at || last >= addDays(nx.d, -Math.round(w / 2))))) ? addDays(last, w) : (nx || { d: x.from }).d;
}
/** Un traitement sans injection n'a pas d'échéance : après des prises notées, cinq semaines sans aucune ; sinon (jamais notées, ou « oui » déjà répondu), trois mois. Choix de Nacre. */
const HUSH = 35, HUSH_LONG = 90;
/** « Prends-tu toujours … ? » : le traitement à demander, le dernier jour où il a été noté, et `end`, sa fin probable (vide : inconnue, la personne la dira). Null si un autre traitement, lui bien noté, explique la pause. Rien ne change tant qu'elle n'a pas répondu. */
export function dryAsk(s: State, T: string): { x: Treat; last: string; end: string } | null {
  const xs = mine(s, T).filter((x) => T <= until(x, s, T)).map((x) => {
    if (x.every || x.to === T) return null; // une injection a sa date : dépassée, le retard se dit déjà. Fini aujourd'hui : c'est répondu
    const take = lastTake(x, s, T), said = typeof x.seen === 'string' && x.seen <= T ? x.seen : '', noted = !!take && take >= said && take >= x.from; // « oui » répondu, ou fiche enregistrée depuis : ce n'est pas une prise
    return diff(noted ? take : said || x.from, T) >= (noted ? HUSH : HUSH_LONG) ? { x, last: [take, x.from].sort()[1], end: noted ? take : '' } : null;
  });
  return xs.length && xs.every(Boolean) ? xs[0] : null;
}
const LATE = 7; // une semaine de marge pour noter l'injection ; après, le retard des règles se dit de nouveau (choix de Nacre)
/** Dernier jour où ce traitement compte encore. Terminé, une dernière injection agit jusqu'à la fin de son intervalle. */
function until(x: Treat, s: State, T: string): string {
  if (!x.every) return x.to || '9999-12-31';
  if (x.to && x.to < T) { const l = lastTake(x, s, x.to); return l ? [x.to, addDays(l, x.every * 7)].sort()[1] : x.to; }
  return addDays(dueDate(x, s, T), LATE);
}
const mine = (s: State, T: string): Treat[] => (Array.isArray(s.settings.treat) ? s.settings.treat : []).filter((x) => stops(x, s.profile.mode === 'conception') && x.from <= T);
/** Le premier jour, que la personne a pu corriger (« Depuis le ») : une injection s'enregistre souvent des mois après la première. */
const first = (x: Treat): string => (typeof x.since === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.since) && x.since < x.from ? x.since : x.from);
/** Le traitement en cours qui arrête les règles, ce jour-là. */
export const dryNow = (s: State, T: string): Treat | null => mine(s, T).find((x) => T <= until(x, s, T)) || null;
/** Après la fin, les règles reviennent en général en quelques semaines : douze au plus sans parler de retard (choix de Nacre). */
export const BACK = 84;
/** `from` : premier jour, doses changées comprises. `to` : dernier jour couvert. `now` : en cours. `late` : ni fini ni couvert, seulement en retard, et le retard des règles se dit tout de suite. */
export interface DrySpan { from: string; to: string; now: boolean; late: boolean }
export function drySpan(s: State, T: string): DrySpan | null {
  const xs = mine(s, T); if (!xs.length) return null;
  const now = dryNow(s, T), ends = xs.map((x) => ({ x, end: until(x, s, T) })).sort((a, b) => (a.end < b.end ? 1 : -1)), last = now || ends[0].x;
  let from = first(last); for (const { x, end } of ends) if (first(x) < from && end >= addDays(from, -7)) from = first(x);
  return { from, to: now ? T : ends[0].end, now: !!now, late: !now && xs.some((x) => !x.to || x.to >= T) };
}

/** Un saignement après le premier mois n'est pas attendu avec un analogue de la GnRH (notices de Decapeptyl et d'Enantone) : il se dit, traces comprises. Le diénogest, lui, donne souvent des saignements irréguliers : pas d'alerte. */
export const steady = (x: Treat): boolean => ANALOG.test(plainQ(x.name));
export function dryBleed(s: State, a: Analysis): Alert | null {
  const T = a.today, x = a.dry && !a.ptest ? dryNow(s, T) : null, from = drySpan(s, T)?.from; if (!x || !from || !steady(x)) return null;
  const bl = Object.keys(s.days).filter((d) => d <= T && s.days[d].flow).sort(); let i = bl.length - 1;
  if (i < 0 || diff(bl[i], T) > 30) return null;
  while (i > 0 && diff(bl[i - 1], bl[i]) <= 3) i--;
  if (bl[i] < addDays(from, 31)) return null;
  return { id: 'A17', key: bl[i], link: 'heavy', title: 'Saignement pendant ton traitement', text: 'Après le premier mois, un saignement n\'est en général plus attendu. Une dose en retard, ou un traitement hormonal ajouté, peut l\'expliquer. Dis-le à la personne qui te suit : aujourd\'hui si ça saigne beaucoup ou si tu as très mal. Si une grossesse est possible, fais un test.' };
}

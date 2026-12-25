// « Je n'ai plus d'utérus » : la mécanique du traitement hormonal (ni retard, ni test, ni fenêtre fertile), avec ses propres mots.
// Dans le profil : le mode reste « hormone » (un ancien téléphone le connaît et ne parle pas de retard), et `noWomb` dit laquelle des deux situations c'est.
import { addDays, diff, today } from './core.ts';
import type { Mode, Profile, State } from './model.ts';
import type { Alert } from './alerts.ts';

export type ModeKey = Mode | 'nowomb';
export const noWomb = (p?: Profile | null): boolean => !!p && p.mode === 'hormone' && p.noWomb === true;
export const modeKey = (p: Profile): ModeKey => (noWomb(p) ? 'nowomb' : p.mode);
const bled = (days: State['days'], T: string) => Object.keys(days).filter((d) => d <= T && days[d].flow).sort();
/** Date de l'opération non dite : aujourd'hui. Mais un saignement de ces 30 derniers jours, revenu après 3 mois sans rien, n'était déjà plus des règles : son premier jour sert de repère. */
export function autoAt(days: State['days'], T = today()): string {
  const bl = bled(days, T); let i = bl.length - 1;
  while (i > 0 && diff(bl[i - 1], bl[i]) < 90) i--;
  return i > 0 && diff(bl[i], T) <= 30 ? bl[i] : T;
}
/** Un saignement récent, et aucune date dite : peut-être les dernières règles, peut-être pas. L'écran demande. */
export const askDate = (s: State, T = today()): boolean => { const d = bled(s.days, T).pop(); return noWomb(s.profile) && !!s.profile.wombAuto && !!d && diff(d, T) <= 30; };
/** Le nom de l'alerte dans le journal, les réglages et le rapport. */
export const wombLabel = (p: Profile, id: string, at = today()): string => (id === 'A17' && afterWomb(p, at) ? 'Un saignement à faire vérifier' : '');
/** Le choix dans « Ma situation ». La date de l'opération est gardée si on quitte cette situation : y revenir la retrouve. */
export function pickMode(p: Profile, v: string, days: State['days'] = {}): Mode {
  if (v !== 'nowomb') { delete p.noWomb; return v as Mode; }
  if (!noWomb(p) && (!p.wombAt || p.wombAuto)) { p.wombAt = autoAt(days); p.wombAuto = true; }
  p.noWomb = true;
  return 'hormone';
}
/** Un saignement à partir de l'opération (ou du jour où elle a été dite) : ce ne sont pas des règles. */
export const afterWomb = (p: Profile, d: string): boolean => noWomb(p) && d >= (p.wombAt || '');
/** Restent : grossesse ou naissance récente. Les alertes de règles et de cycle se taisent ; un saignement mène à un avis médical. */
export function wombAlerts(s: State, T: string, all: Alert[]): Alert[] {
  const p = s.profile, out = all.filter((x) => ['A11', 'A11F', 'A12', 'A15'].includes(x.id));
  const bl = Object.keys(s.days).filter((d) => d <= T && s.days[d].flow && afterWomb(p, d)).sort(), last = bl[bl.length - 1];
  if (!last || diff(last, T) > 30 || out.length) return out;
  let i = bl.length - 1; while (i > 0 && diff(bl[i - 1], bl[i]) <= 3) i--;
  const run = bl.slice(i), f = Math.max(...run.filter((d) => diff(d, T) <= 2).map((d) => ({ heavy: 2, xheavy: 3 } as Record<string, number>)[s.days[d].flow!] || 1), 1);
  const op = !p.wombAuto && !!p.wombAt && last <= addDays(p.wombAt, 42);
  out.push({ id: 'A17', key: `${run[0]}|${f}|0`, ...(f > 1 ? { urgent: true } : {}), link: 'emergency', title: op ? 'Saignement après l\'opération' : 'Un saignement à faire vérifier', text: op
    ? 'Un saignement léger peut durer jusqu\'à 6 semaines. Appelle le service aujourd\'hui s\'il devient abondant, s\'il y a des caillots, si les pertes sentent fort ou si tu as de la fièvre. Une serviette remplie en moins d\'une heure, un malaise : appelle le 15 ou le 112.'
    : 'Sans utérus, un saignement ne vient pas des règles. Même léger, prends rendez-vous avec un ou une médecin pour en chercher la cause. Une serviette remplie en moins d\'une heure, un malaise : appelle le 15 ou le 112.',
  ...(p.wombAuto ? { more: 'Opération il y a moins de 6 semaines ? Un saignement léger est courant : indique la date dans « Ma situation ».' } : {}) });
  return out;
}
/** « Je n'ai plus d'utérus », et rien d'autre dans la phrase (texte de plainQ, sans accents). */
const ONLY = /^(?:je n ai plus (?:d|mon) uterus|j ai plus d uterus|on m a (?:enleve|retire) l uterus|j ai eu une hysterectomie|i (?:no longer have|don t have|do not have) (?:a |my )?(?:womb|uterus)(?: any ?more)?|i have no (?:womb|uterus)(?: any ?more)?|i(?: ve)? had a hysterectomy|(?:ya )?no tengo (?:utero|matriz)|me (?:quitaron|sacaron) (?:el utero|la matriz)|(?:eu )?(?:ja )?nao tenho (?:mais )?(?:o )?utero|(?:eu )?(?:tirei|retirei) o utero|ich hab(?:e)? keine gebarmutter mehr|mir wurde die gebarmutter entfernt|non ho piu l utero|mi hanno tolto l utero)$/;
export const wombSaid = (plain: string): boolean => ONLY.test(plain.replace(/[^a-z]+/g, ' ').trim());

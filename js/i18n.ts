// Traduction « façon gettext » : le texte français est la clé. t('Bonjour {nom}', { nom }) → texte dans la langue choisie.
// Un texte absent du dictionnaire s'affiche en français (jamais d'écran cassé).
import { parse } from './core.ts';

// Les dictionnaires sont chargés à la demande (un seul en mémoire, l'app démarre plus vite).
// Le service worker les garde tous en cache : ça marche aussi hors ligne.
const LOADERS: Record<string, () => Promise<{ default: Record<string, string> }>> = {
  en: () => import('./lang/en.ts'), es: () => import('./lang/es.ts'), pt: () => import('./lang/pt.ts'),
  de: () => import('./lang/de.ts'), it: () => import('./lang/it.ts'),
};
export const LANGS: Record<string, { name: string; dict: Record<string, string> | null }> = {
  fr: { name: 'Français', dict: null },
  en: { name: 'English', dict: null },
  es: { name: 'Español', dict: null },
  pt: { name: 'Português (Brasil)', dict: null },
  de: { name: 'Deutsch', dict: null },
  it: { name: 'Italiano', dict: null },
};
const pending: Record<string, Promise<void>> = {};
/** Charge le dictionnaire d'une langue (sans effet pour le français ou s'il est déjà là). */
export function loadLang(l: string): Promise<void> {
  if (!LOADERS[l] || LANGS[l].dict) return Promise.resolve();
  return (pending[l] ||= LOADERS[l]().then((m) => { LANGS[l].dict = m.default; }).catch(() => { delete pending[l]; }));
}
let onLoaded: (() => void) | null = null;
/** À appeler quand une langue finit de charger après coup (pour redessiner l'écran). */
export const onLangLoaded = (f: () => void) => { onLoaded = f; };
const LOCALE: Record<string, string> = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', it: 'it-IT' };

let lang = 'fr';
export const getLang = () => lang;
/** Durée de grossesse du pays : 41 semaines en France, 40 ailleurs. */
export const dueDays = () => (getLang() === 'fr' ? 287 : 280);
export const setLang = (l: string) => {
  lang = LANGS[l] ? l : 'fr';
  document.documentElement.lang = lang;
  if (LOADERS[lang] && !LANGS[lang].dict) { const want = lang; loadLang(want).then(() => { if (lang === want && LANGS[want].dict) onLoaded?.(); /* introuvable : on reste en français, sans redessiner en boucle */ }); }
};
/** Langue du téléphone si elle est disponible, sinon français. */
export const guessLang = () => {
  for (const l of navigator.languages || [navigator.language || 'fr']) {
    const k = String(l).slice(0, 2).toLowerCase();
    if (LANGS[k]) return k;
  }
  return 'fr';
};

export function t(key: string, p?: Record<string, string | number>): string {
  const d = LANGS[lang]?.dict;
  // « Annuler|défaire » : même mot en français, traduit selon le contexte (Cancel / Undo). La partie après « | » n'est jamais affichée.
  let s = (d && d[key]) || key.split('|')[0];
  if (p) for (const k in p) s = s.split('{' + k + '}').join(String(p[k]));
  // Typographie française : espace insécable avant « : ; ? ! » et à l'intérieur des guillemets.
  if (lang === 'fr') s = s.replace(/« /g, '«\u00a0').replace(/ ([»:;?!])/g, '\u00a0$1');
  // Italien : « l'8 gennaio », « dall'11 », pas « il 8 » (0.81.3).
  else if (lang === 'it') s = elide(s);
  if (lang === 'en' || lang === 'pt' || lang === 'it') s = s.replace(/(\d) %/g, '$1%');
  if (s.includes(' °C')) s = s.replace(/(\d) °C/g, '$1\u00a0°C'); // « 38 » et « °C » restent ensemble (0.181)
  return s;
}
export const elide = (s: string) => s.replace(/(^|[^\p{L}])(il|dal|al|del|nel|sul) (?=(?:8|11)(?![\d.,:/]))/giu, (_, p, w) => p + ({ il: 'l\'', dal: 'dall\'', al: 'all\'', del: 'dell\'', nel: 'nell\'', sul: 'sull\'' } as Record<string, string>)[w.toLowerCase()].replace(/^./, (c) => (w[0] === w[0].toUpperCase() ? c.toUpperCase() : c)));
/** Pluriel simple : tn(3, '{n} jour', '{n} jours'). */
/** En français, 0 et 1 prennent le singulier (« 0 message »). */
// 0.70.49 : le portugais (règle CLDR « one » = 0 et 1) suit le français ; en, es, de, it : singulier pour 1 seulement.
export const tn = (n: number, one: string, many: string) => t((lang === 'fr' || lang === 'pt' ? Math.abs(n) < 2 : Math.abs(n) === 1) ? one : many, { n });

/** Français : « 1er janvier », pas « 1 janvier » (0.70.47). */
/** Italien « 1° novembre », portugais du Brésil « 1º de novembro ». */
const er = (x: string) => (lang === 'fr' ? x.replace(/(^|\s)1 (?=\p{L})/u, '$11er ') : lang === 'it' ? x.replace(/(^|\s)1 (?=\p{L})/u, '$11° ') : lang === 'pt' ? x.replace(/(^|\s)1 (?=de )/u, '$11º ') : x);
/** Un format par langue et par forme, gardé : en recréer un à chaque date prenait un tiers du temps d'affichage (audit du 23/12/2026). */
const FM: Record<string, any> = {};
const fmt = (o: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => (FM[lang + new Date().getTimezoneOffset() + JSON.stringify(o)] ||= new Intl.DateTimeFormat(LOCALE[lang], o)); // le fuseau compte : on peut voyager sans fermer l'app
const num = (d: number): Intl.NumberFormat => (FM[lang + 'n' + d] ||= new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: d }));
/** « jeudi 19 décembre » */
export const fmtLong = (s: string) => cap(er(fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(parse(s))));
/** « 19 décembre » */
export const fmtDM = (s: string) => er(fmt({ day: 'numeric', month: 'long' }).format(parse(s)));
/** « 19 déc. 2026 » */
/** « 17 sept. » */
export const fmtDMs = (s: string) => er(fmt({ day: 'numeric', month: 'short' }).format(parse(s)));
/** « décembre 2026 » (minuscule) */
export const fmtMYs = (s: string) => fmt({ month: 'short', year: 'numeric' }).format(parse(s));
export const fmtMY = (s: string) => fmt({ month: 'long', year: 'numeric' }).format(parse(s));
/** « janv » */
export const fmtMon = (s: string) => fmt({ month: 'short' }).format(parse(s)).replace('.', '');
/** « lun. » */
export const fmtWd = (s: string) => fmt({ weekday: 'short' }).format(parse(s)).replace('.', '');
export const fmtShort = (s: string) => er(fmt({ day: 'numeric', month: 'short', year: 'numeric' }).format(parse(s)));
export const fmtMonth = (s: string) => cap(fmt({ month: 'long', year: 'numeric' }).format(parse(s)));
export const weekdaysShort = () => {
  const f = fmt({ weekday: 'narrow' });
  return [0, 1, 2, 3, 4, 5, 6].map((i) => f.format(new Date(2024, 0, 1 + i, 12))); // 1er janvier 2024 = lundi
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** « Entre le 3 et le 7 janvier » : le premier jour sans le mois s'il est le même (sauf en anglais). */
/** « 6 – 10 janv. » : court, pour la légende sous le cercle. */
export const fmtSpan = (a: string, b: string) => { const f = fmt({ day: 'numeric', month: 'short' }); if (a.slice(0, 4) !== b.slice(0, 4)) return `${f.format(parse(a))} – ${f.format(parse(b))}`; try { return ((f as any).formatRange(parse(a), parse(b)) as string).replace(/\s*[–-]\s*/g, ' – '); } catch { return `${f.format(parse(a))} – ${f.format(parse(b))}`; } };
export function fmtRange(a: string, b: string) {
  const same = a.slice(0, 7) === b.slice(0, 7);
  const left = same && lang !== 'en' ? (a.endsWith('-01') && ['fr', 'it', 'pt'].includes(lang) ? ({ fr: '1er', it: '1°', pt: '1º' } as Record<string, string>)[lang] : String(parse(a).getDate()) + (lang === 'de' ? '.' : '')) : fmtDM(a);
  return t('Entre le {a} et le {b}', { a: left, b: fmtDM(b) });
}

/** Les deux bouts d'une période, le mois écrit une seule fois : « 28 » et « 29 décembre », « December 28 » et « 29 » (0.173). */
export function endsDM(a: string, b: string): { a: string; b: string } {
  if (a.slice(0, 7) !== b.slice(0, 7)) return { a: fmtDM(a), b: fmtDM(b) };
  const n = (d: string) => (d.endsWith('-01') && ['fr', 'it', 'pt'].includes(lang) ? ({ fr: '1er', it: '1°', pt: '1º' } as Record<string, string>)[lang] : String(parse(d).getDate()) + (lang === 'de' ? '.' : ''));
  return lang === 'en' ? { a: fmtDM(a), b: n(b) } : { a: n(a), b: fmtDM(b) };
}

/** Nombre au format de la langue (« 4,7 » en français). */
/** Heure « 14:05 » dans la langue de l'app (0.70.39 ; avant : langue du téléphone). */
export const fmtTime = (ms: number) => fmt({ hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
/** Date d'un horodatage (ms), dans la langue de l'app. */
export const fmtStamp = (ms: number) => er(fmt({ day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ms)));
export const fmtTemp = (n: number) => num(2).format(n);
export const fmtNum = (n: number) => num(1).format(n);
/** Les deux-points, avec l'espace d'avant en français seulement (« Contraception : pilule », « Contraception: pill »). */
export const colon = () => (getLang() === 'fr' ? '\u00a0:' : ':');

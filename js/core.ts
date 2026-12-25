// Outils communs : version, dates au format AAAA-MM-JJ (heure locale), petites aides.
/** Nacre a déménagé (adresse à elle, séparée des autres apps). L'ancienne adresse guide vers la nouvelle. */
export const NEW_HOME = 'https://nacre-cycle.github.io/';
export const OLD_HOST = typeof location !== 'undefined' && location.hostname === 'towazerion.github.io';
export const APP_VERSION = '0.154.0';

const pad = (n: number) => String(n).padStart(2, '0');
/** Date JS → « 2026-12-19 » (heure locale). */
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** « 2026-12-19 » → Date à midi (évite les pièges des changements d'heure). */
export const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};
export const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
/** Nombre de jours de a à b (b − a). */
export const diff = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);

let fixedToday: string | null = null;
/** Pour les tests et la démonstration : fige la date du jour. */
export const setToday = (s: string | null) => { fixedToday = s; };
export const today = () => fixedToday ?? iso(new Date());

/** Date AAAA-MM-JJ qui existe vraiment (refuse 2026-28-12 ou 2026-02-30). */
export const isIso = (s: unknown): s is string => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(y, m - 1, d);
  return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
};
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const median = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

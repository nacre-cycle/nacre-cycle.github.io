// Couvertures illustrées (0.107) : un dessin par famille d'articles, avec les perles de Nacre. Dessinées dans le code, couleurs de la palette choisie.
import { t } from './i18n.ts';

export type Fam = 'cycle' | 'pain' | 'daily' | 'hard' | 'sex' | 'contra' | 'baby' | 'stages' | 'help';
/** Dégradés communs, posés une seule fois dans la page (identifiants uniques). */
const COL = { r: 'var(--rose-l)', l: 'var(--lilac-l)', m: 'color-mix(in srgb, var(--mint) 55%, #fff)', a: 'color-mix(in srgb, var(--amber) 45%, #fff)' };
export const coverDefs = () => {
  if (typeof document === 'undefined' || document.getElementById('cvdefs') || !document.body?.appendChild) return;
  const d = document.createElement('div'); d.id = 'cvdefs'; d.setAttribute?.('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = `<svg width="0" height="0"><defs>${Object.entries(COL).map(([k, c]) => `<radialGradient id="cv-${k}" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".38" style="stop-color:color-mix(in srgb, ${c} 45%, #fff)"/><stop offset="1" style="stop-color:${c}"/></radialGradient>`).join('')}</defs></svg>`;
  document.body.appendChild(d);
};
const P = (x: number, y: number, r: number, c: keyof typeof COL = 'l') => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#cv-${c})"/>`;
const w = 'var(--cv-w)', R = 'var(--rose-l)', L = 'var(--lilac-l)', M = COL.m;
const DRAW: Record<Fam, () => string> = {
  cycle: () => `<circle cx="104" cy="54" r="34" fill="none" stroke="${w}" stroke-width="9"/><path d="M104 20a34 34 0 0 1 31 20" fill="none" stroke="${R}" stroke-width="9" stroke-linecap="round"/><path d="M134 70a34 34 0 0 1-46 14" fill="none" stroke="${L}" stroke-width="9" stroke-linecap="round"/>${P(104, 54, 17)}${P(136, 54, 7, 'r')}`,
  pain: () => `${[46, 34, 23].map((r, i) => `<circle cx="112" cy="54" r="${r}" fill="none" stroke="${R}" stroke-width="${1.5 + i * 1.2}" opacity="${0.35 + i * 0.22}"/>`).join('')}${P(112, 54, 13, 'r')}<path transform="translate(26 0)" d="M-4 84c26-14 44 8 72-4s34-6 48 2 30 10 50-2v24H-4Z" fill="${w}"/>`,
  daily: () => `${P(112, 46, 19, 'a')}<path transform="translate(26 0)" d="M-4 76c30-22 62-20 92-6s48 10 78-4v40H-4Z" fill="${M}" opacity=".75"/><path transform="translate(26 0)" d="M-4 88c34-12 66-8 92 0s46 6 78-6v24H-4Z" fill="${w}"/>`,
  hard: () => `${P(110, 40, 13, 'a')}<circle cx="110" cy="40" r="26" fill="#fff" opacity=".22"/>${[62, 70, 78, 86].map((y, i) => `<path d="M${84 - i * 5} ${y}h${52 + i * 10}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="${0.75 - i * 0.13}"/>`).join('')}`,
  sex: () => `${P(94, 52, 25, 'r')}<g opacity=".8">${P(122, 52, 25)}</g>`,
  contra: () => `<rect x="76" y="20" width="70" height="62" rx="14" fill="${w}"/>${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (r === 1 && c === 2 ? `<circle cx="${87 + c * 16}" cy="${35 + r * 16}" r="5.4" fill="none" stroke="var(--lilac)" stroke-width="1.6"/>` : P(87 + c * 16, 35 + r * 16, 5.4, r === 2 ? 'r' : 'l'))).join('')).join('')}`,
  baby: () => `<circle cx="110" cy="54" r="34" fill="${w}"/>${P(110, 54, 27, 'r')}${P(118, 62, 10)}`,
  stages: () => `<path d="M58 84C82 82 92 62 106 50s24-22 42-24" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="1 7" stroke-linecap="round"/>${P(62, 83, 5, 'r')}${P(86, 70, 8, 'r')}${P(110, 49, 11)}${P(141, 30, 15, 'm')}`,
  help: () => `<path d="M78 34a14 14 0 0 1 14-14h40a14 14 0 0 1 14 14v18a14 14 0 0 1-14 14h-26l-14 12v-12a14 14 0 0 1-14-14Z" fill="${w}"/><path d="M112 56s-12-7-12-15a6.6 6.6 0 0 1 12-3.6a6.6 6.6 0 0 1 12 3.6c0 8-12 15-12 15Z" fill="var(--rose)"/>`,
};
const TINT: Record<Fam, string> = { cycle: '--b2', pain: '--b1', daily: '--b3', hard: '--b4', sex: '--b2', contra: '--b2', baby: '--b1', stages: '--b3', help: '--b1' };
export const famOf = (theme: string): Fam => (({ [t('Comprendre son cycle')]: 'cycle', [t('Douleurs et santé')]: 'pain', [t('Au quotidien')]: 'daily', [t('Moments difficiles')]: 'hard', [t('Sexualité et prévention')]: 'sex', [t('Contraception')]: 'contra', [t('Bébé, grossesse, après')]: 'baby', [t('Autres étapes de la vie')]: 'stages', [t('Besoin d\'aide')]: 'help' }) as Record<string, Fam>)[theme] ?? 'cycle';
/** Le dessin seul, à poser dans une boîte qui a la classe « cv ». */
export const cover = (f: Fam) => `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g transform="translate(-30 0)">${DRAW[f]()}</g></svg>`;
export const tint = (f: Fam) => `--tint:var(${TINT[f]})`;
coverDefs();

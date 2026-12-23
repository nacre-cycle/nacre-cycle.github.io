// Écrans encore vides (0.109) : un aperçu dessiné de ce qui apparaîtra, sans chiffre ni date, pour ne jamais passer pour de vraies données.
import { t } from './i18n.ts';

export type Sketch = 'notes' | 'pain' | 'temp' | 'curves' | 'rhythm' | 'cycle';
const W = 220, H = 92;
const dot = (x: number, y: number, r: number, c: string, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(${c})" opacity="${o}"/>`;
const DRAW: Record<Sketch, () => string> = {
  notes: () => [0, 1, 2].map((i) => `<rect x="${34 + i * 8}" y="${12 + i * 24}" width="${150 - i * 14}" height="19" rx="9.5" fill="var(--b${[1, 2, 3][i]})" opacity=".75"/><rect x="${46 + i * 8}" y="${20 + i * 24}" width="${96 - i * 20}" height="3.5" rx="1.75" fill="var(--ink3)" opacity=".45"/>`).join(''),
  pain: () => [18, 34, 52, 40, 24, 12, 8].map((h, i) => `<rect x="${37 + i * 21.5}" y="${78 - h}" width="13" height="${h}" rx="6.5" fill="var(--rose)" opacity="${(0.25 + h / 90).toFixed(2)}"/>`).join('') + `<path d="M28 82h164" stroke="var(--ink3)" stroke-opacity=".35"/>`,
  temp: () => { const y = [58, 62, 56, 60, 63, 57, 60, 38, 34, 37, 32, 35]; return `<path d="M24 48h172" stroke="var(--ink3)" stroke-opacity=".4" stroke-dasharray="3 4"/><path d="M${y.map((v, i) => `${27 + i * 15} ${v}`).join('L')}" fill="none" stroke="var(--lilac)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>${y.map((v, i) => dot(27 + i * 15, v, 3.5, i > 6 ? '--rose' : '--lilac')).join('')}`; },
  curves: () => `<path d="M22 62C52 62 58 26 88 26s40 40 66 34 26-24 44-26" fill="none" stroke="var(--amber)" stroke-width="3" stroke-linecap="round"/><path d="M22 40c26 0 36 32 64 32s42-34 68-34 28 18 44 20" fill="none" stroke="var(--lilac)" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
  rhythm: () => [0, 1, 2].map((r) => Array.from({ length: 12 }, (_, i) => dot(29 + i * 14.7, 22 + r * 24, 4.6, i < 3 ? '--rose' : '--ink3', i < 3 ? 0.75 : i > 8 && (i + r) % 2 ? 0.6 : 0.16)).join('')).join(''),
  cycle: () => `<path d="M30 46h160" stroke="var(--ink3)" stroke-opacity=".3" stroke-width="2"/>` + Array.from({ length: 9 }, (_, i) => dot(30 + i * 20, 46, i < 3 ? 7.5 : 5, i < 3 ? '--rose' : '--ink3', i < 3 ? 0.85 : 0.22)).join(''),
};
/** Dessin, titre, phrase, puis les actions. `card` : dans une carte (une fiche) ; sinon le contenu seul. */
export const emptyState = (k: Sketch, title: string, text: string, card = true) =>
  `<div class="empty${card ? ' glass card' : ''}"><svg class="em-s" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${t('Exemple dessiné')}">${DRAW[k]()}</svg><b>${title}</b><p class="small">${text}</p></div>`;

// Règles de « Oubli ou rapport à risque ? » (0.79, corrigées en 0.81.2 après relecture). Pures, testées une par une (tests/run.js).
// HAS (oubli de pilule, dispensation en officine) : préservatifs 7 jours s'il n'y a pas eu de rapport dans les 5 jours ;
// après une contraception d'urgence, préservatifs jusqu'aux prochaines règles (HAS, ANSM, ameli).
export interface Answers { what?: string; type?: string; late?: string; week?: string; sex?: string; since?: string }
export interface Advice { over: boolean; ec: boolean; steps: string[] }
/** Retard toléré, en heures. Sans information : le plus strict. Drospirénone : notice à 24 h, on garde 12 h (plus prudent). */
const LIMIT: Record<string, number> = { combi: 12, deso: 12, dros: 12, levo: 3, idk: 3 };
const HOURS: Record<string, number> = { 3: 3, 12: 12, 24: 24, more: 99 };
/** Le retard dépasse-t-il ce que la pilule accepte ? */
export const isOver = (a: Answers) => !!a.type && !!a.late && HOURS[a.late] > LIMIT[a.type];
/** Pilules qui ont une fin de plaquette (pause ou comprimés inactifs) : la position compte. */
export const hasBreak = (a: Answers) => a.type === 'combi' || a.type === 'dros' || a.type === 'idk';
/** Posé depuis assez longtemps pour ce rapport-là : 7 jours entre la pose et le rapport, au pire de la tranche choisie. « Plus de 5 jours » ne dit pas quand : on n'affirme rien. */
export const placed = (since: string | undefined, days: number): boolean => days > (({ '1': 8, '3': 10, '5': 12 } as Record<string, number>)[since || ''] ?? Infinity);
/** `safe` : implant ou stérilet en place depuis plus d'une semaine et dans ses dates (0.132). La contraception d'urgence n'y est en général pas nécessaire ; le dépistage, lui, passe devant. */
export function advice(a: Answers, safe = false): Advice | null {
  if (a.what === 'pill') {
    if (!a.type || !a.late) return null;
    if (!isOver(a)) return { over: false, ec: false, steps: ['ok', 'covered'] };
    if (hasBreak(a) && a.week === 'inactive') return { over: false, ec: false, steps: ['placebo', 'covered'] };
    if (!a.sex || (hasBreak(a) && !a.week)) return null; // rien d'incomplet : la réponse sur les rapports change tout
    const last = hasBreak(a) && a.week === 'last' ? ['nobreak'] : [];
    return a.sex === 'yes'
      ? { over: true, ec: true, steps: ['ec', 'both', 'iud', 'now', 'continue', ...last, 'condomEc', 'restart', 'tell', 'test', 'leaflet'] }
      : { over: true, ec: false, steps: ['now', 'continue', 'condom7', ...last, 'leaflet'] };
  }
  if (a.what === 'sex') {
    if (!a.since) return null;
    if (safe) return { over: true, ec: false, steps: ['lasting', 'sti'] };
    if (a.since === 'late') return { over: true, ec: false, steps: ['toolate', 'condomEc', 'sti', 'test'] };
    return { over: true, ec: true, steps: ['ec', a.since === '5' ? 'uli' : 'both', 'iud', 'condomEc', 'tell', 'sti', 'test'] };
  }
  return null;
}
/** Dans combien de jours faire le test : au moins 21 jours après le rapport, quel que soit le jour exact dans la tranche choisie. */
export const testIn = (a: Answers) => 21 - (({ '1': 0, '3': 1, '5': 3, late: 5 } as Record<string, number>)[a.since || '1'] ?? 0);

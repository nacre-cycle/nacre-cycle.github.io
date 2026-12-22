// Règles de « Oubli ou rapport à risque ? » (0.79). Pures, testées une par une (tests/run.js).
export interface Answers { what?: string; type?: string; late?: string; week?: string; sex?: string; since?: string }
export interface Advice { over: boolean; ec: boolean; steps: string[] }
/** Retard toléré, en heures. Sans information : le plus strict. Drospirénone : les sources vont de 12 à 24 h, on garde 12 h. */
const LIMIT: Record<string, number> = { combi: 12, deso: 12, dros: 12, levo: 3, idk: 3 };
const HOURS: Record<string, number> = { 3: 3, 12: 12, 24: 24, more: 99 };
export function advice(a: Answers): Advice | null {
  if (a.what === 'pill') {
    if (!a.type || !a.late) return null;
    if (HOURS[a.late] <= LIMIT[a.type]) return { over: false, ec: false, steps: ['ok', 'covered'] };
    const combi = a.type === 'combi' || a.type === 'idk';
    if (!a.sex || (combi && !a.week)) return null; // rien d'incomplet : la réponse sur les rapports change tout
    const ec = a.sex === 'yes';
    return { over: true, ec, steps: [...(ec ? ['ec'] : []), ...base(a, combi), ...(ec ? ['tell', 'test'] : []), ...(a.type === 'dros' || a.type === 'idk' ? ['leaflet'] : [])] };
  }
  if (a.what === 'sex') {
    if (!a.since) return null;
    if (a.since === 'late') return { over: true, ec: false, steps: ['toolate', 'test', 'sti'] };
    return { over: true, ec: true, steps: ['ec', a.since === '5' ? 'uli' : 'both', 'iud', 'tell', 'test', 'sti'] };
  }
  return null;
}
const base = (a: Answers, combi: boolean) => ['now', 'continue', 'condom7', ...(combi && a.week === 'last' ? ['nobreak'] : [])];

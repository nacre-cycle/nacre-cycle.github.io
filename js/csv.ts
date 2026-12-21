// Export CSV (0.58) : calcul pur, testé par tests/run.js. Une ligne par jour noté, colonnes stables (noms anglais,
// comme les exports des autres apps) ; listes séparées par « | ». Les notes ne sont incluses que si on le demande.
import type { Day } from './model.ts';

export const CSV_COLS = ['date', 'flow', 'pbac', 'pain', 'pain_areas', 'symptoms', 'mood', 'energy', 'sleep', 'sleep_hours', 'stress', 'libido', 'water', 'activity', 'weight', 'tags', 'discharge', 'sex', 'pill', 'meds', 'protections', 'temperature', 'temperature_excluded', 'ovulation_test', 'mucus', 'pregnancy_test', 'hot_flashes', 'night_sweats', 'lochia', 'note'];

const q = (v: unknown) => { const s = v === undefined || v === null ? '' : String(v); return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const list = (a?: string[]) => a?.join('|');

export function csvText(days: Record<string, Day>, opts: { from?: string; notes: boolean }): string {
  const cols = opts.notes ? CSV_COLS : CSV_COLS.filter((c) => c !== 'note');
  const lines = [cols.join(',')];
  for (const d of Object.keys(days).sort()) {
    if (opts.from && d < opts.from) continue;
    const x = days[d];
    const pb = x.pbac ? Object.entries(x.pbac).filter(([, n]) => n).map(([k, n]) => `${k}:${n}`).join('|') : '';
    const row: unknown[] = [d, x.flow, pb, x.pain, list(x.painAreas), list(x.sym), list(x.mood), x.energy, x.sleep, x.sleepH, x.stress, x.libido, x.water, list(x.act), x.weight, list(x.tags), x.dis, x.sex, x.pill, list(x.meds), list(x.prod), x.temp, x.tempOut ? 1 : '', x.lh, x.mucus, x.ptest, x.hot, x.night ? 1 : '', x.lochia];
    if (opts.notes) row.push(x.note);
    if (row.slice(1).every((v) => v === undefined || v === '' || v === null)) continue; // jour sans rien d'exportable
    lines.push(row.map(q).join(','));
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

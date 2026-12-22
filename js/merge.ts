// Fusion de deux copies de l'app ouvertes en même temps (0.85). Pure, testée.
// À partir de la dernière version commune : ce qu'une seule copie a changé est gardé, y compris un effacement ;
// si les deux ont changé la même chose, la saisie la plus récente gagne pour un jour, la copie en cours pour un réglage.
import type { State } from './model.ts';

const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const isObj = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x);
/** Listes d'éléments identifiés (rendez-vous, moments, rappels) : fusionnées élément par élément. */
const hasIds = (x: unknown): x is { id: string }[] => Array.isArray(x) && x.every((e) => isObj(e) && typeof e.id === 'string');
function lists(b: any, d: { id: string }[], m: { id: string }[]) {
  // Le journal des alertes contient plusieurs fois le même id (« A4 ») : la clé du message les distingue.
  const id = (e: any) => (e.key !== undefined ? `${e.id}|${e.key}` : e.id);
  const by = (xs: any) => Object.fromEntries((Array.isArray(xs) ? xs : []).map((e: any) => [id(e), e]));
  const out = fields(by(b), by(d), by(m), 0, (x, y) => (y === undefined ? x : y));
  return [...new Set([...m, ...d].map(id))].map((k) => out[k]).filter(Boolean);
}
/** `deep` : nombre de niveaux d'objets à fusionner champ par champ. */
function fields(base: any, disk: any, mine: any, deep: number, pick: (d: any, m: any) => any): any {
  const out: any = {};
  for (const k of new Set([...Object.keys(mine), ...Object.keys(disk)])) {
    const b = base?.[k], d = disk[k], m = mine[k];
    const v = eq(d, m) ? m : eq(m, b) ? d : eq(d, b) ? m : deep > 0 && isObj(d) && isObj(m) ? fields(isObj(b) ? b : {}, d, m, deep - 1, pick)  : hasIds(d) && hasIds(m) ? lists(b, d, m) : pick(d, m);
    if (v !== undefined) out[k] = v;
  }
  return out;
}
export function merge3(base: any, disk: State, mine: State): State {
  const { days: bd = {}, ...b } = base || {}, { days: dd, ...d } = disk as any, { days: md, ...m } = mine as any;
  const rest = fields(b, d, m, 2, (_d, x) => (x === undefined ? _d : x));
  return { ...rest, days: fields(bd, dd || {}, md || {}, 0, (x, y) => (x === undefined ? y : y === undefined ? x : (x.u || 0) > (y.u || 0) ? x : y)) } as State;
}

// Fusion de deux copies de l'app ouvertes en même temps (0.85). Pure, testée.
// À partir de la dernière version commune : ce qu'une seule copie a changé est gardé, y compris un effacement ;
// si les deux ont changé la même chose, la saisie la plus récente gagne pour un jour, la copie en cours pour un réglage.
import { isCalmDay, overCalm, type State } from './model.ts';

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
/** Listes de mots ou de nombres (étapes faites, articles gardés, valise…) : ajouts des deux copies, retraits des deux copies. « home » est un ordre, pas un ensemble. */
const flatList = (x: unknown): x is (string | number)[] => Array.isArray(x) && x.every((e) => typeof e === 'string' || typeof e === 'number');
const sets = (b: any, d: any[], m: any[]) => { const o = flatList(b) ? b : []; return [...m.filter((x) => !o.includes(x) || d.includes(x)), ...d.filter((x) => !o.includes(x) && !m.includes(x))]; };
/** `deep` : nombre de niveaux d'objets à fusionner champ par champ. */
function fields(base: any, disk: any, mine: any, deep: number, pick: (d: any, m: any) => any): any {
  const out: any = {};
  for (const k of new Set([...Object.keys(mine), ...Object.keys(disk)])) {
    const b = base?.[k], d = disk[k], m = mine[k];
    const v = eq(d, m) ? m : eq(m, b) ? d : eq(d, b) ? m : deep > 0 && isObj(d) && isObj(m) ? fields(isObj(b) ? b : {}, d, m, deep - 1, pick)  : k !== 'home' && deep >= 0 && flatList(d) && flatList(m) && (d.length || m.length) ? sets(b, d, m) : hasIds(d) && hasIds(m) ? lists(b, d, m) : pick(d, m);
    if (v !== undefined) out[k] = v;
  }
  return out;
}
export function merge3(base: any, disk: State, mine: State): State {
  const { days: bd = {}, ...b } = base || {}, { days: dd, ...d } = disk as any, { days: md, ...m } = mine as any;
  const rest = fields(b, d, m, 4, (_d, x) => (x === undefined ? _d : x));
  const days = fields(bd, dd || {}, md || {}, -1, (x, y) => (x === undefined ? y : y === undefined ? x : isCalmDay(x) && !isCalmDay(y) ? overCalm(x, y) : isCalmDay(y) && !isCalmDay(x) ? overCalm(y, x) : (x.u || 0) > (y.u || 0) ? x : y));
  // Carnet du bébé et traitements : on y ajoute sans cesse ; deux copies le même jour gardent chacune leurs ajouts et leurs retraits.
  for (const k in days) {
    const x = dd?.[k], y = md?.[k], o = bd[k];
    if (!x || !y || eq(x, y) || eq(x, o) || eq(y, o)) continue;
    if (x.baby || y.baby) {
      const key = (e: any) => e.k + e.t, by = Object.fromEntries([...(x.baby || []), ...(y.baby || [])].map((e: any) => [key(e), e])), ks = (l: any) => (l || []).map(key);
      const l = sets(ks(o?.baby), ks(x.baby), ks(y.baby)).map((q) => by[q]).sort((p: any, q: any) => p.t - q.t);
      days[k] = { ...days[k] }; if (l.length) days[k].baby = l; else delete days[k].baby;
    }
    if (x.bp || y.bp) {
      const by = Object.fromEntries([...(x.bp || []), ...(y.bp || [])].map((e: any) => [e.t, e])), ks = (l: any) => (l || []).map((e: any) => String(e.t));
      const l = sets(ks(o?.bp), ks(x.bp), ks(y.bp)).map((q) => by[q]).sort((p: any, q: any) => p.t - q.t);
      days[k] = { ...days[k] }; if (l.length) days[k].bp = l; else delete days[k].bp;
    }
    if (x.tx || y.tx) { const tx = fields(o?.tx, x.tx || {}, y.tx || {}, 0, (p, q) => q ?? p); days[k] = { ...days[k] }; if (Object.keys(tx).length) days[k].tx = tx; else delete days[k].tx; }
  }
  return { ...rest, days } as State;
}

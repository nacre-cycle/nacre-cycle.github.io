// Cartes du jour en deux fichiers (jour.ts et jour2.ts) : mises bout à bout, moment par moment.
type Cards = string[][];
interface Daily { body: Record<string, Cards>; tips: Record<string, Cards>; facts: Cards; ask?: Record<string, string[]> }
export function joinDaily(a: any, b: any): Daily {
  const j = (x: Record<string, Cards>, y: Record<string, Cards>) => Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map((k) => [k, [...(x[k] || []), ...(y[k] || [])]]));
  return { ...a, body: j(a.body, b.body), tips: j(a.tips, b.tips), facts: [...a.facts, ...b.facts] };
}

// Les mois, dans les six langues, sans accents : pour lire « supprimer mes règles de mars » ou « le 8 janvier ».
import { today } from './core.ts';
export const MONTHS: Record<string, number> = Object.fromEntries('janvier january enero janeiro januar gennaio|fevrier february febrero fevereiro februar febbraio|mars march marzo marco marz|avril april abril aprile|mai may mayo maio maggio|juin june junio junho juni giugno|juillet july julio julho juli luglio|aout august agosto|septembre september septiembre setembro settembre|octobre october octubre outubro oktober ottobre|novembre november noviembre novembro|decembre december diciembre dezembro dezember dicembre'.split('|').flatMap((ms, i) => ms.split(' ').map((m) => [m, i + 1])));
/** « … de mars » : le dernier mois de mars passé (ou en cours), « 2026-03 ». Rien si la phrase ne nomme pas un mois, ou en nomme deux. */
export function monthSaid(f: string): string {
  const ws = f.replace(/(?<![a-z])(?<!(?:in|of|from|last|this|my|for|since) )may(?![a-z])/g, ' ').trim().split(/ +/), ms = [...new Set(ws.filter((w) => w.length > 2 && Object.hasOwn(MONTHS, w)).map((w) => MONTHS[w]))]; if (ms.length !== 1) return '';
  const T = today(), y = Number(T.slice(0, 4)), said = ws.filter((w) => /^20\d\d$/.test(w)).map(Number); if (said.length > 1 || (said[0] && said[0] > y)) return '';
  return `${said[0] || (ms[0] <= Number(T.slice(5, 7)) ? y : y - 1)}-${String(ms[0]).padStart(2, '0')}`;
}

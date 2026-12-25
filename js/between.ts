// Un saignement alors que l'anneau, le patch ou la plaquette est en cours : entre les règles, pas des règles (0.148).
// Prudence : la date de pose (ou de plaquette) est connue et récente, la pause d'avant a eu son saignement, et celle d'après aussi si elle est passée. Au moindre doute, rien ne change.
import { addDays, diff } from './core.ts';
import type { Period } from './cycles.ts';
import type { State } from './model.ts';

export function betweenOf(s: State, ps: Period[], T: string): Period[] {
  const p = s.profile, start = p.packStart || '';
  if (!['ring', 'patch', 'pill'].includes(p.contra) || !p.regimen || p.regimen === 'cont' || !start || start > T || p.mode !== 'standard') return [];
  // Après une grossesse, ou avec un test positif, un saignement se lit autrement.
  if ([p.birth, p.pregEnd].some((d) => !!d && diff(d, T) < 183) || Object.keys(s.days).some((d) => d <= T && diff(d, T) <= 84 && s.days[d].ptest === 'pos')) return [];
  const active = p.regimen === '24_4' ? 24 : 21, prev = p.packPrev && p.packPrev < start ? p.packPrev : '';
  const from = p.contraFrom || p.contraSince || (p.before || []).at(-1)?.to || '', since = from ? [from, start, prev].filter(Boolean).sort()[0] : '' /* cette méthode-ci : sous implant, avant l'anneau, un saignement ne dit rien de l'anneau */, seen = [start, s.settings.gest || ''].filter((d) => d <= T).sort().pop()!; // le dernier geste confirmé date le rythme aussi bien qu'une pose
  const gap = prev ? diff(prev, start) : 28, regular = gap >= 26 && (gap % 28 <= 2 || gap % 28 >= 26);
  const missed = Object.keys(s.days).filter((d) => s.days[d].pill === 'missed');
  return ps.filter((e) => {
    // La plaquette qui contient ce jour : celle qui est notée, celle d'avant, ou le même rythme de 28 jours.
    const ref = e.start < start && prev ? prev : start, day = ((diff(ref, e.start) % 28) + 28) % 28 + 1, first = addDays(e.start, 1 - day), off = addDays(first, active), due = addDays(first, 30);
    if (day < 4 || day > active - 2 || e.end >= off || e.start < since || diff(e.start, start) > 365 || diff(seen, e.start) > 183) return false;
    if (e.start < start && !regular) return false; // anneau retiré ou remis hors du rythme : ce saignement peut être celui de la pause
    if (missed.some((d) => d >= addDays(e.start, -7) && d <= addDays(e.end, 1))) return false; // comprimés oubliés : la contraception n'était pas vraiment « en cours »
    if (s.cycles.kept.some((k) => Math.abs(diff(k, e.start)) <= 3)) return false; // « Ce sont mes règles »
    const bled = (a: string, b: string) => ps.some((x) => x.start >= a && x.start <= b && Math.abs(diff(x.start, e.start)) >= 8);
    return bled(addDays(first, active - 30), addDays(first, 2)) && (T <= due || bled(addDays(off, -2), due));
  });
}

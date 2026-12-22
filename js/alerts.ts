// Alertes santé (cahier des charges §7) : informer sans affoler, jamais de diagnostic.
// Chaque alerte a une clé (le début du cycle concerné) : fermée, elle ne revient pas avant le cycle suivant.
import { addDays, diff, today } from './core.ts';
import { getAge, isTeen, maxPain, recentBirth, type Analysis, type Period } from './cycles.ts';
import { HORMONAL, type State } from './model.ts';

export interface Alert { id: string; key: string; title: string; text: string; urgent?: boolean; link?: 'emergency' | 'late' | 'afterbirth'; p?: Record<string, string | number> }

export const ALERT_IDS = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'A11'];

/** Libellés courts (réglages « alertes désactivables une par une »). Textes en français : la traduction se fait à l'affichage. */
export const ALERT_LABELS: Record<string, string> = {
  A1: 'Cycles courts',
  A2: 'Cycles longs',
  A3: 'Cycles irréguliers',
  A4: 'Règles longues',
  A5: 'Flux très abondant',
  A6: 'Retard',
  A7: 'Plus de règles depuis 3 mois',
  A8: 'Saignements entre les règles',
  A9: 'Douleurs fortes répétées',
  A10: 'Saignement après la ménopause',
  A11: 'Saignement ou douleur après l\'accouchement',
};

/** Calcule les alertes valables aujourd'hui (avant filtrage des alertes fermées ou désactivées). */
export function computeAlerts(s: State, a: Analysis): Alert[] {
  const out: Alert[] = [];
  const p = s.profile;
  if (p.mode === 'pregnancy') return out;
  const horm = p.mode === 'hormone';
  const teen = isTeen(s, a.today);
  const age = getAge(s, a.today);
  const suppressed = a.kind === 'suppressed';
  const pp = p.mode === 'postpartum';
  const peri = p.mode === 'perimenopause';
  const cs = a.cycles.filter((c) => !c.excluded && !c.flagged);
  const last2 = cs.slice(-2);
  const keyLast = cs.length ? cs[cs.length - 1].start : 'none';
  const ppFew = pp && cs.filter((c) => !p.birth || c.start > addDays(p.birth, 42)).length < 3;

  if (a.kind === 'normal' && !ppFew && !horm) {
    const short = teen ? 21 : 24;
    const long = teen ? 45 : 38;
    if (last2.length === 2 && last2.every((c) => c.length < short)) {
      out.push({ id: 'A1', key: keyLast, title: 'Cycles courts', text: teen
        ? 'Tes deux derniers cycles ont duré moins de 21 jours. Ça arrive, mais si ça continue, parles-en à un ou une professionnelle de santé.'
        : 'Tes deux derniers cycles ont duré moins de 24 jours. Ça arrive, mais si ça continue, parles-en à un ou une professionnelle de santé.' });
    }
    if (!peri && last2.length === 2 && last2.every((c) => c.length > long)) {
      out.push({ id: 'A2', key: keyLast, title: 'Cycles longs', text: teen
        ? 'Tes deux derniers cycles ont duré plus de 45 jours. Ça arrive, mais si ça continue, parles-en à un ou une professionnelle de santé.'
        : 'Tes deux derniers cycles ont duré plus de 38 jours. Ça arrive, mais si ça continue, parles-en à un ou une professionnelle de santé.' });
    }
    const six = cs.slice(-6).map((c) => c.length);
    const limit = age !== null && age >= 26 && age <= 41 ? 7 : 9;
    if (!teen && !peri && !p.irregular && six.length >= 4 && Math.max(...six) - Math.min(...six) > limit) {
      out.push({ id: 'A3', key: keyLast, title: 'Cycles irréguliers', text: 'Tes cycles varient pas mal d\'un mois à l\'autre. C\'est fréquent, surtout à certaines périodes de la vie. Si ça te gêne ou si c\'est nouveau, tu peux en parler à un ou une professionnelle de santé.' });
    }
  }

  // 12 semaines après un accouchement : saignement très abondant ou douleur forte noté aujourd'hui ou hier. Ne dépend que de la date
  // (pas du mode ni du retour des règles) : une hémorragie tardive ressemble justement à des règles qui reviennent.
  const recent = recentBirth(s, a.today);
  if (recent) {
    const hit = [a.today, addDays(a.today, -1)].find((d) => (!p.birth || p.birth > a.today || d >= p.birth) && (s.days[d]?.flow === 'xheavy' || (s.days[d]?.pain || 0) >= 3)), h = hit && s.days[hit];
    // La clé dit ce qui a déclenché : fermer l'alerte pour une douleur ne cache pas un saignement noté ensuite.
    if (h) out.push({ id: 'A11', key: hit + (h.flow === 'xheavy' ? 'f' : '') + ((h.pain || 0) >= 3 ? 'd' : ''), urgent: true, title: 'Saignement ou douleur après l\'accouchement', text: 'Tu as noté un saignement très abondant ou une douleur forte. Après un accouchement, certains signes demandent un avis tout de suite : prends une minute pour les vérifier.', link: 'afterbirth' });
  }

  // Règles longues : les dernières règles terminées.
  const done = a.periods.filter((x) => diff(x.end, a.today) >= 2);
  const lastDone = done[done.length - 1];
  const maxLen = teen ? 7 : 8;
  if (a.kind !== 'postpartum' && lastDone && lastDone.len > maxLen && diff(lastDone.end, a.today) <= 40) {
    out.push({ id: 'A4', key: lastDone.start, title: 'Règles longues', text: teen
      ? 'Tes règles ont duré plus de 7 jours. Si ça se répète, c\'est une bonne idée d\'en parler à un ou une professionnelle de santé.'
      : 'Tes règles ont duré plus de 8 jours. Si ça se répète, c\'est une bonne idée d\'en parler à un ou une professionnelle de santé.' });
  }

  // Flux très abondant : 2 jours ou plus dans les mêmes règles (les plus récentes).
  const lastP = a.periods[a.periods.length - 1];
  if (a.kind !== 'postpartum' && !out.some((x) => x.id === 'A11') && lastP && diff(lastP.end, a.today) <= 40 && lastP.days.filter((d) => s.days[d]?.flow === 'xheavy').length >= 2) {
    out.push({ id: 'A5', key: lastP.start, title: 'Flux très abondant', text: 'Tes règles ont l\'air très abondantes. Un flux abondant peut fatiguer (manque de fer). Ça vaut le coup d\'en parler à un ou une professionnelle de santé.', link: 'emergency' });
  }

  // Retard : fin de la fourchette + 5 jours.
  if (a.kind === 'normal' && !pp && !peri && a.late >= 5 && a.lastStart && (a.daysSinceLast ?? 0) < 90) {
    out.push({ id: 'A6', key: a.lastStart, title: 'Retard', text: 'Tes règles ont {n} jours de retard sur la fourchette prévue. Ça peut venir du stress, d\'un voyage, d\'une maladie, du sport, d\'un changement de poids, ou d\'une grossesse. Si une grossesse est possible, un test peut te donner une réponse.', link: 'late', p: { n: a.late } });
  }

  // Plus de règles depuis 90 jours.
  const hormonalSupp = suppressed || (HORMONAL.includes(p.contra) && a.kind !== 'normal');
  if (!hormonalSupp && !pp && !p.breastfeeding && a.lastStart && (a.daysSinceLast ?? 0) >= 90 && !a.inPeriod) {
    if (peri) {
      if ((a.daysSinceLast ?? 0) < 365) {
        out.push({ id: 'A7', key: a.lastStart, title: 'Plus de règles depuis 3 mois', text: 'Ça fait plus de 3 mois sans règles. Pendant la périménopause, c\'est fréquent. On parle de ménopause après 12 mois sans règles. Si tu as un doute ou des symptômes gênants, tu peux en parler à un ou une professionnelle de santé.' });
      }
    } else {
      out.push({ id: 'A7', key: a.lastStart, title: 'Plus de règles depuis 3 mois', text: 'Ça fait 3 mois sans règles. Les causes possibles sont nombreuses (stress, sport intense, alimentation, poids, grossesse…). Un avis médical est conseillé.' });
    }
  }

  // Saignements entre les règles, deux cycles de suite.
  if (!suppressed) {
    const spotOutside = (from: string, to: string, ps: Period[]) => {
      for (let d = from; d <= to; d = addDays(d, 1)) {
        if (s.days[d]?.flow !== 'spotting') continue;
        const near = ps.some((x) => diff(x.end, d) <= 2 && diff(d, x.start) <= 2);
        if (!near) return true;
      }
      return false;
    };
    const ranges: [string, string][] = cs.slice(-2).map((c) => [c.start, addDays(c.next, -1)]);
    if (a.lastStart) ranges.push([a.lastStart, a.today]);
    const flags = ranges.map(([f, t]) => spotOutside(f, t, a.periods));
    const n = flags.length;
    if (n >= 2 && ((flags[n - 1] && flags[n - 2]) || (n >= 3 && flags[n - 2] && flags[n - 3]))) {
      out.push({ id: 'A8', key: a.lastStart || keyLast, title: 'Saignements entre les règles', text: 'Tu as noté des saignements en dehors de tes règles deux cycles de suite. Ça vaut le coup d\'en parler à un ou une professionnelle de santé.' });
    }
  }

  // Douleur forte pendant 3 règles de suite.
  const last3 = a.periods.slice(-3);
  if (last3.length === 3 && diff(last3[2].start, a.today) <= 60 && last3.every((x) => maxPain(s, addDays(x.start, -1), x.end) >= 3)) {
    out.push({ id: 'A9', key: last3[2].start, title: 'Douleurs fortes répétées', text: 'Tes règles sont souvent très douloureuses. Une douleur qui t\'empêche de vivre normalement n\'est pas « normale » : tu peux en parler à un ou une professionnelle de santé.' });
  }

  // Saignement après plus d'un an sans règles (périménopause déclarée).
  // Tout saignement compte, même léger ; l'écart se mesure depuis les dernières vraies règles (un spotting isolé ne remet pas
  // le compteur à zéro), ou depuis la date déclarée si rien d'autre n'est noté avant.
  if (peri) {
    const bl = Object.keys(s.days).filter((k) => k <= a.today && s.days[k].flow).sort();
    let hit: string | null = null;
    for (let i = bl.length - 1; i >= 0 && diff(bl[i], a.today) <= 60; i--) {
      const real = bl.slice(0, i).filter((k) => s.days[k].flow !== 'spotting').pop();
      const prev = real ? real : p.lastStart && p.lastStart < bl[i] ? p.lastStart : null;
      if (prev && diff(prev, bl[i]) >= 365) { hit = bl[i]; break; }
    }
    if (hit) {
      out.push({ id: 'A10', key: hit, urgent: true, title: 'Saignement après la ménopause', text: 'Tu as noté un saignement après plus d\'un an sans règles. Même léger, ça mérite d\'en parler rapidement à un ou une professionnelle de santé.' });
    }
  }
  return out;
}

/** Alertes à afficher : ni désactivées, ni fermées pour ce cycle. */
export function visibleAlerts(s: State, a: Analysis) {
  return computeAlerts(s, a).filter((x) => !s.settings.disabledAlerts.includes(x.id) && s.alerts.dismissed[x.id] !== x.key);
}

/** Note les nouvelles alertes dans le journal (une fois par clé). Renvoie true si le journal a changé. */
export function logAlerts(s: State, list: Alert[]) {
  let changed = false;
  for (const x of list) {
    if (!s.alerts.log.some((l) => l.id === x.id && l.key === x.key)) {
      s.alerts.log.push({ id: x.id, key: x.key, at: today() });
      changed = true;
    }
  }
  if (s.alerts.log.length > 200) s.alerts.log = s.alerts.log.slice(-200);
  return changed;
}

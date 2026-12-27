// Alertes santé (cahier des charges §7) : informer sans affoler, jamais de diagnostic.
// Chaque alerte a une clé (le début du cycle concerné) : fermée, elle ne revient pas avant le cycle suivant.
import { noWomb, wombAlerts } from './womb.ts';
import { dryBleed } from './dry.ts';
import { scoreAlert } from './soak.ts';
import { noCyc, noCycSince } from './bleeds.ts';
import { addDays, diff, today } from './core.ts';
import { analyze, inLoss, controlTest, getAge, isTeen, lastPositive, maxPain, periods, recentBirth, type Analysis, type Period, afterBirth } from './cycles.ts';
import { HORMONAL, type State } from './model.ts';
import { testedSince } from './risk.ts';

export interface Alert { id: string; key: string; title: string; text: string; urgent?: boolean; link?: 'emergency' | 'late' | 'afterbirth' | 'heavy' | 'hormone'; p?: Record<string, string | number>; more?: string }

export const ALERT_IDS = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'A11', 'A11F', 'A12', 'A13', 'A14', 'A15', 'A16', 'A17'];

/** Libellés courts (réglages « alertes désactivables une par une »). Textes en français : la traduction se fait à l'affichage. */
export const ALERT_LABELS: Record<string, string> = {
  A1: 'Cycles courts',
  A2: 'Cycles longs',
  A3: 'Cycles irréguliers',
  A17: 'Saignement qui revient',
  A4: 'Règles longues',
  A5: 'Flux très abondant',
  A6: 'Retard',
  A7: 'Pas de règles depuis 3 mois',
  A8: 'Saignements entre les règles',
  A9: 'Douleurs fortes répétées',
  A10: 'Saignement après la ménopause',
  A15: 'Saignement ou douleur après la grossesse',
  A16: 'Fièvre et douleur avec un stérilet',
  A14: 'Pas de saignement pendant la pause',
  A13: 'Saignement ou douleur pendant la grossesse',
  A12: 'Test positif, saignement ou douleur',
  A11: 'Saignement ou douleur après l\'accouchement',
  A11F: 'Fièvre après l\'accouchement',
};

/** Début de grossesse (ameli, NHS) : saignement ou douleur. */
const EARLY = 'Un saignement ou une douleur forte en début de grossesse n\'est pas toujours grave, mais demande un avis médical le jour même. Va aux urgences si tu saignes et que tu as mal au ventre, même d\'un seul côté, ou de la fièvre. Saignement abondant, douleur très forte, douleur à l\'épaule ou malaise : appelle le 15 ou le 112.';
/** Saignement ou douleur forte noté ces 3 derniers jours (après `from`). `f` : 1 léger, 2 abondant, 3 très abondant ; `p` : douleur forte.
 * La clé dit depuis quand et quels signes : une alerte fermée revient si l'un d'eux s'aggrave ou apparaît (voir `covered`). */
function trouble(s: State, T: string, from: string): { f: number; p: number; key: string } | null {
  const flow = (d: string) => (d <= from ? 0 : ({ spotting: 1, light: 1, medium: 1, heavy: 2, xheavy: 3 } as Record<string, number>)[s.days[d]?.flow || ''] || 0);
  const pain = (d: string) => (d > from && (s.days[d]?.pain || 0) >= 3 ? 1 : 0);
  const last = [T, addDays(T, -1), addDays(T, -2)], f = Math.max(...last.map(flow)), p = Math.max(...last.map(pain));
  if (!f && !p) return null;
  let start = T;
  for (let d = T, gap = 0; gap < 3 && diff(d, T) < 60; d = addDays(d, -1)) if (flow(d) || pain(d)) { start = d; gap = 0; } else gap++;
  return { f, p, key: `${start}|${f}|${p}` };
}
/** Une alerte fermée le reste tant que c'est le même épisode et qu'aucun signe n'est plus fort. */
const covered = (closed: string | undefined, key: string) => {
  if (!closed || closed === key) return closed === key;
  const [a, f, p] = closed.split('|'), [b, g, q] = key.split('|');
  return p !== undefined && q !== undefined && a === b && +g <= +f && +q <= +p;
};
const DRY_LATE = 'Elles manquaient déjà au début de ton traitement : si une grossesse est possible, fais un test. S\'il est négatif, note-le, et Nacre se mettra en pause.';
export const IUD_LATE = 'Avec un stérilet, une grossesse est rare mais possible : fais un test. S\'il est positif, ou si tu as mal au ventre, demande un avis le jour même.'; // NHS : « you think you might be pregnant » avec un stérilet demande un avis urgent
export const isIud = (c?: string) => c === 'hiud' || c === 'copper';
export const IUD_FEVER = 'Avec un stérilet, une fièvre et un mal de ventre, ou une fièvre peu après la pose, peuvent être le signe d\'une infection : demande un avis médical aujourd\'hui. Douleur très forte ou soudaine, malaise ou frissons : appelle le 15 ou le 112.';
/** Fièvre et ventre douloureux (moyen ou fort) ces 3 derniers jours avec un stérilet, ou fièvre seule dans les 3 semaines après la pose : une infection est possible.
 * NHS (IUS) : consulter en cas de douleur du bas-ventre ou de fièvre. La clé suit celle des autres alertes (début|flux|douleur). */
export function iudFever(s: State, T: string): string {
  if (!isIud(s.profile.contra)) return '';
  const hot = (d: string) => !!s.days[d]?.sym?.includes('fever') || (s.days[d]?.temp || 0) >= 38, pain = (d: string) => s.days[d]?.pain || 0;
  const last = [T, addDays(T, -1), addDays(T, -2)], p = Math.max(...last.map(pain)), put = s.profile.contraDate, fresh = !!put && put <= T && diff(put, T) <= 21;
  if (!last.some(hot) || (p < 2 && !fresh)) return '';
  let start = T;
  for (let d = T, gap = 0; gap < 3 && diff(d, T) < 60; d = addDays(d, -1)) if (hot(d) || pain(d) >= 2) { start = d; gap = 0; } else gap++;
  return `${start}|1|${p >= 3 ? 1 : 0}`;
}
/** Fièvre notée aujourd'hui ou hier dans les 12 semaines après une naissance (0.148) : à dire le jour même (sante.fr, page « Quand appeler »). Avec des frissons, une lettre de plus : l'alerte fermée pour la fièvre revient. */
export function bornFever(s: State, T: string): { key: string; cold: boolean } | null {
  if (!recentBirth(s, T)) return null;
  const b = s.profile.birth, d = [T, addDays(T, -1)].find((x) => (!b || b > T || x >= b) && (!!s.days[x]?.sym?.includes('fever') || (s.days[x]?.temp || 0) >= 38));
  const cold = !!d && !!s.days[d].sym?.includes('chills');
  return d ? { key: d + 'h' + (cold ? 'c' : ''), cold } : null;
}
/** Calcule les alertes valables aujourd'hui (avant filtrage des alertes fermées ou désactivées). */
export function computeAlerts(s: State, a: Analysis): Alert[] {
  if (!a.between) return alertsOf(s, a);
  // Un saignement classé « entre les règles » ne fait taire aucune alerte : elles se calculent comme s'il n'était pas classé. Deux plaquettes de suite, il en ajoute une.
  const out = alertsOf(s, analyze(s, a.today, true)), mid = out.some((x) => x.id === 'A8') ? undefined : alertsOf(s, a).find((x) => x.id === 'A8');
  return mid ? [...out, mid] : out;
}
function alertsOf(s: State, a: Analysis): Alert[] {
  const out: Alert[] = [];
  const p = s.profile;
  if (p.mode === 'pregnancy') {
    // Pendant la grossesse, une seule alerte : saignement (même léger) ou douleur forte noté ces 3 derniers jours.
    const w = trouble(s, a.today, p.pregStart ? addDays(p.pregStart, 10) : '');
    if (w) out.push({ id: 'A13', key: w.key, urgent: true, title: 'Saignement ou douleur pendant la grossesse', text: a.pregnancyWeek !== null && a.pregnancyWeek < 14 ? EARLY : 'Après 3 mois de grossesse, un saignement, même léger, ou une douleur forte demande un avis tout de suite : appelle ta maternité ou vas-y. Si elle ne répond pas, ou en cas de saignement abondant ou de malaise, appelle le 15 ou le 112.', link: 'emergency' });
    return out;
  }
  const horm = p.mode === 'hormone';
  const teen = isTeen(s, a.today);
  const age = getAge(s, a.today);
  const suppressed = a.kind === 'suppressed';
  const pp = p.mode === 'postpartum' && !(p.birth && diff(p.birth, a.today) > 365); // passé un an, les alertes habituelles reprennent (0.148)
  const peri = p.mode === 'perimenopause';
  // « Tes deux derniers cycles » : récents, et d'après la dernière naissance. Un vieil historique ne dit rien d'aujourd'hui.
  const cs0 = a.cycles.filter((c) => !c.excluded && !c.flagged && !c.horm && (!p.birth || c.start > p.birth));
  const cs = cs0.length && diff(cs0[cs0.length - 1].next, a.today) <= 183 ? cs0 : [];
  const last2 = cs.slice(-2);
  const keyLast = cs.length ? cs[cs.length - 1].start : 'none';
  const ppFew = pp && cs.filter((c) => !p.birth || c.start > addDays(p.birth, 42)).length < 3;

  if (a.kind === 'normal' && !ppFew && !horm && !a.ptest) {
    const short = 21;
    const long = teen ? 45 : 35;
    if (last2.length === 2 && last2.every((c) => c.length < short)) {
      out.push({ id: 'A1', key: keyLast, title: 'Cycles courts', text: teen
        ? 'Tes deux derniers cycles ont duré moins de 21 jours. Ça arrive, mais si ça continue, parles-en à un ou une professionnelle de santé.'
        : 'Tes deux derniers cycles ont duré moins de 21 jours. Ça arrive, mais si ça continue, parles-en à un ou une professionnelle de santé.' });
    }
    if (!peri && last2.length === 2 && last2.every((c) => c.length > long)) {
      if (!afterBirth(s, a) && !p.irregular && !(Array.isArray(s.settings.health) && s.settings.health.includes('pcos'))) out.push({ id: 'A2', key: keyLast, title: 'Cycles longs', text: teen
        ? 'Tes deux derniers cycles ont duré plus de 45 jours. Ça arrive, mais si ça continue, parles-en à un ou une professionnelle de santé.'
        : 'Tes deux derniers cycles ont duré plus de 35 jours. Ça arrive, mais si ça continue, parles-en à un ou une professionnelle de santé.' });
    }
    const six = cs.slice(-6).map((c) => c.length);
    const limit = age !== null && age >= 26 && age <= 41 ? 7 : 9;
    const pcos = Array.isArray(s.settings.health) && s.settings.health.includes('pcos'); // déjà dit : l'alerte n'apprendrait rien
    if (!teen && !peri && !p.irregular && !pcos && six.length >= 4 && Math.max(...six) - Math.min(...six) > limit) {
      if (!afterBirth(s, a)) out.push({ id: 'A3', key: keyLast, title: 'Cycles irréguliers', text: 'Tes cycles varient pas mal d\'un mois à l\'autre. C\'est fréquent, surtout à certaines périodes de la vie. Si ça te gêne ou si c\'est nouveau, tu peux en parler à un ou une professionnelle de santé.' });
    }
  }

  // 12 semaines après un accouchement : saignement très abondant ou douleur forte noté aujourd'hui ou hier. Ne dépend que de la date
  // (pas du mode ni du retour des règles) : une hémorragie tardive ressemble justement à des règles qui reviennent.
  // Test de grossesse positif, puis saignement ou douleur forte (fausse couche, grossesse extra-utérine). La surveillance dure 8 semaines
  // après le test, même si la carte a été retirée ou si un cycle semble reparti : alors, seulement en cas de douleur ou de flux très forts.
  const pos = lastPositive(s, a.today, 56), w = pos && trouble(s, a.today, addDays(pos, -1));
  const prior = !!pos && !!a.lossAt && pos <= (p.pregEnd || a.lossAt) && diff(p.pregEnd && p.pregEnd > a.lossAt ? p.pregEnd : a.lossAt, a.today) <= 42; // la grossesse de ce test est finie : A15 prend la suite (0.138)
  if (w && controlTest(s, a, pos) && (a.ptest || w.f === 3 || w.p)) out.push({ id: 'A12', key: w.key, urgent: true, title: 'Test encore positif, saignement ou douleur', text: 'Appelle aujourd\'hui l\'équipe qui te suit : la fin de grossesse n\'est peut-être pas complète, ou une nouvelle grossesse commence. Fièvre, malaise, saignement abondant, douleur très forte ou d\'un seul côté : appelle le 15 ou le 112.', link: 'emergency' });
  else if (w && !prior && (a.ptest || w.f === 3 || w.p)) out.push({ id: 'A12', key: w.key, urgent: true, title: 'Test positif, saignement ou douleur', text: EARLY, link: 'emergency' });
  const early = out.some((x) => x.id === 'A12');

  const recent = recentBirth(s, a.today);
  if (recent) {
    const hit = [a.today, addDays(a.today, -1)].find((d) => (!p.birth || p.birth > a.today || d >= p.birth) && (s.days[d]?.flow === 'xheavy' || (s.days[d]?.pain || 0) >= 3)), h = hit && s.days[hit];
    // La clé dit ce qui a déclenché : fermer l'alerte pour une douleur ne cache pas un saignement noté ensuite.
    if (h) out.push({ id: 'A11', key: hit + (h.flow === 'xheavy' ? 'f' : '') + ((h.pain || 0) >= 3 ? 'd' : ''), urgent: true, title: 'Saignement ou douleur après l\'accouchement', text: 'Tu as noté un saignement très abondant ou une douleur forte. Après un accouchement, certains signes demandent un avis tout de suite : prends une minute pour les vérifier.', link: 'afterbirth' });
  }

  // Pilule, anneau ou patch : aucun saignement pendant la dernière pause, alors qu'un oubli a été noté sur cette plaquette.
  if (a.kind === 'pack' && a.pack?.follows && !a.ptest && a.pack.day <= 21) {
    const st = a.pack.prev!, br = addDays(st, a.pack.active), end = addDays(a.today, -(a.pack.day - 1) + 2);
    let missed = false, bled = false, seen = false;
    for (let d = st; d <= end && d <= a.today; d = addDays(d, 1)) { const x = s.days[d]; if (d < br && x) seen = true; if (d < br && x?.pill === 'missed') missed = true; if (d >= br && x?.flow) bled = true; }
    if (seen && missed && !bled && diff(end, a.today) >= 0) out.push({ id: 'A14', key: st, title: 'Pas de saignement pendant la pause', text: 'Tu n\'as pas noté de saignement pendant ta dernière pause, et tu avais noté un oubli. L\'absence de saignement arrive sous contraception hormonale, mais après un oubli, fais un test de grossesse. Il est fiable 3 semaines après le dernier rapport à risque.' });
  }

  // Dans les 6 semaines après une grossesse interrompue (fausse couche, IVG) : saignement très abondant ou douleur forte.
  const ended = a.lossAt ? (p.pregEnd && p.pregEnd > a.lossAt ? p.pregEnd : a.lossAt) : ''; // la fin dite, si elle vient après un premier saignement
  if (a.lossAt && !early && diff(ended, a.today) <= 42) {
    const w2 = trouble(s, a.today, addDays(a.lossAt, -1));
    // Et un saignement qui n'en finit pas : plus de 14 jours s'il reste moyen ou abondant, plus de 21 jours même léger.
    const run = periods(s.days).filter((x) => x.start >= a.lossAt! && diff(x.end, a.today) <= 1 && x.start <= a.today).pop();
    const long = !!run && (run.len > 21 || (run.len > 14 && s.days[run.end]?.flow !== 'light'));
    if (long || (w2 && (w2.f === 3 || w2.p))) out.push({ id: 'A15', key: w2 && (w2.f === 3 || w2.p) ? w2.key : run!.start + ':long', urgent: true, title: 'Saignement ou douleur après la grossesse', text: 'Appelle le 15 ou le 112 si tu remplis une serviette en moins d\'une heure, si la douleur est forte, si tu as mal au bout de l\'épaule, un malaise, de la fièvre ou des pertes qui sentent mauvais. Après une IVG, suis d\'abord les consignes écrites qu\'on t\'a remises. Sinon, contacte aujourd\'hui l\'équipe qui te suit.', link: 'emergency' });
  }

  const hot = iudFever(s, a.today);
  if (hot) out.push({ id: 'A16', key: hot, urgent: true, title: 'Fièvre et douleur avec un stérilet', text: IUD_FEVER, link: 'emergency' });

  // Avec un stérilet, l'alerte du dessus dit déjà d'appeler aujourd'hui : pas deux fois la même chose, sauf si elle est désactivée.
  const hotBorn = hot && !s.settings.disabledAlerts.includes('A16') ? null : bornFever(s, a.today);
  if (hotBorn) out.push({ id: 'A11F', key: hotBorn.key, urgent: true, title: 'Fièvre après l\'accouchement', text: hotBorn.cold ? 'Tu as noté de la fièvre et des frissons : ça peut être une infection. Appelle tout de suite ta sage-femme, la maternité ou ton médecin. Gros frissons, confusion, malaise ou grande faiblesse : appelle le 15 ou le 112.' : 'Tu as noté de la fièvre : appelle aujourd\'hui ta sage-femme, la maternité ou ton médecin, même si tu penses à un simple rhume. Gros frissons, confusion, malaise ou grande faiblesse : appelle le 15 ou le 112.', link: 'afterbirth' });

  // Le stérilet au cuivre rend souvent les règles plus longues et plus abondantes : la première chose à dire, et à ne pas régler sans aide.
  const cu = p.contra === 'copper' ? 'Ton stérilet au cuivre peut rendre les règles plus longues et plus abondantes. Dis-le en consultation, et ne le retire pas toi-même.' : undefined;
  // Règles longues : les dernières règles terminées.
  const done = a.periods.filter((x) => diff(x.end, a.today) >= 2);
  const lastDone = done[done.length - 1];
  const maxLen = 7;
  // Saignement qui dure et continue : on n'attend pas qu'il s'arrête pour le dire. (Sous contraception hormonale, les longs saignements
  // légers sont courants : seulement au-delà de 14 jours.)
  const now = a.periods[a.periods.length - 1], going = !!now && a.inPeriod && diff(now.end, a.today) <= 1 && now.run > (suppressed && !a.dry ? 14 : maxLen);
  if (going && !early && a.kind !== 'postpartum') out.unshift({ id: 'A4', key: now.start + (now.len > 14 ? '+' : ''), title: 'Saignement qui dure', text: 'Tu saignes depuis {n} jours. Au-delà de {m} jours, ça vaut la peine de demander un avis médical, même si le flux est léger. Si une grossesse est possible, fais un test. Si le flux est très abondant, si tu te sens faible ou si tu manques de souffle, consulte en urgence.', link: 'emergency', p: { n: now.run, m: maxLen } });
  if (!going && !early && a.kind !== 'postpartum' && lastDone && lastDone.run > maxLen && diff(lastDone.end, a.today) <= 40) {
    // Combien de fois de suite ? « Si ça se répète » n'a plus de sens quand ça s'est déjà répété.
    let n = 0; for (let k = done.length - 1; k >= 0 && done[k].run > maxLen && k >= done.length - 6; k--) n++;
    const own = noCyc(s, a) && done.slice(-n).every((x) => x.start >= noCycSince(p) && !x.days.some((d) => ['heavy', 'xheavy'].includes(s.days[d]?.flow || ''))); // tous sous cette contraception, et jamais abondants ; sinon, rien ne s'adoucit (0.135)
    out.push({ id: 'A4', key: lastDone.start, title: own ? 'Saignement long' : 'Règles longues', link: 'heavy', p: { n: n >= 2 ? n : lastDone.run }, more: cu, text: own ? (n >= 2
      ? 'Tes {n} derniers saignements ont duré plus de 7 jours. C\'est possible avec ta contraception. Parles-en quand même : on peut vérifier la cause, et il existe des solutions.'
      : 'Ton dernier saignement a duré {n} jours. C\'est possible avec ta contraception. Parles-en s\'il te gêne, s\'il se répète, si le flux est abondant, si tu as mal ou si tu saignes après un rapport.') : n >= 2
      ? 'Tes {n} dernières règles terminées ont duré plus de 7 jours. Prends rendez-vous : on cherche la cause, et il existe des solutions.'
      : 'Tes dernières règles terminées ont duré {n} jours. Au-delà de 7 jours, et si ça se répète, parles-en à un ou une professionnelle de santé.' });
  }

  // Flux très abondant : 2 jours ou plus dans les mêmes règles (les plus récentes).
  const lastP = a.periods[a.periods.length - 1];
  if (!early && a.kind !== 'postpartum' && !out.some((x) => x.id === 'A11') && lastP && diff(lastP.end, a.today) <= 40 && lastP.days.filter((d) => s.days[d]?.flow === 'xheavy').length >= 2) {
    out.push({ id: 'A5', key: lastP.start, title: 'Flux très abondant', more: cu, text: 'Tes règles ont l\'air très abondantes. Un flux abondant peut fatiguer (manque de fer). Ça vaut le coup d\'en parler à un ou une professionnelle de santé.', link: 'heavy' });
  }

  // Protections comptées : 100 points ou plus, sans « Très abondant » coché. Une fois tous les six mois environ (js/soak.ts, 0.148).
  if (!early && a.kind !== 'postpartum' && !out.some((x) => x.id === 'A11' || x.id === 'A5')) { const x = scoreAlert(s, a); if (x) out.push({ ...x, more: cu }); }

  // Retard : fin de la fourchette + 5 jours.
  // Avant 18 ans, les cycles varient beaucoup les premières années : l'accueil le dit déjà, l'alerte attend 3 mois (A7).
  if (a.kind === 'normal' && !pp && !peri && !teen && !horm && !afterBirth(s, a) && a.late >= 5 && a.lastStart && (a.daysSinceLast ?? 0) < 90) {
    out.push({ id: 'A6', key: a.lastStart, title: 'Retard', ...(isIud(p.contra) && !testedSince(s, a) ? { more: IUD_LATE } : {}), text: testedSince(s, a) ? 'Tes règles ont {n} jours de retard sur la fourchette prévue. Stress, voyage, maladie, sport, changement de poids : les causes possibles sont nombreuses.' : 'Tes règles ont {n} jours de retard sur la fourchette prévue. Stress, voyage, maladie, sport, changement de poids, grossesse : les causes possibles sont nombreuses. Si une grossesse est possible, un test peut te donner une réponse.', link: 'late', p: { n: a.late } });
  }

  // Plus de règles depuis 90 jours.
  const hormonalSupp = suppressed || (HORMONAL.includes(p.contra) && a.kind !== 'normal');
  // L'allaitement n'explique une absence de règles que dans l'année qui suit la naissance.
  const nursing = !!p.breastfeeding && !!p.birth && diff(p.birth, a.today) <= 365 && !(a.lastStart && a.lastStart > p.birth); // règles revenues, puis plus rien : ça se dit
  // Après l'arrêt d'une contraception ou une grossesse interrompue, on compte depuis ce jour-là.
  if (a.paused && a.kind === 'none' && !a.ptest && !pp && !nursing && diff(a.paused, a.today) >= (p.contraPrev === 'injection' && a.paused === p.contraStop ? 90 + 84 : 90)) out.push({ id: 'A7', key: a.paused, title: 'Pas de règles depuis 3 mois', text: 'Tes règles ne sont pas revenues depuis 3 mois. Ça peut prendre du temps, mais un avis médical est conseillé. Si une grossesse est possible, fais un test.' });
  // Un traitement qui arrêtait les règles est fini : les 3 mois se comptent depuis cette fin (0.152).
  if (a.dryEnd && !hormonalSupp) { if (!a.paused && !a.ptest && !pp && !nursing && !a.inPeriod && diff(a.dryEnd, a.today) >= 90) out.push({ id: 'A7', key: a.dryEnd, title: 'Pas de règles depuis 3 mois', text: 'Tes règles ne sont pas revenues depuis 3 mois. Ça peut prendre du temps, mais un avis médical est conseillé. Si une grossesse est possible, fais un test.' }); }
  else if (!a.ptest && !horm && !hormonalSupp && !pp && !nursing && a.lastStart && (a.daysSinceLast ?? 0) >= 90 && !a.inPeriod) {
    if (peri) {
      if ((a.daysSinceLast ?? 0) < 365) {
        out.push({ id: 'A7', key: a.lastStart, title: 'Pas de règles depuis 3 mois', text: 'Ça fait plus de 3 mois sans règles. Pendant la périménopause, c\'est fréquent. On parle de ménopause après 12 mois sans règles. Si tu as un doute ou des symptômes gênants, tu peux en parler à un ou une professionnelle de santé.' });
      }
    } else {
      out.push({ id: 'A7', key: a.lastStart, title: 'Pas de règles depuis 3 mois', text: age !== null && age >= 45 ? 'Ça fait 3 mois sans règles. Après 45 ans, la périménopause est une cause fréquente, mais pas la seule : une grossesse reste possible. Un avis médical aide à y voir clair. Tu peux aussi passer Nacre en mode périménopause dans « Ma situation ».' : 'Ça fait 3 mois sans règles. Les causes possibles sont nombreuses (stress, sport intense, alimentation, poids, grossesse…). Un avis médical est conseillé.' });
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
    const flags = ranges.map(([f, t], i) => !!cs.slice(-2)[i]?.mid || spotOutside(f, t, a.periods) || !!a.between?.some((x) => x.start >= f && x.start <= t));
    const n = flags.length, seen = ranges[flags.lastIndexOf(true)]?.[0]; // fermée, l'alerte ne revient qu'avec de nouvelles traces
    if (n >= 2 && ((flags[n - 1] && flags[n - 2]) || (n >= 3 && flags[n - 2] && flags[n - 3]))) {
      out.push({ id: 'A8', key: seen || keyLast, title: 'Saignements entre les règles', text: 'Tu as noté des saignements en dehors de tes règles deux cycles de suite. Ça vaut le coup d\'en parler à un ou une professionnelle de santé.' });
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
  // Traitement hormonal : un saignement, traces comprises, après 90 jours ou plus sans aucun (0.141). Le seuil est un choix de Nacre.
  { const x = dryBleed(s, a); if (x && !inLoss(s, a, x.key)) out.push(x); } // sous un traitement qui arrête les règles (0.148)
  if (horm && !a.ptest) {
    const said = p.lastStart ? addDays(p.lastStart, 4) : '', seen = Object.keys(s.days).filter((k) => k <= a.today && s.days[k].flow).sort(), bl = said && (!seen.length || said < seen[0]) ? [said, ...seen] : seen; // dites à l'accueil : cinq jours de règles
    const i = bl.findIndex((d, k) => k > 0 && diff(bl[k - 1], d) >= 90 && diff(d, a.today) <= 30 && !bl.slice(k + 1).some((x, j) => diff(bl[k + j], x) >= 90));
    if (i > 0 && !inLoss(s, a, bl[i]) && !(p.birth && bl[i] >= addDays(p.birth, -7) && diff(p.birth, bl[i]) <= 60)) out.push({ id: 'A17', key: bl[i], title: 'Saignement qui revient', text: 'Tu saignes à nouveau après {n} jours sans saignement. Une dose oubliée ou un changement de dose peut l\'expliquer. Sinon, prends rendez-vous avec la personne qui te suit. Si une grossesse est possible, fais un test.', link: 'hormone', p: { n: diff(bl[i - 1], bl[i]) } });
  }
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
  if (noWomb(p)) return wombAlerts(s, a.today, out);
  if (a.dryLate) for (const x of out) if (x.id === 'A6' || x.id === 'A7') x.more = DRY_LATE;
  return out;
}

/** Alertes à afficher : ni désactivées, ni fermées pour ce cycle. */
export function visibleAlerts(s: State, a: Analysis) {
  // Règles longues ou abondantes, une semaine après leur fin : l'accueil passe à autre chose, « Quand consulter ? » les garde.
  const lp = [...a.periods, ...(a.between || [])].sort((x, y) => (x.start < y.start ? -1 : 1)).pop(), old = !!lp && diff(lp.end, a.today) > 7;
  return computeAlerts(s, a).filter((x) => !(old && (x.id === 'A4' || x.id === 'A5'))).filter((x) => !s.settings.disabledAlerts.includes(x.id) && !covered(s.alerts.dismissed[x.id], x.key)).sort((x, y) => Number(!!y.urgent) - Number(!!x.urgent));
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

/** Le saignement en cours (ou le dernier) n'est pas « des règles » : après un an sans règles, ou qui revient sous traitement. Même si l'alerte a été fermée (0.158). */
const ODD = new WeakMap<Analysis, boolean>(); // une analyse neuve à chaque changement : le calcul ne se refait pas pour chaque dessin
export const oddBleed = (s: State, a: Analysis) => {
  if (!a.lastStart) return false;
  let r = ODD.get(a);
  if (r === undefined) { r = computeAlerts(s, a).some((x) => (x.id === 'A10' || x.id === 'A17') && (x.key || '') >= a.lastStart!) || (a.inPeriod && visibleAlerts(s, a).some((x) => x.id === 'A10' || x.id === 'A17')); ODD.set(a, r); }
  return r;
};

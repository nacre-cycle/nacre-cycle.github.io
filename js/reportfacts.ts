// Ce que le rapport de consultation doit dire d'abord (0.96) : grossesse, test, contraception et ses dates, saignements hors règles, règles en cours.
// Une information absente du rapport peut tromper autant qu'une information fausse. Testé par tests/life.js.
import { noWomb } from './womb.ts';
import { wombFact } from './wombview.ts';
import { healthLine } from './health.ts';
import { addDays, diff, esc } from './core.ts';
import { controlTest, inLoss, lochiaEnd, lastPositive, maxFlow, maxPain, painTold, periods, type Analysis, type Period, lastBleed } from './cycles.ts';
import { bleedDays, bleeds } from './bleeds.ts';
import { methodSpans } from './when.ts';
import { fmtMY, fmtShort, t, tn, colon } from './i18n.ts';
import { contraLabel, flowLabel, painLabel } from './labels.ts';
import { HORMONAL, type Contra, type State } from './model.ts';
import { periodScore } from './flow.ts';

const FL = ['spotting', 'light', 'medium', 'heavy', 'xheavy'] as const;
/** Règles notées après un test positif des 8 dernières semaines : sans doute la fin de cette grossesse, pas des règles. */
export function afterTest(s: State, a: Analysis): { pos: string; from: string; to: string } | null {
  const last = a.kind === 'pregnancy' ? null : a.ptest || lastPositive(s, a.today, 56), pos = last && !a.ptest && (last === s.settings.ptestOff || controlTest(s, a, last)) ? null : last; // écarté, ou test de contrôle après une perte : les règles d'après sont bien des règles
  const first = pos && a.periods.find((p) => p.end >= pos);
  if (!pos || !first) return null;
  const run = a.periods.filter((p) => p.start >= first.start && diff(first.start, p.start) <= 21);
  return { pos, from: first.start, to: run[run.length - 1].start };
}
/** Un saignement noté pendant une grossesse n'est pas des règles, et ne ferme pas un cycle. */
export function beforePregnancy(s: State, a: Analysis): Analysis {
  if (a.kind === 'pregnancy') {
    const cut = a.pregRef ? addDays(a.pregRef, 10) : addDays(a.today, -21); // date inconnue : au moins les 3 dernières semaines
    return { ...a, periods: a.periods.filter((p) => p.start <= cut), cycles: a.cycles.filter((c) => c.next <= cut) };
  }
  const x = afterTest(s, a);
  if (!x) return a;
  const out = (d: string) => d >= x.from && d <= x.to;
  return { ...a, periods: a.periods.filter((p) => !out(p.start)), cycles: a.cycles.filter((c) => !out(c.start) && !out(c.next)) };
}
/** Date donnée à la première ouverture (« il y a environ 2 semaines ») et jours remplis d'office, jamais retouchés : approximatif. */
export const guessed = (s: State, p: Period) => s.profile.lastStart === p.start && !p.days.some((d) => s.days[d]?.end) && p.days.every((d, i) => s.days[d]?.flow === 'medium' && (i === 0 || !!s.days[d]?.auto));
/** Un seul jour noté, jamais déclaré fini : la durée et le flux ne sont pas connus. */
const known = (s: State, p: Period) => !guessed(s, p) && (p.len > 1 || !!s.days[p.end]?.end);
export const lenCell = (s: State, p: Period) => (known(s, p) ? String(p.len) : '–');
export const flowCell = (s: State, p: Period) => (known(s, p) ? flowLabel(FL[maxFlow(s, p)]) : '–');

/** Lignes du contexte, chacune avec sa date. `b` : analyse sans les saignements de grossesse. */
/** Début des essais, si la personne l'a donné. */
const trying = (s: State) => (s.profile.mode === 'conception' && s.settings.ttc ? [t('Essais de grossesse depuis {d}', { d: fmtMY(s.settings.ttc + '-01') })] : []);
/** Pertes d'après une naissance, dans l'année : attendues, dites à part, et jamais comptées avec les autres saignements (0.125). Un saignement qui dure plus de 6 semaines reste dit jusqu'à sa fin. */
function lochia(s: State, T: string): { rest: State; line: string } {
  const b = s.profile.birth, end = s.profile.mode !== 'pregnancy' ? lochiaEnd(s) : null; if (!b || !end || b > T || diff(b, T) > 365) return { rest: s, line: '' };
  const ds = Object.keys(s.days).filter((d) => d >= b && d <= end && d <= T && s.days[d].flow).sort(); if (!ds.length) return { rest: s, line: '' };
  const days: State['days'] = { ...s.days }; for (const d of ds) { days[d] = { ...days[d] }; delete days[d].flow; }
  return { rest: { ...s, days }, line: `<h2>${t('Après l\'accouchement')}</h2><p>${t('Saignements notés du {a} au {b}.', { a: fmtShort(ds[0]), b: fmtShort(ds[ds.length - 1]) })} ${tn(ds.length, '{n} jour.', '{n} jours.')} ${t('Ils ne sont pas comptés ci-dessous.')}</p><ul>${bleeds(s, b, ds[ds.length - 1]).map((r) => `<li>${fmtShort(r.start)}${r.len > 1 ? ' – ' + fmtShort(r.end) : ''}${colon()} ${flowLabel(FL[maxFlow(s, r)])}</li>`).join('')}</ul>` }; // chaque épisode et son flux le plus fort : une reprise abondante doit se voir
}
/** Les saignements, coupés aux jours où la méthode a changé. Sans changement : une seule liste, sans titre. */
function byMethod(s: State, xs: Period[], day: (r: Period) => string = (r) => r.start): { name: string; xs: Period[] }[] {
  const sp = methodSpans(s.profile), who = (d: string) => { for (let i = sp.length - 1; i >= 0; i--) { const x = sp[i]; if (x.to && d >= x.to) return t('Avant'); /* entre deux méthodes */ if (!x.from ? !(sp[i - 1]?.to && d < sp[i - 1].to!) : d >= x.from) return contraLabel(x.m as Contra); } return t('Avant'); };
  const out: { name: string; xs: Period[] }[] = []; for (const r of xs) { const name = who(day(r)), g = out[out.length - 1]; if (g && g.name === name) g.xs.push(r); else out.push({ name, xs: [r] }); }
  return out.length > 1 || (out[0] && out[0].name !== contraLabel(s.profile.contra)) ? out : out.map((g) => ({ ...g, name: '' }));
}
/** Contraception sans cycle depuis longtemps : le rapport liste des saignements, pas des cycles. */
export const noCycle = (a: Analysis) => a.kind === 'suppressed' && !a.dry;
export function bleedList(s: State, b: Analysis, syms: (from: string, to: string) => string = () => ''): string {
  const T = b.today, lo = lochia(s, T), all = bleeds(lo.rest, addDays(T, -364), T), xs = all.slice(0, 20), n = bleedDays(lo.rest, T), about = (r: Period) => guessed(s, r), more = (r: Period) => { const a0 = addDays(r.start, -1), y = syms(a0, r.end); return (painTold(s.days, a0, r.end) ? ` · ${t('Douleur max')}${colon()} ${painLabel(maxPain(s, a0, r.end)).toLowerCase()}` : '') + (y ? ` · ${esc(y)}` : ''); }, often = syms(addDays(T, -90), T), row = (r: Period) => `<li>${about(r) ? '~ ' : ''}${fmtShort(r.start)}${r.len > 1 && !about(r) ? ' – ' + fmtShort(r.end) : ''}${about(r) ? '' : colon() + ' ' + flowLabel(FL[maxFlow(s, r)])}${more(r)}</li>`;
  return `${lo.line}<h2>${t('Saignements, 12 derniers mois')}</h2><p>${noWomb(s.profile) ? '' : t('Avec cette contraception, il n\'y a pas de cycle à calculer : voici les saignements notés.')} ${tn(n, '{n} jour de saignement ces 3 derniers mois.', '{n} jours de saignement ces 3 derniers mois.')}</p>${xs.length ? `${byMethod(s, xs).map((g) => `${g.name ? `<p>${esc(g.name)}${colon()}</p>` : ''}<ul>${g.xs.map((r) => row(r)).join('')}</ul>`).join('')}${all.length > xs.length ? '<p>…</p>' : ''}${xs.some(about) ? `<p>${t('~ : date approximative, donnée à la première ouverture de l\'app.')}</p>` : ''}` : ''}${often ? `<p>${t('Symptômes fréquents')} (${t('3 derniers mois').toLowerCase()})${colon()} ${esc(often)}</p>` : ''}`;
}
export function contextFacts(s: State, a: Analysis, b: Analysis): string[] {
  const p = s.profile, T = a.today, out: string[] = [wombFact(s), healthLine(s), ...trying(s)].filter(Boolean);
  const pos = a.ptest || (a.kind === 'pregnancy' ? null : lastPositive(s, T, 56));
  if (pos) out.push(t('Test de grossesse positif le {d}.', { d: fmtShort(pos) }));
  if (a.kind === 'pregnancy' && a.pregRef && p.dueBy) out.push(t('Terme donné par le suivi : {d}.', { d: fmtShort(p.dueBy) }));
  else if (a.kind === 'pregnancy' && a.pregRef) out.push(t('Terme estimé : {a} (40 semaines), ou {b} avec le calcul français (41 semaines).', { a: fmtShort(addDays(a.pregRef, 280)), b: fmtShort(addDays(a.pregRef, 287)) }));
  for (const d of [...new Set([...(p.losses || []).map((x) => x.end), ...(a.lossAt && p.pregEnd ? [p.pregEnd] : [])])].sort().reverse()) if (d <= T && diff(d, T) <= (a.kind === 'pregnancy' ? 3650 : 365)) out.push(t('Fin de grossesse notée le {d}.', { d: fmtShort(d) })); // enceinte de nouveau : les grossesses d'avant comptent, même anciennes
  if (p.birth && p.birth <= T && p.mode !== 'postpartum' && diff(p.birth, T) <= 365) out.push(`${t('Date de l\'accouchement')}${colon()} ${fmtShort(p.birth)}.`);
  if (p.breastfeeding && !p.loss && p.mode !== 'pregnancy' && p.birth && p.birth <= T && diff(p.birth, T) <= 730) out.push(t('Allaitement en cours.'));
  // Contraception : depuis quand, ou arrêtée quand.
  if (p.contra !== 'none') {
    if (p.contraDate) out.push(`${p.contra === 'injection' ? t('Date de la dernière injection') : t('Date de la pose')}${colon()} ${fmtShort(p.contraDate)}.`);
    else if (p.contraFrom || p.contraSince) out.push(t('Contraception notée dans Nacre depuis le {d}.', { d: fmtShort((p.contraFrom || p.contraSince)!) }));
  }
  // Les méthodes d'avant, sur un an : un saignement de mars sous injection ne se lit pas comme un saignement sous implant (0.135).
  for (const x of methodSpans(p).filter((y): y is Required<Pick<typeof y, 'm' | 'to'>> & typeof y => !!y.to).reverse()) if (x.to <= T && diff(x.to, T) <= 365) out.push((x.from ? t('Avant : {m}, du {a} au {d}.', { m: contraLabel(x.m as Contra), a: fmtShort(x.from), d: fmtShort(x.to) }) : t('Avant : {m}, jusqu\'au {d}.', { m: contraLabel(x.m as Contra), d: fmtShort(x.to) })) + (x.m === 'injection' && x.last ? ' ' + t('Dernière injection le {d}.', { d: fmtShort(x.last) }) : ''));
  if (p.contraStop && !HORMONAL.includes(p.contra) && !(p.before || []).some((x) => x.to === p.contraStop && x.m === p.contraPrev && diff(x.to, T) <= 365)) out.push(t('Contraception hormonale arrêtée le {d}', { d: fmtShort(p.contraStop) }) + (p.contraPrev ? ` (${contraLabel(p.contraPrev)})` : '') + '.');
  if (p.contra === 'pill') {
    const n = Object.keys(s.days).filter((d) => d > addDays(T, -91) && d <= T && s.days[d].pill === 'missed').length;
    if (n) out.push(tn(n, '{n} comprimé noté comme oublié ces 3 derniers mois.', '{n} comprimés notés comme oubliés ces 3 derniers mois.'));
  }
  // Dernières règles : avant la grossesse s'il y en a une ; après une perte ou un arrêt, les dernières notées.
  const lp = b.periods[b.periods.length - 1];
  const last = a.kind === 'pregnancy' ? (p.dueBy ? (lp && Math.abs(diff(lp.start, a.pregRef!)) <= 28 ? lp.start : null) : a.pregRef) : p.mode === 'postpartum' ? a.lastStart : lp?.start || a.lastStart;
  if (last) out.push(noCycle(a) ? t('Dernier saignement noté le {d}.', { d: fmtShort(lastBleed(s, T) || last) }) : t('Dernières règles le {d}.', { d: fmtShort(last) }));
  if (a.dry && last) { const x = lastBleed(s, T); if (x && x > last) out.push(t('Dernier saignement noté le {d}.', { d: fmtShort(x) })); } // la date que comptent l'accueil et « Dis-le »
  return out;
}

/** Saignements des 3 derniers mois qui ne sont pas dans les règles du rapport (traces, grossesse, après une naissance ou une perte). */
export function otherBleeding(s: State, b: Analysis, preg: string | null = null): string {
  const T = b.today, inP = new Set([...b.periods.slice(-13), ...(b.between || [])].flatMap((p) => p.days)) /* celles du tableau */, days: State['days'] = {};
  const lo = lochia(s, T), sd = lo.rest.days;
  // Sous une méthode hormonale quittée dans l'année : dits à part, sur un an, rangés d'après leur premier jour. Avant, ceux de plus de 3 mois ne se voyaient nulle part (0.144).
  const hs = methodSpans(s.profile).filter((x) => x.to && HORMONAL.includes(x.m as Contra) && diff(x.to, T) <= 365), under = (d: string) => hs.some((x) => (!x.from || d >= x.from) && d < x.to!) && !(preg && d >= preg) && !inLoss(s, b, d), all: State['days'] = {};
  for (const d in sd) if (d > addDays(T, -365) && d <= T && sd[d].flow && !inP.has(d)) all[d] = { flow: s.days[d].flow === 'spotting' ? 'light' : s.days[d].flow };
  const was = hs.length ? periods(all, true).filter((r) => r.days.some(under) && !(preg && r.end >= preg)) : [], mine = new Set(was.flatMap((r) => r.days));
  for (const d in all) if (d > addDays(T, -91) && !mine.has(d)) days[d] = all[d];
  const runs = periods(days, true).reverse(), more = bleedRuns(s, was.reverse(), (r) => r.days.find(under) || r.start);
  if (!runs.length) return lo.line + more;
  const n = Object.keys(days).length;
  return `${lo.line}<h2>${t('Autres saignements, 3 derniers mois')}</h2><p>${tn(n, '{n} jour en dehors des règles.', '{n} jours en dehors des règles.')}</p><ul>${runs.slice(0, 8).map((r) => `<li>${fmtShort(r.start)}${r.len > 1 ? ' – ' + fmtShort(r.end) : ''}${colon()} ${flowLabel(FL[maxFlow(s, r)])}</li>`).join('')}</ul>${runs.length > 8 ? '<p>…</p>' : ''}${more}`;
}
function bleedRuns(s: State, rs: Period[], day: (r: Period) => string): string {
  if (!rs.length) return '';
  return `<h2>${t('Autres saignements sous contraception, 12 derniers mois')}</h2>${byMethod(s, rs.slice(0, 15), day).map((g) => `${g.name ? `<p>${esc(g.name)}${colon()}</p>` : ''}<ul>${g.xs.map((r) => `<li>${fmtShort(r.start)}${r.len > 1 ? ' – ' + fmtShort(r.end) : ''}${colon()} ${flowLabel(FL[maxFlow(s, r)])}</li>`).join('')}</ul>`).join('')}${rs.length > 15 ? '<p>…</p>' : ''}`;
}

/** Des règles sans cycle complet (les plus récentes, ou les dernières avant une grossesse) : la durée du cycle n'est pas connue. */
export function periodRow(s: State, a: Analysis, b: Analysis, p: Period, sym: (from: string, to: string) => string): string {
  const last = p === b.periods[b.periods.length - 1] && a.lastStart === p.start, pain = painTold(s.days, addDays(p.start, -1), p.end);
  return `<tr><td>${guessed(s, p) ? '~ ' : ''}${fmtShort(p.start)}</td><td>${last && (a.next || a.inPeriod) ? t('en cours') : '–'}</td><td>${last && a.inPeriod && known(s, p) ? t('{n}, en cours', { n: p.len }) : lenCell(s, p)}</td><td>${flowCell(s, p)}</td><td>${pain ? painLabel(maxPain(s, addDays(p.start, -1), p.end)) : '–'}</td><td>${esc(sym(addDays(p.start, -1), last ? a.today : p.end))}</td></tr>`;
}

/** Score de flux et gros caillots, notés dans la fiche du jour (gratuit). */
export function reportScore(s: State, b: Analysis): string {
  const rows = b.periods.slice(-6).reverse().map((p) => ({ p, n: periodScore(s, p), c: p.days.reduce((x, d) => x + (s.days[d]?.pbac?.cl || 0), 0) })).filter((x) => x.n !== null);
  if (!rows.length) return '';
  return `<h2>${t('Score de flux (PBAC) par règles')}</h2><ul>${rows.map((x) => `<li>${fmtShort(x.p.start)}${colon()} ${x.n}${x.c ? ` (${t('gros caillots : {n}', { n: x.c })})` : ''}</li>`).join('')}</ul><p style="font-size:9pt">${t('Méthode de Higham (1990) : 100 ou plus est un repère de règles abondantes.')}</p>`;
}

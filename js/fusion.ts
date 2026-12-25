// « Fusionner » une sauvegarde Nacre avec ce qui est déjà sur ce téléphone (0.155). Une seule règle : ce qui existe ici reste, la sauvegarde complète.
// Fusionner deux fois de suite donne le même résultat qu'une fois. Les imports d'autres apps gardent `mergeDays`.
import { addDays, diff, today } from './core.ts';
import { analyze } from './cycles.ts';
import { fmtDM, t } from './i18n.ts';
import { joinDay, mergeDays } from './importers.ts';
import { HORMONAL, isCalmDay, type Day, type State } from './model.ts';
import type { Treat } from './treat.ts';

const obj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const none = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (obj(v) && !Object.keys(v).length);
const copy = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
/** Copie les champs vides ici, et seulement eux. */
const fill = (here: any, there: any, keys: string[]) => { for (const k of keys) if (none(here[k]) && !none(there[k])) here[k] = copy(there[k]); };
const both = (a: any[] = [], b: any[] = []) => [...new Set([...a, ...b])];
const near = (a: string, b: string, n: number) => Math.abs(diff(a, b)) <= n;
/** Deux textes écrits : on garde les deux, sauf si l'un contient déjà l'autre. */
const texts = (a?: string, b?: string) => (!b || a?.includes(b) ? a : !a || b.includes(a) ? b : `${a}\n${b}`);

const LISTS = ['sym', 'mood', 'meds', 'tags', 'act', 'prod', 'sexy', 'painAreas', 'painKind', 'painWhen'];
/** Un même jour noté des deux côtés. Ce qui précise une saisie va avec elle : « fort », « mesure exclue », le lieu d'une douleur… */
function fillDay(here: Day, there: Day): Day {
  const a = here as any, b = there as any, out: any = { ...a };
  const skip = new Set(['symHi', ...(a.flow ? ['auto'] : []), ...(a.temp !== undefined ? ['tempOut'] : []), ...(a.meds?.includes('iron') ? ['feAuto'] : []),
    ...(a.pain === 0 ? ['painAreas', 'painKind', 'painWhen', 'painImpact', 'painRelief'] : []), ...(a.sex && a.sex !== b.sex ? ['sexy'] : [])]);
  for (const k in b) {
    if (skip.has(k) || none(b[k])) continue;
    if (none(a[k])) out[k] = copy(b[k]);
    else if (LISTS.includes(k)) out[k] = both(a[k], b[k]);
  }
  const hi = both(a.symHi, (b.symHi || []).filter((k: string) => !a.sym?.includes(k))); if (hi.length) out.symHi = hi;
  if (a.pbac && b.pbac) out.pbac = { ...b.pbac, ...a.pbac };
  for (const [k, id] of [['kicks', 't'], ['contr', 's']]) if (a[k]?.length && b[k]?.length) out[k] = [...new Map([...b[k], ...a[k]].map((x: any) => [x[id], x])).values()].sort((x: any, y: any) => x[id] - y[id]);
  if (a.note && b.note) out.note = texts(a.note, b.note);
  joinDay(out, here, there);
  if (a.u || b.u) out.u = Math.max(a.u || 0, b.u || 0);
  return out;
}
export function fuseDays(here: Record<string, Day>, there: Record<string, Day>): Record<string, Day> {
  const out = mergeDays(here, there); // les jours notés d'un seul côté, et les jours « rien à signaler », qui s'effacent devant une vraie saisie
  for (const d in there) if (here[d] && !isCalmDay(here[d]) && !isCalmDay(there[d])) out[d] = fillDay(here[d], there[d]);
  return out;
}

/** Grossesses arrêtées et naissance : leurs saignements ne doivent pas redevenir des règles. */
function past(s: State, st: State) {
  const p = s.profile, q = st.profile, T = today(), here = s.settings, there = st.settings, SAME = 42; // deux fins à moins de six semaines : la même, datée autrement
  // Une date d'accouchement mise par Nacre et jamais confirmée n'est pas une réponse : la date confirmée de la même naissance (moins de 200 jours avant) la remplace.
  if (p.mode === 'postpartum' && q.mode === 'postpartum' && p.birthAuto && p.birth && q.birth && !q.birthAuto && q.birth <= p.birth && near(p.birth, q.birth, 200) && !(p.pregStart && q.birth < p.pregStart)) { p.birth = q.birth; delete p.birthAuto; }
  if (p.mode === 'pregnancy' && q.mode === 'pregnancy' && !p.pregStart) fill(p, q, ['pregStart', 'dueBy']); // d'abord : la suite se compare à ce début
  if (!p.birth && q.birth && !(p.pregEnd && q.birth >= p.pregEnd) && !(p.mode === 'pregnancy' && !(p.pregStart && q.birth < p.pregStart))) fill(p, q, ['birth', 'birthAuto']);
  if (p.birth && q.birth && near(p.birth, q.birth, SAME)) fill(p, q, p.loss || q.loss ? ['loss'] : ['breastfeeding']);
  const list = [...(p.losses || [])], add: NonNullable<typeof p.losses> = [];
  const known = (end: string) => [...list, ...add].some((x) => near(x.end, end, SAME)) || (!!p.pregEnd && near(p.pregEnd, end, SAME));
  const put = (x: { a: string; b: string; end: string }) => { if (!known(x.end) && !(p.mode === 'pregnancy' && x.end >= (p.pregStart || p.pregIn || ''))) add.push({ ...x }); };
  for (const x of q.losses || []) put(x);
  if (q.pregEnd && q.mode !== 'pregnancy' && !known(q.pregEnd)) {
    if (!p.pregEnd && p.mode !== 'pregnancy' && p.mode !== 'postpartum' && !(p.birth && p.birth >= q.pregEnd)) { p.pregEnd = q.pregEnd; fill(p, q, ['pregStart', 'pregIn']); }
    else { const a = analyze(st, T); if (a.lossAt) put({ a: a.lossAt, b: a.lossTo || a.lossAt, end: q.pregEnd }); }
  }
  if (add.length && list.length < 8) p.losses = [...list, ...add.sort((x, y) => (x.end < y.end ? -1 : 1)).slice(list.length - 8)].sort((x, y) => (x.end < y.end ? -1 : 1));
  if (p.pregEnd && p.pregEnd === q.pregEnd) fill(here, there, ['lossSaid', 'lossKind', 'lossOff']);
  fill(here, there, ['ptestOff']); // ce test positif-là n'est plus d'actualité : la personne l'a déjà dit
}
/** Contraception : seulement si c'est la même des deux côtés, et sans jamais changer une date donnée ici. */
function method(s: State, st: State) {
  const p = s.profile, q = st.profile, here = s.settings, there = st.settings;
  if (!HORMONAL.includes(p.contra) && !HORMONAL.includes(q.contra) && !p.contraStop && !p.contraPrev) fill(p, q, ['contraStop', 'contraPrev', 'hormoStart']);
  if (p.contra !== q.contra) return;
  const log = p.before || [], old = (q.before || []).filter((x) => !log.some((y) => y.m === x.m && near(y.to, x.to, 31)));
  if (old.length && log.length < 6) p.before = [...copy(old).slice(log.length - 6), ...log].sort((x, y) => (x.to < y.to ? -1 : x.to > y.to ? 1 : 0));
  if (p.contra === 'none') return;
  const had = p.contraDate;
  if (!had || had === q.contraDate) fill(p, q, ['contraDate', 'contraYears', 'injWeeks']);
  if (p.contra === 'injection' && p.contraDate) {
    const mine = p.injs || [], more = [...(q.injs || []), ...(q.contraDate ? [{ d: q.contraDate, w: q.injWeeks || 0 }] : [])].filter((x) => x.d < p.contraDate! && ![...mine.map((y) => y.d), p.contraDate!].some((d) => near(d, x.d, 20)));
    if (more.length && mine.length < 8) p.injs = [...mine, ...more.slice(mine.length - 8)].sort((x, y) => (x.d < y.d ? -1 : 1));
  }
  if (!p.regimen || !q.regimen || p.regimen === q.regimen) {
    if (!p.packStart && q.packStart) { fill(p, q, ['packStart', 'regimen', 'packPrev']); fill(here, there, ['gest']); }
    if (p.packStart && p.packStart === q.packStart) fill(p, q, ['pillStock']);
  }
  fill(p, q, ['hormoFrom']); fill(here, there, ['gestLate']);
  if (there.lates?.length && (here.lates || []).length < 8) { const l = here.lates || []; here.lates = [...l, ...there.lates.filter((d) => !l.includes(d)).slice(l.length - 8)].sort(); }
}
/** Listes et outils remplis par la personne. */
function lists(s: State, st: State) {
  const here = s.settings as any, there = st.settings as any;
  for (const k of ['health', 'saved', 'read']) if (there[k]?.length) here[k] = both(here[k], there[k]);
  if (none(here.exams) && here.examFirst === undefined) fill(here, there, ['examFirst']);
  for (const k of ['exams', 'points']) if (!none(there[k])) here[k] = { ...copy(there[k]), ...(here[k] || {}) };
  if (there.bag) here.bag = { done: both(here.bag?.done, there.bag.done), own: both(here.bag?.own, there.bag.own) };
  if (there.birthplan) { const a = here.birthplan, b = there.birthplan, note = texts(a?.note, b.note), out: any = { ...copy(b.a || {}) }; for (const k in a?.a || {}) if (!none(a.a[k]) || !(k in out)) out[k] = a.a[k]; here.birthplan = { a: out, ...(note ? { note } : {}) }; }
  if (there.kit) here.kit = here.kit ? { ...here.kit, items: both(here.kit.items, there.kit.items) } : copy(there.kit);
  if (there.ex) here.ex = Object.fromEntries(both(Object.keys(here.ex || {}), Object.keys(there.ex)).map((k) => [k, both(here.ex?.[k], there.ex[k]).sort()]));
  if (there.paths) { const out: any = { ...(here.paths || {}) }; for (const k in there.paths) out[k] = out[k] ? { done: both(out[k].done, there.paths[k].done), at: out[k].at || there.paths[k].at } : copy(there.paths[k]); here.paths = out; }
  fill(here, there, ['ba', 'ttc', 'plus']);
  if (here.riskOpen === undefined) fill(here, there, ['riskOpen', 'riskFrom']); // un rapport déjà signalé le reste
}

/** Le même traitement recréé : même nom, même date et mêmes moments. Le matin ici et le soir là-bas : deux traitements. */
export const twin = (a: Treat, b: Treat) => a.name === b.name && a.from === b.from && [...(a.times || [])].sort().join() === [...(b.times || [])].sort().join();
/** Complète `s` (ce téléphone) avec `st` (la sauvegarde), qui n'est pas modifiée. */
export function fuse(s: State, st: State) {
  const p = s.profile, q = st.profile;
  fill(p, q, ['birthYear', 'periodLen', 'irregular', 'lastStart']);
  if (p.cycleLen === undefined && p.variable === undefined) fill(p, q, ['cycleLen', 'variable']); // « je ne sais pas » ou « très variable », dit ici, reste
  past(s, st); method(s, st); lists(s, st);
  // Le même traitement recréé ici a un autre identifiant : ses prises passent sous celui d'ici, sinon le rapport ne les voit plus.
  const mine = s.settings.treat || [], to = new Map<string, string>();
  for (const x of st.settings.treat || []) if (!mine.some((y) => y.id === x.id)) { const y = mine.find((z) => twin(z, x)); if (y) to.set(x.id, y.id); }
  const days: Record<string, Day> = {};
  for (const d in st.days) {
    const x = (days[d] = { ...st.days[d] }); if (!x.tx || !to.size) continue;
    const tx: Record<string, string[]> = {}; for (const k in x.tx) { const id = to.get(k) || k; tx[id] = both(tx[id], x.tx[k]); } x.tx = tx;
  }
  s.days = fuseDays(s.days, days);
  fill(s, st, ['periodDone']);
  // Une alerte « flux » récente de la sauvegarde ferait taire celle de ce téléphone (soak.ts, 170 jours) : elle n'est pas reprise.
  const log = s.alerts.log, more = (st.alerts?.log || []).filter((x) => !(x.id === 'A5' && x.at > addDays(today(), -171)) && !log.some((y) => y.id === x.id && y.key === x.key)).slice(-Math.max(1, 200 - log.length));
  if (more.length && log.length < 200) s.alerts.log = [...log, ...copy(more)].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
}
/** Un cycle gardé ou écarté ici le reste, même si la sauvegarde dit le contraire. */
export const freeOf = (list: string[], against: string[] = []) => list.filter((d) => !against.some((x) => near(x, d, 3)));
/** Les notifications tiennent à ce téléphone (son autorisation), pas au carnet. */
export const phoneOnly = (s: State) => ({ notif: s.settings.notif, notifBg: s.settings.notifBg });
/** Un rapport non protégé (5 jours) ou une pilule oubliée (7 jours), notés dans la sauvegarde seulement. La réponse de ce téléphone reste, mais l'écart se dit : le délai est court. */
function clash(was: State, st: State): string {
  if (was.demo) return '';
  const find = (k: 'sex' | 'pill', v: string, n: number) => Array.from({ length: n + 1 }, (_, i) => addDays(today(), -i)).find((d) => st.days[d]?.[k] === v && !!was.days[d]?.[k] && was.days[d][k] !== v);
  const sex = ['pregnancy', 'conception'].includes(was.profile.mode) ? undefined : find('sex', 'unprotected', 5), pill = was.profile.contra === 'pill' ? find('pill', 'missed', 7) : undefined;
  return sex ? t('Sauvegarde ajoutée. Elle note un rapport non protégé le {d}, ce téléphone dit autre chose : vérifie ce jour-là.', { d: fmtDM(sex) }) : pill ? t('Sauvegarde ajoutée. Elle note une pilule oubliée le {d}, ce téléphone dit autre chose : vérifie ce jour-là.', { d: fmtDM(pill) }) : '';
}
/** Situation, contraception, ou une date de cette contraception, dites autrement des deux côtés. */
const differs = (p: State['profile'], q: State['profile']) => p.mode !== q.mode || p.contra !== q.contra || (p.contra !== 'none' && (['contraDate', 'packStart', 'regimen'] as const).some((k) => !none(p[k]) && !none(q[k]) && p[k] !== q[k]));
/** Le message de fin : ce qu'il reste à faire, s'il reste quelque chose. */
export function doneText(was: State, st: State, merged: boolean): string {
  if (merged && !was.obPending) return clash(was, st) || (differs(was.profile, st.profile) ? t('Sauvegarde ajoutée. Ta situation et ta contraception restent celles de ce téléphone : vérifie-les dans Réglages.') : t('Données restaurées.'));
  return st.settings.notif && !was.settings.notif ? t('Données restaurées. Réactive les notifications sur ce téléphone : Réglages, Rappels.') : t('Données restaurées.');
}

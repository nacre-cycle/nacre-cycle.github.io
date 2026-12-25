// Fonctions ajoutées après l'étude des autres apps (2026-12-19), toutes sur l'appareil, sans serveur :
// rappels de contraception, habitudes de symptômes, bilan de l'année, outils de grossesse, fiches santé.
import { noWomb } from './womb.ts';
import { pearl, pearlTop, soft } from './glyphs.ts';
import { binomTail } from './stat.ts';
import { NOAINS } from './library.ts';
import { S, on, sheetView, closeSheet, commit, render, toast, offerUndo } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtDM, fmtLong, fmtShort, fmtNum, fmtTime } from './i18n.ts';
import { moodLabel, symLabel, contraLabel } from './labels.ts';
import { tempShift, type Analysis } from './cycles.ts';
import { LOW_MOODS, isEmptyDay, shownMood, type Day, type State } from './model.ts';
import { injGap, injHole, injLate, injList, injNext, putInj, packInfo, pillLeft } from './when.ts';
import { deviceEnd } from './iud.ts';
import { bleeds, noCyc, noCycSince } from './bleeds.ts';

/* ---------- Fréquence d'usage (pour mettre en premier ce qu'on note le plus) ---------- */
// Le jour en cours de saisie ne compte pas : sinon les boutons changeraient de place pendant qu'on touche.
/** Semaines entre deux injections. Au Brésil, la mensuelle est courante : tant que ce n'est pas dit, aucune date n'est supposée. */
export function usage(s: State, field: 'sym' | 'mood' | 'tags', skip = today(), days = 180): Record<string, number> {
  const out: Record<string, number> = {};
  const from = addDays(today(), -days);
  for (const d in s.days) if (d >= from && d !== skip) for (const k of (s.days[d][field] || [])) out[k] = (out[k] || 0) + 1;
  return out;
}
/** Trie une liste par usage décroissant, en gardant l'ordre d'origine à égalité. */
export const byUsage = (list: string[], u: Record<string, number>) => list.map((k, i) => [k, i] as const).sort((a, b) => (u[b[0]] || 0) - (u[a[0]] || 0) || a[1] - b[1]).map(([k]) => k);

/* ---------- Rappels de contraception ---------- */
/** Les jours des 21 prochains où un geste ou une date de contraception mérite une notification (mêmes règles que les cartes ci-dessous). */
export function contraDates(s: State, a: Analysis): string[] {
  const p = s.profile, T = today(), out: string[] = [];
  if (!s.settings.remind.contra || a.kind === 'pregnancy' || a.ptest || noWomb(p)) return out;
  const rp = p.contra === 'ring' || p.contra === 'patch';
  for (let i = 0; i < 21; i++) {
    const d = addDays(T, i);
    if (rp && a.kind === 'pack' && a.pack) {
      const n = ((a.pack.day - 1 + i) % 28) + 1;
      if (n === 1 || n === a.pack.active + 1 || (p.contra === 'patch' && (n === 8 || n === 15))) out.push(d);
    } else if (rp && p.regimen === 'cont' && p.packStart) { const n = diff(p.packStart, d); if (n > 0 && n % (p.contra === 'ring' ? 21 : 7) === 0) out.push(d); }
  }
  if (p.contra === 'injection' && p.contraDate && injGap(p)) { const next = addDays(p.contraDate, injGap(p) * 7); out.push(...[-14, -7, -1, 0, 7].map((k) => addDays(next, k))); }
  if (['hiud', 'copper', 'implant'].includes(p.contra) && p.contraDate && p.contraYears) { const end = deviceEnd(p); out.push(...[-90, -30, 0].map((k) => addDays(end, k))); }
  return out.filter((d) => d >= T && d <= addDays(T, 20));
}

const gestBtn = (d: string) => `</p><p style="margin:8px 0 0"><button class="chip sm" data-a="gest-done" data-d="${d}">${icon('check', 15)} ${t('C\'est fait')}</button>`;
on('gest-done', (el) => commit((s) => { s.settings.gest = el.dataset.d; }));
/** Le prochain geste (anneau, patch) et sa date, pour « Dis-le ». */
export function nextGest(s: State, a: Analysis): { what: string; d: string; late?: boolean } | null {
  const p = s.profile, T = today(); if (!['ring', 'patch'].includes(p.contra)) return null;
  const late = lateGest(s, a); if (late) return { ...late, late: true };
  for (let i = 0; i < 28; i++) { const d = addDays(T, i), what = gestOn(s, a, d); if (what && !(i === 0 && s.settings.gest === T)) return { what, d }; }
  return null;
}
/** Le geste prévu ce jour-là : pose, changement ou retrait. Vide si rien. */
function gestOn(s: State, a: Analysis, d: string): string {
  const p = s.profile, ring = p.contra === 'ring'; if (!['ring', 'patch'].includes(p.contra) || !p.packStart) return '';
  if (p.regimen === 'cont') { const n = diff(p.packStart, d); return n > 0 && n % (ring ? 21 : 7) === 0 ? (ring ? t('Change ton anneau') : t('Change ton patch')) : ''; }
  if (a.kind !== 'pack' || !a.pack) return '';
  const n = ((((a.pack.day - 1 + diff(today(), d)) % 28) + 28) % 28) + 1, act = a.pack.active;
  return n === 1 ? (d > p.packStart ? (ring ? t('Pose ton nouvel anneau') : t('Pose un nouveau patch')) : '') : !ring && (n === 8 || n === 15) ? t('Change ton patch') : n === act + 1 ? (ring ? t('Retire ton anneau') : t('Retire ton patch')) : '';
}
/** Un geste des six derniers jours, pas encore confirmé (et après le début de la plaquette). */
function lateGest(s: State, a: Analysis): { what: string; d: string } | null {
  const T = today(), done = s.settings.gest || ''; if (gestOn(s, a, T)) return null;
  for (let k = 1; k <= 6; k++) { const d = addDays(T, -k); if (done >= d || (s.profile.packStart && d <= s.profile.packStart)) return null; const what = gestOn(s, a, d); if (what) return { what, d }; }
  return null;
}
/** Les gestes des `n` prochains jours, pour l'agenda (0.148). */
export const gestDates = (s: State, a: Analysis, n: number): { d: string; what: string }[] => Array.from({ length: n }, (_, i) => addDays(today(), i)).map((d) => ({ d, what: gestOn(s, a, d) })).filter((x) => x.what);
const lateCard = (g: { what: string; d: string }) => { const out = g.what === t('Retire ton anneau') || g.what === t('Retire ton patch'); return card(t('Depuis le {d}', { d: fmtDM(g.d) }), `${g.what}. ${t('Si ce n\'est pas fait, fais-le maintenant et vérifie ta protection.')}</p><div class="chips" style="margin-top:8px"><button class="chip sm" data-a="gest-done" data-d="${g.d}">${icon('check', 15)} ${t('Fait à temps')}</button><button class="chip sm" data-a="${out ? 'gest-done' : 'gest-late'}" data-d="${g.d}">${t('Fait aujourd\'hui')}</button></div><p style="margin:6px 0 0"><button class="link" data-a="open" data-sheet="urgent">${t('Oubli ou rapport à risque ?|méthode')}</button>`); };
// Posé ou changé en retard : ce jour devient le premier d'un nouveau rythme (nouveau patch = nouveau jour 1 ; anneau : trois semaines à partir de maintenant).
on('gest-late', () => { commit((s) => { const p = s.profile; if (p.packStart) p.packPrev = p.packStart; p.packStart = today(); s.settings.lates = [...new Set([...(s.settings.lates || []), ...(s.settings.gestLate ? [s.settings.gestLate] : []), today()])].sort().slice(-8); s.settings.gest = s.settings.gestLate = today(); }); toast(t('Noté. Préservatif pendant 7 jours, le temps que la protection revienne.')); });
on('date-off', () => commit((s) => { s.settings.dateOff = s.profile.contra; }));
on('inj-done', () => { const snap = JSON.stringify(S.state); commit((s) => putInj(s.profile, injList(s.profile), today())); if (S.sheets[S.sheets.length - 1]?.type === 'say') closeSheet(); offerUndo(snap, injLate(S.state.profile) ? t('Noté. Préservatif pendant 7 jours, le temps que la protection revienne.') : t('C\'est noté.')); });
/** Une injection faite sans être notée : sa date suffit, le retard se recalcule. */
export const holeLink = (p: State['profile']) => (injHole(p, today()) ? `<p class="small" style="margin:10px 0 0">${t('Une injection a été faite entre-temps, sans être notée ici ?')} <button class="link" data-a="open" data-sheet="injprev">${t('Ajouter sa date')}</button></p>` : '');
sheetView('injprev', () => { const h = injHole(S.state.profile, today()); if (!h) return `<h2>${t('Une injection entre-temps')}</h2><p class="muted">${t('Rien à ajouter.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`; const [a, b] = h;
  return `<h2>${t('Une injection entre-temps')}</h2><p class="muted">${t('Entre le {a} et le {b}. Nacre recalcule ensuite si la protection a cessé.', { a: fmtDM(a.d), b: fmtDM(b.d) })}</p><label class="lab" for="ip-d">${t('Date de cette injection')}</label><input class="field" type="date" id="ip-d" min="${addDays(a.d, 1)}" max="${addDays(b.d, -1)}"><button class="btn" data-a="ip-save" style="margin-top:14px">${t('Enregistrer')}</button>`; });
on('ip-save', () => { const v = (document.getElementById('ip-d') as HTMLInputElement | null)?.value || '', h = injHole(S.state.profile, today()); if (!h) return; const [a, b] = h; if (!(v > a.d && v < b.d)) return toast(t('Choisis une date entre les deux injections.')); const snap = JSON.stringify(S.state); commit((s) => { s.profile.injs = [...injList(s.profile).slice(0, s.profile.contraDate ? -1 : undefined), { d: v, w: a.w }].sort((x, y) => (x.d < y.d ? -1 : 1)).slice(-8); }); for (const sh of S.sheets as any[]) delete sh.inj; /* la fiche Contraception, dessous, repart de la liste complétée */ if (!injHole(S.state.profile, today())) closeSheet(); /* sinon, le trou suivant s'affiche */ offerUndo(snap, t('C\'est noté.')); });
const card = (title: string, text: string) => `<section class="card glass alert info"><b>${title}</b><p class="small" style="margin:4px 0 0">${text}</p></section>`;
export function contraReminders(s: State, a: Analysis): string {
  if (!s.settings.remind.contra || a.kind === 'pregnancy' || a.ptest || noWomb(s.profile)) return ''; // enceinte : aucun rappel de contraception
  const p = s.profile, T = today();
  let out = '';
  // Posé en retard : la protection revient au bout de 7 jours. La consigne reste jusque-là.
  const gl = p.contra === 'injection' ? injLate(p) : s.settings.gestLate;
  if (gl && diff(gl, T) >= 0 && diff(gl, T) < 7 && ['ring', 'patch', 'injection'].includes(p.contra)) out += card(t('Préservatif jusqu\'au {d}', { d: fmtDM(addDays(gl, 6)) }), t('Le temps que ta protection revienne. Un rapport sans préservatif ces 5 derniers jours ? Une contraception d\'urgence est peut-être possible.') + `</p><p style="margin:6px 0 0"><button class="link" data-a="open" data-sheet="urgent">${t('Oubli ou rapport à risque ?|méthode')}</button></p>${holeLink(p)}<p style="margin:0">`);
  // Anneau et patch avec semaine de pause : suit le cycle de 28 jours.
  if ((p.contra === 'ring' || p.contra === 'patch') && a.kind === 'pack' && a.pack) {
    const d = a.pack.day, act = a.pack.active;
    const say = (n: number) => {
      if (p.contra === 'ring') return n === 1 ? t('Pose ton nouvel anneau') : n === act + 1 ? t('Retire ton anneau') : '';
      return n === 1 ? t('Pose un nouveau patch') : n === 8 || n === 15 ? t('Change ton patch') : n === act + 1 ? t('Retire ton patch') : '';
    };
    const now = say(d), next = say((d % 28) + 1);
    // Le geste d'hier ou d'avant-hier n'a pas été confirmé : la carte reste, jusqu'au geste suivant.
    const late = lateGest(s, a);
    if (now && (s.settings.gest || '') !== T) out += card(t('Aujourd\'hui'), now + '.' + gestBtn(T));
    else if (late) out += lateCard(late);
    if (!now && next) out += card(t('Demain'), next + '.');
  }
  // Anneau et patch en continu : changement toutes les 3 semaines (anneau, notice : au-delà de 4 la protection peut baisser) ou chaque semaine (patch).
  if ((p.contra === 'ring' || p.contra === 'patch') && p.regimen === 'cont' && p.packStart) {
    const every = p.contra === 'ring' ? 21 : 7;
    const n = diff(p.packStart, T);
    if (n >= 0) {
      const left = (every - (n % every)) % every;
      const what = p.contra === 'ring' ? t('Change ton anneau') : t('Change ton patch');
      const lg = lateGest(s, a);
      if (left === 0 && n > 0) { if ((s.settings.gest || '') !== T) out += card(t('Aujourd\'hui'), what + '.' + gestBtn(T)); }
      else if (lg) out += lateCard(lg);
      else if (left === 1) out += card(t('Demain'), what + '.');
    }
  }
  // Stock de plaquettes : prévenir à la dernière (0.65).
  const pk = p.contra === 'pill' ? packInfo(p.regimen, p.packStart, T) : null;
  if (pk && p.pillStock) {
    const { left, lastPill } = pillLeft(p.pillStock, pk.active, T);
    const more = `</p><p style="margin:6px 0 0"><button class="link" data-a="open" data-sheet="contra">${t('Mettre à jour')}</button>`;
    if (left === 1) out += card(t('Ta pilule'), t('Tu as entamé ta dernière plaquette (dernier comprimé le {d}) : pense à ton ordonnance ou à passer à la pharmacie.', { d: fmtDM(lastPill) }) + more);
    else if (left <= 0) out += card(t('Ta pilule'), t('D\'après Nacre, tu n\'as plus de plaquette d\'avance. Si tu en as racheté, mets ton stock à jour.') + more);
  }
  // Injection : prochaine date.
  if (p.contra === 'injection' && p.contraDate && !injGap(p)) out += card(t('Injection'), t('Ton injection est-elle mensuelle ou trimestrielle ? Indique l\'intervalle pour que Nacre te rappelle la bonne date.') + `</p><p style="margin:6px 0 0"><button class="link" data-a="open" data-sheet="contra">${t('Mettre à jour')}</button>`);
  if (p.contra === 'injection' && p.contraDate && injGap(p)) {
    const next = injNext(p), left = diff(T, next);
    const acts = (more = '') => `</p><div class="chips" style="margin-top:8px"><button class="chip sm" data-a="inj-done">${icon('check', 15)} ${t('Faite aujourd\'hui')}</button><button class="chip sm" data-a="open" data-sheet="contra">${t('Un autre jour')}</button></div>${more}<p style="margin:0">`;
    if (left < 0) out += card(t('Injection'), t('Ta prochaine injection était prévue le {d}. Si ce n\'est pas fait, contacte ton ou ta professionnelle de santé : la protection peut ne plus être assurée.', { d: fmtDM(next) }) + acts(`<p style="margin:6px 0 0"><button class="link" data-a="open" data-sheet="urgent" data-what="other">${t('Voir quoi faire')}</button></p>`));
    else if (left <= 14) out += card(t('Injection'), (left === 0 ? t('Prochaine injection : c\'est aujourd\'hui.') : tn(left, 'Prochaine injection dans {n} jour ({d}).', 'Prochaine injection dans {n} jours ({d}).').replace('{d}', fmtDM(next))) + (left <= 7 ? acts() : ''));
  }
  // Sans la date, aucun rappel ne peut partir : on la demande une fois, et la carte se masque (0.132).
  if (['injection', 'hiud', 'copper', 'implant'].includes(p.contra) && !p.contraDate && p.mode !== 'conception' && s.settings.dateOff !== p.contra) out += card(p.contra === 'injection' ? t('Date de ta dernière injection ?') : t('Date de la pose ?'), t('Sans elle, Nacre ne peut pas te prévenir à temps.') + `</p><div class="row between" style="margin-top:6px"><button class="link" data-a="open" data-sheet="contra">${t('Ajouter la date')}</button><button class="link" data-a="date-off">${t('Masquer')}</button></div><p style="margin:0">`);
  // Stérilet, implant : date de fin.
  if ((p.contra === 'hiud' || p.contra === 'copper' || p.contra === 'implant') && p.contraDate && p.contraYears) {
    const end = deviceEnd(p);
    const left = diff(T, end);
    if (left <= 90) out += card(contraLabel(p.contra), left < 0
      ? t('La durée prévue de ta contraception est dépassée depuis le {d}. Prends rendez-vous pour la faire vérifier ou changer.', { d: fmtDM(end) })
      : t('Ta contraception arrive à échéance le {d} : pense à prendre rendez-vous.', { d: fmtDM(end) }));
  }
  return out;
}

/* ---------- Habitudes : quand reviennent tes symptômes ---------- */
export type Phase = 'period' | 'pre' | 'other';
export interface Habit { k: string; f: 'sym' | 'mood'; phase: Phase; share: number; n: number }
/** Pour chaque symptôme ou humeur noté au moins 4 fois dans des cycles complets : la phase où il revient le plus (≥ 60 %). */
export function habits(s: State, a: Analysis): Habit[] {
  const cs = a.cycles.filter((c) => !c.excluded && !c.flagged).slice(-12);
  if (cs.length < 2) return [];
  const count: Record<string, Record<Phase, number>> = {};
  const span = { period: 0, pre: 0, other: 0, all: 0 }, days = { ...span }; // jours notés, et jours tout court, par phase
  for (const c of cs) {
    for (let d = c.start; d < c.next; d = addDays(d, 1)) {
      const ph: Phase = d <= c.period.end ? 'period' : diff(d, c.next) <= 5 ? 'pre' : 'other';
      days[ph]++; days.all++;
      const day = s.days[d];
      if (!day || !(day.sym?.length || day.mood?.length || day.pain !== undefined)) continue;
      span[ph]++; span.all++;
      for (const f of ['sym', 'mood'] as const) for (const k of f === 'mood' ? shownMood(day[f]) : day[f] || []) {
        const key = f + ':' + k;
        count[key] ||= { period: 0, pre: 0, other: 0 };
        count[key][ph]++;
      }
    }
  }
  const out: Habit[] = [];
  for (const key in count) {
    const c = count[key], n = c.period + c.pre + c.other;
    if (n < 4) continue;
    const [f, k] = key.split(/:(.*)/s) as ['sym' | 'mood', string];
    const best = (['pre', 'period', 'other'] as Phase[]).sort((x, y) => c[y] - c[x])[0];
    const share = c[best] / n;
    // Au hasard, une phase recevrait déjà sa part des notes : part des jours du cycle pour un symptôme (certaines personnes n'ouvrent l'app que
    // quand elles ont mal), part des jours notés pour une humeur.
    if (share >= 0.6 && best !== 'other' && binomTail(c[best], n, f === 'sym' ? days[best] / days.all : span[best] / span.all) < 0.005) out.push({ k, f, phase: best, share, n });
  }
  return out.sort((x, y) => y.n - x.n);
}
const habitPearl = (h: Habit) => `<button class="ptop" data-a="open" data-sheet="symstats" data-f="${h.f}" data-k="${esc(h.k)}">${pearl(h.k, 40)}<span class="pl">${soft(habitLabel(h))}</span></button>`;
const habitLabel = (h: Habit) => esc(h.f === 'sym' ? symLabel(h.k) : moodLabel(h.k));
/** Carte « Ces jours-ci, tu notes souvent… » dans les 5 jours qui précèdent les règles prévues. */
export function habitsSoon(s: State, a: Analysis): string {
  if (!s.settings.remind.habits || a.kind !== 'normal' || !a.next || a.inPeriod) return '';
  const T = today();
  const d = diff(T, a.next.from);
  if (d > 5 || T > a.next.to) return '';
  const pre = habits(s, a).filter((h) => h.phase === 'pre').slice(0, 4);
  if (!pre.length) return '';
  return `<section class="card glass alert info"><b>${t('Ces jours-ci')}</b><p class="small" style="margin:4px 0 0">${t('Avant tes règles, tu notes souvent : {l}.', { l: pre.map(habitLabel).join(', ') })}</p></section>`;
}
export function habitsCard(s: State, a: Analysis): string {
  const hs = habits(s, a);
  if (!hs.length) return '';
  const line = (ph: Phase, title: string) => {
    const l = hs.filter((h) => h.phase === ph).slice(0, 6);
    return l.length ? `<p class="small" style="margin:10px 0 6px">${title}</p><div class="pgrid">${l.map(habitPearl).join('')}</div>` : '';
  };
  return `<section class="card glass"><h3>${t('Tes habitudes')}</h3><p class="small" style="margin:4px 0 0">${t('Ce qui revient souvent au même moment de tes cycles (sur tes derniers cycles complets).')}</p>
    ${line('pre', t('Dans les 5 jours avant tes règles'))}${line('period', t('Pendant tes règles'))}</section>`;
}

/* ---------- Tendance de la douleur pendant les règles ---------- */
export function painTrend(s: State, a: Analysis): string {
  const ps = a.periods.filter((p) => diff(p.end, a.today) >= 2).slice(-12);
  const vals = ps.map((p) => { let m = 0; for (let d = addDays(p.start, -1); d <= p.end; d = addDays(d, 1)) m = Math.max(m, s.days[d]?.pain || 0); return m; });
  if (vals.filter((v) => v > 0).length < 3) return '';
  const bars = vals.map((v, i) => `<div class="bar" title="${fmtShort(ps[i].start)}"><span>${v || ''}</span><i style="height:${Math.max(8, (v / 3) * 100)}%;background:linear-gradient(180deg,var(--rose),#CF6585)"></i></div>`).join('');
  return `<section class="card glass"><h3>${t('Douleur pendant les règles')}</h3><div class="bars" aria-hidden="true">${bars}</div><ul class="sr">${vals.map((v, i) => `<li>${esc(t('Règles du {d} : douleur {v} sur 3.', { d: fmtShort(ps[i].start), v }))}</li>`).join('')}</ul><p class="small" style="margin-top:8px">${t('0 aucune · 1 légère · 2 moyenne · 3 forte, sur tes dernières règles.')}</p></section>`;
}

/* ---------- Bilan de l'année ---------- */
export function yearStats(s: State, a: Analysis, y: number) {
  const ys = String(y);
  const ps = a.periods.filter((p) => p.start.startsWith(ys));
  const cs = a.cycles.filter((c) => c.start.startsWith(ys) && !c.excluded && !c.flagged);
  let logged = 0;
  const periodDays = a.periods.reduce((n, p) => n + p.days.filter((d) => d.startsWith(ys)).length, 0);
  const sym: Record<string, number> = {}, mood: Record<string, number> = {};
  for (const d in s.days) if (d.startsWith(ys)) {
    logged++;
    const x = s.days[d];
    for (const k of x.sym || []) sym[k] = (sym[k] || 0) + 1;
    for (const k of shownMood(x.mood)) mood[k] = (mood[k] || 0) + 1;
  }
  const lens = cs.map((c) => c.length);
  const top = (o: Record<string, number>, n: number) => Object.entries(o).sort((p, q) => q[1] - p[1]).slice(0, n);
  return {
    periods: ps.length, cycles: cs.length, logged, periodDays,
    avg: lens.length ? Math.round(lens.reduce((x, v) => x + v, 0) / lens.length) : null,
    min: lens.length ? Math.min(...lens) : null, max: lens.length ? Math.max(...lens) : null,
    sym: top(sym, 3), mood: top(mood, 1),
  };
}
/** Année à résumer : décembre → l'année en cours ; janvier → l'année passée. */
export const recapYear = () => { const T = today(); const m = Number(T.slice(5, 7)), y = Number(T.slice(0, 4)); return m === 12 ? y : m === 1 ? y - 1 : null; };
export function yearCard(s: State, a: Analysis): string {
  const y = recapYear();
  if (!y || s.demo || (s.settings as any).yearSeen === String(y) || yearStats(s, a, y).periods < 4) return '';
  return `<section class="card glass" style="text-align:left"><p class="eyebrow">${t('Ton année {y}', { y })}</p><h3>${t('Ton année en résumé')}</h3><p class="small" style="margin:4px 0 10px">${t('Tes cycles, tes symptômes, ce que tu as noté. Calculé sur ton téléphone.')}</p><div class="row" style="gap:14px"><button class="btn small-btn" data-a="open" data-sheet="year" data-y="${y}">${t('Voir')}</button><button class="link" style="color:var(--ink2)" data-a="year-hide" data-y="${y}">${t('Masquer')}</button></div></section>`;
}
on('year-hide', (el) => commit((s) => { (s.settings as any).yearSeen = el.dataset.y; }));
sheetView('year', (sh) => {
  const y = Number(sh.y) || Number(today().slice(0, 4));
  const st = yearStats(S.state, S.a, y);
  const since = noCycSince(S.state.profile), nc = noCyc(S.state, S.a) && `${y}-12-31` >= since, bl = nc ? bleeds(S.state, `${y}-01-01`, `${y}-12-31`) : []; // une année d'avant la contraception garde ses cycles
  const big = (n: string | number, l: string) => `<div class="stat glass"><b>${n}</b><span>${l}</span></div>`;
  return `<p class="eyebrow">${t('Ton année {y}', { y })}</p><h2>${t('Ton année en résumé')}</h2>
  <div class="stats" style="margin-top:12px">
    ${nc ? big(bl.length, tn(bl.length, 'saignement', 'saignements')) : big(st.periods, t(st.periods === 1 ? 'règles (1 fois)' : 'fois tes règles'))}
    ${nc ? '' : big(st.avg ?? '–', t('jours de cycle en moyenne'))}
    ${nc ? big(bl.reduce((n, r) => n + r.days.length, 0), tn(bl.reduce((n, r) => n + r.days.length, 0), 'jour de saignement au total', 'jours de saignement au total')) : big(st.periodDays, tn(st.periodDays, 'jour de règles au total', 'jours de règles au total'))}
    ${big(st.logged, tn(st.logged, 'jour noté', 'jours notés'))}
  </div>
  ${st.min !== null && !nc ? `<p class="muted" style="margin-top:12px">${t('Ton cycle le plus court a duré {a} jours, le plus long {b} jours.', { a: st.min, b: st.max! })}</p>` : ''}
  ${st.sym.length ? `<h3>${t('Ce que tu as noté le plus')}</h3><div class="pgrid">${st.sym.map(([k, n]) => pearlTop(k, esc(symLabel(k)), n)).join('')}</div>` : ''}
  ${st.mood.length ? `<p class="muted" style="margin-top:12px">${t('Humeur la plus notée : {m}.', { m: esc(moodLabel(st.mood[0][0])) })}</p>` : ''}
  <p class="small" style="margin-top:14px">${t('Merci de prendre soin de toi. Ce résumé reste sur ton téléphone.')}</p>
  <button class="btn soft" data-a="year-share" data-y="${y}">${icon('share', 18)} ${t('Partager une image')}</button>
  <p class="small center" style="margin:0">${t('L\'image montre seulement le nombre de jours notés et de cycles suivis.')}</p>
  <button class="btn" data-a="year-done" data-y="${y}">${t('Fermer')}</button>`;
});
on('year-done', (el) => { if (Number(el.dataset.y) === recapYear()) commit((s) => { (s.settings as any).yearSeen = el.dataset.y; }); S.sheets.pop(); render(); });

/* ---------- Grossesse : mouvements du bébé et contractions ---------- */
let ticker: any = 0;
function tick() {
  clearInterval(ticker);
  ticker = setInterval(() => {
    const el = document.getElementById('live-time');
    if (!el) { clearInterval(ticker); return; }
    el.textContent = mmss((Date.now() - Number(el.dataset.from)) / 1000);
  }, 500);
}
const mmss = (sec: number) => { const m = Math.floor(sec / 60), x = Math.floor(sec % 60); return `${m}:${String(x).padStart(2, '0')}`; };
const saveToday = (fn: (d: Day) => void) => commit((s) => { const T = today(); const d: Day = { ...(s.days[T] || {}) }; fn(d); d.u = Date.now(); s.days[T] = d; });

sheetView('kicks', (sh) => {
  const T = today();
  const done = S.state.days[T]?.kicks || [];
  // Les 7 jours d'avant, sans moyenne ni seuil : l'écran demande de connaître le rythme habituel (0.128).
  const past = [1, 2, 3, 4, 5, 6, 7].map((i) => addDays(T, -i)).filter((d) => S.state.days[d]?.kicks?.length);
  const before = past.length ? `<h3>${t('Les jours d\'avant')}</h3><section class="list glass">${past.map((d) => `<div class="li"><span class="lt"><b>${fmtLong(d)}</b><small>${S.state.days[d].kicks!.map((k) => `${fmtTime(k.t)} · ${tn(k.n, '{n} mouvement', '{n} mouvements')} · ${mmss(k.s)}`).join('<br>')}</small></span></div>`).join('')}</section>` : '';
  const run = sh.start ? `<div class="center" style="margin:16px 0"><div class="small">${t('Temps écoulé')}</div><div id="live-time" data-from="${sh.start}" style="font-size:34px;font-weight:700">${mmss((Date.now() - sh.start) / 1000)}</div>
      <button class="kickbtn" data-a="kick-add">${sh.n || 0}<small>${t('Touche à chaque mouvement')}</small></button></div>
      <button class="btn" data-a="kick-stop">${t('Terminer')}</button>`
    : `<button class="btn" data-a="kick-start" style="margin-top:14px">${t('Commencer à compter')}</button>`;
  if (sh.start) setTimeout(tick, 0);
  return `<h2>${t('Mouvements du bébé')}</h2>
  <p class="muted">${t('Installe-toi au calme, à un moment où ton bébé bouge d\'habitude, et touche le bouton à chaque mouvement. Il n\'y a pas de nombre normal : l\'important est de connaître le rythme habituel de ton bébé.')}</p>
  ${run}
  ${done.length ? `<h3>${t('Aujourd\'hui')}</h3><div class="chips">${done.map((k) => `<span class="chip">${fmtTime(k.t)} · ${tn(k.n, '{n} mouvement', '{n} mouvements')} · ${mmss(k.s)}</span>`).join('')}</div>` : ''}${before}
  <p class="small" style="margin-top:14px;color:var(--danger)">${t('Si ton bébé bouge moins que d\'habitude, ou si tu as un doute, contacte ta maternité sans attendre, même la nuit.')}</p>`;
});
const top = () => S.sheets[S.sheets.length - 1];
on('kick-start', () => { Object.assign(top(), { start: Date.now(), n: 0 }); render(); });
on('kick-add', () => { top().n = (top().n || 0) + 1; render(); if (navigator.vibrate) navigator.vibrate(20); });
on('kick-stop', () => {
  const sh = top();
  if (sh.n) saveToday((d) => { d.kicks = [...(d.kicks || []), { t: sh.start, n: sh.n, s: Math.round((Date.now() - sh.start) / 1000) }]; });
  delete sh.start; delete sh.n;
  render();
  toast(t('C\'est noté.'));
});

/** Les contractions des 12 dernières heures, même si minuit est passé (0.128) : un accouchement ne s'arrête pas au changement de date. */
const lately = (s: State) => [addDays(today(), -1), today()].flatMap((d) => s.days[d]?.contr || []).filter((c) => Date.now() - c.s < 12 * 36e5 && c.s <= Date.now() + 6e4).sort((a, b) => a.s - b.s);
sheetView('contr', (sh) => {
  const list = lately(S.state).slice(-8);
  const rows = list.slice().reverse().map((c, i, arr) => {
    const prev = arr[i + 1];
    const gap = prev ? mmss((c.s - prev.s) / 1000) : '–';
    return `<div class="li"><span class="lt"><b>${fmtTime(c.s)}</b><small>${t('Durée {d} · écart {g}', { d: mmss((c.e - c.s) / 1000), g: gap })}</small></span></div>`;
  }).join('');
  // Contractions régulières : 6 dernières à 5 minutes ou moins d'écart, d'au moins 45 secondes.
  const last = list.slice(-6);
  const regular = last.length >= 6 && last.every((c, i) => c.e - c.s >= 45000 && (i === 0 || c.s - last[i - 1].s <= 5 * 60000));
  if (sh.start) setTimeout(tick, 0);
  return `<h2>${t('Contractions')}</h2>
  <p class="muted">${t('Touche au début de la contraction, puis à la fin. Nacre calcule la durée et l\'écart entre deux contractions.')}</p>
  <div class="center" style="margin:16px 0">${sh.start
    ? `<div class="small">${t('Contraction en cours')}</div><div id="live-time" data-from="${sh.start}" style="font-size:34px;font-weight:700">${mmss((Date.now() - sh.start) / 1000)}</div><button class="kickbtn on" data-a="contr-stop">${t('Fin')}</button>`
    : `<button class="kickbtn" data-a="contr-start">${t('Début')}</button>`}</div>
  ${regular ? `<section class="card glass alert urgent"><b>${t('Contractions régulières et rapprochées')}</b><p class="small" style="margin:4px 0 0">${t('Suis les consignes de ta maternité, ou appelle-la maintenant.')}</p></section>` : ''}
  ${rows ? `<section class="list glass">${rows}</section><div class="center"><button class="link" style="color:var(--ink2)" data-a="contr-clear">${t('Effacer la liste')}</button></div>` : ''}
  <p class="small" style="margin-top:14px;color:var(--danger)"><b>${t('Avant 37 SA (semaines comptées depuis tes dernières règles), des contractions régulières, même espacées : appelle ta maternité sans attendre.')}</b></p>
  <p class="small" style="margin-top:8px;color:var(--danger)">${t('Perte de liquide, saignement, fièvre, douleur continue, maux de tête qui durent, troubles de la vue ou bébé qui bouge moins : appelle ta maternité ou le 15 sans attendre.')}</p>`;
});
on('contr-start', () => { top().start = Date.now(); render(); if (navigator.vibrate) navigator.vibrate(20); });
on('contr-stop', () => {
  const sh = top();
  const st = sh.start; delete sh.start;
  if (st) saveToday((d) => { d.contr = [...(d.contr || []), { s: st, e: Date.now() }]; });
  else render();
});
on('contr-clear', () => { const snap = JSON.stringify(S.state); commit((s) => { for (const x of [addDays(today(), -1), today()]) if (s.days[x]?.contr) { const shown = new Set(lately(s).map((c) => c.s)), rest = s.days[x].contr!.filter((c) => !shown.has(c.s)); /* celles d'il y a plus de 12 heures ne sont plus à l'écran : elles restent */ const d: Day = { ...s.days[x], u: Date.now() }; if (rest.length) d.contr = rest; else delete d.contr; if (isEmptyDay(d)) delete s.days[x]; else s.days[x] = d; } }); offerUndo(snap, t('Contractions effacées.')); });

export function pregnancyTools(): string {
  return `<section class="card glass"><p class="eyebrow">${t('Outils de grossesse')}</p><div class="btns ptools" style="margin-top:8px">
    <button class="btn soft" data-a="open" data-sheet="kicks">${icon('heart', 18)} ${t('Mouvements')}</button>
    <button class="btn soft" data-a="open" data-sheet="contr">${icon('pulse', 18)} ${t('Contractions')}</button>
    <button class="btn soft" data-a="open" data-sheet="food">${icon('leaf', 18)} ${t('Puis-je en manger ?')}</button>
    <button class="btn soft" data-a="open" data-sheet="bag">${icon('check', 18)} ${t('Ma valise')}</button>
    <button class="btn soft" data-a="open" data-sheet="bp">${icon('heart', 18)} ${t('Ma tension')}</button></div></section>`;
}

/* ---------- Après l'accouchement : retour possible de l'ovulation ---------- */
// 0.70.24 : post-partum, humeur basse notée souvent → en parler (jamais un diagnostic).
export function postpartumMood(s: State): string {
  if (s.profile.mode !== 'postpartum') return '';
  let n = 0;
  for (let i = 0; i < 14; i++) if ((s.days[addDays(today(), -i)]?.mood || []).some((m) => LOW_MOODS.includes(m))) n++;
  if (n < 5) return '';
  if (s.profile.loss) return `<section class="card glass alert info"><b>${t('Ton humeur ces derniers jours')}</b><p class="small" style="margin:4px 0 8px">${t('Ce que tu traverses est lourd, et personne ne devrait le porter sans aide. Ta sage-femme, ton médecin ou une association peuvent t\'accompagner.')}</p><button class="link" data-a="art-open" data-page="help">${t('Ressources d\'aide')}</button></section>`;
  return `<section class="card glass alert info"><b>${t('Ton humeur ces derniers jours')}</b><p class="small" style="margin:4px 0 8px">${t('Tu as noté une humeur triste, anxieuse ou sans énergie plusieurs jours ces deux dernières semaines. Après une naissance, c\'est fréquent, et ça se soigne : parles-en à ta sage-femme, à ton médecin ou à la PMI (protection maternelle et infantile).')}</p><button class="link" data-a="art-open" data-page="postpartum">${t('En savoir plus')}</button></section>`;
}
export function postpartumOvulation(s: State): string {
  const p = s.profile;
  if (p.mode !== 'postpartum' || !p.birth || p.loss) return '';
  const shift = tempShift(s.days, addDays(p.birth, 21), today(), true);
  if (!shift) return '';
  return `<section class="card glass alert"><b>${t('Ovulation peut-être revenue')}</b><p class="small" style="margin:4px 0 0">${t('Ta température a monté durablement le {d}. L\'ovulation revient souvent avant les premières règles : une grossesse est possible dès maintenant.', { d: fmtDM(shift) })}</p></section>`;
}

/* ---------- Fiches santé (relecture médicale à faire avant la sortie publique) ---------- */
export const healthPages: Record<string, () => string> = {
  health: () => `<h2>${t('Fiches santé')}</h2><p class="muted">${t('Des repères simples, sans diagnostic. En cas de doute, parles-en à un ou une professionnelle de santé.')}</p>
    <section class="list glass" style="margin-top:12px">${[
      ['pain', t('Règles douloureuses et endométriose')], ['heavy', t('Règles abondantes')], ['pms', t('Syndrome prémenstruel')],
      ['pcos', t('Syndrome des ovaires polykystiques (SOPK)')], ['peri', t('Périménopause')],
    ].map(([k, l]) => `<button class="li" data-a="open" data-sheet="info" data-page="${k}">${icon('book')}<span class="lt"><b>${l}</b></span>${icon('chev', 18, 'chev')}</button>`).join('')}</section>`,
  pain: () => `<h2>${t('Règles douloureuses et endométriose')}</h2><div class="prose">
    <p>${t('Des crampes pendant les règles sont fréquentes. La chaleur (bouillotte), le mouvement doux et certains antidouleurs en vente libre soulagent souvent.')} ${NOAINS()}</p>
    <p><b>${t('Une douleur qui t\'empêche d\'aller en cours, au travail ou de dormir n\'est pas « normale ».')}</b> ${t('Elle peut avoir une cause, comme l\'endométriose, qui touche environ une personne réglée sur dix et met souvent des années à être reconnue.')}</p>
    <p>${t('Signes qui méritent d\'en parler : douleur qui résiste aux antidouleurs habituels, douleur pendant les rapports, en allant aux toilettes pendant les règles, ou douleur qui s\'aggrave avec les années.')}</p>
    <p>${t('Le rapport de Nacre (Historique) aide à montrer l\'intensité et la fréquence de tes douleurs.')}</p></div>`,
  heavy: () => `<h2>${t('Règles abondantes')}</h2><div class="prose">
    <p>${t('Tes règles sont peut-être trop abondantes si tu dois changer de protection toutes les 1 à 2 heures, te lever la nuit pour en changer, si tu as des caillots plus gros qu\'une pièce de 2 €, ou si elles durent plus de 7 jours. Si tu traverses une protection toutes les heures pendant plusieurs heures, consulte en urgence.')}</p>
    <p>${t('Elles peuvent fatiguer et causer un manque de fer (anémie) : essoufflement, vertiges, grande fatigue. Des solutions existent : parles-en à un ou une professionnelle de santé.')}</p>
    <p>${t('Le stérilet au cuivre peut rendre les règles plus longues et plus abondantes, surtout les premiers mois. Si ça te gêne ou te fatigue, parles-en : il existe d\'autres solutions. Ne le retire pas toi-même.')}</p>
    <p>${t('Saignement très abondant avec malaise, vertiges forts ou pâleur : consulte en urgence.')}</p>
    <p><button class="link" data-a="open" data-sheet="info" data-page="iron">${t('Fer et règles abondantes')}</button></p></div>`,
  pms: () => `<h2>${t('Syndrome prémenstruel')}</h2><div class="prose">
    <p>${t('Dans les jours avant les règles, beaucoup de personnes ont des seins sensibles, des ballonnements, de la fatigue, de l\'irritabilité ou un moral plus bas. Ça s\'arrête en général au début des règles.')}</p>
    <p>${t('Noter tes symptômes aide à voir s\'ils reviennent toujours au même moment : la carte « Tes habitudes » de l\'historique le montre.')}</p>
    <p>${t('Si l\'humeur change au point de gêner ta vie ou tes relations chaque mois, ça peut être un trouble dysphorique prémenstruel : des traitements existent, parles-en.')}</p>
    <p>${t('Pensées noires ou idées de te faire du mal : appelle le 3114 (France, gratuit, 24 h sur 24) ou le numéro d\'urgence de ton pays.')}</p></div>`,
  pcos: () => `<h2>${t('Syndrome des ovaires polykystiques (SOPK)')}</h2><div class="prose">
    <p>${t('Le SOPK est fréquent (environ une personne réglée sur dix). Il peut causer des cycles longs ou irréguliers, de l\'acné, une pilosité plus marquée, et parfois des difficultés à tomber enceinte.')}</p>
    <p>${t('Malgré son nom, il ne s\'agit pas de vrais kystes : ce sont de petits follicules qui n\'arrivent pas à maturité. Le SOPK touche aussi les hormones et le métabolisme (insuline, poids), c\'est pourquoi un nouveau nom se met en place (PMOS en anglais). En français, les sources n\'ont pas encore choisi la même version.')}</p>
    <p>${t('Seul un ou une professionnelle de santé peut poser le diagnostic. Si tes cycles sont souvent très longs (plus de 35 jours) ou imprévisibles, parles-en.')}</p>
    <p>${t('Dans Nacre, active « Cycles irréguliers connus » (Réglages, Ma situation) : les fourchettes s\'élargissent et l\'alerte d\'irrégularité se tait.')}</p></div>`,
  peri: () => `<h2>${t('Périménopause')}</h2><div class="prose">
    <p>${t('Quelques années avant la ménopause (souvent dans la quarantaine), les cycles changent : plus courts, plus longs, règles plus ou moins abondantes. Bouffées de chaleur, sueurs nocturnes, troubles du sommeil et de l\'humeur sont fréquents.')}</p>
    <p>${t('On parle de ménopause après 12 mois sans règles. Tout saignement après ce délai doit être signalé à un ou une professionnelle de santé.')}</p>
    <p>${t('Une grossesse reste possible pendant la périménopause : garde une contraception si tu ne souhaites pas de grossesse.')}</p>
    <p>${t('Des solutions existent pour les symptômes qui gênent : n\'hésite pas à en parler.')}</p></div>`,
};
void fmtNum;

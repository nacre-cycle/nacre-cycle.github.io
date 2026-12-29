// Deuxième lot de fonctions venues des autres apps (2026-12-19), toutes sur l'appareil, sans serveur :
// eau, activité, libido, stress, protections ; rappels mensuels (fils du stérilet, autopalpation) ;
// phase du jour ; analyse par symptôme ; recherche dans les notes ; grossesse semaine par semaine ; bilan en image.
import { binomTail } from './stat.ts';
import { content } from './content.ts';
import { S, on, onInput, sheetView, closeAll, commit, render, toast, onRender } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { emptyState } from './empty.ts';
import { icon } from './icons.ts';
import { t, tn, fmtShort, fmtNum, fmtDM, fmtDMs, getLang } from './i18n.ts';
import { moodLabel, symLabel } from './labels.ts';
import { afterBirth, isTeen, type Analysis } from './cycles.ts';
import { oddBleed } from './alerts.ts';
import { yearStats } from './extras.ts';
import { cycleDay, phaseKnown } from './when.ts';
import { shownMood, type Day, type State, symsOf } from './model.ts';

const chip = (act: string, val: string, label: string, on: boolean, extra = '') =>
  `<button class="chip" data-a="${act}" data-v="${esc(val)}" ${extra} aria-pressed="${on}">${label}</button>`;

/* ---------- Saisie : eau, activité, libido, stress, protections ---------- */
export const ACTS = ['walk', 'run', 'gym', 'yoga', 'swim', 'bike', 'dance', 'other'];
export const actLabel = (k: string) => ({ walk: t('Marche'), run: t('Course'), gym: t('Muscu'), yoga: t('Yoga, étirements'), swim: t('Natation'), bike: t('Vélo'), dance: t('Danse'), other: t('Autre sport') } as Record<string, string>)[k] ?? k;
export const PRODS = ['pad', 'tampon', 'cup', 'underwear', 'disc', 'liner'];
export const prodLabel = (k: string) => ({ pad: t('Serviette'), tampon: t('Tampon'), cup: t('Coupe menstruelle'), underwear: t('Culotte menstruelle'), disc: t('Disque'), liner: t('Protège-slip') } as Record<string, string>)[k] ?? k;

export function moreEntry(d: Day): string {
  const sh = S.state.settings.show;
  let out = '';
  if (sh.water) {
    const n = d.water || 0;
    out += `<h3>${icon('drop', 18)}${t('Eau')}</h3><div class="stepper"><button class="iconbtn" data-a="d-water" data-v="-1" aria-label="${t('Un verre de moins')}" ${n ? '' : 'disabled'}>−</button><b>${tn(n, '{n} verre', '{n} verres')}</b><button class="iconbtn" data-a="d-water" data-v="1" aria-label="${t('Un verre de plus')}">+</button></div>`;
  }
  if (sh.act) out += `<h3>${icon('pulse', 18)}${t('Activité physique')}</h3><div class="chips">${ACTS.map((k) => chip('d-toggle', k, actLabel(k), !!d.act?.includes(k), 'data-f="act"')).join('')}</div>`;
  if (sh.libido) out += `<h3>${icon('heart', 18)}${t('Libido')}</h3><div class="chips">${[1, 2, 3].map((n) => chip('d-num', String(n), [t('Basse'), t('Habituelle'), t('Haute')][n - 1], d.libido === n, 'data-f="libido"')).join('')}</div>`;
  if (sh.stress) out += `<h3>${icon('spark', 18)}${t('Stress')}</h3><div class="chips">${[1, 2, 3].map((n) => chip('d-num', String(n), [t('Faible'), t('Moyen'), t('Élevé')][n - 1], d.stress === n, 'data-f="stress"')).join('')}</div>`;
  if (sh.prod && (d.flow || d.prod?.length)) out += `<h3>${icon('drop', 18)}${t('Protections')}</h3><div class="chips">${PRODS.map((k) => chip('d-toggle', k, prodLabel(k), !!d.prod?.includes(k), 'data-f="prod"')).join('')}</div>`;
  return out;
}

/* ---------- Rappels mensuels : fils du stérilet, autopalpation ---------- */
const month = () => today().slice(0, 7);
/** Prochain jour où un rappel mensuel s'affichera sur l'accueil (21 jours), avec les mêmes conditions que lui. */
export function monthlyDates(s: State, a: Analysis): string[] {
  const r = s.settings.remind, done = s.settings.remDone || {}, T = today();
  const keys = [r.strings && (s.profile.contra === 'hiud' || s.profile.contra === 'copper') ? 'strings' : '', r.breast ? 'breast' : ''].filter(Boolean);
  if (!keys.length || a.kind === 'pregnancy' || a.ptest) return [];
  const byCycle = a.kind === 'normal' && a.cycleDay !== null && a.lastStart, next = addDays(T.slice(0, 7) + '-01', 32).slice(0, 7) + '-01';
  // Après les règles en cours ; les suivantes sont comptées quand elles sont notées.
  const d = byCycle ? addDays(a.lastStart!, a.periodLen + 1) : Number(T.slice(8, 10)) <= 5 && keys.some((k) => done[k] !== T.slice(0, 7)) ? T : next;
  return d >= T && d <= addDays(T, 20) && keys.some((k) => done[k] !== d.slice(0, 7)) ? [d] : [];
}
function monthlyDue(s: State, a: Analysis): boolean {
  // Quelques jours après la fin des règles ; sans cycle suivi, les premiers jours du mois.
  if (a.kind === 'normal' && a.cycleDay !== null && a.lastStart) {
    const d = a.cycleDay - a.periodLen;
    return d >= 1 && d <= 5;
  }
  return Number(today().slice(8, 10)) <= 5;
}
export function monthlyReminders(s: State, a: Analysis): string {
  const r = s.settings.remind, done = s.settings.remDone || {};
  if (!monthlyDue(s, a) || a.kind === 'pregnancy' || a.ptest) return '';
  const card = (k: string, title: string, text: string, page: string) => `<section class="card glass alert info"><b>${title}</b><p class="small" style="margin:4px 0 8px">${text}</p>
    <div class="row"><button class="link" data-a="rem-done" data-k="${k}">${t('C\'est fait')}</button><button class="link" style="color:var(--ink2)" data-a="open" data-sheet="info" data-page="${page}">${t('Comment faire ?')}</button></div></section>`;
  let out = '';
  if (r.strings && (s.profile.contra === 'hiud' || s.profile.contra === 'copper') && done.strings !== month())
    out += card('strings', t('Vérifier les fils du stérilet'), t('Une fois par mois, après tes règles : un petit geste pour t\'assurer que ton stérilet est bien en place.'), 'strings');
  if (r.breast && done.breast !== month())
    out += card('breast', t('Autopalpation des seins'), t('Une fois par mois, quelques jours après tes règles, quand les seins sont moins sensibles.'), 'breast');
  return out;
}
on('rem-done', (el) => { commit((s) => { s.settings.remDone = { ...(s.settings.remDone || {}), [el.dataset.k!]: month() }; }); toast(t('Noté pour ce mois-ci.')); });

/* ---------- Phase du jour ---------- */
/** Fenêtre fertile masquée ou inconnue : la moitié du cycle n'est pas l'ovulation. Elle tombe vers 13 jours avant les règles suivantes ; tout près de ce jour, on ne nomme rien (0.130). */
export const estPhase = (day: number, len: number): 'follicular' | 'luteal' | null => { const est = Math.round(len - 13); return day < est - 2 ? 'follicular' : day > est + 2 ? 'luteal' : null; };
export function phaseOf(a: Analysis, date = a.today): 'period' | 'follicular' | 'fertile' | 'luteal' | null {
  if (a.kind !== 'normal' || !a.lastStart || a.cycleDay === null || a.ptest || a.lost) return null;
  if (a.inPeriod) return 'period';
  const ov = a.ovuConfirmed || a.ovulation?.to;
  if (a.fertile && date >= a.fertile.from && date <= a.fertile.to) return 'fertile';
  if (ov && date > ov) return 'luteal';
  if (a.fertile && date < a.fertile.from) return 'follicular';
  return estPhase(a.cycleDay, a.len);
}
const PHASES = () => ({
  period: [t('Règles'), t('Les hormones sont au plus bas. Fatigue et crampes sont fréquentes : la chaleur et le repos aident.')],
  follicular: [t('Phase folliculaire'), t('Entre les règles et l\'ovulation, les œstrogènes remontent : beaucoup de personnes ont plus d\'énergie et de motivation.')],
  fertile: [t('Fenêtre fertile estimée'), t('Autour de l\'ovulation. Les pertes peuvent devenir plus filantes, la libido plus forte.')],
  luteal: [t('Phase lutéale'), t('Après l\'ovulation, la progestérone domine. En fin de phase, ballonnements, seins sensibles ou irritabilité sont fréquents.')],
} as Record<string, string[]>);
export function phaseLine(s: State, a: Analysis): string {
  const p = phaseOf(a);
  if (!p || s.profile.mode === 'hormone') return ''; // sous testostérone, « les hormones sont au plus bas » serait faux
  // 0.70.21 : périménopause ou cycles très variables : l'ovulation n'est pas estimable, une phase hors règles serait inventée.
  if (p !== 'period' && (!phaseKnown(s, a) || afterBirth(s, a) || a.late > 0)) return '';
  if (p === 'period' && oddBleed(s, a)) return ''; // un saignement après un an sans règles n'est pas « règles »
  const [title] = p === 'fertile' && isTeen(s, today())
    ? [t(a.fertileProvisional ? 'Fenêtre fertile provisoire' : 'Fenêtre fertile estimée'), t('Autour de l\'ovulation. Les pertes peuvent devenir plus filantes.')]
    : p === 'fertile' && a.fertileProvisional
    ? [t('Fenêtre fertile provisoire'), t('Peut-être autour de l\'ovulation : Nacre ne connaît pas encore ton rythme. Les pertes peuvent devenir plus filantes, la libido plus forte.')]
    : PHASES()[p];
  return `<div class="sep small phl"><span>${t('En ce moment : {p}', { p: getLang() === 'de' ? title : title.replace(/^./, (c) => c.toLowerCase()) })}</span> <button class="link" data-a="open" data-sheet="cyclelab">${t('Voir ce qui se passe')}</button></div>`;
}

/* ---------- Analyse par symptôme (carte de chaleur jour du cycle × cycle) ---------- */
type F = 'sym' | 'mood' | 'tags';
function allKeys(s: State): { f: F; k: string; n: number }[] {
  const c: Record<string, number> = {};
  for (const d in s.days) for (const f of ['sym', 'mood', 'tags'] as F[]) for (const k of f === 'mood' ? shownMood(s.days[d].mood) : f === 'sym' ? symsOf(s.days[d]) : s.days[d][f] || []) c[f + ':' + k] = (c[f + ':' + k] || 0) + 1;
  return Object.entries(c).sort((x, y) => y[1] - x[1]).map(([fk, n]) => { const [f, ...k] = fk.split(':'); return { f: f as F, k: k.join(':'), n }; });
}
const hasOn = (d: Day | undefined, f: F, k: string): boolean => (f === 'sym' ? symsOf(d) : d?.[f] || []).includes(k);
const lab = (f: F, k: string) => esc(f === 'sym' ? symLabel(k) : f === 'mood' ? moodLabel(k) : k);
/** Pendant les règles ou la semaine d'avant ? Au moins la moitié des jours, et bien plus que le hasard. '' : rien de net. */
export function whenOf(ds: string[]): '' | 'per' | 'pre' {
  let per = 0, pre = 0, known = 0, L = 0, P = 0;
  for (const d of ds) { const c = S.a.cycles.find((x) => d >= x.start && d < x.next && !x.excluded); if (!c) continue; known++; L += c.length; P += c.period.len; if (d <= c.period.end) per++; else if (diff(d, c.next) <= 7) pre++; }
  if (known < 5) return '';
  return per / known >= 0.5 && binomTail(per, known, P / L) < 0.02 ? 'per' : pre / known >= 0.5 && binomTail(pre, known, (7 * known) / L) < 0.02 ? 'pre' : '';
}
export const whenText = (w: '' | 'per' | 'pre') => (w === 'per' ? t('Le plus souvent pendant tes règles.') : w === 'pre' ? t('Le plus souvent dans la semaine avant tes règles.') : '');
sheetView('symstats', (sh) => {
  const s = S.state, a = S.a;
  const keys = allKeys(s);
  if (!keys.length) return `<h2>${t('Analyse par symptôme')}</h2>${emptyState('rhythm', t('Pas encore de symptôme noté'), t('Note quelques symptômes pendant un ou deux cycles pour voir apparaître leur rythme.'))}<button class="btn" data-a="open" data-sheet="day" data-date="${today()}">${t('Noter ma journée')}</button><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const f: F = sh.f || keys[0].f, k: string = sh.k ?? keys[0].k;
  const starts = a.periods.map((p) => p.start).slice(-8);
  const maxLen = 40;
  const rows = starts.map((st, i) => {
    const end = i + 1 < starts.length ? addDays(starts[i + 1], -1) : today();
    const len = Math.min(maxLen, diff(st, end) + 1);
    let cells = '';
    for (let j = 0; j < maxLen; j++) {
      const d = addDays(st, j);
      const on = j < len && !!hasOn(s.days[d], f, k);
      const hi = on && f === 'sym' && !!s.days[d]?.symHi?.includes(k);
      cells += `<i class="${j >= len ? 'off' : on ? (hi ? 'on hi' : 'on') : ''}${s.days[d]?.flow && j < len ? ' fl' : ''}"></i>`;
    }
    return `<div class="hrow"><span>${fmtDMs(st)}</span><div class="hcells">${cells}</div></div>`;
  }).reverse().join('');
  // Jour du cycle le plus fréquent.
  const byDay: number[] = [];
  let total = 0, strong = 0;
  starts.forEach((st, i) => { const end = i + 1 < starts.length ? addDays(starts[i + 1], -1) : today(); for (let x = st, j = 1; x <= end; x = addDays(x, 1), j++) if (hasOn(s.days[x], f, k)) { byDay[j] = (byDay[j] || 0) + 1; total++; if (f === 'sym' && s.days[x]?.symHi?.includes(k)) strong++; } });
  // Le moment où ça revient : les 5 jours de suite qui en rassemblent le plus. On ne l'affirme que si c'est au moins la moitié des notes,
  // sur au moins 2 cycles, et bien plus que ce que le hasard ferait.
  const len = Math.max(21, Math.round(a.len || 28));
  let peak = 0, best = 0;
  for (let j = 3; j <= Math.max(byDay.length, 5); j++) { let n = 0; for (let x = j - 2; x <= j + 2; x++) n += byDay[x] || 0; if (n > best) { best = n; peak = j; } }
  // Le jour affiché est le plus noté de ces 5 jours (pas forcément celui du milieu).
  const mid = peak;
  for (let x = mid - 2; x <= mid + 2; x++) if ((byDay[x] || 0) > (byDay[peak] || 0)) peak = x;
  const inCycles = starts.filter((st) => { for (let x = -2; x <= 2; x++) { const d = addDays(st, mid - 1 + x); if (d <= today() && hasOn(s.days[d], f, k)) return true; } return false; }).length;
  const seenIn = starts.filter((st, i) => { const end = i + 1 < starts.length ? addDays(starts[i + 1], -1) : today(); for (let x = st; x <= end; x = addDays(x, 1)) if (hasOn(s.days[x], f, k)) return true; return false; }).length;
  const clear = total >= 4 && best >= total / 2 && inCycles >= 2 && inCycles >= seenIn * 0.6 && binomTail(best, total, 5 / len) < 0.01 / (len / 5);
  const all = Object.keys(s.days).filter((d) => d >= addDays(today(), -365) && d <= today() && hasOn(s.days[d], f, k)).sort(), lastOnes = all.slice(-6).reverse();
  const toLate = a.periods.length && a.len ? Math.round(a.len) - peak + 1 : 0;
  const summary = total < 4 || seenIn < 2 ? t('Pas encore assez de jours notés pour voir un rythme.')
    : !clear ? whenText(whenOf(all)) || t('Pas de moment précis : c\'est noté à différents moments du cycle.')
    : toLate > 0 && toLate <= 7 && peak > 7 ? t('Surtout vers le jour {d} de ton cycle, environ {n} jours avant tes règles.', { d: peak, n: toLate })
    : t('Surtout vers le jour {d} de ton cycle.', { d: peak });
  return `<h2>${t('Analyse par symptôme')}</h2>
  <div class="chips scrollx" style="margin-top:10px">${keys.slice(0, 24).map((x) => `<button class="chip" data-a="ss-pick" data-f="${x.f}" data-v="${esc(x.k)}" aria-pressed="${x.f === f && x.k === k}">${lab(x.f, x.k)}</button>`).join('')}</div>
  <p class="muted" style="margin:12px 0 4px"><b>${lab(f, k)}</b> · ${tn(total, 'noté {n} jour sur tes derniers cycles', 'noté {n} jours sur tes derniers cycles')}${strong ? ` (${tn(strong, 'dont {n} avec une intensité forte', 'dont {n} avec une intensité forte')})` : ''}. ${summary}</p>
  ${lastOnes.length ? `<p class="small" style="margin:10px 0 6px">${t('Les dernières fois')}</p><div class="chips">${lastOnes.map((d) => `<button class="chip sm" data-a="open" data-sheet="day" data-date="${d}">${fmtDM(d)}</button>`).join('')}</div>${all.length >= 2 ? `<button class="link" data-a="ss-cal" data-k="${esc((f === 'mood' ? 'm:' : 's:') + k)}"${f === 'tags' ? ' hidden' : ''}>${t('Voir dans le calendrier')}</button>` : ''}` : ''}
  ${starts.length ? `<div class="heat" role="img" aria-label="${t('Jours où c\'est noté, cycle par cycle')}">${rows}<div class="hrow axis"><span></span><div class="hcells"><b style="grid-column:1 / span 4">1</b><b style="grid-column:10 / span 4">10</b><b style="grid-column:20 / span 4">20</b><b style="grid-column:30 / span 4">30</b></div></div></div>
  <p class="small"><i class="lg on"></i> ${t('noté')} · ${strong ? `<i class="lg on hi"></i> ${t('intensité forte')} · ` : ''}<i class="lg fl"></i> ${t('règles')} · ${t('une ligne par cycle, du jour 1 au jour 40')}</p>` : `<p class="small">${t('La carte apparaîtra après tes premières règles notées.')}</p>`}
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});
on('ss-cal', (el) => { S.calLayer = el.dataset.k!; S.calView = 'month'; S.month = today().slice(0, 7); S.tab = 'calendar'; closeAll(); window.scrollTo(0, 0); });
on('ss-pick', (el) => { const sh = S.sheets[S.sheets.length - 1]; sh.f = el.dataset.f; sh.k = el.dataset.v; render(); });

/* ---------- Recherche dans les notes ---------- */
sheetView('notes', (sh) => {
  const q = fold((sh.q || '').trim());
  const list = Object.keys(S.state.days).filter((d) => S.state.days[d].note && (!q || !!found(S.state.days[d].note!, q))).sort().reverse();
  const any = Object.values(S.state.days).some((x) => x.note);
  if (!any) return `<h2>${t('Mes notes')}</h2>
  ${emptyState('notes', t('Aucune note pour l\'instant'), t('Écris une note dans la fiche d\'un jour : un rendez-vous, un ressenti, une question pour ta consultation. Elles se retrouvent toutes ici, chiffrées.'))}
  <button class="btn" data-a="open" data-sheet="day" data-date="${today()}">${t('Écrire une note pour aujourd\'hui')}</button>
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  return `<h2>${t('Mes notes')}</h2>
  <input class="field" id="notes-q" type="search" aria-label="${t('Rechercher dans mes notes')}" placeholder="${t('Rechercher dans mes notes')}" value="${esc(sh.q || '')}" data-in="notes-q" style="margin-top:10px">
  <p class="small" style="margin:8px 0">${tn(list.length, '{n} note', '{n} notes')}</p>
  <div class="list glass">${list.slice(0, 200).map((d) => `<button class="li" data-a="open" data-sheet="day" data-date="${d}"><span class="lt"><b>${fmtShort(d)}${cdLabel(d)}</b><small>${snippet(S.state.days[d].note!, q)}</small></span>${icon('chev', 18, 'chev')}</button>`).join('') || `<p class="muted" style="padding:14px">${t('Aucune note ne contient ce texte.')}</p>`}</div>
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});
/** Minuscules sans accents, même longueur que le texte (pour retrouver la position dans l'original). */
// Un caractère par point de code (les émojis deviennent \uFFFF) : les positions correspondent à [...texte].
const fold = (s: string) => [...s].map((c) => { const f = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return f.length === 1 ? f : c.length === 1 ? c : '\uFFFF'; }).join('');
/** Extrait de la note autour du mot cherché, mot surligné. */
/** Le mot cherché tel qu'il est écrit dans la note : « coeur » trouve « cœur », et l'inverse. */
const found = (note: string, q: string) => { const f = fold(note); return [q, q.replace(/oe/g, 'œ').replace(/ae/g, 'æ'), q.replace(/œ/g, 'oe').replace(/æ/g, 'ae')].find((x) => f.includes(x)); };
function snippet(note: string, q0: string): string {
  if (!q0) return esc([...note].slice(0, 140).join(''));
  const q = found(note, q0) || q0;
  const chars = [...note];
  const i = fold(note).indexOf(q);
  if (i < 0) return esc(chars.slice(0, 140).join(''));
  const from = Math.max(0, i - 50), to = Math.min(chars.length, i + q.length + 80);
  return (from ? '…' : '') + esc(chars.slice(from, i).join('')) + '<mark>' + esc(chars.slice(i, i + q.length).join('')) + '</mark>' + esc(chars.slice(i + q.length, to).join('')) + (to < chars.length ? '…' : '');
}
const cdLabel = (d: string) => { const n = cycleDay(S.a, d, today()); return n ? ` <span class="small" style="font-weight:500">· ${t('J{n}', { n })}</span>` : ''; };
onInput('notes-q', (el) => {
  const sh = S.sheets[S.sheets.length - 1];
  sh.q = (el as HTMLInputElement).value;
  render();
  const i = document.getElementById('notes-q') as HTMLInputElement;
  if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
});

/* ---------- Grossesse semaine par semaine ---------- */
// Tailles et poids moyens (repères usuels ; jusqu'à 19 SA : tête-fesses, ensuite tête-talons). À faire relire.
const SIZE: Record<number, [number, number]> = {
  8: [1.6, 1], 9: [2.3, 2], 10: [3.1, 4], 11: [4.1, 7], 12: [5.4, 14], 13: [7.4, 23], 14: [8.7, 43], 15: [10.1, 70], 16: [11.6, 100], 17: [13, 140], 18: [14.2, 190], 19: [15.3, 240],
  20: [25.6, 300], 21: [26.7, 360], 22: [27.8, 430], 23: [28.9, 500], 24: [30, 600], 25: [34.6, 660], 26: [35.6, 760], 27: [36.6, 875], 28: [37.6, 1000], 29: [38.6, 1150], 30: [39.9, 1320],
  31: [41.1, 1500], 32: [42.4, 1700], 33: [43.7, 1920], 34: [45, 2150], 35: [46.2, 2380], 36: [47.4, 2620], 37: [48.6, 2860], 38: [49.8, 3080], 39: [50.7, 3290], 40: [51.2, 3460], 41: [51.5, 3600],
};
function weekTip(w: number): string {
  if (w < 8) return t('Les premières semaines : fatigue, nausées et seins sensibles sont fréquents. Pense à prendre rendez-vous pour le suivi de grossesse.');
  if (w < 11) return t('Les nausées et la fatigue sont souvent à leur maximum vers 8 à 10 semaines. La première échographie a lieu entre 11 et 13 SA (semaines comptées depuis tes dernières règles).');
  if (w < 14) return t('Fin du premier trimestre : c\'est souvent le moment de la première échographie. Les nausées diminuent pour beaucoup de personnes.');
  if (w < 20) return t('Deuxième trimestre : souvent plus d\'énergie. Les premiers mouvements se sentent en général entre 16 et 24 semaines.');
  if (w < 24) return t('Le bébé bouge de plus en plus. L\'échographie du deuxième trimestre a souvent lieu vers 22 semaines.');
  if (w < 28) return t('Le bébé bouge de plus en plus. Tu commences à connaître ses moments d\'activité.');
  if (w < 34) return t('Troisième trimestre : le compteur de mouvements peut t\'aider à connaître le rythme de ton bébé.');
  if (w < 37) return t('C\'est le moment de préparer la valise et de noter le trajet vers la maternité.');
  // HAS (déclenchement, 2008) : surveillance toutes les 48 h dès 41 SA + 0.
  if (w >= 42) return t('Appelle ta maternité aujourd\'hui, même si tu as un rendez-vous prévu.');
  if (w >= 41) return t('À partir de 41 SA, la maternité surveille le bébé tous les deux jours environ. Si tu n\'as pas de rendez-vous prévu, appelle-la aujourd\'hui.');
  return t('Le bébé peut arriver à tout moment. Le minuteur de contractions t\'aidera à savoir quand partir.');
}
export function pregnancyWeek(a: Analysis): string {
  const w = a.pregnancyWeek;
  if (!w || (content()?.preg && w < 37)) return ''; // la carte « Ton bébé cette semaine » suffit
  const sz = SIZE[Math.min(41, Math.max(8, w))];
  const tri = w < 15 ? 1 : w < 29 ? 2 : 3;
  return `<section class="card glass"><p class="eyebrow">${t('Semaine {n} · trimestre {m}', { n: w, m: tri })}</p>
    ${w >= 42 ? `<h3 style="margin:2px 0 6px">${t('Le terme est dépassé')}</h3>` : content()?.preg ? '' : w >= 8 ? `<h3 style="margin:2px 0 6px">${t('Environ {a} cm et {b}', { a: fmtNum(sz[0]), b: sz[1] >= 1000 ? fmtNum(Math.round(sz[1] / 100) / 10) + ' kg' : sz[1] + ' g' })}</h3>` : `<h3 style="margin:2px 0 6px">${w < 6 ? t('Tout début de grossesse') : t('Ton bébé mesure quelques millimètres')}</h3>`}
    <p class="small" style="margin:0">${weekTip(w)}</p>
    <p class="small" style="margin:8px 0 0;color:var(--ink3)">${t('Repères moyens : chaque grossesse est différente. Ton suivi médical fait référence.')}</p>${w >= 37 ? `<button class="${w >= 42 ? 'btn soft' : 'link'}" style="margin-top:10px" data-a="m-born">${t('J\'ai accouché')}</button>` : ''}</section>`;
}

/* ---------- Suivi de grossesse en France (0.36, à faire relire) ----------
   Semaines d'aménorrhée (SA, comptées depuis le premier jour des dernières règles).
   Sources : Ameli « Suivi médical de la grossesse », HAS (vaccination coqueluche 2022), Service-Public (déclaration). */
const PREG_STEPS = (): [number, number, string, string][] => [
  [6, 10, t('Première consultation'), t('Confirmation de la grossesse, premiers examens de sang.')],
  [11, 13, t('Première échographie'), t('À faire avant 14 SA : datation et dépistage, idéalement vers 12 SA.')],
  [12, 15, t('Déclarer la grossesse'), t('En France : à la CPAM et à la CAF, avant la fin du 3ᵉ mois (15 SA).')],
  [16, 20, t('Entretien prénatal précoce'), t('Un entretien obligatoire, après la déclaration, pour parler de tes besoins et de ton projet de naissance.')],
  [20, 24, t('Deuxième échographie'), t('Échographie morphologique, vers 22 SA.')],
  [20, 36, t('Vaccin contre la coqueluche'), t('Recommandé pendant la grossesse, de préférence entre 20 et 36 SA.')],
  [24, 28, t('Dépistage du diabète de grossesse'), t('Proposé entre 24 et 28 SA s\'il y a des facteurs de risque.')],
  [30, 35, t('Troisième échographie'), t('Croissance et position du bébé, vers 32 SA.')],
  [32, 36, t('Vaccin contre la bronchiolite (VRS)'), t('Proposé pendant la campagne d\'automne et d\'hiver, pour protéger le bébé dès sa naissance.')],
  [32, 37, t('Consultation d\'anesthésie'), t('Au 8ᵉ mois, même si tu ne prévois pas de péridurale.')],
  [40, 41, t('Terme'), t('Le terme est fixé à 41 SA en France, à 40 SA dans beaucoup d\'autres pays.')],
];
let planAll = false;
on('plan-all', () => { planAll = !planAll; render(); });
export function pregnancyPlan(a: Analysis): string {
  const ref = a.pregRef;
  if (!ref) return '';
  const sa = Math.floor(diff(ref, today()) / 7);
  // Sur l'accueil : les étapes en cours et la suivante ; le reste d'un toucher (0.83).
  // Chaque langue a les étapes de son pays (js/content/<langue>/pays.ts) ; le français garde celles de la France.
  const steps = (content()?.local?.steps as ReturnType<typeof PREG_STEPS>) || PREG_STEPS(), nextAt = steps.findIndex(([from]) => sa < from);
  const rows = steps.filter(([from, to], i) => planAll || (sa >= from && sa <= to) || i === nextAt).map(([from, to, title, txt]) => {
    const state = sa > to ? 'done' : sa >= from ? 'now' : 'next';
    const when = from === to ? fmtShort(addDays(ref, from * 7)) : t('{a} – {b}', { a: fmtDMs(addDays(ref, from * 7)), b: fmtDMs(addDays(ref, to * 7 + 6)) });
    return `<li class="pp ${state}"><i></i><div><b>${title}</b><small>${from === to ? t('{n} SA', { n: from }) : t('{a} à {b} SA', { a: from, b: to })} · ${esc(when)}</small>${state === 'now' ? `<p>${txt}</p>` : ''}</div></li>`;
  }).join('');
  return `<section class="card glass"><p class="eyebrow">${t('Mon suivi de grossesse')}</p><p class="small" style="margin:2px 0 10px">${t('Les grandes étapes du suivi en France, calculées à partir de tes dernières règles (SA : semaines d\'aménorrhée).')}</p>
    <ol class="pplan">${rows}</ol>
    <button class="link" data-a="plan-all" aria-expanded="${planAll}">${planAll ? t('Montrer seulement les prochaines étapes') : t('Voir toutes les étapes ({n})', { n: steps.length })}</button>
    <p class="small" style="margin:8px 0 0;color:var(--ink3)">${t('Grippe : vaccin recommandé à tout moment de la grossesse, pendant la campagne d\'automne-hiver.')} ${t('Repères généraux : ta sage-femme ou ton médecin fixe ton calendrier.')}</p></section>`;
}

/* ---------- Bilan de l'année en image (sans données de santé précises) ---------- */
export async function yearImage(y: number): Promise<Blob | null> {
  const st = yearStats(S.state, S.a, y);
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  if (!g) return null;
  const bg = g.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, '#F6E3EA'); bg.addColorStop(.55, '#EDE6F7'); bg.addColorStop(1, '#E3F1EE');
  g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
  const pearl = g.createRadialGradient(470, 330, 20, 540, 380, 190);
  pearl.addColorStop(0, '#FFFFFF'); pearl.addColorStop(.6, '#EADFF4'); pearl.addColorStop(1, '#C9B8E6');
  g.fillStyle = pearl; g.beginPath(); g.arc(540, 380, 170, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2A2233'; g.textAlign = 'center';
  const font = (w: number, px: number) => `${w} ${px}px Sora, system-ui, sans-serif`;
  g.font = font(700, 72); g.fillText(t('Mon année {y}', { y }), 540, 700);
  g.font = font(500, 40); g.fillStyle = '#5B5266';
  const lines = [tn(st.logged, '{n} jour noté', '{n} jours notés'), tn(st.periods, '{n} cycle suivi', '{n} cycles suivis')];
  lines.forEach((l, i) => g.fillText(l, 540, 820 + i * 70));
  g.font = font(600, 34); g.fillStyle = '#8F76DA'; g.fillText(S.state.settings.discreet ? t('Carnet|discret') : 'Nacre', 540, 1240);
  return new Promise((r) => c.toBlob((b) => r(b), 'image/png'));
}
on('year-share', async (el) => {
  const y = Number(el.dataset.y);
  const b = await yearImage(y);
  if (!b) return;
  const file = new File([b], `${S.state.settings.discreet ? 'carnet' : 'nacre'}-${y}.png`, { type: 'image/png' });
  if ((navigator as any).canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch { /* annulé */ }
    return;
  }
  const url = URL.createObjectURL(b);
  const a = document.createElement('a');
  a.href = url; a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast(t('Image enregistrée.'));
});

/* ---------- Pages d'aide associées ---------- */
export const morePages: Record<string, () => string> = {
  phases: () => `<h2>${t('Le cycle expliqué')}</h2><button class="btn soft" data-a="open" data-sheet="cyclelab">${icon('today', 18)} ${t('Le cycle, jour par jour')}</button>
    <p>${t('Un cycle commence le premier jour des règles et se termine la veille des suivantes. Chez l\'adulte, il dure le plus souvent entre 21 et 35 jours.')}</p>
    <h3>${t('Règles')}</h3><p>${t('La muqueuse de l\'utérus s\'élimine. Elles durent en général de 2 à 7 jours.')}</p>
    <h3>${t('Phase folliculaire')}</h3><p>${t('Un follicule mûrit dans l\'ovaire et les œstrogènes augmentent. Sa durée varie beaucoup d\'une personne à l\'autre : c\'est elle qui rend les cycles plus ou moins longs.')}</p>
    <h3>${t('Ovulation')}</h3><p>${t('L\'ovule est libéré. La fenêtre fertile couvre environ les 5 jours avant et le jour de l\'ovulation. Nacre ne l\'estime qu\'en fourchette : ce n\'est pas une contraception.')}</p>
    <h3>${t('Phase lutéale')}</h3><p>${t('La progestérone augmente puis chute si aucune grossesse ne commence, ce qui déclenche les règles. Cette phase dure souvent 12 à 16 jours. La température au réveil y est un peu plus haute.')}</p>`,
  strings: () => `<h2>${t('Vérifier les fils du stérilet')}</h2>
    <p>${t('Après tes règles, lave-toi les mains, installe-toi en position accroupie ou un pied sur le rebord de la baignoire, et glisse un doigt dans le vagin jusqu\'au col de l\'utérus (il ressemble au bout du nez). Tu devrais sentir les fils, souples, sans sentir la partie dure du stérilet.')}</p>
    <p>${t('Ne tire jamais sur les fils.')}</p>
    <p><b>${t('Prends rendez-vous')}</b> ${t('si tu ne sens plus les fils, s\'ils semblent plus longs ou plus courts, ou si tu sens le plastique du stérilet. En attendant, utilise un préservatif.')}</p>
    <p><b>${t('Le jour même')}</b> ${t('en cas de fièvre, de douleur inhabituelle ou de saignement très abondant.')}</p>`,
  breast: () => `<h2>${t('Autopalpation des seins')}</h2>
    <p>${t('À l\'âge adulte, si tu le souhaites : une fois par mois, quelques jours après la fin de tes règles. Sans règles, choisis une date fixe. L\'essentiel est de connaître tes seins et de signaler un changement.')}</p>
    <p>${t('Devant un miroir, bras le long du corps puis levés : regarde la forme, la peau, les mamelons. Puis, à plat dos, palpe chaque sein avec trois doigts à plat, en petits cercles, en couvrant tout le sein jusqu\'à l\'aisselle.')}</p>
    <p><b>${t('Consulte')}</b> ${t('si tu remarques une boule, une peau qui se rétracte ou prend l\'aspect d\'une peau d\'orange, un écoulement du mamelon, ou un changement qui persiste après tes règles. La plupart des boules ne sont pas graves, mais il faut les faire examiner.')}</p>
    <p class="small">${t('L\'autopalpation ne remplace pas un examen des seins par un ou une professionnelle, chaque année dès 25 ans, ni la mammographie de dépistage de 50 à 74 ans.')}</p>`,
};
// La puce du symptôme choisi vient à l'écran quand la fiche s'ouvre (0.167).
onRender(() => { const sh = S.sheets[S.sheets.length - 1] as any; if (sh?.type !== 'symstats' || sh.seen) return; sh.seen = true; const c = document.querySelector<HTMLElement>('.sheet .scrollx [aria-pressed="true"]'); if (c?.parentElement) c.parentElement.scrollLeft = c.offsetLeft - 60; });

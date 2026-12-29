// « Mes traitements » (0.102, gratuit) : ce que je prends, quand, et ce que j'ai vraiment pris. Aucun conseil de dose, aucune interaction calculée.
import { testoName } from './everyday.ts';
import { dryRow, drySeen, dryTyped } from './dryview.ts';
import { S, on, onInput, sheetView, commit, render, replaceSheet, toast, undoable, openSheet } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtDM, fmtShort, getLang, colon } from './i18n.ts';
import type { Day, State } from './model.ts';
import { plainQ } from './answers.ts';

export interface Treat { /** Ce traitement arrête les règles : ce que la personne a dit ; vide, le nom décide (js/dry.ts). */ dry?: boolean; /** « Tu le prends toujours ? » : oui, ce jour-là (js/dry.ts). */ seen?: string; /** Premier jour, pour une injection notée bien après la première. */ since?: string; id: string; name: string; dose?: string; times: string[]; from: string; to?: string; days?: number[]; md?: [number, number]; /** Pris une partie du cycle : on compte les prises, sans dire « sur 30 ». */ cyc?: boolean; /** Toutes les 2, 3, 4 ou 12 semaines (injection). `nx` : la prochaine date dite par la personne, et le jour où elle l'a dite ; ensuite, la date suit la dernière prise notée. */ every?: number; nx?: { d: string; at: string; /** dernière prise déjà notée à ce moment-là */ l?: string }; past?: { to: string; times: string[]; days?: number[]; md?: [number, number] }[] }
/** Traitements de la ménopause, d'après leur nom. */
const MENO = /(?<![a-z])(?:estradiol|oestrodose|estreva|estraderm|vivelle|climara|dermestril|utrogestan|progesterone|progesteron|thm|hrt|ths|trh|femoston|evorel|oestrogel|gynokadin|lenzetto|provames|oromone|climaston|angeliq|activelle|estramon|premarin|traitement hormonal|terapia hormonal|hormonersatz[a-z]*|hormontherapie|terapia ormonale)(?![a-z])/;
export const isMeno = (name: string) => { const f = plainQ(name); return MENO.test(f) || (getLang() === 'it' && / tos /.test(f)); };
const list = (s: State = S.state): Treat[] => s.settings.treat || [];
/** Moments proposés : des repères de la journée, pas des heures à la minute. */
const TIMES = ['am', 'noon', 'pm', 'night'];
const timeName = (k: string) => ({ am: t('Matin'), noon: t('Midi'), pm: t('Soir'), night: t('Coucher') } as Record<string, string>)[k];
const wd = (d: string) => (new Date(d + 'T12:00').getDay() + 6) % 7; // 0 = lundi
/** Réglage en vigueur ce jour-là : un horaire changé ne réécrit pas les jours d'avant. */
const rule = (x: Treat, d: string): { times: string[]; days?: number[]; md?: [number, number] } => (x.past || []).filter((p) => d <= p.to).sort((a, b) => (a.to < b.to ? -1 : 1))[0] || x;
/** « Du 1er au 14 du mois » ; « du 25 au 5 » passe la fin du mois. */
const inMonth = (m: [number, number] | undefined, d: string) => { if (!m) return true; const n = Number(d.slice(8)), end = new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)), 0).getDate(), a = Math.min(m[0], end); return m[0] <= m[1] ? n >= a && n <= m[1] : n >= a || n <= m[1]; }; // « le 31 » : le dernier jour des mois courts
/** Dernière prise notée avant `d` (ou ce jour-là avec `incl`). */
export const lastTake = (x: Treat, d: string, s: State = S.state, incl = false): string | undefined => Object.keys(s.days).filter((k) => (incl ? k <= d : k < d) && s.days[k].tx?.[x.id]?.length).sort().pop();
/** Injection espacée : la prochaine date. Celle dite par la personne, puis dernière prise notée + le rythme (en avance ou en retard, on repart de ce jour-là). */
export function nextDue(x: Treat, d: string, s: State = S.state, incl = false): string {
  const last = lastTake(x, d, s, incl), nx = x.nx || { d: x.from, at: x.from };
  return last && counts(x, last) ? addDays(last, (x.every || 0) * 7) : nx.d;
}
/** Cette prise fait-elle repartir la date ? Oui si elle est venue après la date dite, ou si, notée après coup, elle tombe près d'elle. Une prise bien plus ancienne ne l'efface pas. */
function counts(x: Treat, take: string): boolean { if (!x.nx) return true; const nx = x.nx || { d: x.from, at: x.from }; return take > (x.nx?.l || '') && (take >= nx.at || take >= addDays(nx.d, -Math.round((x.every || 0) * 3.5))); }
/** Combien de jours avant la date la carte (et la notification neutre) l'annonce. */
const lead = (x: Treat) => ({ 12: 7, 4: 3, 3: 2 } as Record<number, number>)[x.every!] || 1;
const live = (x: Treat, d: string) => !x.to || d <= x.to;
/** Injection à montrer aujourd'hui : quelques jours avant, puis jusqu'à ce qu'elle soit notée (un intervalle de retard, au moins quatre semaines). */
const spacedNow = (x: Treat, T: string, s: State = S.state) => { if (!x.every || !live(x, T)) return false; const n = nextDue(x, T, s); return live(x, n) && diff(T, n) <= lead(x) && diff(n, T) < Math.max(28, x.every * 7); };
/** Dates des notifications : une date = une carte sur l'accueil ce jour-là. */
export const treatDates = (s: State, T: string): string[] => list(s).filter((x) => x.every).flatMap((x) => { const n = nextDue(x, T, s, true); return live(x, n) ? [addDays(n, -lead(x)), n] : []; }).filter((d) => d >= T && d <= addDays(T, 20));
export const dueOn = (x: Treat, d: string) => { if (x.every) return live(x, d) && nextDue(x, d) === d; const r = rule(x, d); return d >= x.from && (!x.to || d <= x.to) && (!r.days?.length || r.days.includes(wd(d))) && inMonth(r.md, d); };
const dayN = (n: number) => (n === 1 && getLang() === 'fr' ? '1er' : n === 1 && getLang() === 'pt' ? '1º' : String(n));
/** « lun., jeu. · du 1er au 14 du mois » : le rythme, quand ce n'est pas tous les jours. */
const rhythm = (x: Treat) => x.every ? ` · ${everyName(x.every)}` : [x.days?.length ? x.days.map((n) => new Intl.DateTimeFormat(getLang(), { weekday: 'short' }).format(new Date(2024, 0, 1 + n, 12))).join(', ') : '', x.md ? t('du {a} au {b} du mois', { a: dayN(x.md[0]), b: dayN(x.md[1]) }) : '', x.cyc ? t('selon mon cycle') : ''].filter(Boolean).map((r) => ` · ${r}`).join('');
const everyName = (n: number) => tn(n, 'toutes les {n} semaines', 'toutes les {n} semaines');
const top_ = () => S.sheets[S.sheets.length - 1];
const took = (d: string, id: string): string[] => S.state.days[d]?.tx?.[id] || [];

/** Moments à montrer ce jour-là, avec ceux déjà cochés même s'ils ne sont plus prévus. */
const planned = (x: Treat, d: string, s: State = S.state) => { const got = s.days[d]?.tx?.[x.id] || [], ts = rule(x, d).times; return TIMES.filter((k) => ts.includes(k) || got.includes(k)); };
/** Prises notées sur les derniers jours : une prise non cochée n'est pas forcément un oubli, on dit seulement ce qui est noté. */
export function taken(s: State, x: Treat, T: string, span = 30) {
  let due = 0, ok = 0;
  for (let i = 0; i < span; i++) { const d = addDays(T, -i); if (d < x.from) break; const got0 = (s.days[d]?.tx?.[x.id] || []).length; if (!dueOn(x, d)) { due += got0; ok += got0; continue; } const ts = planned(x, d, s), done = (s.days[d]?.tx?.[x.id] || []).filter((k) => ts.includes(k)).length; if (d === today() && !done) continue; due += ts.length; ok += done; }
  return { due, ok };
}
const IRON = /(?<![a-z])(?:fer|iron|hierro|ferro|eisen|tardyferon|timoferol|ferrograd|fumafer|ascofer|maltofer|feramax|ferinsol|ferro sanol|feroglobin|feosol|noripurum)(?![a-z])/i;
/** Fer noté ailleurs (« Dis-le », médicaments du jour) : coche la première prise prévue ce jour-là. */
export function tickIron(s: State, date: string, q = '') {
  const x = list(s).find((y) => IRON.test(y.name) && dueOn(y, date));
  if (!x) return;
  const d: Day = { ...(s.days[date] || {}) }, had = d.tx?.[x.id] || [], ts = rule(x, date).times, f = q.toLowerCase(), said = /matin|morning|mañana|manhã|morgen|mattina/.test(f) ? ['am'] : /midi|noon|mediod|meio-dia|mittag|mezzogiorno/.test(f) ? ['noon'] : /soir|evening|tonight|last night|noche|noite|abend|sera|coucher|bed/.test(f) ? ['pm', 'night'] : [], next = ts.find((k) => said.includes(k) && !had.includes(k)) || (said.length && ts.some((k) => said.includes(k)) ? undefined : ts.find((k) => !had.includes(k)));
  if (next) { d.tx = { ...(d.tx || {}), [x.id]: [...had, next] }; d.u = Date.now(); s.days[date] = d; }
}
const dosesText = (n: { ok: number; due: number }, cyc = false) => (cyc ? tn(n.ok, '{n} prise notée en 30 jours', '{n} prises notées en 30 jours') : n.ok === 1 ? t('1 prise notée sur {b}', { b: n.due }) : t('{a} prises notées sur {b}', { a: n.ok, b: n.due }));
const doneChip = (x: Treat, T: string, name = '') => { const on = !!took(T, x.id).length; return `<button class="chip" data-a="tr-take" data-d="${T}" data-id="${x.id}" data-k="${took(T, x.id)[0] || x.times[0] || 'am'}"${name ? ` aria-label="${name}${colon()} ${t('C\'est fait')}"` : ''} aria-pressed="${on}">${icon('check', 15)} ${t('C\'est fait')}</button>`; };
/** « Prévue le 24 août, il y a 10 jours » : le retard se dit. Une contraception rangée ici ne reste pas muette ; une testostérone toutes les 12 semaines n'en est pas une (0.164). */
function spacedText(x: Treat, T: string): string {
  if (took(T, x.id).length) { const nx = nextDue(x, T, S.state, true); return `${t('Notée aujourd\'hui.')} ${live(x, nx) ? t('Prochaine : le {d}.', { d: fmtDM(nx) }) : ''}`; }
  const n = nextDue(x, T), late = diff(n, T);
  if (late < 0) return t('Prochaine : le {d}.', { d: fmtDM(n) });
  if (!late) return t('Prévue aujourd\'hui.');
  return `${tn(late, 'Prévue le {d}, il y a {n} jour.', 'Prévue le {d}, il y a {n} jours.').replace('{d}', fmtDM(n))}${(x.every === 12 && !testoName(x)) || /depo|sayana|provera|noristerat|noreth?ister|medro(?:xy|xi|ssi)prog|cyclofem|mesigyna|contracep|anticoncep|verhut/.test(plainQ(x.name)) ? ` ${t('Si c\'est ta contraception, la protection peut ne plus être assurée : demande en pharmacie ou à la personne qui te suit.')}` : ''}`;
}
/** « Dis-le » : le même texte, et quoi faire si la prise est en retard. */
export const spacedLine = (x: Treat, T: string): string => spacedText(x, T) + (!took(T, x.id).length && diff(nextDue(x, T), T) > 0 ? ' ' + t('Si elle n\'est pas faite, demande à la personne qui te suit comment reprendre.') : '');
/** Les moments à cocher d'un traitement, ce jour-là (« Dis-le »). */
export const treatChips = (x: Treat, T: string): string => x.every ? `<div class="chips" style="margin-top:10px">${doneChip(x, T)}</div>` : `<div class="chips" style="margin-top:10px">${(planned(x, T).length ? planned(x, T) : x.times).map((k) => { const on = took(T, x.id).includes(k); return `<button class="chip" data-a="tr-take" data-d="${T}" data-id="${x.id}" data-k="${k}" aria-pressed="${on}">${on ? icon('check', 15) : ''}${timeName(k)}</button>`; }).join('')}</div>`;
/** Carte de l'accueil : les prises du jour, à cocher (ou celles d'hier, depuis la fiche). */
export function treatCard(T = today()): string {
  const stop = T === today() && S.a?.ptest && S.state.profile.mode === 'hormone' && !S.state.profile.noWomb ? `<section class="card glass alert"><b>${t('Avant ta prochaine dose')}</b><p class="small" style="margin:4px 0 0">${t('Ton test de grossesse est positif : appelle d\'abord la personne qui te suit.')}</p></section>` : '';
  return stop + treatCard0(T);
}
function treatCard0(T: string): string {
  const sp = T === today() ? list().filter((x) => x.every && (took(T, x.id).length || spacedNow(x, T))) : [], xs = list().filter((x) => !x.every && (dueOn(x, T) || took(T, x.id).length));
  if (!xs.length && !sp.length) return '';
  const all = xs.reduce((n, x) => n + planned(x, T).length, 0), done = xs.reduce((n, x) => n + took(T, x.id).length, 0);
  const hidden = S.state.settings.discreet, open = top_()?.type === 'treat';
  const spaced = sp.map((x, i) => { const nm = hidden ? t('Traitement {n}', { n: xs.length + i + 1 }) : esc(x.name) + (x.dose ? ` · ${esc(x.dose)}` : ''); return `<p class="small" style="margin:8px 0 4px"><b>${nm}</b><br>${spacedText(x, T)}</p><div class="chips">${doneChip(x, T, nm)}</div>`; }).join('');
  const allDone = done === all && sp.every((x) => took(T, x.id).length);
  return `<section class="card glass alert info trc"><div class="row between"><b>${T !== today() ? t('Hier') : allDone ? t('Traitements : tout est pris') : t('Mes traitements')}</b>${open ? '' : `<button class="link" data-a="open" data-sheet="treat">${t('Voir')}</button>`}</div>
    ${(done === all && !open) || !xs.length ? '' : xs.map((x) => `<p class="small" style="margin:8px 0 4px">${hidden ? t('Traitement {n}', { n: xs.indexOf(x) + 1 }) : esc(x.name) + (x.dose ? ` · ${esc(x.dose)}` : '')}</p><div class="chips">${planned(x, T).map((k) => `<button class="chip sm" data-a="tr-take" data-d="${T}" data-id="${x.id}" data-k="${k}" aria-label="${hidden ? t('Traitement {n}', { n: xs.indexOf(x) + 1 }) : esc(x.name)}${colon()} ${timeName(k)}${T !== today() ? `, ${t('Hier')}` : ''}" aria-pressed="${took(T, x.id).includes(k)}">${took(T, x.id).includes(k) ? icon('check', 14) + ' ' : ''}${timeName(k)}</button>`).join('')}</div>`).join('')}${spaced}</section>`;
}
on('tr-take', (el) => commit((s) => {
  const T = el.dataset.d || today(), id = el.dataset.id!, k = el.dataset.k!, d: Day = { ...(s.days[T] || {}) }, tx = { ...(d.tx || {}) }, xs = tx[id] || [];
  const nx = xs.includes(k) ? xs.filter((y) => y !== k) : [...xs, k];
  if (nx.length) tx[id] = nx; else { delete tx[id]; freeNx(s, id, T); }
  if (Object.keys(tx).length) d.tx = tx; else delete d.tx;
  // Du fer coché ici compte aussi dans les médicaments du jour ; celui noté à la main n'est jamais retiré.
  const iron = list(s).some((y) => IRON.test(y.name) && tx[y.id]?.length);
  if (iron && !d.meds?.includes('iron')) { d.meds = [...(d.meds || []), 'iron']; d.feAuto = true; }
  else if (!iron && d.feAuto) { d.meds = (d.meds || []).filter((m) => m !== 'iron'); if (!d.meds.length) delete d.meds; delete d.feAuto; }
  d.u = Date.now();
  if (Object.keys(d).some((q) => q !== 'u')) s.days[T] = d; else delete s.days[T];
}));

sheetView('treat', () => {
  const T = today(), xs = list(), now = xs.filter((x) => !x.to || x.to >= T), old = xs.filter((x) => x.to && x.to < T);
  const gap = (x: Treat) => { const n = nextDue(x, T, S.state, true), l = lastTake(x, T, S.state, true); return `${live(x, T) && live(x, n) ? ` · ${n < T ? t('était prévue le {d}', { d: fmtDM(n) }) : t('prochaine le {d}', { d: fmtDM(n) })}` : ''}${l ? ` · ${t('dernière notée le {d}', { d: fmtDM(l) })}` : ''}`; };
  const row = (x: Treat) => { const n = x.every ? { ok: 0, due: 0 } : taken(S.state, x, T); return `<button class="li" data-a="open" data-sheet="treatedit" data-id="${x.id}">${icon('pill')}<span class="lt"><b>${esc(x.name)}${x.dose ? ` · ${esc(x.dose)}` : ''}</b><small>${x.every ? rhythm(x).slice(3) : x.times.map(timeName).join(', ') + rhythm(x)}${x.every ? gap(x) : ''}${x.to ? ` · ${t('jusqu\'au {d}', { d: fmtShort(x.to) })}` : ''}${n.ok && x.from < T ? ` · ${dosesText(n, x.cyc)}` : ''}</small></span>${icon('chev', 18, 'chev')}</button>`; };
  return `<h2>${t('Mes traitements')}</h2><p class="muted">${t('Fer, hormones, antidouleur de fond… Coche tes prises sur l\'accueil, et retrouve-les dans ton rapport de consultation.')}</p>
    ${treatCard()}${treatCard(addDays(T, -1))}
    ${now.length ? `<section class="list glass" style="margin-top:12px">${now.map(row).join('')}</section>` : ''}
    ${now.filter((x) => x.every).map((x) => `<button class="btn soft" data-a="open" data-sheet="treatlog" data-id="${x.id}">${icon('check', 18)} ${t('Noter une prise : {n}', { n: esc(x.name) })}</button>`).join('')}
    <button class="btn" data-a="open" data-sheet="treatedit">${icon('plus', 20)} ${t('Ajouter un traitement')}</button>
    ${old.length ? `<p class="section-title" role="heading" aria-level="3">${t('Terminés')}</p><section class="list glass">${old.map(row).join('')}</section>` : ''}
    <p class="small">${t('La pilule et la piqûre contraceptives ont leur propre suivi, dans « Contraception ». Nacre ne vérifie ni les doses ni les interactions : pour ça, demande en pharmacie.')}</p>`;
});
/** Noter une prise un autre jour : la prochaine date repart de là. */
sheetView('treatlog', (sh) => {
  const x = list().find((y) => y.id === sh.id), T = today(); if (!x) return '';
  const d = (sh.at ||= T), l = lastTake(x, T, S.state, true);
  return `<h2>${esc(x.name)}</h2><p class="muted">${l ? t('Dernière prise notée le {d}.', { d: fmtDM(l) }) : t('Aucune prise notée pour l\'instant.')}</p>
    <label class="lab" for="tl-d">${t('Date de la prise')}</label><input class="field" type="date" id="tl-d" max="${T}" value="${d}" data-in="tl-d" data-on="change">
    <p class="small">${t('Prochaine : le {d}.', { d: fmtDM(d > (l || '') && counts(x, d) ? addDays(d, (x.every || 0) * 7) : nextDue(x, T, S.state, true)) })}</p>
    <button class="btn" data-a="tl-save">${t('Noter cette prise')}</button>
    ${l ? `<div class="center"><button class="link" data-a="tl-del" data-d="${l}">${t('Retirer la prise du {d}', { d: fmtDM(l) })}</button></div>` : ''}`;
});
onInput('tl-d', (el) => { const v = (el as HTMLInputElement).value; if (v && v <= today()) cur().at = v; render(); });
/** Une prise retirée ne retient plus la date dite. */
const freeNx = (s: State, id: string, date: string) => { const y = list(s).find((z) => z.id === id); if (y?.nx?.l === date) delete y.nx.l; };
const setTake = (s: State, id: string, date: string, k: string | null) => { if (!k) freeNx(s, id, date); const d: Day = { ...(s.days[date] || {}) }, tx = { ...(d.tx || {}) }; if (k) tx[id] = [...new Set([...(tx[id] || []), k])]; else delete tx[id]; if (Object.keys(tx).length) d.tx = tx; else delete d.tx; d.u = Date.now(); if (Object.keys(d).some((q) => q !== 'u')) s.days[date] = d; else delete s.days[date]; };
on('tl-save', () => { const sh = cur(), x = list().find((y) => y.id === sh.id); if (!x) return; const at = sh.at || today(); S.sheets.pop(); commit((s) => setTake(s, x.id, at, x.times[0] || 'am')); toast(t('C\'est noté.')); });
on('tl-del', (el) => { const id = cur().id!; undoable(t('Prise retirée.'), (s) => setTake(s, id, el.dataset.d!, null)); });
sheetView('treatedit', (sh) => {
  const x = list().find((y) => y.id === sh.id), d = (sh.d ||= x ? structuredClone(x) : { name: sh.name || '', dose: '', times: ['am'], from: today() }) as Treat;
  return `<h2>${x ? t('Modifier le traitement') : t('Nouveau traitement')}</h2>
    <label class="lab" for="tr-n">${t('Nom')}</label><input class="field" id="tr-n" maxlength="40" autocomplete="off" value="${esc(d.name)}" data-in="tr-f" data-f="name" placeholder="${t('Ex. : fer')}">
    <label class="lab" for="tr-d">${t('Dose, si tu veux la noter')}</label><input class="field" id="tr-d" maxlength="30" autocomplete="off" value="${esc(d.dose || '')}" data-in="tr-f" data-f="dose" placeholder="${t('Ex. : 1 comprimé')}">
    ${d.every ? '' : `<p class="lab">${t('Quand')}</p>`}<div class="chips" role="group" aria-label="${t('Quand')}"${d.every ? ' hidden' : ''}>${TIMES.map((k) => `<button class="chip" data-a="tr-t" data-v="${k}" aria-pressed="${d.times.includes(k)}">${timeName(k)}</button>`).join('')}</div>
    <p class="lab">${t('Rythme')}</p><div class="chips" role="group" aria-label="${t('Rythme')}"><button class="chip" data-a="tr-e" data-v="0" aria-pressed="${!d.every && !d.cyc}">${t('Chaque jour, ou certains jours')}</button><button class="chip" data-a="tr-cyc" aria-pressed="${!!d.cyc}">${t('Pas tous les jours, selon mon cycle')}</button>${[2, 3, 4, 12].map((n) => `<button class="chip" data-a="tr-e" data-v="${n}" aria-pressed="${d.every === n}">${everyName(n)}</button>`).join('')}</div>
    ${d.every ? spacedForm(sh, d) : d.cyc ? '' : `<p class="lab">${t('Quels jours')}</p><div class="chips" role="group" aria-label="${t('Quels jours')}">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<button class="chip sm" data-a="tr-w" data-v="${n}" aria-pressed="${!d.days?.length || d.days.includes(n)}">${new Intl.DateTimeFormat(document.documentElement.lang || 'fr', { weekday: 'short' }).format(new Date(2024, 0, 1 + n, 12)).replace('.', '')}</button>`).join('')}</div>
    <p class="lab">${t('Certains jours du mois (facultatif)')}</p><div class="row trmd"><label>${t('du|jour')} <input class="field" id="tr-m1" type="number" inputmode="numeric" min="1" max="31" value="${sh.m ? sh.m[0] : d.md?.[0] ?? ''}" data-in="tr-md" data-i="0" data-on="change"></label><label>${t('au|jour')} <input class="field" id="tr-m2" type="number" inputmode="numeric" min="1" max="31" value="${sh.m ? sh.m[1] : d.md?.[1] ?? ''}" data-in="tr-md" data-i="1" data-on="change"></label></div>`}
    ${d.every ? '' : `<label class="lab" for="tr-a">${t('Depuis le')}</label><input class="field" type="date" id="tr-a" max="${today()}" value="${d.from}" data-in="tr-f" data-f="from" data-on="change">`}
    <label class="lab" for="tr-z">${t('Jusqu\'au (facultatif)')}</label><input class="field" type="date" id="tr-z" min="${d.from}" value="${d.to || ''}" data-in="tr-f" data-f="to" data-on="change">
    ${IRON.test(d.name) ? '' : dryRow(sh, d)}
    ${sh.err ? `<p class="small" data-err style="color:var(--danger)">${sh.err}</p>` : ''}
    <div class="dfoot"><button class="btn" data-a="tr-save">${t('Enregistrer')}</button></div>
    ${x ? `<div class="center"><button class="link" style="color:var(--danger)" data-a="tr-del" data-id="${x.id}">${t('Supprimer ce traitement')}</button></div>` : ''}`;
});
/** Un traitement terminé qu'on reprend. */
const reopened = (o: Treat | undefined, d: Treat) => !!o?.to && o.to < today() && !(d.to && d.to < today());
/** Date proposée : celle en cours ; après un changement de rythme, la dernière prise notée + le nouveau rythme ; sinon rien, la personne la choisit. */
const defNext = (sh: any, d: Treat): string => { const T = today(), old = list().find((y) => y.id === sh.id); if (!old) return ''; if (old.every === d.every) { const n = nextDue(old, T, S.state, true); return reopened(old, d) && diff(n, T) > 28 ? '' : n; } const l = lastTake(old, T, S.state, true), n = l ? addDays(l, d.every! * 7) : ''; return n < T ? '' : n; /* déjà passée : la personne dit quand est la prochaine */ };
/** Une injection : la prochaine date, ou la dernière si c'est elle qu'on connaît. */
function spacedForm(sh: any, d: Treat): string {
  const T = today(), n0 = defNext(sh, d), last = sh.know === 'last', v = last ? sh.last || '' : sh.next || n0;
  const had = list().find((y) => y.id === sh.id && y.every === d.every), l0 = had ? lastTake(had, T, S.state, true) || '' : '', nx = last && sh.last ? addDays(l0 > sh.last ? l0 : sh.last, d.every! * 7) : ''; // une prise plus récente déjà notée compte : la date annoncée est celle que l'app gardera
  return `<p class="lab">${t('Je connais')}</p><div class="chips" role="group" aria-label="${t('Je connais')}"><button class="chip" data-a="tr-know" data-v="next" aria-pressed="${!last}">${t('la prochaine date')}</button><button class="chip" data-a="tr-know" data-v="last" aria-pressed="${last}">${t('la dernière date')}</button></div>
    <label class="lab" for="tr-nx">${last ? t('Dernière prise') : t('Prochaine prise')}</label><input class="field" type="date" id="tr-nx"${last ? ` max="${T}"` : ''} value="${v}" data-in="tr-nx" data-on="change">
    ${nx ? `<p class="small">${t('Prochaine : le {d}.', { d: fmtDM(nx) })}</p>` : ''}
    <p class="small">${t('Ensuite, la date suit ta dernière prise notée. La piqûre contraceptive a son propre suivi, qui prévient aussi en cas de retard.')} <button class="link" data-a="open" data-sheet="contra">${t('Ma contraception')}</button></p>`;
}
on('tr-know', (el) => { cur().know = el.dataset.v; render(); });
onInput('tr-nx', (el) => { const sh = cur(), v = (el as HTMLInputElement).value; if (sh.know === 'last') sh.last = v && v <= today() ? v : ''; else sh.next = v; render(); });
const cur = () => S.sheets[S.sheets.length - 1];
onInput('tr-f', (el) => {
  const i = el as HTMLInputElement, f = el.dataset.f as 'name' | 'dose' | 'from' | 'to', d = cur().d as Treat;
  if (f === 'to' && !i.value) delete d.to; else if (i.value || f === 'name' || f === 'dose') d[f] = i.value;
  if (f === 'from' && d.to && d.to < d.from) delete d.to;
  if (i.type === 'date' || (f === 'name' && dryTyped(cur()))) render();
});
onInput('tr-md', (el) => {
  const sh = cur(), d = sh.d as Treat, m = (sh.m ||= [d.md?.[0] ?? '', d.md?.[1] ?? '']) as (string | number)[];
  const i = el as HTMLInputElement; m[Number(el.dataset.i)] = i.validity?.badInput ? '?' : i.value.trim(); // gardé tel quel : l'erreur se dit à l'enregistrement
  const [a, b] = m.map(Number), fine = (n: number) => Number.isInteger(n) && n >= 1 && n <= 31;
  if (fine(a) && fine(b)) d.md = [a, b]; else delete d.md;
});
on('tr-cyc', () => { const sh = cur(), d = sh.d as Treat; if (d.every || !d.cyc) { d.cyc = true; delete d.every; delete d.days; delete d.md; sh.m = undefined; } render(); });
on('tr-e', (el) => { const sh = cur(), d = sh.d as Treat, n = Number(el.dataset.v); delete d.cyc; if (n) { if (!d.every) sh.keep = { days: d.days, md: d.md, m: sh.m }; d.every = n; delete d.days; delete d.md; sh.m = undefined; } else { delete d.every; if (sh.keep) { if (sh.keep.days) d.days = sh.keep.days; if (sh.keep.md) d.md = sh.keep.md; sh.m = sh.keep.m; } } render(); });
on('tr-t', (el) => { const d = cur().d as Treat, k = el.dataset.v!; d.times = TIMES.filter((x) => (x === k ? !d.times.includes(k) : d.times.includes(x))); render(); });
on('tr-w', (el) => {
  const d = cur().d as Treat, n = Number(el.dataset.v), on = d.days?.length ? d.days : [0, 1, 2, 3, 4, 5, 6], nx = on.includes(n) ? on.filter((x) => x !== n) : [...on, n].sort();
  if (!nx.length) return;
  if (nx.length === 7) delete d.days; else d.days = nx;
  render();
});
const newId = () => 't' + Date.now().toString(36);
/** L'ancien rythme s'arrête hier s'il a des prises notées ; sinon il disparaît. */
const fixed = (sh: any, o: Treat, d: Treat): Treat => (sh.kind === 'fix' ? { ...o, name: d.name, dose: d.dose } : o);
function closeOld(s: State, o: Treat) { const xs = s.settings.treat!, i = xs.findIndex((x) => x.id === o.id); if (i < 0) return; if (Object.values(s.days).some((d) => d.tx?.[o.id]?.length)) { const y = o.to && o.to < today() ? o.to : addDays(today(), -1); xs[i] = { ...o, from: o.from > y ? y : o.from, to: y }; } else xs.splice(i, 1); }
function saveSpaced(sh: any, d: Treat) {
  const T = today(), o = list().find((x) => x.id === sh.id), same = o?.every === d.every, next = sh.next || defNext(sh, d);
  S.sheets.pop();
  commit((s) => {
    s.settings.treat ||= [];
    if (o && !same) closeOld(s, fixed(sh, o, d));
    const id = o && same ? o.id : newId(), l = o && same ? lastTake(o, T, s, true) : undefined, said = { at: T, ...(l ? { l } : {}) }; // dite aujourd'hui : elle compte jusqu'à la prochaine prise notée
    const x: Treat = { ...d, id, from: o && same ? o.from : sh.moved?.v || T, times: d.times.slice(0, 1) }; delete x.days; delete x.md; delete x.past;
    if (sh.know === 'last' && sh.moved && sh.last < sh.moved.v) { x.nx = { d: addDays(sh.last, d.every! * 7), at: T }; const was = s.settings.treat.find((y) => y.id === sh.moved.o); if (was && !s.days[sh.last]?.tx?.[was.id]?.length && sh.last >= was.from) setTake(s, was.id, sh.last, was.times[0]); }
    else if (sh.know === 'last') { delete x.nx; if (!sh.moved && (!o || !same || sh.last < x.from)) x.from = sh.last; setTake(s, id, sh.last, x.times[0]); } // la prise notée suffit : retirée ou corrigée, la date suit
    else if (sh.next || !same || reopened(o, d)) x.nx = { d: next || d.to || T, ...said };
    const i = s.settings.treat.findIndex((y) => y.id === id); if (i >= 0) s.settings.treat[i] = x; else s.settings.treat.push(x);
    moveTakes(s, sh, id);
  });
  if (cur()?.type !== 'treat') openSheet({ type: 'treat' });
  toast(t('C\'est noté.'));
}
/** Prises déjà cochées, et un autre nom ou une autre dose : l'historique dirait « ce médicament depuis avril » alors qu'il commence aujourd'hui (0.142). */
sheetView('treatkind', (sh) => { const o = list().find((x) => x.id === sh.id); if (!o) return ''; const was = `${esc(o.name)}${o.dose ? ' · ' + esc(o.dose) : ''}`;
  return `<h2>${t('Une correction, ou un changement ?')}</h2><p class="muted">${t('Tu as déjà coché des prises de « {x} ». Le rapport garde l\'historique.', { x: was })}</p>
  <button class="choice glass" data-a="tk-fix"><span class="grow">${t('C\'est une correction')}<small>${t('Le nom ou la dose était mal noté : tout l\'historique suit.')}</small></span></button>
  <section class="card glass" style="margin-top:12px"><b>${t('C\'est un nouveau traitement')}</b><label class="lab" for="tk-from">${t('Depuis le')}</label><input class="field" type="date" id="tk-from" min="${addDays(o.from, 1)}" max="${today()}" value="${sh.at || today()}" data-in="tk-d" data-on="change"><button class="btn" data-a="tk-new" style="margin-top:12px">${t('Enregistrer le changement')}</button></section>`; });
onInput('tk-d', (el) => { cur().at = (el as HTMLInputElement).value; });
on('tk-fix', () => { S.sheets.pop(); const sh = cur(); if (sh?.type !== 'treatedit') return render(); sh.kind = 'fix'; saveTreat(); });
on('tk-new', () => {
  const v = cur().at || today(), id = cur().id, o = list().find((x) => x.id === id); S.sheets.pop(); const sh = cur(); if (!o || sh?.type !== 'treatedit') return render();
  if (v > today() || v <= o.from) { openSheet({ type: 'treatkind', id }); return toast(t('Choisis une date après le début de l\'ancien.')); }
  if (sh.d.every && !sh.next && sh.know !== 'last') sh.next = o.every === sh.d.every ? nextDue(o, today()) : defNext(sh, sh.d); // la date prévue ne bouge pas
  sh.kind = 'new'; sh.id = undefined; sh.d.from = v; delete sh.d.past; if (sh.d.to && sh.d.to < v) delete sh.d.to; sh.moved = { o: o.id, v };
  saveTreat();
});
/** L'ancien s'arrête la veille ; les prises cochées depuis cette date passent au nouveau. */
function moveTakes(s: State, sh: any, id: string) { const m = sh.moved; if (!m) return; const o = s.settings.treat!.find((x) => x.id === m.o); if (!o) return; { const end = addDays(m.v, -1); if (!o.to || o.to > end) o.to = end; } for (const k in s.days) if (k >= m.v) { const was = s.days[k].tx; if (was?.[m.o]) { const tx = { ...was, [id]: was[m.o] }; delete tx[m.o]; s.days[k] = { ...s.days[k], tx, u: Date.now() }; } } }
on('tr-save', () => saveTreat());
function saveTreat() {
  const sh = cur(), d = sh.d as Treat;
  d.name = d.name.trim(); d.dose = d.dose?.trim() || undefined; if (d.every && !d.times.length) d.times = ['am'];
  sh.err = !d.name ? t('Donne un nom à ce traitement.') : !d.times.length ? t('Choisis au moins un moment de la journée.') : sh.m && !d.md && sh.m.some((v: string | number) => v !== '') ? t('Remplis les deux jours du mois, de 1 à 31, ou laisse-les vides.') : d.to && d.to < d.from ? t('La fin doit venir après le début.') : '';
  if (!sh.err && d.every) {
    // La date se demande pour un nouveau rythme ; corriger la dose d'un traitement en retard, ou l'arrêter, ne la demande pas.
    const o = list().find((x) => x.id === sh.id), v = sh.know === 'last' ? sh.last : sh.next || defNext(sh, d), over = !!d.to && d.to < today();
    if (sh.know === 'last' ? !v : (o?.every !== d.every || reopened(o, d)) && !over && (!v || diff(v, today()) > 28)) sh.err = t('Choisis la date.');
  }
  if (sh.err) { render(); document.querySelector('[data-err]')?.scrollIntoView({ block: 'center' }); return; } // le bouton est fixe en bas : le message doit se voir
  { const o = list().find((x) => x.id === sh.id); if (o && !sh.kind && (!(o.to && o.to < today()) || reopened(o, d)) && (plainQ(o.name) !== plainQ(d.name) || (!!o.dose && plainQ(o.dose) !== plainQ(d.dose || ''))) && Object.values(S.state.days).some((x) => x.tx?.[o.id]?.length) && diff(o.from, today()) > 0) return openSheet({ type: 'treatkind', id: o.id, ...(d.from !== o.from && d.from > o.from && d.from <= today() ? { at: d.from } : {}) }); }
  if (d.every) { saveSpaced(sh, d); return; }
  delete d.nx; drySeen(d);
  {
    // D'espacé à quotidien : l'ancien se termine, un nouveau commence. L'historique n'est pas réécrit.
    const o = list().find((x) => x.id === sh.id);
    if (o?.every) { S.sheets.pop(); commit((s) => { closeOld(s, fixed(sh, o, d)); s.settings.treat!.push({ ...d, id: newId(), from: today() }); }); if (cur()?.type !== 'treat') openSheet({ type: 'treat' }); toast(t('C\'est noté.')); return; }
  }
  S.sheets.pop();
  commit((s) => { const xs = (s.settings.treat ||= []), i = xs.findIndex((x) => x.id === sh.id); if (i >= 0) { const o = xs[i], y = addDays(today(), -1); xs[i] = { ...d, id: sh.id, ...((o.times.join() !== d.times.join() || (o.days || []).join() !== (d.days || []).join() || (o.md || []).join() !== (d.md || []).join()) && o.from <= y && !(o.past || []).some((p) => p.to === y) ? { past: [...(o.past || []), { to: y, times: o.times, days: o.days, md: o.md }] } : {}) }; } else { const id = 't' + Date.now().toString(36); xs.push({ ...d, id }); moveTakes(s, sh, id); } });
  if (cur()?.type !== 'treat') openSheet({ type: 'treat' });
  toast(t('C\'est noté.'));
}
on('tr-del', (el) => { S.sheets.pop(); if (cur()?.type !== 'treat') replaceSheet({ type: 'treat' }); undoable(t('Traitement supprimé.'), (s) => { const gone = list(s).find((x) => x.id === el.dataset.id)?.name || ''; s.settings.treat = list(s).filter((x) => x.id !== el.dataset.id); for (const d in s.days) if (s.days[d].tx?.[el.dataset.id!]) { const { [el.dataset.id!]: _, ...rest } = s.days[d].tx!; if (Object.keys(rest).length) s.days[d].tx = rest; else delete s.days[d].tx; if (IRON.test(gone) && s.days[d].feAuto && !Object.keys(rest).some((k) => IRON.test(list(s).find((x) => x.id === k)?.name || ''))) { s.days[d].meds = (s.days[d].meds || []).filter((m) => m !== 'iron'); if (!s.days[d].meds!.length) delete s.days[d].meds; delete s.days[d].feAuto; } } }); });

/** Pour le rapport : traitements en cours, ou finis depuis moins de 6 mois. */
export function reportTreat(): string {
  const T = today(), xs = list().filter((x) => !x.to || diff(x.to, T) < 183);
  if (!xs.length) return '';
  return `<h2>${t('Traitements notés')}</h2><ul>${xs.map((x) => { const n = x.every ? { ok: 0, due: 0 } : taken(S.state, x, x.to && x.to < T ? x.to : T), l = x.every ? lastTake(x, T, S.state, true) : ''; return `<li>${esc(x.name)}${x.dose ? ` (${esc(x.dose)})` : ''}${colon()} ${x.every ? rhythm(x).slice(3) : x.times.map(timeName).join(', ').toLowerCase() + rhythm(x)}, ${x.to ? t('du {a} au {b}', { a: fmtDM(x.from), b: fmtDM(x.to) }) : t('depuis le {d}', { d: fmtShort(x.from) })}${n.ok ? ` · ${dosesText(n, x.cyc)}` : ''}${l ? ` · ${t('dernière notée le {d}', { d: fmtShort(l) })}` : ''}</li>`; }).join('')}</ul>`;
}

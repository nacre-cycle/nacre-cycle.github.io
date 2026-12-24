// « Mes traitements » (0.102, gratuit) : ce que je prends, quand, et ce que j'ai vraiment pris. Aucun conseil de dose, aucune interaction calculée.
import { S, on, onInput, sheetView, commit, render, replaceSheet, toast, undoable, openSheet } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, fmtDM, fmtShort, getLang, colon } from './i18n.ts';
import type { Day, State } from './model.ts';

export interface Treat { id: string; name: string; dose?: string; times: string[]; from: string; to?: string; days?: number[]; md?: [number, number]; past?: { to: string; times: string[]; days?: number[]; md?: [number, number] }[] }
const list = (s: State = S.state): Treat[] => s.settings.treat || [];
/** Moments proposés : des repères de la journée, pas des heures à la minute. */
const TIMES = ['am', 'noon', 'pm', 'night'];
const timeName = (k: string) => ({ am: t('Matin'), noon: t('Midi'), pm: t('Soir'), night: t('Coucher') } as Record<string, string>)[k];
const wd = (d: string) => (new Date(d + 'T12:00').getDay() + 6) % 7; // 0 = lundi
/** Réglage en vigueur ce jour-là : un horaire changé ne réécrit pas les jours d'avant. */
const rule = (x: Treat, d: string): { times: string[]; days?: number[]; md?: [number, number] } => (x.past || []).filter((p) => d <= p.to).sort((a, b) => (a.to < b.to ? -1 : 1))[0] || x;
/** « Du 1er au 14 du mois » ; « du 25 au 5 » passe la fin du mois. */
const inMonth = (m: [number, number] | undefined, d: string) => { if (!m) return true; const n = Number(d.slice(8)), end = new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)), 0).getDate(), a = Math.min(m[0], end); return m[0] <= m[1] ? n >= a && n <= m[1] : n >= a || n <= m[1]; }; // « le 31 » : le dernier jour des mois courts
export const dueOn = (x: Treat, d: string) => { const r = rule(x, d); return d >= x.from && (!x.to || d <= x.to) && (!r.days?.length || r.days.includes(wd(d))) && inMonth(r.md, d); };
const dayN = (n: number) => (n === 1 && getLang() === 'fr' ? '1er' : n === 1 && getLang() === 'pt' ? '1º' : String(n));
/** « lun., jeu. · du 1er au 14 du mois » : le rythme, quand ce n'est pas tous les jours. */
const rhythm = (x: Treat) => [x.days?.length ? x.days.map((n) => new Intl.DateTimeFormat(getLang(), { weekday: 'short' }).format(new Date(2024, 0, 1 + n, 12))).join(', ') : '', x.md ? t('du {a} au {b} du mois', { a: dayN(x.md[0]), b: dayN(x.md[1]) }) : ''].filter(Boolean).map((r) => ` · ${r}`).join('');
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
const dosesText = (n: { ok: number; due: number }) => (n.ok === 1 ? t('1 prise notée sur {b}', { b: n.due }) : t('{a} prises notées sur {b}', { a: n.ok, b: n.due }));
/** Les moments à cocher d'un traitement, ce jour-là (« Dis-le »). */
export const treatChips = (x: Treat, T: string): string => `<div class="chips" style="margin-top:10px">${(planned(x, T).length ? planned(x, T) : x.times).map((k) => { const on = took(T, x.id).includes(k); return `<button class="chip" data-a="tr-take" data-d="${T}" data-id="${x.id}" data-k="${k}" aria-pressed="${on}">${on ? icon('check', 15) : ''}${timeName(k)}</button>`; }).join('')}</div>`;
/** Carte de l'accueil : les prises du jour, à cocher (ou celles d'hier, depuis la fiche). */
export function treatCard(T = today()): string {
  const xs = list().filter((x) => dueOn(x, T) || took(T, x.id).length);
  if (!xs.length) return '';
  const all = xs.reduce((n, x) => n + planned(x, T).length, 0), done = xs.reduce((n, x) => n + took(T, x.id).length, 0);
  const hidden = S.state.settings.discreet;
  return `<section class="card glass alert info trc"><div class="row between"><b>${T !== today() ? t('Hier') : done === all ? t('Traitements : tout est pris') : t('Mes traitements')}</b>${top_()?.type === 'treat' ? '' : `<button class="link" data-a="open" data-sheet="treat">${t('Voir')}</button>`}</div>
    ${done === all && top_()?.type !== 'treat' ? '' : xs.map((x) => `<p class="small" style="margin:8px 0 4px">${hidden ? t('Traitement {n}', { n: xs.indexOf(x) + 1 }) : esc(x.name) + (x.dose ? ` · ${esc(x.dose)}` : '')}</p><div class="chips">${planned(x, T).map((k) => `<button class="chip sm" data-a="tr-take" data-d="${T}" data-id="${x.id}" data-k="${k}" aria-label="${hidden ? t('Traitement {n}', { n: xs.indexOf(x) + 1 }) : esc(x.name)}${colon()} ${timeName(k)}${T !== today() ? `, ${t('Hier')}` : ''}" aria-pressed="${took(T, x.id).includes(k)}">${took(T, x.id).includes(k) ? icon('check', 14) + ' ' : ''}${timeName(k)}</button>`).join('')}</div>`).join('')}</section>`;
}
on('tr-take', (el) => commit((s) => {
  const T = el.dataset.d || today(), id = el.dataset.id!, k = el.dataset.k!, d: Day = { ...(s.days[T] || {}) }, tx = { ...(d.tx || {}) }, xs = tx[id] || [];
  const nx = xs.includes(k) ? xs.filter((y) => y !== k) : [...xs, k];
  if (nx.length) tx[id] = nx; else delete tx[id];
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
  const row = (x: Treat) => { const n = taken(S.state, x, T); return `<button class="li" data-a="open" data-sheet="treatedit" data-id="${x.id}">${icon('pill')}<span class="lt"><b>${esc(x.name)}${x.dose ? ` · ${esc(x.dose)}` : ''}</b><small>${x.times.map(timeName).join(', ')}${rhythm(x)}${x.to ? ` · ${t('jusqu\'au {d}', { d: fmtShort(x.to) })}` : ''}${n.ok && x.from < T ? ` · ${dosesText(n)}` : ''}</small></span>${icon('chev', 18, 'chev')}</button>`; };
  return `<h2>${t('Mes traitements')}</h2><p class="muted">${t('Fer, hormones, antidouleur de fond… Coche tes prises sur l\'accueil, et retrouve-les dans ton rapport de consultation.')}</p>
    ${treatCard()}${treatCard(addDays(T, -1))}
    ${now.length ? `<section class="list glass" style="margin-top:12px">${now.map(row).join('')}</section>` : ''}
    <button class="btn" data-a="open" data-sheet="treatedit">${icon('plus', 20)} ${t('Ajouter un traitement')}</button>
    ${old.length ? `<p class="section-title" role="heading" aria-level="3">${t('Terminés')}</p><section class="list glass">${old.map(row).join('')}</section>` : ''}
    <p class="small">${t('La pilule contraceptive a son propre suivi, dans « Contraception ». Nacre ne vérifie ni les doses ni les interactions : pour ça, demande en pharmacie.')}</p>`;
});
sheetView('treatedit', (sh) => {
  const x = list().find((y) => y.id === sh.id), d = (sh.d ||= x ? structuredClone(x) : { name: sh.name || '', dose: '', times: ['am'], from: today() }) as Treat;
  return `<h2>${x ? t('Modifier le traitement') : t('Nouveau traitement')}</h2>
    <label class="lab" for="tr-n">${t('Nom')}</label><input class="field" id="tr-n" maxlength="40" autocomplete="off" value="${esc(d.name)}" data-in="tr-f" data-f="name" placeholder="${t('Ex. : fer')}">
    <label class="lab" for="tr-d">${t('Dose, si tu veux la noter')}</label><input class="field" id="tr-d" maxlength="30" autocomplete="off" value="${esc(d.dose || '')}" data-in="tr-f" data-f="dose" placeholder="${t('Ex. : 1 comprimé')}">
    <p class="lab">${t('Quand')}</p><div class="chips" role="group" aria-label="${t('Quand')}">${TIMES.map((k) => `<button class="chip" data-a="tr-t" data-v="${k}" aria-pressed="${d.times.includes(k)}">${timeName(k)}</button>`).join('')}</div>
    <p class="lab">${t('Quels jours')}</p><div class="chips" role="group" aria-label="${t('Quels jours')}">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<button class="chip sm" data-a="tr-w" data-v="${n}" aria-pressed="${!d.days?.length || d.days.includes(n)}">${new Intl.DateTimeFormat(document.documentElement.lang || 'fr', { weekday: 'short' }).format(new Date(2024, 0, 1 + n, 12)).replace('.', '')}</button>`).join('')}</div>
    <p class="lab">${t('Certains jours du mois (facultatif)')}</p><div class="row trmd"><label>${t('du|jour')} <input class="field" id="tr-m1" type="number" inputmode="numeric" min="1" max="31" value="${sh.m ? sh.m[0] : d.md?.[0] ?? ''}" data-in="tr-md" data-i="0" data-on="change"></label><label>${t('au|jour')} <input class="field" id="tr-m2" type="number" inputmode="numeric" min="1" max="31" value="${sh.m ? sh.m[1] : d.md?.[1] ?? ''}" data-in="tr-md" data-i="1" data-on="change"></label></div>
    <label class="lab" for="tr-a">${t('Depuis le')}</label><input class="field" type="date" id="tr-a" max="${today()}" value="${d.from}" data-in="tr-f" data-f="from" data-on="change">
    <label class="lab" for="tr-z">${t('Jusqu\'au (facultatif)')}</label><input class="field" type="date" id="tr-z" min="${d.from}" value="${d.to || ''}" data-in="tr-f" data-f="to" data-on="change">
    ${sh.err ? `<p class="small" data-err style="color:var(--danger)">${sh.err}</p>` : ''}
    <div class="dfoot"><button class="btn" data-a="tr-save">${t('Enregistrer')}</button></div>
    ${x ? `<div class="center"><button class="link" style="color:var(--danger)" data-a="tr-del" data-id="${x.id}">${t('Supprimer ce traitement')}</button></div>` : ''}`;
});
const cur = () => S.sheets[S.sheets.length - 1];
onInput('tr-f', (el) => {
  const i = el as HTMLInputElement, f = el.dataset.f as 'name' | 'dose' | 'from' | 'to', d = cur().d as Treat;
  if (f === 'to' && !i.value) delete d.to; else if (i.value || f === 'name' || f === 'dose') d[f] = i.value;
  if (f === 'from' && d.to && d.to < d.from) delete d.to;
  if (i.type === 'date') render();
});
onInput('tr-md', (el) => {
  const sh = cur(), d = sh.d as Treat, m = (sh.m ||= [d.md?.[0] ?? '', d.md?.[1] ?? '']) as (string | number)[];
  const i = el as HTMLInputElement; m[Number(el.dataset.i)] = i.validity?.badInput ? '?' : i.value.trim(); // gardé tel quel : l'erreur se dit à l'enregistrement
  const [a, b] = m.map(Number), fine = (n: number) => Number.isInteger(n) && n >= 1 && n <= 31;
  if (fine(a) && fine(b)) d.md = [a, b]; else delete d.md;
});
on('tr-t', (el) => { const d = cur().d as Treat, k = el.dataset.v!; d.times = TIMES.filter((x) => (x === k ? !d.times.includes(k) : d.times.includes(x))); render(); });
on('tr-w', (el) => {
  const d = cur().d as Treat, n = Number(el.dataset.v), on = d.days?.length ? d.days : [0, 1, 2, 3, 4, 5, 6], nx = on.includes(n) ? on.filter((x) => x !== n) : [...on, n].sort();
  if (!nx.length) return;
  if (nx.length === 7) delete d.days; else d.days = nx;
  render();
});
on('tr-save', () => {
  const sh = cur(), d = sh.d as Treat;
  d.name = d.name.trim(); d.dose = d.dose?.trim() || undefined;
  sh.err = !d.name ? t('Donne un nom à ce traitement.') : !d.times.length ? t('Choisis au moins un moment de la journée.') : sh.m && !d.md && sh.m.some((v: string | number) => v !== '') ? t('Remplis les deux jours du mois, de 1 à 31, ou laisse-les vides.') : d.to && d.to < d.from ? t('La fin doit venir après le début.') : '';
  if (sh.err) { render(); return; }
  S.sheets.pop();
  commit((s) => { const xs = (s.settings.treat ||= []), i = xs.findIndex((x) => x.id === sh.id); if (i >= 0) { const o = xs[i], y = addDays(today(), -1); xs[i] = { ...d, id: sh.id, ...((o.times.join() !== d.times.join() || (o.days || []).join() !== (d.days || []).join() || (o.md || []).join() !== (d.md || []).join()) && o.from <= y && !(o.past || []).some((p) => p.to === y) ? { past: [...(o.past || []), { to: y, times: o.times, days: o.days, md: o.md }] } : {}) }; } else xs.push({ ...d, id: 't' + Date.now().toString(36) }); });
  if (cur()?.type !== 'treat') openSheet({ type: 'treat' });
  toast(t('C\'est noté.'));
});
on('tr-del', (el) => { S.sheets.pop(); if (cur()?.type !== 'treat') replaceSheet({ type: 'treat' }); undoable(t('Traitement supprimé.'), (s) => { const gone = list(s).find((x) => x.id === el.dataset.id)?.name || ''; s.settings.treat = list(s).filter((x) => x.id !== el.dataset.id); for (const d in s.days) if (s.days[d].tx?.[el.dataset.id!]) { const { [el.dataset.id!]: _, ...rest } = s.days[d].tx!; if (Object.keys(rest).length) s.days[d].tx = rest; else delete s.days[d].tx; if (IRON.test(gone) && s.days[d].feAuto && !Object.keys(rest).some((k) => IRON.test(list(s).find((x) => x.id === k)?.name || ''))) { s.days[d].meds = (s.days[d].meds || []).filter((m) => m !== 'iron'); if (!s.days[d].meds!.length) delete s.days[d].meds; delete s.days[d].feAuto; } } }); });

/** Pour le rapport : traitements en cours, ou finis depuis moins de 6 mois. */
export function reportTreat(): string {
  const T = today(), xs = list().filter((x) => !x.to || diff(x.to, T) < 183);
  if (!xs.length) return '';
  return `<h2>${t('Traitements notés')}</h2><ul>${xs.map((x) => { const n = taken(S.state, x, x.to && x.to < T ? x.to : T); return `<li>${esc(x.name)}${x.dose ? ` (${esc(x.dose)})` : ''}${colon()} ${x.times.map(timeName).join(', ').toLowerCase()}${rhythm(x)}, ${x.to ? t('du {a} au {b}', { a: fmtDM(x.from), b: fmtDM(x.to) }) : t('depuis le {d}', { d: fmtShort(x.from) })}${n.ok ? ` · ${dosesText(n)}` : ''}</li>`; }).join('')}</ul>`;
}

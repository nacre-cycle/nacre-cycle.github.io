// « Ma tension » (0.101, gratuit) : noter une mesure, savoir s'il faut appeler, montrer ses chiffres en consultation. Aucun diagnostic.
import { S, on, onInput, sheetView, commit, render, toast, undoable, replaceSheet } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { getLang, t, tn, fmtDM, fmtDMs, fmtShort, fmtTime, colon } from './i18n.ts';
import { telBtns } from './tel.ts';
import { srcHtml } from './content.ts';
import type { Day, State } from './model.ts';

/** Date et heure du téléphone, au format du champ (« 2026-12-22T08:30 »). */
const isoLocal = (ms: number) => { const d = new Date(ms), z = (n: number) => String(n).padStart(2, '0'); return `${String(d.getFullYear()).padStart(4, '0')}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; };
export interface Bp { t: number; s: number; d: number; p?: number }
/** « 12/8 » et « 120/80 » disent la même chose ; une saisie impossible est refusée. */
export function readBp(hi: string, lo: string): { s: number; d: number } | null {
  const n = (x: string) => { const v = parseFloat(x.trim().replace(',', '.')); return Number.isFinite(v) ? Math.round(v < 30 ? v * 10 : v) : NaN; };
  const s = n(hi), d = n(lo);
  return s >= 60 && s <= 260 && d >= 30 && d <= 160 && s - d >= 10 ? { s, d } : null;
}
export type BpLevel = 'sos' | 'call' | 'watch' | 'again' | 'high2' | 'high' | 'low' | 'ok';
/** Repère d'une mesure faite à la maison : 135/85 (ameli, NHS, AWMF) ; 130/80 au Brésil (directive de 2025). */
const home = (): [number, number] => (getLang() === 'pt' ? [130, 80] : [135, 85]);
/** Enceinte et les 6 semaines après une naissance : 135/85 se surveille, 140/90 fait appeler le jour même, 160/110 est une urgence. Sinon : 180/110 se remesure, puis se montre vite. */
export function bpLevel(x: { s: number; d: number }, birth: boolean): BpLevel {
  if (birth) return x.s >= 160 || x.d >= 110 ? 'sos' : x.s >= 140 || x.d >= 90 ? 'call' : x.s >= home()[0] || x.d >= home()[1] ? 'watch' : x.s < 90 || x.d < 50 ? 'low' : 'ok';
  return x.s >= 180 || x.d >= 110 ? 'again' : x.s >= 160 || x.d >= 100 ? 'high2' : x.s >= home()[0] || x.d >= home()[1] ? 'high' : x.s < 90 || x.d < 50 ? 'low' : 'ok';
}
/** Enceinte, ou dans les 6 semaines qui suivent une naissance ou la fin d'une grossesse. */
const nearBirth = (s: State, d = today()) => s.profile.mode === 'pregnancy' || (!!S.a?.lossAt && S.a.lossAt <= d && diff(S.a.lossAt, d) <= 42) || (!!s.profile.birth && s.profile.birth <= d && diff(s.profile.birth, d) <= 42);
/** Toutes les mesures, de la plus récente à la plus ancienne. */
export const bpAll = (s: State, span = 365): (Bp & { day: string })[] => { const from = addDays(today(), -span); return Object.keys(s.days).filter((d) => d >= from && d <= today() && s.days[d].bp?.length).flatMap((day) => s.days[day].bp!.filter((x) => x.t <= Date.now() + 6e4).map((x) => ({ ...x, day }))).sort((a, b) => b.t - a.t); };
const val = (x: { s: number; d: number }) => `${x.s}/${x.d}`;
const SIGNS = () => t('mal de tête violent, vue troublée, points brillants, douleur sous les côtes, gonflement soudain du visage ou des mains, essoufflement');
/** Ce que dit la dernière mesure. Deux mesures très hautes à quelques minutes d'écart comptent plus qu'une seule. */
const RANK = ['ok', 'low', 'watch', 'call', 'sos'];
function verdict(s: State, last: Bp & { day: string }, all: (Bp & { day: string })[], quiet = false, said: '' | 'preg' | 'post' = ''): string {
  // Enceinte ou juste après : une mesure plus basse quelques minutes plus tard n'efface pas l'appel à passer aujourd'hui.
  const nb = !!said || nearBirth(s, last.day), rk = (y: Bp) => RANK.indexOf(bpLevel(y, true)), x = nb ? all.filter((y) => last.t - y.t < 864e5).reduce((a, y) => (rk(y) > rk(a) && rk(y) >= 3 ? y : a), last) : last, then = x !== last ? `<p class="small">${t('Mesure suivante : {v}. Appelle quand même.', { v: val(last) })}</p>` : '';
  const l = bpLevel(x, nb), prev = all.find((y) => y.t < x.t && x.t - y.t < 36e5 && bpLevel(y, nb) === l);
  const card = (cls: string, title: string, txt: string, more = '') => `<section class="card glass alert ${cls} bpv" data-say>${quiet ? '' : `<p class="bpn">${val(x)}</p>`}<h3>${title}</h3>${quiet ? '' : then}<p class="muted" style="margin:0 0 10px">${txt}</p>${more}</section>`;
  const preg = said === 'preg' || (!said && s.profile.mode === 'pregnancy');
  if (l === 'sos') return card('', t('Très haute : appelle maintenant'), preg ? t('Enceinte, à partir de 160/110, il faut une prise en charge sans attendre. Appelle ta maternité ou le 15.') : t('Dans les semaines qui suivent une grossesse, à partir de 160/110, il faut une prise en charge sans attendre. Appelle ta maternité ou le 15.'), telBtns());
  if (l === 'call') return card('', t('Trop haute : appelle aujourd\'hui'), (preg ? t('Enceinte, à partir de 140/90, appelle ta maternité ou ta sage-femme le jour même.') : t('Dans les semaines qui suivent une grossesse, à partir de 140/90, appelle ta maternité ou ta sage-femme le jour même.')) + ' ' + t('Avec un de ces signes, appelle le 15 tout de suite : {x}.', { x: SIGNS() }), telBtns());
  if (l === 'again') return card('', prev ? t('Encore très haute') : t('Très haute : reprends la mesure'), (prev ? t('Deux mesures à ce niveau : demande un avis médical aujourd\'hui.') : t('Assieds-toi au calme cinq minutes, puis remesure. Si elle reste à ce niveau, demande un avis médical aujourd\'hui.')) + ' ' + t('Avec une douleur dans la poitrine, un essoufflement, un mal de tête violent, une vue troublée, une faiblesse d\'un côté ou du mal à parler : appelle le 15 ou le 112.'), telBtns());
  const ref = home().join('/'), oest = ['pill', 'patch', 'ring'].includes(s.profile.contra || '') ? ' ' + t('Avec une pilule combinée, un patch ou un anneau, dis-le vite à la personne qui te suit : ces méthodes ne conviennent pas avec une tension élevée.') : '';
  if (l === 'watch') return card('info', t('À surveiller'), t('Repose-toi cinq minutes et remesure. Si elle reste à {v} ou plus, parles-en vite à la personne qui te suit, et mesure-la chaque jour en attendant.', { v: ref }) + ' ' + t('Avec un de ces signes, appelle le 15 tout de suite : {x}.', { x: SIGNS() }));
  if (l === 'high2') return card('', t('Haute'), t('Assieds-toi au calme cinq minutes, puis remesure. Si elle reste à 160/100 ou plus, prends rendez-vous dans les jours qui viennent.') + oest + ' ' + t('Avec une douleur dans la poitrine, un essoufflement, un mal de tête violent, une vue troublée, une faiblesse d\'un côté ou du mal à parler : appelle le 15 ou le 112.'));
  if (l === 'high') return card('info', t('Un peu haute'), t('Une seule mesure ne suffit pas à conclure : le stress, le café ou l\'effort la font monter. Remesure sur trois jours. Si la moyenne reste à {v} ou plus, prends rendez-vous.', { v: ref }) + oest);
  if (l === 'low') return card('info', t('Plutôt basse'), t('C\'est souvent sans gravité, surtout si tu te sens bien. Lève-toi doucement et bois. Avec des malaises répétés, demande un avis médical ; avec un saignement abondant ou une perte de connaissance, appelle le 15 ou le 112.'));
  return card('info ok', t('Dans les repères'), nb ? t('Garde tes rendez-vous de suivi, et appelle même avec un bon chiffre si tu as un de ces signes : {x}.', { x: SIGNS() }) : t('En dessous de {v}, le repère pour une mesure à la maison.', { v: ref }));
}
/** Moyenne sur les 7 derniers jours où il y a des mesures ; il en faut au moins trois. */
export function bpMean(xs: Bp[]): { s: number; d: number; n: number } | null {
  if (xs.length < 3) return null;
  const m = (k: 's' | 'd') => Math.round(xs.reduce((n, x) => n + x[k], 0) / xs.length);
  return { s: m('s'), d: m('d'), n: xs.length };
}
function chart(xs: (Bp & { day: string })[], nb: boolean): string {
  const ys = [...xs].reverse(), W = 300, H = 130, from = ys[0].t, span = Math.max(1, ys[ys.length - 1].t - from), hi = Math.max(...ys.map((x) => x.s), 150), lo = Math.min(...ys.map((x) => x.d), 60);
  const X = (ms: number) => 12 + ((ms - from) / span) * (W - 24), Y = (v: number) => 12 + ((hi - v) / (hi - lo)) * (H - 34), lim: number[] = nb ? [140, 90] : home();
  const x1 = 18 + 6 * Math.max(t('Haut').length, t('Bas').length); // la ligne de repère commence après l'étiquette
  const row = (k: 's' | 'd', c: string) => `<path d="${ys.map((x, i) => `${i ? 'L' : 'M'}${X(x.t).toFixed(1)},${Y(x[k]).toFixed(1)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="2"${k === 'd' ? ' stroke-dasharray="5 3"' : ''}/><text x="12" y="${(Y(ys[0][k]) - 7).toFixed(1)}" font-size="10" fill="var(--ink2)">${k === 's' ? t('Haut') : t('Bas')}</text>${ys.map((x) => `<circle cx="${X(x.t).toFixed(1)}" cy="${Y(x[k]).toFixed(1)}" r="2.6" fill="${c}"/>`).join('')}`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${t('Courbe de tension')}${colon()} ${tn(ys.length, '{n} mesure', '{n} mesures')}, ${fmtDM(ys[0].day)} – ${fmtDM(ys[ys.length - 1].day)}. ${t('Dernière : {v}. La plus haute : {w}.', { v: val(ys[ys.length - 1]), w: val(ys.reduce((a, x) => (x.s > a.s ? x : a))) })}">${lim.map((v) => `<line x1="${x1}" x2="${W - 12}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--ink3)" stroke-dasharray="3 4" opacity=".6"/><text x="${W - 12}" y="${(Y(v) - 3).toFixed(1)}" font-size="10" text-anchor="end" fill="var(--ink3)">${v}</text>`).join('')}${row('s', 'var(--rose)')}${row('d', 'var(--lilac)')}<text x="12" y="${H - 4}" font-size="10" fill="var(--ink3)">${fmtDM(ys[0].day)}</text><text x="${W - 12}" y="${H - 4}" font-size="10" text-anchor="end" fill="var(--ink3)">${fmtDM(ys[ys.length - 1].day)}</text></svg>`;
}
/** Une mesure haute saisie après coup : dite tout de suite, même si une mesure plus récente est bonne. */
function pastHigh(s: State, x: (Bp & { day: string }) | undefined, all: (Bp & { day: string })[]): string {
  if (!x || Date.now() - x.t < 864e5 || !['sos', 'call', 'again', 'high2'].includes(bpLevel(x, nearBirth(s, x.day)))) return '';
  if (diff(x.day, today()) <= 7 || nearBirth(s)) return `<p class="small" style="margin:12px 2px 0"><b>${t('Mesure du {d}', { d: fmtDMs(x.day) })}</b> · ${t('Remesure aussi maintenant.')}</p>${verdict(s, x, all.filter((y) => y.t <= x.t))}`;
  return `<section class="card glass alert bpv" data-say><p class="bpn">${val(x)}</p><h3>${t('Cette mesure était haute')}</h3><p class="muted" style="margin:0 0 10px">${t('Remesure ta tension aujourd\'hui, et montre ce chiffre à la personne qui te suit.')}</p></section>`;
}
sheetView('bp', (sh) => {
  const s = S.state, all = bpAll(s), last = all[0], fresh = last && Date.now() - last.t < 864e5, nb = nearBirth(s), week = all.filter((x) => diff(x.day, today()) < 7), m = bpMean(week), show = all.slice(0, sh.all ? 200 : 6);
  const f = (id: string, k: string, label: string, ph: string) => `<label class="lab" for="${id}">${label}<input class="field" id="${id}" inputmode="decimal" autocomplete="off" maxlength="9" placeholder="${ph}" value="${esc(sh[k] || '')}" data-in="bp-f" data-k="${k}"${sh.err && !sh.errAt && k !== 'p' ? ' aria-invalid="true" aria-describedby="bp-e"' : ''}></label>`;
  return `<h2>${t('Ma tension')}</h2><p class="muted">${t('Note tes mesures et montre-les en consultation. Nacre ne pose pas de diagnostic.')}</p>
    <div class="bpf">${f('bp-s', 's', t('Haut'), '120')}${f('bp-d', 'd', t('Bas'), '80')}${f('bp-p', 'p', t('Pouls'), '–')}</div>
    ${sh.err ? `<p class="small" id="bp-e" data-err style="color:var(--danger)">${sh.err}</p>` : ''}
    <details class="hmore"><summary>${t('Mesure prise plus tôt ?')}</summary><input class="field" type="datetime-local" id="bp-at" max="${isoLocal(Date.now())}" value="${esc(sh.at || '')}" data-in="bp-f" data-k="at" aria-label="${t('Date et heure de la mesure')}"${sh.errAt ? ' aria-invalid="true" aria-describedby="bp-e"' : ''} style="margin:4px 0 12px"></details>
    <button class="btn" data-a="bp-add">${t('Noter la mesure')}</button>
    ${sh.last ? pastHigh(s, all.find((x) => x.t === sh.last), all) : ''}
    ${fresh ? verdict(s, last, all) : ''}
    ${m ? `<section class="card glass"><h3>${t('Moyenne sur 7 jours')}</h3><p class="bpn">${val(m)}</p><p class="small" style="margin:0">${tn(m.n, 'Sur {n} mesure.', 'Sur {n} mesures.')} ${!nb && !(fresh && bpLevel(last, false) === 'again') && (m.s >= home()[0] || m.d >= home()[1]) ? t('Le repère à la maison est {v} : prends rendez-vous.', { v: home().join('/') }) : nb && (m.s >= home()[0] || m.d >= home()[1]) ? t('Cette semaine, montre cette moyenne à la personne qui te suit.') : ''}</p></section>` : ''}
    ${all.length > 1 ? `<section class="card glass"><h3>${t('Courbe')}</h3>${chart(all.slice(0, 60), nb)}</section>` : ''}
    ${all.length ? `<p class="section-title" role="heading" aria-level="3">${t('Mes mesures')}</p><section class="list glass">${show.map((x) => `<div class="li"><span class="lt"><b>${val(x)}</b><small>${fmtDMs(x.day)} · ${fmtTime(x.t)}${x.p ? ` · ${t('pouls {n}', { n: x.p })}` : ''}</small></span><button class="iconbtn" data-a="bp-del" data-d="${x.day}" data-t="${x.t}" aria-label="${t('Supprimer la mesure {v}', { v: val(x) })}, ${fmtDMs(x.day)} ${fmtTime(x.t)}">${icon('trash', 18)}</button></div>`).join('')}</section>${all.length > show.length ? `<button class="link" data-a="bp-all">${t('Voir toutes les mesures')}</button>` : ''}` : ''}
    <details class="card glass bpt"><summary>${t('Bien mesurer')}</summary><ul class="small"><li>${t('Assieds-toi au calme cinq minutes avant, le dos soutenu, les pieds à plat.')}</li><li>${t('Pas de café, de tabac, de sport ni de repas dans la demi-heure qui précède.')}</li><li>${t('Brassard sur le bras nu, à hauteur du cœur. Ne parle pas pendant la mesure.')}</li><li>${t('Pour une moyenne fiable : trois mesures le matin et trois le soir, pendant trois jours, à une ou deux minutes d\'écart.')}</li><li>${t('Préfère un appareil de bras validé. Une montre ne suffit pas.')}</li></ul></details>${srcHtml('bp')}`;
});
const cur = () => S.sheets[S.sheets.length - 1];
onInput('bp-f', (el) => { cur()[el.dataset.k!] = (el as HTMLInputElement).value; });
on('bp-add', () => {
  const sh = cur(), pair = String(sh.s || '').match(/^\s*([\d.,]+)\s*[/ -]\s*([\d.,]+)\s*$/), r = pair && !sh.d ? readBp(pair[1], pair[2]) : readBp(sh.s || '', sh.d || ''), p = Math.round(Number(sh.p));
  sh.errAt = false;
  if (!r) { sh.err = t('Écris les deux chiffres, par exemple 120 et 80 (ou 12 et 8).'); render(); return; }
  // Date tapée sans l'heure : le champ rend une valeur vide, ce n'est pas « maintenant ».
  if (!sh.at && (document.getElementById('bp-at') as HTMLInputElement | null)?.validity?.badInput) { sh.errAt = true; sh.err = t('Complète la date et l\'heure de la mesure.'); render(); return; }
  const at = freeAt(sh.at ? new Date(sh.at).getTime() : Date.now()), ok = Number.isFinite(at) && at <= Date.now() + 6e4 && at > Date.now() - 367 * 864e5 && isoLocal(at).slice(0, 10) >= addDays(today(), -365);
  if (!ok) { sh.errAt = true; sh.err = t('Vérifie la date : elle doit être passée, et de moins d\'un an.'); render(); return; }
  sh.err = sh.s = sh.d = sh.p = sh.at = '';
  sh.last = at;
  add(r, p >= 30 && p <= 220 ? p : undefined, at);
  toast(t('C\'est noté.'));
});
on('bp-all', () => { cur().all = true; render(); });
on('bp-del', (el) => undoable(t('Mesure supprimée.'), (s) => {
  const k = el.dataset.d!, d: Day = { ...s.days[k] };
  d.bp = (d.bp || []).filter((x) => x.t !== Number(el.dataset.t)); d.u = Date.now();
  if (!d.bp.length) delete d.bp;
  if (Object.keys(d).some((q) => q !== 'u')) s.days[k] = d; else delete s.days[k];
}));
/** L'heure sert d'identifiant : deux mesures de la même minute sont décalées d'une seconde. */
const freeAt = (at: number) => { const T = isoLocal(at).slice(0, 10), used = new Set((S.state.days[T]?.bp || []).map((x) => x.t)); while (used.has(at)) at += 1000; return at; };
const add = (r: { s: number; d: number }, p?: number, at = Date.now()) => commit((s) => { const T = isoLocal(at).slice(0, 10), d: Day = { ...(s.days[T] || {}) }; d.bp = [...(d.bp || []), { t: at, ...r, ...(p ? { p } : {}) }].sort((x, y) => x.t - y.t); d.u = Date.now(); s.days[T] = d; });
/** Dans « Dis-le » : la même réponse que la fiche, et un bouton pour noter la mesure. */
export function bpSay(r: { s: number; d: number }, said: '' | 'preg' | 'post' = ''): string {
  const x = { t: Date.now(), ...r, day: today() };
  return verdict(S.state, x, [x, ...bpAll(S.state, 1)], false, said) + `<button class="btn" data-a="bp-say" data-s="${r.s}" data-d="${r.d}">${t('Noter la mesure')}</button>`;
}
on('bp-say', (el) => { add({ s: Number(el.dataset.s), d: Number(el.dataset.d) }); replaceSheet({ type: 'bp' }); toast(t('C\'est noté.')); });
/** Pour « Quand consulter ? » : la dernière mesure qui demande un avis, ou une moyenne haute. */
export function bpFlag(s: State): { title: string; why: string } | null {
  const all = bpAll(s, 7), nb = nearBirth(s), bad = all.find((x) => (nb ? ['sos', 'call'] : ['again', 'high2']).includes(bpLevel(x, nb))), m = bpMean(all);
  if (bad) return { title: t('Tension élevée'), why: t('{v}, le {d}.', { v: val(bad), d: fmtDM(bad.day) }) };
  return m && (m.s >= home()[0] || m.d >= home()[1]) ? { title: t('Tension élevée'), why: t('Moyenne de {v} sur 7 jours.', { v: val(m) }) } : null;
}
/** Accueil : seulement si la dernière mesure, de moins d'un jour, demande d'appeler. */
export function bpCard(): string {
  const all = bpAll(S.state, 1), x = all[0];
  const nb = !!x && nearBirth(S.state, x.day);
  if (!x || Date.now() - x.t > 864e5 || !(nb ? all.some((y) => x.t - y.t < 864e5 && ['sos', 'call'].includes(bpLevel(y, true))) : bpLevel(x, false) === 'again')) return '';
  return verdict(S.state, x, all, S.state.settings.discreet).replace('</section>', `<button class="link" data-a="open" data-sheet="bp">${t('Mes mesures')}</button></section>`);
}
/** Pour le rapport de consultation. */
export function reportBp(): string {
  const all = bpAll(S.state, 183), m = bpMean(all);
  if (!all.length) return '';
  const top = all.reduce((a, x) => (x.s > a.s ? x : a));
  return `<h2>${t('Tension mesurée à la maison')}</h2><p>${tn(all.length, '{n} mesure sur 6 mois', '{n} mesures sur 6 mois')}${m ? ` · ${t('moyenne {v}', { v: val(m) })}` : ''} · ${t('la plus haute : {v}, le {d}', { v: val(top), d: fmtShort(top.day) })}</p><p>${all.slice(0, 12).map((x) => `${fmtDM(x.day)} ${fmtTime(x.t)}${colon()} ${val(x)}${x.p ? ` (${x.p})` : ''}`).join(' · ')}</p>`;
}

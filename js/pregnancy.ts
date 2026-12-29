// Grossesse et premiers mois (0.101) : semaine par semaine, aliments, valise, souhaits pour la naissance, carnet du bébé.
import { obj, type Obj } from './obj.ts';
import { S, dropUndo, on, onInput, sheetView, commit, render, replaceSheet, toast, undoable } from './app.ts';
import { addDays, diff, esc, iso, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtNum, fmtDM, fmtTime, colon } from './i18n.ts';
import { content, mdLine, srcHtml } from './content.ts';
import type { Analysis } from './cycles.ts';
import type { Day } from './model.ts';
import * as store from './store.ts';

const top = () => S.sheets[S.sheets.length - 1];
interface Week { size: string; len: number | null; wt: number | null; baby: string; body: string; tip: string }
const weeks = (): Record<string, Week> => content()?.preg?.weeks || {};
const measure = (w: Week) => [w.len ? t('{n} cm', { n: fmtNum(w.len) }) : '', w.wt ? (w.wt >= 1000 ? t('{n} kg', { n: fmtNum(Math.round(w.wt / 100) / 10) }) : t('{n} g', { n: w.wt })) : ''].filter(Boolean).join(' · ');
const up = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** La perle à l'échelle (0.109) : le cercle en pointillés est la taille à terme, la perle celle de la semaine. */
const TERM = 51;
const scale = (n: number) => { const l = weeks()[n]?.len; return l ? Math.min(1, Math.max(0.05, l / TERM)) : Math.min(1, 0.05 + n / 42); };
const pearl = (n: number, cls = '') => `<span class="pwk-c${cls}" aria-hidden="true" style="--s:${scale(n).toFixed(3)}">${cls && n > 4 && n !== 20 ? `<em style="--s:${scale(n - 1).toFixed(3)}"></em>` : ''}<i></i></span>`;
/** Une règle de 0 à 50 cm, avec la longueur de la semaine. */
const ruler = (len: number | null) => (len ? `<svg class="pw-r" viewBox="0 0 220 30" width="220" height="30" aria-hidden="true"><path d="M10 12h200" stroke="var(--ink3)" stroke-opacity=".5" stroke-width="1.2"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${10 + i * 20} ${i % 2 ? 9 : 7}v${i % 2 ? 6 : 10}" stroke="var(--ink3)" stroke-opacity=".5" stroke-width="1.2"/>`).join('')}${[0, 10, 20, 30, 40, 50].map((v) => `<text x="${10 + v * 4}" y="28" font-size="8.5" text-anchor="middle" fill="var(--ink3)">${v}</text>`).join('')}<path d="M10 12h${Math.min(200, len * 4).toFixed(1)}" stroke="var(--rose)" stroke-width="3.5" stroke-linecap="round"/><circle cx="${(10 + Math.min(200, len * 4)).toFixed(1)}" cy="12" r="5" fill="var(--rose)" stroke="var(--bg)" stroke-width="2"/></svg>` : '');

/** Carte de l'accueil : la semaine en cours, en bref. */
export function babyWeek(a: Analysis): string {
  const n = a.pregnancyWeek, w = n ? weeks()[n] : null;
  if (!n || !w) return '';
  return `<button class="card glass pwk" data-a="open" data-sheet="pregweek" data-w="${n}">${pearl(n)}<span class="lt"><small>${t('Ton bébé cette semaine')}</small><b>${esc(up(w.size))}</b><small>${measure(w)}</small></span>${icon('chev', 18, 'chev')}</button>`;
}
const nav = (act: string, prev: string, next: string, title: string, sub: string, okP: boolean, okN: boolean, lp: string, ln: string) =>
  `<div class="shead"><button class="iconbtn" data-a="${act}" data-v="${prev}" ${okP ? '' : 'disabled style="opacity:.3"'} aria-label="${lp}">${icon('left')}</button><h2 class="center" style="font-size:18px">${title}<small class="pw-d">${sub}</small></h2><button class="iconbtn" data-a="${act}" data-v="${next}" ${okN ? '' : 'disabled style="opacity:.3"'} aria-label="${ln}">${icon('right')}</button></div>`;
sheetView('pregweek', (sh) => {
  const now = S.a.pregnancyWeek || 0, n = Math.min(41, Math.max(4, Number(sh.w) || now || 4)), w = weeks()[n], ref = S.a.pregRef;
  if (!w) return `<h2>${t('Semaine par semaine')}</h2><p class="muted">${t('Rien à lire pour l\'instant.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  return `${nav('pw-go', String(n - 1), String(n + 1), t('Semaine {n}', { n }), n === now ? t('En ce moment') : ref ? t('à partir du {d}', { d: fmtDM(addDays(ref, n * 7)) }) : '', n > 4, n < 41, t('Semaine précédente'), t('Semaine suivante'))}
    <div class="pw-hero">${pearl(n, ' big')}<b>${esc(up(w.size))}</b><small>${measure(w)}</small>${ruler(w.len)}<small class="pw-k">${w.len ? (n < 20 ? t('Mesuré de la tête aux fesses.') : t('Mesuré de la tête aux talons.')) + ' ' : ''}${t('Le cercle en pointillés : la taille à terme.')}</small></div>
    <h3>${icon('baby', 18)}${t('Ton bébé')}</h3><p>${mdLine(w.baby)}</p>
    <h3>${icon('heart', 18)}${t('Toi')}</h3><p>${mdLine(w.body)}</p>
    <h3>${icon('check', 18)}${t('Cette semaine')}</h3><p>${mdLine(w.tip)}</p>
    ${n !== now && now >= 4 && now <= 41 ? `<button class="btn soft" data-a="pw-go" data-v="${now}">${t('Revenir à ma semaine')}</button>` : ''}
    ${now >= 42 ? `<p class="small" style="color:var(--danger)"><b>${t('Le terme est dépassé')}.</b> ${t('Appelle ta maternité aujourd\'hui, même si tu as un rendez-vous prévu.')}</p>` : ''}
    <p class="small">${t('Semaines comptées depuis tes dernières règles. Repères moyens : chaque grossesse est différente, ton suivi médical fait référence.')}</p>
    <p class="small" style="color:var(--danger)">${t('Saignement, douleur forte, perte de liquide, fièvre, maux de tête qui durent, vue troublée, gonflement soudain ou bébé qui bouge moins : appelle ta maternité ou le 15 sans attendre. Avant 37 semaines, fais de même pour des contractions régulières, des douleurs comme des règles ou un mal de dos inhabituel.')}</p>${srcHtml('preg_weeks')}`;
});
on('pw-go', (el) => replaceSheet({ type: 'pregweek', w: Number(el.dataset.v) }));

/* ---------- Après la naissance, période par période ---------- */
interface After { from: number; to: number; t: string; body: string; mind: string; baby: string; todo: string; watch: string }
const afters = (): After[] => content()?.after?.weeks || [];
const born = () => { const p = S.state.profile, n = p.mode === 'postpartum' && p.birth && !p.loss ? diff(p.birth, today()) : -1; return n >= 0 && n <= 365 ? n : -1; };
export function afterCard(): string {
  const n = born(), x = n < 0 ? null : afters().find((y) => n >= y.from && n <= y.to);
  return x ? `<button class="card glass pwk" data-a="open" data-sheet="after">${pearl(40)}<span class="lt"><small>${t('Après la naissance, étape par étape')}</small><b>${esc(x.t)}</b></span>${icon('chev', 18, 'chev')}</button>` : '';
}
sheetView('after', (sh) => {
  const xs = afters(), n = born(), now = xs.findIndex((y) => n >= y.from && n <= y.to), i = Math.min(xs.length - 1, Math.max(0, sh.i !== undefined ? Number(sh.i) : now)), x = xs[i];
  if (!x) return `<h2>${t('Après la naissance')}</h2><p class="muted">${t('Rien à lire pour l\'instant.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const when = x.to < 56 ? t('jours {a} à {b}', { a: x.from, b: x.to }) : x.from < 84 ? t('semaines {a} à {b}', { a: Math.floor(x.from / 7), b: Math.ceil((x.to + 1) / 7) }) : t('mois {a} à {b}', { a: Math.round(x.from / 30), b: Math.round(x.to / 30) });
  const row = (ic: string, title: string, txt: string) => `<h3>${icon(ic, 18)}${title}</h3><p>${mdLine(txt)}</p>`;
  return `${nav('af-go', String(i - 1), String(i + 1), esc(x.t), i === now ? t('En ce moment') : when, i > 0, i < xs.length - 1, t('Étape précédente'), t('Étape suivante'))}
    ${row('heart', t('Ton corps'), x.body)}${row('smile', t('Ton moral'), x.mind)}${row('baby', t('Ton bébé'), x.baby)}${row('check', t('À penser'), x.todo)}
    <div class="prose"><p class="call urg">${mdLine(x.watch)}</p></div>
    <button class="btn soft" data-a="open" data-sheet="info" data-page="afterbirth">${t('Après l\'accouchement : quand appeler')}</button>
    <p class="small">${t('Des repères moyens : chaque naissance, chaque corps et chaque bébé vont à leur rythme.')}</p>${srcHtml('after_weeks')}`;
});
on('af-go', (el) => replaceSheet({ type: 'after', i: Number(el.dataset.v) }));

/* ---------- Puis-je en manger ? ---------- */
interface Food { n: string; ok: 'yes' | 'care' | 'no'; why: string }
const flat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const OK = () => ({ yes: t('Oui'), care: t('Avec précaution'), no: t('À éviter') });
sheetView('food', (sh) => {
  const q = flat(String(sh.q || '').trim()), f = sh.f as string | undefined, lab = OK();
  const xs = ((content()?.preg?.food || []) as Food[]).filter((x) => (!q || flat(x.n).includes(q)) && (!f || x.ok === f));
  return `<h2>${t('Puis-je en manger ?')}</h2><p class="muted">${t('Enceinte, quelques aliments demandent une précaution. La plupart restent permis.')}</p>
    <input class="field" type="search" id="fd-q" maxlength="40" autocomplete="off" aria-label="${t('Chercher un aliment')}" placeholder="${t('Chercher : fromage, sushi, café…')}" value="${esc(sh.q || '')}" data-in="fd-q">
    <div class="libchips">${[['', t('Tout')], ...Object.entries(lab)].map(([k, l]) => `<button class="chip sm" data-a="fd-f" data-v="${k}" aria-pressed="${(f || '') === k}">${l}</button>`).join('')}</div>
    ${q ? `<p class="sr" data-say>${tn(xs.length, '{n} résultat', '{n} résultats')}</p>` : ''}${xs.length ? `<section class="list glass" style="margin-top:12px">${xs.map((x) => `<div class="li"><span class="lt"><b>${esc(x.n)}</b><small>${mdLine(x.why)}</small></span><span class="fd-s ${x.ok}">${lab[x.ok]}</span></div>`).join('')}</section>` : `<p class="muted">${t('Pas dans la liste. Dans le doute, demande à ta sage-femme ou en pharmacie.')}</p>`}
    <p class="small">${t('Lave-toi les mains, lave les fruits et légumes, cuis bien viandes et poissons : ces trois gestes réduisent beaucoup les risques.')}</p>${srcHtml('preg_food')}`;
});
onInput('fd-q', (el) => { top().q = (el as HTMLInputElement).value; render(); });
on('fd-f', (el) => { top().f = el.dataset.v || undefined; render(); });

/* ---------- Valise de maternité ---------- */
sheetView('bag', () => {
  const c = content()?.preg?.bag || {}, b = S.state.settings.bag || { done: [], own: [] };
  const groups: [string, string, string[]][] = [['me', t('Pour toi'), c.me || []], ['baby', t('Pour le bébé'), c.baby || []], ['papers', t('Papiers'), c.papers || []]];
  const ids = [...groups.flatMap(([k, , xs]) => xs.map((_, i) => k + i)), ...b.own.map((x) => 'o:' + x)], n = ids.filter((k) => b.done.includes(k)).length;
  const row = (k: string, l: string, del = '') => `<div class="ckr"><button class="ck" role="checkbox" aria-checked="${b.done.includes(k)}" data-a="bag-tog" data-v="${esc(k)}"><i aria-hidden="true">${icon('check', 14)}</i><span>${esc(l)}</span></button>${del}</div>`;
  return `<h2>${t('Ma valise')}</h2><p class="muted">${t('À préparer vers le 8e mois. Ta maternité donne souvent sa propre liste : elle passe avant celle-ci.')}</p>
    <div class="pth-b" aria-hidden="true"><i style="width:${ids.length ? Math.round((n / ids.length) * 100) : 0}%"></i></div><p class="small">${t('{a} sur {b} prêts', { a: n, b: ids.length })}</p>
    ${groups.map(([k, l, xs]) => (xs.length ? `<h3>${l}</h3>${xs.map((x, i) => row(k + i, x)).join('')}` : '')).join('')}
    <h3>${t('Ajouté par toi')}</h3>${b.own.map((x) => row('o:' + x, x, `<button class="iconbtn sm" data-a="bag-del" data-v="${esc(x)}" aria-label="${t('Retirer')} ${esc(x)}">${icon('close', 16)}</button>`)).join('')}
    <div class="row"><input class="field" id="bag-n" maxlength="60" data-enter="bag-add" aria-label="${t('Ajouter')}" placeholder="${t('Ex. : chargeur')}"><button class="btn small-btn" data-a="bag-add">${t('Ajouter')}</button></div>${srcHtml('preg_bag')}
    <button class="btn soft" data-a="sheet-close" style="margin-top:14px">${t('Terminé')}</button>`;
});
on('bag-tog', (el) => commit((s) => { const b = (s.settings.bag ||= { done: [], own: [] }), v = el.dataset.v!; b.done = b.done.includes(v) ? b.done.filter((x) => x !== v) : [...b.done, v]; }));
on('bag-add', () => { const i = document.getElementById('bag-n') as HTMLInputElement | null, v = i?.value.trim(); if (!v) return; i!.value = ''; commit((s) => { const b = (s.settings.bag ||= { done: [], own: [] }); if (!b.own.includes(v) && b.own.length < 40) b.own.push(v); }); });
on('bag-del', (el) => undoable(t('Retiré de la liste.'), (s) => { const b = s.settings.bag; if (!b) return; b.own = b.own.filter((x) => x !== el.dataset.v); b.done = b.done.filter((x) => x !== 'o:' + el.dataset.v); }));

/* ---------- Mes souhaits pour la naissance ---------- */
interface BQ { q: string; opts: string[] }
const bqs = (): BQ[] => content()?.preg?.birthplan || [];
const planText = () => { const p = S.state.settings.birthplan || { a: {} }; return bqs().map((x, i) => { const v = (p.a[i] || []).map((k) => x.opts[k]).filter(Boolean); return v.length ? `${x.q}\n${v.map((y) => '- ' + y).join('\n')}` : ''; }).filter(Boolean).concat(p.note ? [p.note] : []).join('\n\n'); };
sheetView('birthplan', () => {
  const p = S.state.settings.birthplan || { a: {} };
  return `<h2>${t('Mes souhaits pour la naissance')}</h2><p class="muted">${t('Coche ce qui compte pour toi, puis partage-le avec l\'équipe. Ce sont des souhaits : le jour J, tout peut s\'adapter, et tu peux changer d\'avis.')}</p>
    ${bqs().map((x, i) => `<h3>${esc(x.q)}</h3><div class="chips">${x.opts.map((o, k) => `<button class="chip wrapc" data-a="bp" data-i="${i}" data-v="${k}" aria-pressed="${!!p.a[i]?.includes(k)}">${esc(o)}</button>`).join('')}</div>`).join('')}
    <h3>${t('Autre chose à dire')}</h3><textarea class="field" id="bp-n" maxlength="1500" data-in="bp-n" aria-label="${t('Autre chose à dire')}">${esc(p.note || '')}</textarea>
    <div class="dfoot"><button class="btn" data-a="bp-share">${icon('share', 20)} ${t('Partager ou copier')}</button></div>`;
});
on('bp', (el) => commit((s) => { const p = (s.settings.birthplan ||= { a: {} }), i = el.dataset.i!, v = Number(el.dataset.v), xs = p.a[i] || []; p.a[i] = xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v].sort((x, y) => x - y); if (!p.a[i].length) delete p.a[i]; }));
// La note s'enregistre sans réafficher l'écran (pour ne pas gêner la frappe).
onInput('bp-n', (el) => { dropUndo(); (S.state.settings.birthplan ||= { a: {} }).note = (el as HTMLTextAreaElement).value; store.save(S.state); });
on('bp-share', async () => {
  const body = planText();
  if (!body) { toast(t('Coche d\'abord ce qui compte pour toi.')); return; }
  const text = `${t('Mes souhaits pour la naissance')}\n\n${body}`;
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e: any) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast(t('Copié.')); } catch { toast(t('Copie impossible sur ce navigateur.')); }
});

/* ---------- Carnet du bébé : tétées, biberons, couches, sommeil ---------- */
type B = NonNullable<Day['baby']>[number];
const FEED = ['l', 'r', 'bo'], TIMED = ['l', 'r', 'sleep'];
const babyDay = (d: string): B[] => S.state.days[d]?.baby || [];
const edit = (s: typeof S.state, d: string, fn: (xs: B[]) => B[]) => { const x: Day = { ...(s.days[d] || {}) }, l = fn([...(x.baby || [])]).sort((a, b) => a.t - b.t); if (l.length) x.baby = l; else delete x.baby; x.u = Date.now(); if (Object.keys(x).some((k) => k !== 'u')) s.days[d] = x; else delete s.days[d]; };
const bLabel = (k: string) => ({ l: t('Sein gauche'), r: t('Sein droit'), bo: t('Biberon'), wet: t('Couche mouillée'), dirty: t('Selle'), sleep: t('Sommeil') } as Record<string, string>)[k];
const dur = (ms: number) => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? t('{n} min', { n: m }) : t('{h} h {m}', { h: Math.floor(m / 60), m: String(m % 60).padStart(2, '0') }); };
/** Un repas peut se prendre aux deux seins, ou finir au biberon : moins de 30 minutes entre les deux, c'est le même. */
export function meals(xs: B[]): number { let n = 0, end = -Infinity; for (const x of xs.filter((y) => FEED.includes(y.k)).sort((p, q) => p.t - q.t)) { if (x.t - end > 18e5) n++; end = Math.max(end, x.e || x.t); } return n; }
/** Sommeil d'un jour : une nuit à cheval sur minuit compte pour les deux jours. */
export function sleptOn(d: string): number {
  const a = new Date(d + 'T00:00').getTime(), b = new Date(addDays(d, 1) + 'T00:00').getTime();
  return [...babyDay(addDays(d, -1)), ...babyDay(d)].filter((x) => x.k === 'sleep' && x.e).reduce((n, x) => n + Math.max(0, Math.min(b, x.e!) - Math.max(a, x.t)), 0);
}
/** Accueil, les six premiers mois : les gestes qu'on note dix fois par jour. */
export function babyQuick(): string {
  const p = S.state.profile, n = p.mode === 'postpartum' && p.birth && !p.loss ? diff(p.birth, today()) : -1;
  if (n < 0 || n > 183) return '';
  const run = S.state.settings.babyRun, last = [...babyDay(addDays(today(), -1)), ...babyDay(today())].filter((x) => FEED.includes(x.k)).pop();
  const b = (k: string, l: string) => `<button class="chip" data-a="${k === 'bo' ? 'open' : 'bb'}" ${k === 'bo' ? 'data-sheet="baby" data-bo="1"' : `data-k="${k}"`}${TIMED.includes(k) ? ` aria-pressed="${run?.k === k}"` : ''}>${l}</button>`;
  return `<section class="card glass"><div class="row between"><b>${t('Carnet du bébé')}</b><button class="link" data-a="open" data-sheet="baby">${t('Voir')}</button></div>
    <p class="small" style="margin:2px 0 10px">${last ? t('Dernier repas il y a {t}', { t: dur(Date.now() - (last.e || last.t)) }) : t('Touche pour noter')}</p><div class="chips">${b('l', bLabel('l'))}${b('r', bLabel('r'))}${b('bo', bLabel('bo'))}${b('wet', bLabel('wet'))}${b('dirty', bLabel('dirty'))}${b('sleep', bLabel('sleep'))}</div></section>`;
}
/** Tétée ou sommeil en cours : visible sur l'accueil, pour ne pas l'oublier. */
export function babyRunCard(): string {
  const run = S.state.settings.babyRun;
  return run ? `<section class="card glass alert info"><b>${bLabel(run.k)}</b><p class="small" style="margin:4px 0 8px">${t('Commencé à {h}', { h: fmtTime(run.t) })} · ${dur(Date.now() - run.t)}</p><div class="row"><button class="link" data-a="bb" data-k="${run.k}">${t('Terminer')}</button><button class="link" style="color:var(--ink2)" data-a="open" data-sheet="baby">${t('Carnet du bébé')}</button></div></section>` : '';
}
sheetView('baby', (sh) => {
  const T = today(), d: string = sh.d || T, run = S.state.settings.babyRun, xs = babyDay(d), feeds = meals(xs), wet = xs.filter((x) => x.k === 'wet').length, dirty = xs.filter((x) => x.k === 'dirty').length;
  const slept = sleptOn(d), ml = xs.reduce((a, x) => a + (x.ml || 0), 0), last = [...babyDay(addDays(T, -1)), ...babyDay(T)].filter((x) => FEED.includes(x.k)).pop();
  const btn = (k: string, ic: Obj) => `<button class="tile glass" data-a="bb" data-k="${k}"${TIMED.includes(k) ? ` aria-pressed="${run?.k === k}"` : ''}>${obj(ic, 40)}<b>${bLabel(k)}</b><small>${run?.k === k ? t('En cours : touche pour finir') : TIMED.includes(k) ? t('Touche pour commencer') : t('Touche pour noter')}</small></button>`;
  const birth = S.state.profile.birth, age = birth ? diff(birth, T) : null;
  return `${nav('bb-d', addDays(d, -1), addDays(d, 1), t('Carnet du bébé'), d === T ? t('Aujourd\'hui') : fmtDM(d), true, d < T, t('Jour précédent'), t('Jour suivant'))}
    ${run ? `<section class="card glass alert info"><b>${bLabel(run.k)}</b><p class="small" style="margin:4px 0 8px">${t('Commencé à {h}', { h: fmtTime(run.t) })} · ${dur(Date.now() - run.t)}</p><div class="row"><button class="link" data-a="bb" data-k="${run.k}">${t('Terminer')}</button><button class="link" style="color:var(--ink2)" data-a="bb-cancel">${t('Annuler')}</button></div></section>` : last && d === T ? `<p class="muted center">${t('Dernier repas il y a {t}', { t: dur(Date.now() - (last.e || last.t)) })}${last.k === 'bo' ? '' : ' · ' + bLabel(last.k).toLowerCase()}</p>` : ''}
    ${d === T ? `<div class="tiles bbt">${btn('l', 'coeur')}${btn('r', 'coeur')}${btn('bo', 'biberon')}${btn('sleep', 'lune')}${btn('wet', 'goutte')}${btn('dirty', 'savon')}</div>` : ''}
    ${sh.bo ? `<div class="card glass" data-reveal="bo"><b>${t('Quelle quantité ?')}</b><div class="chips" style="margin-top:10px">${[30, 60, 90, 120, 150, 180, 210].map((n) => `<button class="chip" data-a="bb-ml" data-v="${n}">${n} ml</button>`).join('')}<button class="chip" data-a="bb-ml" data-v="0">${t('Sans préciser')}</button></div></div>` : ''}
    <div class="rh-mini bbs"><div><b>${feeds}</b><span>${tn(feeds, 'repas', 'repas')}${ml ? ` · ${ml} ml` : ''}</span></div><div><b>${wet} · ${dirty}</b><span>${t('mouillées · selles')}</span></div><div><b>${slept ? dur(slept) : '–'}</b><span>${t('de sommeil')}</span></div></div>
    ${xs.length ? `<section class="list glass">${[...xs].reverse().map((x) => `<div class="li"><span class="lt"><b>${bLabel(x.k)}${x.ml ? ` · ${x.ml} ml` : ''}</b><small>${fmtTime(x.t)}${x.e ? ` · ${dur(x.e - x.t)}` : ''}</small></span><button class="iconbtn sm" data-a="bb-del" data-d="${d}" data-t="${x.t}" aria-label="${t('Effacer')}${colon()} ${bLabel(x.k)}, ${fmtTime(x.t)}">${icon('close', 16)}</button></div>`).join('')}</section>` : slept ? '' : `<p class="muted center">${t('Rien de noté ce jour-là.')}</p>`}
    <p class="small">${age !== null && age < 28 ? t('Les premières semaines, un nouveau-né mange souvent 8 à 12 fois par jour. Moins de couches mouillées que d\'habitude, un bébé qui mange moins bien ou qui a la peau jaune : demande un avis médical le jour même.') : t('Ce carnet t\'aide à te souvenir. Il ne dit pas si ton bébé mange assez : son poids et l\'avis de la personne qui le suit, si.')}</p>
    <p class="small" style="color:var(--danger)">${t('Bébé difficile à réveiller, tout mou, qui respire mal, devient bleu ou gris, ne mange plus ou n\'urine plus depuis 12 heures : appelle le 15 ou le 112. Avant 3 mois, fais de même s\'il a 38 °C ou plus, ou moins de 36 °C.')}</p>`;
});
const pulse = () => { try { navigator.vibrate?.(20); } catch { /* rien */ } };
on('bb-d', (el) => { if (el.dataset.v! <= today()) replaceSheet({ type: 'baby', d: el.dataset.v }); });
on('bb', (el) => {
  const k = el.dataset.k as B['k'], run = S.state.settings.babyRun, now = Date.now();
  pulse();
  const cap = run ? (run.k === 'sleep' ? 16 : 3) * 36e5 : 0, long = !!run && TIMED.includes(k) && now - run.t > cap;
  if (long) setTimeout(() => toast(t('Durée très longue : elle est limitée à {n} heures. Efface-la si elle est fausse.', { n: cap / 36e5 })), 0);
  if (k === 'bo') { top().bo = !top().bo; render(); return; }
  commit((s) => {
    if (!TIMED.includes(k)) { edit(s, today(), (xs) => [...xs, { k, t: now }]); return; }
    // Une seule chose à la fois : commencer l'autre sein termine le premier.
    if (run) edit(s, iso(new Date(run.t)), (xs) => [...xs, { k: run.k, t: run.t, e: Math.min(now, run.t + cap) }]);
    if (run?.k === k) delete s.settings.babyRun; else s.settings.babyRun = { k: k as 'l', t: now };
  });
});
on('bb-cancel', () => commit((s) => { delete s.settings.babyRun; }));
on('bb-ml', (el) => { const n = Number(el.dataset.v); delete top().bo; commit((s) => edit(s, today(), (xs) => [...xs, { k: 'bo', t: Date.now(), ...(n ? { ml: n } : {}) }])); });
on('bb-del', (el) => { const at = Number(el.dataset.t); undoable(t('Effacé.'), (s) => edit(s, el.dataset.d!, (xs) => xs.filter((y) => y.t !== at))); });

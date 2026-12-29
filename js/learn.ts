// Apprendre et faire le point (0.100) : quiz vrai ou faux, lexique, et questions pour préparer une consultation (jamais un score ni un diagnostic).
import { obj, type Obj } from './obj.ts';
import { S, on, onInput, sheetView, commit, render, replaceSheet, toast } from './app.ts';
import { esc, parse, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtShort, colon } from './i18n.ts';
import { content, mdLine, srcHtml as srcs } from './content.ts';
import { articleTitle } from './library.ts';

const top = () => S.sheets[S.sheets.length - 1];
const artBtn = (k: string) => { const n = k && articleTitle(k); return n ? `<button class="chip wrapc" data-a="art-open" data-page="${k}">${icon('book', 18)} ${esc(n)}</button>` : ''; };

/* ---------- Quiz : 7 affirmations, nouvelles à chaque partie ---------- */
interface Q { q: string; a: boolean; why: string; art: string }
const N = 7;
const quiz = (): Q[] => content()?.quiz || [];
sheetView('quiz', (sh) => {
  const all = quiz(), ids: number[] = sh.ids || [], i = Number(sh.i) || 0;
  if (!all.length) return `<h2>${t('Vrai ou faux ?')}</h2><p class="muted">${t('Rien à lire pour l\'instant.')}</p>`;
  if (!ids.length) return `<h2>${t('Vrai ou faux ?')}</h2><p class="muted">${t('Sept affirmations sur les règles, le cycle et la santé. Chaque réponse est expliquée.')}</p><div class="qz-big" aria-hidden="true">?</div><button class="btn" data-a="qz-go">${t('Commencer')}</button>${srcs('quiz')}`;
  if (i >= ids.length) {
    const good = Number(sh.good) || 0;
    return `<h2>${t('{a} bonnes réponses sur {b}', { a: good, b: ids.length })}</h2><p class="muted">${good === ids.length ? t('Sans faute.') : good >= ids.length / 2 ? t('Tu en sais déjà beaucoup.') : t('Beaucoup d\'idées reçues circulent : c\'est justement fait pour ça.')}</p>
      <button class="btn" data-a="qz-go">${t('Rejouer')}</button><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  }
  const x = all[ids[i]], ans = sh.ans as string | undefined, ok = ans !== undefined && (ans === '1') === x.a;
  return `<div class="stv s-fact qz"><div class="stv-p" role="img" aria-label="${t('Carte {a} sur {b}', { a: i + 1, b: ids.length })}">${ids.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>
    <p class="eyebrow" style="margin-top:22px">${t('Vrai ou faux ?')}</p><h2>${esc(x.q)}</h2>
    ${ans !== undefined ? `<div class="qz-a" data-reveal="qz" id="qz-r" tabindex="-1"><b class="${ok ? 'ok' : 'no'}">${ok ? t('Exact.') : t('Pas tout à fait.')} ${x.a ? t('C\'est vrai.') : t('C\'est faux.')}</b><p>${mdLine(x.why)}</p></div>${artBtn(x.art)}` : ''}</div>
    ${ans === undefined ? `<div class="btns"><button class="btn soft" data-a="qz-ans" data-v="1">${t('Vrai')}</button><button class="btn soft" data-a="qz-ans" data-v="0">${t('Faux')}</button></div>` : `<button class="btn" data-a="qz-next">${i === ids.length - 1 ? t('Voir mon résultat') : t('Suivante')}</button>`}`;
});
on('qz-go', () => {
  // Au hasard, en laissant de côté les questions de la partie précédente.
  const last: number[] = top().ids || [], pool = quiz().map((_, i) => i).filter((i) => !last.includes(i));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  replaceSheet({ type: 'quiz', ids: pool.slice(0, N), i: 0, good: 0 });
});
on('qz-ans', (el) => { const sh = top(), x = quiz()[sh.ids?.[sh.i]]; if (!x || sh.ans !== undefined) return; sh.ans = el.dataset.v; if ((sh.ans === '1') === x.a) sh.good = (sh.good || 0) + 1; render(); document.getElementById('qz-r')?.focus({ preventScroll: true }); });
on('qz-next', () => { const sh = top(); replaceSheet({ type: 'quiz', ids: sh.ids, good: sh.good, i: (Number(sh.i) || 0) + 1 }); });

/* ---------- Lexique ---------- */
interface W { w: string; d: string; art: string }
const flat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
sheetView('words', (sh) => {
  const q = String(sh.q || '').trim(), n = flat(q), xs = ((content()?.words || []) as W[]).filter((x) => !n || flat(x.w).includes(n) || (n.length > 3 && flat(x.d).includes(n)));
  let last = '';
  return `<h2>${t('Lexique')}</h2><p class="muted">${t('Les mots du cycle et de la consultation, expliqués simplement.')}</p>
    <input class="field" type="search" id="wd-q" autocomplete="off" aria-label="${t('Chercher un mot')}" placeholder="${t('Chercher un mot')}" value="${esc(sh.q || '')}" data-in="wd-q">
    ${n ? `<p class="sr" data-say>${tn(xs.length, '{n} résultat', '{n} résultats')}</p>` : ''}${xs.length ? `<dl class="wds">${xs.map((x) => { const l = flat(x.w)[0].toUpperCase(), h = l !== last ? `<div class="wd-l" aria-hidden="true">${l}</div>` : ''; last = l; return `${h}<div><dt>${esc(x.w)}</dt><dd>${mdLine(x.d)}${x.art && articleTitle(x.art) ? ` <button class="link" data-a="art-open" data-page="${x.art}" aria-label="${t('En savoir plus')}${colon()} ${esc(x.w)}">${t('En savoir plus')}</button>` : ''}</dd></div>`; }).join('')}</dl>` : `<p class="muted">${t('Aucun mot ne correspond.')}</p>`}${srcs('lexique')}`;
});
onInput('wd-q', (el) => { top().q = (el as HTMLInputElement).value; render(); });

/* ---------- Faire le point ---------- */
interface Topic { id: string; t: string; s: string; intro: string; qs: { q: string; y: string }[]; more: string; art: string; note: string }
const topics = (): Topic[] => content()?.point || [];
const TOB: Record<string, Obj> = { flow: 'goutte', pain: 'bouillotte', pcos: 'calendrier', iron: 'soleil', mood: 'nuage', peri: 'eventail', pelvic: 'haltere' };
const saved = (id: string) => S.state.settings.points?.[id];
/** Sujets proposés : ceux qui supposent des règles n'ont pas de sens enceinte ou juste après une naissance. */
const shown = () => { const m = S.state.profile.mode; return topics().filter((x) => !(['pregnancy', 'postpartum'].includes(m) && ['flow', 'pain', 'pcos', 'mood', 'peri'].includes(x.id))); };
sheetView('point', (sh) => {
  const x = topics().find((y) => y.id === sh.id);
  if (!x) return `<h2>${t('Faire le point')}</h2><p class="muted">${t('Quelques questions sur ce que tu vis, puis un résumé à montrer en consultation. Ce n\'est ni un test ni un diagnostic.')}</p>
    <section class="list glass" style="margin-top:12px">${shown().map((y) => `<button class="li" data-a="open" data-sheet="point" data-id="${y.id}">${TOB[y.id] ? obj(TOB[y.id], 36) : icon('info')}<span class="lt"><b>${esc(y.t)}</b><small>${saved(y.id) ? t('Fait le {d}', { d: fmtShort(saved(y.id)!.at) }) : esc(y.s)}</small></span>${icon('chev', 18, 'chev')}</button>`).join('')}</section>
    <p class="small">${t('Tes réponses restent chiffrées sur ton téléphone.')}</p>`;
  const was = saved(x.id), done = sh.done || (was && !sh.redo), ans: Record<string, number> = sh.ans || {};
  if (!done) {
    const n = Object.keys(ans).length;
    return `<h2>${esc(x.t)}</h2><p class="muted">${esc(x.intro)}</p>${x.qs.map((q, i) => `<fieldset class="ptq"><legend>${esc(q.q)}</legend><div class="seg">${[[1, t('Oui')], [0, t('Non')], [2, t('Je ne sais pas')]].map(([v, l]) => `<button data-a="ptq" data-i="${i}" data-v="${v}" aria-pressed="${ans[i] === v}">${l}</button>`).join('')}</div></fieldset>`).join('')}
      ${x.note ? `<p class="call urg">${mdLine(x.note)}</p>` : ''}
      <button class="btn" data-a="ptq-end" ${n ? '' : 'disabled'}>${t('Voir mon résumé')}</button>`;
  }
  const yes: number[] = was?.yes || [], lines = yes.map((i) => x.qs[i]?.y).filter(Boolean);
  return `<h2>${esc(x.t)}</h2><p class="small muted">${was ? t('Fait le {d}', { d: fmtShort(was.at) }) : ''}</p>
    ${lines.length ? `<section class="card glass"><b>${t('À dire en consultation')}</b><ul class="ptl">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></section>`
      : was?.un ? `<section class="card glass"><b>${t('Rien de signalé dans tes réponses')}</b><p class="small" style="margin:6px 0 0">${tn(was.un, '{n} question est restée sans réponse claire : tu peux aussi en parler en consultation.', '{n} questions sont restées sans réponse claire : tu peux aussi en parler en consultation.')}</p></section>`
      : `<section class="card glass"><b>${t('Aucun point particulier dans tes réponses.')}</b><p class="small" style="margin:6px 0 0">${t('Si quelque chose t\'inquiète, consulte quand même : tu connais ton corps mieux que n\'importe quelle app.')}</p></section>`}
    <div class="prose"><p>${mdLine(x.more)}</p>${x.note ? `<p class="call urg">${mdLine(x.note)}</p>` : ''}</div>
    ${lines.length ? `<p class="small">${t('Ce résumé s\'ajoute à ton rapport de consultation.')}</p><button class="btn" data-a="open" data-sheet="report">${icon('print', 20)} ${t('Voir mon rapport')}</button><button class="btn soft" data-a="pt-copy" data-id="${x.id}">${t('Copier le résumé')}</button>` : ''}
    <div class="center">${artBtn(x.art)}</div>
    <div class="row between" style="margin-top:12px"><button class="link" data-a="pt-redo">${t('Refaire')}</button>${was ? `<button class="link" style="color:var(--ink2)" data-a="pt-del" data-id="${x.id}">${t('Effacer mes réponses')}</button>` : ''}</div>${srcs('pt_' + x.id)}`;
});
on('ptq', (el) => { const sh = top(); sh.ans ||= {}; const i = Number(el.dataset.i), v = Number(el.dataset.v); if (sh.ans[i] === v) delete sh.ans[i]; else sh.ans[i] = v; render(); });
on('ptq-end', () => { const sh = top(), yes = Object.keys(sh.ans || {}).filter((k) => sh.ans[k] === 1).map(Number).sort((a, b) => a - b), id = sh.id, all = topics().find((y) => y.id === id)?.qs.length || 0, un = all - yes.length - Object.values(sh.ans || {}).filter((v) => v === 0).length; replaceSheet({ type: 'point', id, done: true }); commit((s) => { (s.settings.points ||= {})[id] = { at: today(), yes, ...(un > 0 ? { un } : {}) }; }); });
on('pt-redo', () => replaceSheet({ type: 'point', id: top().id, redo: true }));
on('pt-del', (el) => { S.sheets.pop(); commit((s) => { delete s.settings.points?.[el.dataset.id!]; }); toast(t('Réponses effacées.')); });
on('pt-copy', async (el) => {
  const x = topics().find((y) => y.id === el.dataset.id), was = x && saved(x.id);
  if (!x || !was) return;
  try { await navigator.clipboard.writeText(`${x.t}\n${was.yes.map((i) => '- ' + (x.qs[i]?.y || '')).join('\n')}`); toast(t('Copié.')); } catch { toast(t('Copie impossible sur ce navigateur.')); }
});
/** Pour le rapport : les points des 6 derniers mois. */
export function reportPoints(): string {
  if (!content() && Object.values(S.state.settings.points || {}).some((p) => p.yes.length)) return `<h2>${t('Ce que je veux signaler')}</h2><p>${t('Tes réponses à « Faire le point » n\'ont pas pu être affichées. Rouvre le rapport dans un instant.')}</p>`;
  const xs = topics().map((x) => ({ x, p: saved(x.id) })).filter(({ p }) => p && p.yes.length && parse(today()).getTime() - parse(p.at).getTime() < 183 * 864e5);
  if (!xs.length) return '';
  return `<h2>${t('Ce que je veux signaler')}</h2>${xs.map(({ x, p }) => `<p><b>${esc(x.t)}</b> (${fmtShort(p!.at)})</p><ul>${p!.yes.map((i) => x.qs[i]?.y).filter(Boolean).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`).join('')}`;
}

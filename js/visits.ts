// Carnet de consultation (Nacre+, 0.50.0, nuit du 2026-12-21) : préparer ses questions avant un rendez-vous,
// les cocher pendant, noter ce qui a été dit après. Les questions proposées viennent de ce que tu as noté (review.ts).
import * as store from './store.ts';
import { S, on, onInput, sheetView, commit, render, openSheet, replaceSheet, undoable, dropUndo } from './app.ts';
import { diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtLong, fmtDM } from './i18n.ts';
import { isPlus, plusLock } from './plus.ts';
import { suggestedQuestions } from './review.ts';

export interface Visit { id: string; date: string; who: string; q: { x: string; ok?: boolean }[]; notes?: string }

const WHO = () => [t('Gynécologue'), t('Sage-femme'), t('Médecin généraliste'), t('Endocrinologue')];
const byId = (id: string) => (S.state.settings.visits || []).find((v) => v.id === id);
const dm = (d: string) => fmtDM(d) + (d.slice(0, 4) === today().slice(0, 4) ? '' : ' ' + d.slice(0, 4));
const when = (d: string) => { const n = diff(today(), d); return n === 0 ? t('aujourd\'hui') : n === 1 ? t('demain') : n > 0 ? t('dans {n} jours', { n }) : ''; };

sheetView('visits', (sh) => {
  const head = `<h2>${t('Carnet de consultation')}</h2><p class="muted">${t('Prépare tes questions avant un rendez-vous, coche-les pendant, note ce qu\'on t\'a dit après. Tout reste chiffré sur ton téléphone.')}</p>`;
  if (!isPlus()) return head + plusLock(t('Carnet de consultation'), t('Tes questions prêtes, et ce qu\'on t\'a dit')) + `<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const T = today();
  const all = [...(S.state.settings.visits || [])].sort((a, b) => (a.date < b.date ? 1 : -1));
  const up = all.filter((v) => v.date >= T).reverse(), past = all.filter((v) => v.date < T);
  const row = (v: Visit) => { const n = v.q.length, ok = v.q.filter((x) => x.ok).length; return `<button class="li" data-a="open" data-sheet="visit" data-id="${v.id}">${icon('file')}<span class="lt"><b>${esc(v.who)} · ${dm(v.date)}</b><small>${[when(v.date), n ? (v.date >= T ? tn(n, '{n} question prête', '{n} questions prêtes') : (ok <= 1 ? t('{a} question posée sur {b}', { a: ok, b: n }) : t('{a} questions posées sur {b}', { a: ok, b: n }))) : t('Aucune question pour l\'instant'), v.notes ? t('compte rendu noté') : ''].filter(Boolean).join(' · ')}</small></span>${icon('chev', 18, 'chev')}</button>`; };
  return `${head}
  ${up.length ? `<p class="section-title" role="heading" aria-level="3">${t('À venir')}</p><section class="list glass">${up.map(row).join('')}</section>` : ''}
  ${past.length ? `<p class="section-title" role="heading" aria-level="3">${t('Passées')}</p><section class="list glass">${past.slice(0, 20).map(row).join('')}</section>` : ''}
  <p class="section-title" role="heading" aria-level="3">${t('Nouveau rendez-vous')}</p>
  <section class="card glass mrform">
    <label class="lab" for="vi-who">${t('Avec qui ?')}</label>
    <div class="chips">${WHO().map((w) => `<button class="chip sm" data-a="vi-who" data-v="${esc(w)}" aria-pressed="${sh.who === w}">${w}</button>`).join('')}</div>
    <input class="field" id="vi-who" maxlength="40" placeholder="${t('Ou écris-le')}" value="${esc(WHO().includes(sh.who) ? '' : sh.who || '')}" data-in="vi-who" autocomplete="off" style="margin-top:10px">
    <label class="lab" for="vi-date" style="margin-top:12px">${t('Quand ?')}</label>
    <input class="field" type="date" id="vi-date" value="${sh.date || T}" data-in="vi-date" data-on="change">
    ${sh.err ? `<p class="small" data-err style="color:var(--danger);margin:8px 0 0">${sh.err}</p>` : ''}
    <button class="btn" data-a="vi-add" style="margin-top:14px;padding:8px 14px;line-height:1.25">${t('Créer et préparer mes questions')}</button>
  </section>
  <button class="btn soft" data-a="sheet-close">${t('Terminé')}</button>`;
});

sheetView('visit', (sh) => {
  const v = byId(sh.id);
  if (!v) return `<p class="muted">${t('Ce rendez-vous n\'existe plus.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const T = today(), done = v.date < T;
  const sug = suggestedQuestions().filter((x) => !v.q.some((y) => y.x === x));
  const qs = v.q.map((x, i) => `<div class="vq${x.ok ? ' ok' : ''}"><button class="vchk" role="checkbox" aria-checked="${!!x.ok}" data-a="vq-tog" data-i="${i}" aria-label="${t('Posée')}">${x.ok ? icon('check', 16) : ''}</button><span class="grow">${esc(x.x)}</span><button class="iconbtn sm" data-a="vq-del" data-i="${i}" aria-label="${t('Supprimer')}">${icon('close', 14)}</button></div>`).join('');
  return `<h2>${esc(v.who)}</h2><p class="muted" style="margin-top:2px">${fmtLong(v.date)}${when(v.date) ? ' · ' + when(v.date) : ''}</p>
  <p class="section-title" role="heading" aria-level="3">${t('Mes questions')}</p>
  <section class="card glass vqs">
    ${qs || `<p class="small" style="margin:0">${t('Écris ce que tu veux demander, même ce qui te semble petit. Coche pendant le rendez-vous.')}</p>`}
    <div class="vadd"><input class="field" id="vq-new" maxlength="200" aria-label="${t('Ajouter une question')}" placeholder="${t('Ajouter une question')}" data-in="vq-new" data-enter="vq-add" autocomplete="off"><button class="btn sm" data-a="vq-add" aria-label="${t('Ajouter')}">${icon('plus', 18)}</button></div>
    ${sug.length ? `<button class="link" data-a="vq-sug" style="margin-top:10px">${tn(sug.length, 'Ajouter {n} question proposée d\'après tes notes', 'Ajouter {n} questions proposées d\'après tes notes')}</button>` : ''}
  </section>
  <p class="section-title" role="heading" aria-level="3">${done ? t('Ce qu\'on m\'a dit') : t('Après le rendez-vous')}</p>
  <textarea class="field" id="vi-notes" aria-label="${t('Ce qu\'on m\'a dit')}" rows="5" maxlength="4000" placeholder="${t('Examens prescrits, traitement, prochain rendez-vous…')}" data-in="vi-notes" data-id="${v.id}">${esc(v.notes || '')}</textarea>
  <button class="btn soft" data-a="open" data-sheet="report" style="margin-top:12px">${icon('print', 18)} ${t('Préparer le rapport à montrer')}</button>
  <button class="link" data-a="vi-del" style="color:var(--danger);margin-top:6px">${t('Supprimer ce rendez-vous')}</button>
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});

/** Sur l'accueil : un rendez-vous dans les 2 jours. */
export function visitSoon(): string {
  if (!isPlus()) return '';
  const T = today();
  const v = (S.state.settings.visits || []).filter((x) => x.date >= T && diff(T, x.date) <= 2).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  if (!v) return '';
  const n = v.q.length;
  return `<button class="card glass alert info moment-soon" data-a="open" data-sheet="visit" data-id="${v.id}"><b>${esc(v.who)} · ${when(v.date)}</b><span class="small">${n ? tn(n, '{n} question prête. Relis-la avant d\'y aller.', '{n} questions prêtes. Relis-les avant d\'y aller.') : t('Prépare tes questions : ça prend deux minutes.')}</span></button>`;
}

const top = () => S.sheets[S.sheets.length - 1];
const upd = (fn: (v: Visit) => void) => { const id = top().id; commit((s) => { const v = (s.settings.visits || []).find((x) => x.id === id); if (v) fn(v); }); };
on('vi-who', (el) => { const sh = top(); sh.who = el.dataset.v; sh.err = ''; render(); });
onInput('vi-who', (el) => { top().who = (el as HTMLInputElement).value; });
onInput('vi-date', (el) => { top().date = (el as HTMLInputElement).value; });
on('vi-add', () => {
  const sh = top();
  const who = String(sh.who || '').trim();
  if (!who) { sh.err = t('Choisis ou écris avec qui.'); return render(); }
  const v: Visit = { id: Date.now().toString(36), date: sh.date || today(), who, q: [] };
  commit((s) => { s.settings.visits = [...(s.settings.visits || []), v]; });
  sh.who = ''; sh.date = '';
  openSheet({ type: 'visit', id: v.id });
});
onInput('vq-new', (el) => { top().nq = (el as HTMLInputElement).value; });
on('vq-add', () => {
  const x = String(top().nq || (document.getElementById('vq-new') as HTMLInputElement)?.value || '').trim();
  if (!x) return;
  top().nq = '';
  upd((v) => { v.q.push({ x }); });
  setTimeout(() => (document.getElementById('vq-new') as HTMLInputElement)?.focus(), 30);
});
on('vq-sug', () => upd((v) => { for (const x of suggestedQuestions()) if (!v.q.some((y) => y.x === x)) v.q.push({ x }); }));
on('vq-tog', (el) => upd((v) => { const q = v.q[Number(el.dataset.i)]; if (q) q.ok = !q.ok; }));
on('vq-del', (el) => upd((v) => { v.q.splice(Number(el.dataset.i), 1); }));
// Gardé à chaque frappe, sans redessiner : un retour du téléphone ou une app fermée par Android ne perd rien.
onInput('vi-notes', (el) => { dropUndo(); const v = (S.state.settings.visits || []).find((x) => x.id === el.dataset.id); if (v) { v.notes = (el as HTMLTextAreaElement).value.trimStart() || undefined; store.save(S.state); } });
on('vi-del', () => {
  const id = top().id;
  replaceSheet({ type: 'visits' });
  undoable(t('Rendez-vous supprimé.'), (s) => { s.settings.visits = (s.settings.visits || []).filter((x) => x.id !== id); });
});

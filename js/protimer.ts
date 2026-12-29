// Minuteur de protection (0.100) : depuis quand je porte ce tampon, cette coupe… Affiché sur l'accueil, et rappelé tant que Nacre est ouverte.
import { S, on, onRender, sheetView, commit, render, replaceSheet, toast } from './app.ts';
import { diff, today } from './core.ts';
import { icon, noteIcon } from './icons.ts';
import { t, tn, fmtTime } from './i18n.ts';
import { PRODS, prodLabel } from './more.ts';
import * as store from './store.ts';

/** Heures avant de changer : [choix proposés, conseillé, maximum à ne pas dépasser]. Mêmes repères que l'article « Bien choisir ses protections ». */
const HOURS: Record<string, [number[], number, number]> = { tampon: [[3, 4, 6], 4, 6], cup: [[4, 5, 6], 4, 6], disc: [[4, 5, 6], 4, 6], pad: [[3, 4, 6], 4, 0], underwear: [[6, 8, 12], 8, 0], liner: [[3, 4, 6], 4, 0] };
const INSIDE = ['tampon', 'cup', 'disc'];
const cur = () => S.state?.settings.prodT;
const hm = (ms: number) => { const m = Math.max(0, Math.floor(ms / 60000)); return t('{h} h {m}', { h: Math.floor(m / 60), m: String(m % 60).padStart(2, '0') }); };
const start = (k: string, h: number) => commit((s) => { s.settings.prodT = { k, at: Date.now(), h }; });

function status() {
  const p = cur();
  if (!p) return null;
  const worn = Date.now() - p.at, left = p.h * 36e5 - worn, max = HOURS[p.k]?.[2] || 0;
  // Oublié depuis plus d'un jour et demi : sans doute retiré sans le dire ; pour une protection interne, on pose la question.
  return { p, worn, left, over: left <= 0, danger: !!max && worn > (max + 2) * 36e5, stale: worn > 36 * 36e5 };
}
export function protimerCard(): string {
  const x = status();
  if (!x || (x.stale && !INSIDE.includes(x.p.k))) return '';
  const name = prodLabel(x.p.k), pct = Math.min(100, Math.round((x.worn / (x.p.h * 36e5)) * 100));
  if (x.stale) return `<section class="card glass alert"><b>${t('As-tu retiré ta protection ?')}</b><p class="small" style="margin:4px 0 8px">${t('Minuteur lancé il y a plus d\'un jour : {n}. Une protection interne oubliée se retire tout de suite. Si tu n\'y arrives pas, consulte le jour même. Fièvre, éruption, vomissements ou malaise : appelle le 15 ou le 112.', { n: name })}</p><div class="row"><button class="link" data-a="pt-end">${t('Oui, retirée')}</button><button class="link" data-a="open" data-sheet="info" data-page="protections">${t('Les signes à connaître')}</button></div></section>`;
  return `<section class="card glass alert ${x.danger ? '' : 'info'} ptc"><div class="row between"><b>${name}</b><span class="small" id="pt-worn" data-k="${x.over}|${x.danger}|${x.stale}">${t('depuis {t}', { t: hm(x.worn) })}</span></div>
    <div class="pth-b" aria-hidden="true"><i id="pt-bar" style="width:${pct}%"></i></div>
    <p class="small" style="margin:8px 0">${x.danger ? t('C\'est le moment de changer. Fièvre soudaine, éruption, malaise, vomissements ou diarrhée : retire-la et appelle le 15 ou le 112.') : x.over ? t('Il est temps de changer.') : t('À changer vers {h}.', { h: fmtTime(x.p.at + x.p.h * 36e5) })}</p>
    <div class="row"><button class="chip" data-a="pt-again">${icon('check', 16)} ${t('Je viens de changer')}</button><button class="link" style="color:var(--ink2)" data-a="pt-end">${t('Arrêter')}</button></div></section>`;
}
/** Les 8 semaines qui suivent une naissance (ou jusqu'à la visite) : rien à l'intérieur du vagin. */
const noInside = () => { const b = S.state.profile.birth; return !!b && b <= today() && diff(b, today()) <= 56; };
sheetView('protimer', (sh) => {
  const soft = noInside(), list = soft ? PRODS.filter((x) => !INSIDE.includes(x)) : PRODS, want: string = sh.k || cur()?.k || (soft ? 'pad' : 'tampon');
  const p = cur(), k = list.includes(want) ? want : 'pad', [opts, best, max] = HOURS[k], h = Number(sh.h) || (p?.k === k ? p.h : best);
  return `<h2>${t('Minuteur de protection')}</h2><p class="muted">${t('Pour savoir depuis quand tu la portes, et quand la changer.')}</p>
    ${protimerCard()}
    <h3>${t('Je mets')}</h3>${soft ? `<p class="small">${t('Pas de tampon ni de coupe avant la visite qui suit l\'accouchement : le risque d\'infection est plus grand.')}</p>` : ''}<div class="chips" role="group" aria-label="${t('Je mets')}">${list.map((x) => `<button class="chip" data-a="pt-k" data-v="${x}" aria-pressed="${x === k}">${prodLabel(x)}</button>`).join('')}</div>
    <h3>${t('Me le rappeler après')}</h3><div class="seg" role="group" aria-label="${t('Me le rappeler après')}">${opts.map((n) => `<button data-a="pt-h" data-v="${n}" aria-pressed="${n === h}">${tn(n, '{n} heure', '{n} heures')}</button>`).join('')}</div>
    <p class="small">${max ? t('Pas plus de {n} heures. La nuit, une serviette ou une culotte menstruelle est plus sûre. Si ton flux est fort, change plus tôt.', { n: max }) : t('Change plus tôt si elle est pleine ou inconfortable.')}</p>
    <button class="btn" data-a="pt-go" data-k="${k}" data-h="${h}">${p ? t('Relancer le minuteur') : t('Lancer le minuteur')}</button>
    <p class="small">${t('Le rappel s\'affiche dans Nacre. Une notification part aussi si l\'app est encore ouverte en arrière-plan et si tu as activé les notifications. Pour la nuit, mets plutôt une alarme.')}</p>`;
});
on('pt-k', (el) => replaceSheet({ ...S.sheets[S.sheets.length - 1], k: el.dataset.v, h: undefined }));
on('pt-h', (el) => replaceSheet({ ...S.sheets[S.sheets.length - 1], h: el.dataset.v }));
on('pt-go', (el) => { start(el.dataset.k!, Number(el.dataset.h)); toast(t('Minuteur lancé.')); });
on('pt-again', () => { const p = cur(); if (p) start(p.k, p.h); toast(t('Minuteur relancé.')); });
on('pt-end', () => { commit((s) => { delete s.settings.prodT; }); toast(t('Minuteur arrêté.')); });

/** Serviette ou culotte lancée il y a plus d'un jour et demi : changée sans le dire, le minuteur s'efface. */
onRender(() => { const x = status(); if (x?.stale && !INSIDE.includes(x.p.k) && !S.locked) { delete S.state.settings.prodT; store.save(S.state); } });
let tm: any = 0, armed = 0;
/** À l'heure dite : l'accueil se met à jour, et une notification neutre part si elles sont activées. */
onRender(() => {
  if (S.locked) return; // verrouillée, l'heure prévue ne change pas : le rappel reste armé
  const p = cur(), due = p ? p.at + p.h * 36e5 : 0;
  if (due === armed) return;
  armed = due; clearTimeout(tm);
  if (!due || due <= Date.now()) return;
  // Le titre et le réglage sont lus maintenant : une fois l'app verrouillée, les réglages ne sont plus lisibles.
  const on = S.state.settings.notif, title = S.state.settings.discreet ? t('Carnet|discret') : 'Nacre', pic = noteIcon(!!S.state.settings.discreet);
  tm = setTimeout(async () => {
    if (!S.locked && !cur()) return;
    if (!S.locked && !S.sheets.length) render();
    if (on && document.hidden) try { (await navigator.serviceWorker?.ready)?.showNotification(title, { body: t('Un petit rappel t\'attend dans ton carnet.'), icon: pic, tag: 'nacre' }); } catch { /* rien */ }
  }, due - Date.now());
});
/** Le temps avance sur place ; l'écran entier n'est redessiné que si le message change. */
function tick() {
  const x = status(), k = x ? `${x.over}|${x.danger}|${x.stale}` : '', a = document.getElementById('pt-worn'), b = document.getElementById('pt-bar');
  if (!x || !a || !b || a.dataset.k !== k) { render(); return; }
  a.textContent = t('depuis {t}', { t: hm(x.worn) }); b.style.width = Math.min(100, Math.round((x.worn / (x.p.h * 36e5)) * 100)) + '%';
}
// Le temps affiché avance, sans redessiner pendant une saisie.
if (typeof document !== 'undefined') (setInterval(() => { if (cur() && !S.locked && !document.hidden && !S.sheets.length && S.tab === 'today') tick(); }, 60000) as any).unref?.();

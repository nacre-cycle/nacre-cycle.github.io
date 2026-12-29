// Protections en plus (0.18.0, nuit du 2026-12-21) : faux code, sortie rapide, effacement automatique.
// Pensé pour les situations où quelqu'un pourrait forcer l'accès au téléphone. Tout reste gratuit.
import { S, on, sheetView, commit, closeSheet, replaceSheet, toast, lockApp, onRender, hasGuard, setLeaving } from './app.ts';
import { addDays, diff, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn } from './i18n.ts';
import { normalize, type State } from './model.ts';
import { demoDays } from './data.ts';
import { MIN_PHRASE, codeInput, codeValue, isPhrase, weakPhrase } from './codefield.ts';
import * as store from './store.ts';
import { codeErr } from './codeerr.ts';
import { analyze, periods } from './cycles.ts';
import { currentMinor } from './changelog.ts';

/* ---------- Faux code ---------- */
/** Le second carnet : une app d'apparence normale, avec des règles plausibles et propres à lui, sans les vraies données. */
function decoyState(): State {
  const s = normalize(null), me = S.state?.settings;
  s.onboarded = true;
  s.days = demoDays(1 + Math.floor(Math.random() * 1e6));
  s.created = Object.keys(s.days).sort()[0] || s.created;
  if (me) for (const k of ['theme', 'lang', 'discreet', 'cover', 'textSize', 'quickExit', 'autolock', 'palette', 'plus', 'ring'] as const) if (me[k] !== undefined) (s.settings as any)[k] = me[k];
  Object.assign(s.settings, { ringHint: true, fertileAck: true, seenLog: currentMinor(), lastExport: Date.now() - 9 * 864e5 });
  return s;
}
store.setDecoyText(() => JSON.stringify(decoyState()));
/** À l'ouverture de l'autre carnet : il continue de vivre (règles récentes, mêmes réglages d'affichage), sinon il paraîtrait abandonné. */
export function freshenDecoy(s: State) {
  s.settings.seenLog = currentMinor();
  try {
    s.settings.discreet = localStorage.getItem('nacre-d') === '1';
    s.settings.textSize = Number(localStorage.getItem('nacre-z')) || 0;
    const th = localStorage.getItem('nacre-t'); if (th === 'light' || th === 'dark' || th === 'auto') s.settings.theme = th;
    const l = localStorage.getItem('nacre-l'); if (l) s.settings.lang = l;
  } catch {}
  if (!s.onboarded) return;
  const T = today(), a = analyze(s, T);
  let st = a.lastStart, n = 0;
  while (a.kind === 'normal' && !a.ptest && st && n++ < 40) { // enceinte, sous implant… : des règles seraient absurdes
    st = addDays(st, Math.max(21, Math.round(a.len + (Math.random() - 0.5) * 3)));
    if (st > T) break;
    (['medium', 'heavy', 'medium', 'light'] as const).forEach((flow, i) => { const d = addDays(st!, i); if (d <= T) s.days[d] = { ...(s.days[d] || {}), flow, u: Date.now() }; });
  }
  store.save(s);
}
sheetView('decoy', (sh) => {
  const len = store.getMeta()?.pin?.len || 4, ph = isPhrase();
  const has = store.hasDecoy();
  if (!sh.step && has) {
    return `<h2>${t('Faux code')}</h2>
    <p class="muted">${t('Un faux code est enregistré. Tapé sur l\'écran de verrouillage, il ouvre un carnet sans tes vraies données.')}</p>
    <button class="btn" data-a="decoy-step" data-step="new">${t('Changer le faux code')}</button>
    <button class="btn soft" data-a="decoy-off">${t('Retirer le faux code')}</button>`;
  }
  return `<h2>${t('Faux code')}</h2>
  <p class="muted">${t('Si quelqu\'un t\'oblige à ouvrir Nacre, tape ce code à la place du vrai : l\'app s\'ouvre normalement, avec un autre carnet qui ne contient pas tes données. Tes vraies données restent chiffrées et intactes.')}</p>
  <div class="card glass small" style="margin:12px 0">${icon('info', 16)} ${ph ? t('Ton carnet s\'ouvre avec une phrase : le faux code est donc une autre phrase. Le déverrouillage par le téléphone ouvre toujours le vrai carnet.') : t('Le faux code doit avoir {n} chiffres, comme ton vrai code. Le déverrouillage par le téléphone ouvre toujours le vrai carnet.', { n: len })}</div>
  <label class="lab" for="dc-old">${ph ? t('Ta phrase actuelle') : t('Ton code actuel')}</label>
  ${codeInput('dc-old', ph ? t('Ta phrase actuelle') : t('Ton code actuel'), ph)}
  <label class="lab" for="dc-new">${ph ? t('Fausse phrase ({n} caractères au moins)', { n: MIN_PHRASE }) : t('Faux code ({n} chiffres)', { n: len })}</label>
  ${codeInput('dc-new', ph ? t('Fausse phrase ({n} caractères au moins)', { n: MIN_PHRASE }) : t('Faux code ({n} chiffres)', { n: len }), ph)}
  ${sh.err ? `<p class="small" data-err style="color:var(--danger)">${sh.err}</p>` : ''}
  <button class="btn" data-a="decoy-save">${t('Enregistrer le faux code')}</button>
  <button class="btn soft" data-a="sheet-close">${t('Annuler')}</button>`;
});
on('decoy-step', (el) => replaceSheet({ type: 'decoy', step: el.dataset.step }));
on('decoy-save', async () => {
  const sh = S.sheets[S.sheets.length - 1];
  const len = store.getMeta()?.pin?.len || 4;
  const old = codeValue('dc-old'), v = codeValue('dc-new');
  if (isPhrase() && weakPhrase(v)) return replaceSheet({ ...sh, err: t('La phrase doit faire au moins {n} caractères, assez variés.', { n: MIN_PHRASE }) });
  if (!isPhrase() && !new RegExp(`^\\d{${len}}$`).test(v)) return replaceSheet({ ...sh, err: t('Le faux code doit faire {n} chiffres.', { n: len }) });
  if (v === old) return replaceSheet({ ...sh, err: t('Le faux code doit être différent de ton vrai code.') });
  if (!(await store.checkPin(old))) return replaceSheet({ ...sh, err: codeErr() });
  try { await store.setDecoy(v, decoyState(), S.state); } catch { return replaceSheet({ ...sh, err: t('Impossible d\'enregistrer sur ce téléphone. Réessaie.') }); }
  commit();
  closeSheet();
  toast(t('Faux code enregistré.'));
});
on('decoy-off', async () => { try { await store.removeDecoy(S.state); } catch { return toast(t('Impossible d\'enregistrer sur ce téléphone. Réessaie.')); }
  commit(); closeSheet(); toast(t('Faux code retiré.')); });

/* ---------- Sortie rapide ---------- */
// Un bouton toujours visible en haut de l'écran : l'app se verrouille et laisse place à une page web neutre.
export const quickExitBtn = () => (S.state?.settings.quickExit ? `<button class="qexit" data-a="quick-exit" aria-label="${t('Sortie rapide')}">${icon('close', 18)}</button>` : '');
on('quick-exit', async () => {
  setLeaving();
  try { await lockApp(); } catch {}
  let done = false; const go = () => { if (!done) { done = true; location.replace(navigator.onLine ? 'https://www.google.com/' : 'about:blank'); } };
  // Une fiche ou un autre onglet avait ajouté une entrée à l'historique : on la retire d'abord, pour que « retour » ne ramène pas à Nacre.
  if (hasGuard()) { window.addEventListener('popstate', go, { once: true }); history.back(); setTimeout(go, 300); } else go();
});
on('set-qexit', () => { commit((s) => { s.settings.quickExit = !s.settings.quickExit; }); if (S.state.settings.quickExit && !store.isProtected()) toast(t('Sans code, le bouton cache l\'app mais ne la verrouille pas') + '.'); });

/* ---------- Effacement automatique ---------- */
export const ERASE = [0, 1, 2, 5]; // années (0 = jamais)
export const eraseLabel = (y: number) => (y ? tn(y, 'Après {n} an', 'Après {n} ans') : t('Jamais'));
sheetView('autoerase', () => {
  const cur = S.state.settings.autoErase || 0;
  return `<h2>${t('Effacement automatique')}</h2>
  <p class="muted">${t('Nacre peut effacer d\'elle-même les jours notés il y a longtemps. Moins de données gardées, c\'est moins de données exposées. Les prévisions n\'utilisent de toute façon que les cycles récents.')}</p>
  <div class="list glass" style="margin-top:12px">${ERASE.map((y) => `<button class="li" data-a="erase-set" data-v="${y}" aria-pressed="${cur === y}"><span class="lt"><b>${eraseLabel(y)}</b></span>${cur === y ? icon('check', 18) : ''}</button>`).join('')}</div>
  <p class="small" style="margin-top:10px">${t('L\'effacement est définitif. Pense à faire une sauvegarde si tu veux garder une trace.')}</p>
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});
on('erase-set', (el) => { commit((s) => { s.settings.autoErase = Number(el.dataset.v); }); purge(); });
/** Retire les jours plus anciens que la durée choisie (appelé à chaque affichage, ne fait rien la plupart du temps). */
let lastPurge = '';
function purge() {
  const s = S.state;
  if (!s || S.locked || !s.settings.autoErase) return;
  const key = today() + s.settings.autoErase;
  if (key === lastPurge) return;
  lastPurge = key;
  let cut = addDays(today(), -365 * s.settings.autoErase);
  // Des règles à cheval sur la limite partent d'un bloc, quand leur dernier jour l'atteint : coupées en deux, elles faussaient le premier cycle.
  const across = periods(s.days).find((p) => p.start < cut && p.end >= cut && diff(p.start, cut) <= 45);
  if (across) cut = across.start;
  // Date du téléphone déréglée, ou très longue absence : on demande avant d'effacer (c'est définitif).
  const seen = s.settings.lastDay || Object.keys(s.days).sort().pop(), jump = !!seen && Math.abs(diff(seen, today())) > 200;
  const old = Object.keys(s.days).filter((d) => d < cut);
  if (old.length && jump && !confirm(t('La date du téléphone a beaucoup changé depuis ta dernière visite. Effacer {n} jours anciens ?', { n: old.length }))) return;
  if (!old.length && seen === today()) return;
  commit((st) => {
    st.settings.lastDay = today();
    for (const d of old) delete st.days[d];
    if (st.alerts.log.some((l) => l.at < cut)) st.alerts.log = st.alerts.log.filter((l) => l.at >= cut);
    if (st.settings.visits?.some((v) => v.date < cut)) st.settings.visits = st.settings.visits.filter((v) => v.date >= cut);
  });
}
onRender(() => { if (S.state && !S.locked && S.state.settings.autoErase) setTimeout(purge, 0); });

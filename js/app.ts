// Cœur de l'interface : l'état en mémoire, l'affichage, les actions (délégation d'événements) et les feuilles.
import { after as settleAfter, before as settleBefore, height as settleHeight } from './settle.ts';
import { today } from './core.ts';
import { analyze, type Analysis } from './cycles.ts';
import { guessLang, setLang, t } from './i18n.ts';
import type { State } from './model.ts';
import * as store from './store.ts';
import { hold, tell, tellStep, toasted, untell } from './live.ts';
import { ensureContent, onContent, waiting } from './content.ts';

export type Tab = 'today' | 'calendar' | 'explore' | 'history' | 'settings';
export interface Sheet { type: string; [k: string]: any }

export const S = {
  state: null as unknown as State,
  a: null as unknown as Analysis,
  locked: false,
  tab: 'today' as Tab,
  sheets: [] as Sheet[], // pile : la dernière est affichée
  month: today().slice(0, 7),
  calView: 'month' as 'month' | 'year' | 'next',
  hist: 'cycles' as 'cycles' | 'feel' | 'health', exp: 'read' as 'read' | 'calm' | 'tools', me: '' as string, // la partie ouverte dans Suivi, Explorer et Moi
  calYear: 0,
  calEdit: false,
  calLayer: '' as string, // ce que montre le calendrier ('' = tout, 'pain', 's:crampes', 'm:humeur')
  unsaved: false, // le dernier enregistrement a échoué, Nacre réessaie
  histAll: false, histBl: false, // historique : tous les cycles dépliés
  calMood: false, // vue année : les humeurs au lieu des règles
  calSel: '' as string, // jour choisi dans le calendrier ('' = aujourd'hui)
  toast: '' as string,
  ob: { step: 0, draft: {} as any } as { step: number; draft: any; ios?: boolean; back?: boolean },
  ringSel: '' as string, // jour choisi sur le cercle de l'accueil ('' = aujourd'hui)
  go: '' as string, // raccourci de l'icône (?go=log, ?go=start), appliqué une fois l'app ouverte
};

type Handler = (el: HTMLElement, ev: Event) => void | Promise<void>;
const handlers: Record<string, Handler> = {};
const inputs: Record<string, Handler> = {};
/** Enregistre une action déclenchée par data-a="nom" (clic). */
export const on = (name: string, fn: Handler) => { handlers[name] = fn; };
/** Enregistre une saisie déclenchée par data-in="nom" (input / change). */
export const onInput = (name: string, fn: Handler) => { inputs[name] = fn; };

type View = () => string;
const views: Record<string, View> = {};
const sheetViews: Record<string, (sh: Sheet) => string> = {};
export const view = (name: string, fn: View) => { views[name] = fn; };
export const sheetView = (name: string, fn: (sh: Sheet) => string) => { sheetViews[name] = fn; };
const afterRender: (() => void)[] = [];
/** Appelé après chaque affichage (tâches légères, différées). */
export const onRender = (f: () => void) => afterRender.push(f);

export const sheet = () => S.sheets[S.sheets.length - 1] || null;
export function openSheet(sh: Sheet) { S.sheets.push(sh); render(); }
/** Rien si l'app s'est verrouillée ou si la fiche a été fermée pendant une attente : sinon, une fiche impossible à fermer resterait à l'écran. */
export function replaceSheet(sh: Sheet) { if (S.locked || !S.sheets.length) return; S.sheets[S.sheets.length - 1] = sh; render(); }
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let closing = false;
/** Ferme la fiche du dessus, avec une petite animation de sortie. */
export function closeSheet() {
  if (closing) return;
  (document.activeElement as HTMLElement | null)?.blur?.(); // un poids en cours de frappe s'enregistre avant que la fiche parte, au bon jour
  const el = document.querySelector('.sheet');
  if (!el || reduced()) { S.sheets.pop(); render(); return; }
  closing = true;
  // Une autre fiche attend dessous : on y revient tout de suite, sans faire descendre puis remonter le panneau (0.187).
  if (S.sheets.length > 1) { S.sheets.pop(); render(); setTimeout(() => { closing = false; }, 170); return; }
  el.classList.add('leave');
  document.querySelector('.backdrop')?.classList.add('leave');
  setTimeout(() => { closing = false; S.sheets.pop(); render(); }, 170);
}
export function closeAll() { S.sheets = []; render(); }

let toastTimer: any = 0;
/** Un message ou un voile qui s'en va s'efface, au lieu de disparaître d'un coup (0.185). */
export const gone = (x: HTMLElement | null) => { if (!x) return; if (!x.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { x.remove(); return; } x.style.pointerEvents = 'none'; x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => x.remove(), 180); };
/** Dernier appui fait au clavier ou par un lecteur d'écran (un clic sans pression) : « Annuler » reste alors plus longtemps. */
let byKey = false;
if (typeof document !== 'undefined') document.addEventListener('click', (e) => { byKey = (e as MouseEvent).detail === 0; }, true);
export function toast(msg: string, undo = false) {
  S.toast = msg; toasted();
  if (!undo) undoSnap = '';
  clearTimeout(toastTimer);
  // On retire seulement le message : redessiner la page ferait perdre sa place à un lecteur d'écran. « Annuler » reste 12 s, le temps de l'atteindre.
  toastTimer = setTimeout(() => { S.toast = ''; undoSnap = ''; prev.toast = ''; gone(document.querySelector('.toast')); }, undo ? (byKey ? 45000 : 12000) : 2600);
  render();
}

/** Action qui efface quelque chose : faite tout de suite, avec « Annuler » pendant quelques secondes (pas de fenêtre de confirmation). */
let undoSnap = '';
export function undoable(msg: string, fn: (s: State) => void) {
  const snap = JSON.stringify(S.state);
  commit(fn);
  offerUndo(snap, msg);
}
/** Des données d'une autre copie viennent d'arriver : « Annuler » les effacerait, on le retire. */
export function dropUndo() { if (undoSnap) { undoSnap = ''; S.toast = ''; document.querySelector('.toast')?.remove(); } }
/** Propose « Annuler » pour revenir à un état noté avant (JSON.stringify(S.state)). */
export function offerUndo(snap: string, msg: string) {
  undoSnap = snap;
  toast(msg, true);
}
on('undo', () => {
  if (!undoSnap) return;
  const snap = undoSnap;
  undoSnap = '';
  S.toast = '';
  clearTimeout(toastTimer);
  S.sheets = S.sheets.filter((x) => x.type !== 'loss'); // ouvert par « Ma grossesse s'est arrêtée »
  commit((s) => { for (const k of Object.keys(s)) delete (s as any)[k]; Object.assign(s, JSON.parse(snap)); });
  toast(t('C\'est annulé.'));
});

/** Modifie l'état, enregistre (chiffré) et réaffiche. */
export function commit(fn?: (s: State) => void) {
  const p = S.state.profile, was = p?.lastStart && !!S.state.days[p.lastStart]?.flow;
  fn?.(S.state);
  // « Annuler » remet tout l'état d'avant : dès qu'autre chose est noté, il l'effacerait sans le dire. On le retire.
  dropUndo();
  // Date donnée au premier lancement : si on efface ce jour-là, elle ne doit pas continuer à faire des prévisions.
  if (was && S.state.profile.lastStart && !S.state.days[S.state.profile.lastStart]?.flow) delete S.state.profile.lastStart;
  store.save(S.state);
  render();
}

/** Verrouille : oublie la clé, les données déchiffrées et tout code tapé. */
const lockFns: (() => void)[] = [];
/** Appelé à chaque verrouillage. */
export const onLock = (f: () => void) => lockFns.push(f);
export async function lockApp() {
  (document.activeElement as HTMLElement | null)?.blur?.();
  for (const f of lockFns) f();
  await store.lock();
  S.locked = true;
  S.sheets = [];
  S.state = null as any;
  S.a = null as any;
  undoSnap = ''; S.toast = ''; const lv = document.getElementById('live'); if (lv) lv.textContent = ''; // la copie gardée pour « Annuler » contient des données déchiffrées
  if (S.ob?.draft) delete S.ob.draft.pin;
  document.getElementById('print')?.remove(); // 0.70.56 : le rapport préparé pour l'impression restait dans la page, caché mais lisible
  render();
}

export function applyTheme() {
  const st = S.state?.settings;
  // Écran verrouillé : les réglages sont chiffrés, on garde seulement le thème (non sensible) en clair.
  let saved = 'auto';
  try { saved = localStorage.getItem('nacre-t') || 'auto'; } catch {}
  const th = st?.theme || saved;
  try { if (st) localStorage.setItem('nacre-t', th); } catch {}
  const dark = th === 'dark' || (th === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.palette = (st?.plus && st.palette) || 'perle';
  // Taille du texte (0.66) : agrandit toute l'interface ; gardée en clair (non sensible) pour l'écran verrouillé.
  let z = 0;
  try { if (st) localStorage.setItem('nacre-z', String(st.textSize || 0)); z = Number(localStorage.getItem('nacre-z')) || 0; } catch { z = st?.textSize || 0; }
  document.documentElement.style.zoom = z ? String(ZOOM[z] || 1) : '';
  document.documentElement.dataset.z = String(z);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121018' : '#F6F3F1');
  let discreet = !!st?.discreet;
  try { if (st) localStorage.setItem('nacre-d', discreet ? '1' : '0'); else discreet = localStorage.getItem('nacre-d') === '1'; } catch {}
  document.title = discreet ? t('Carnet|discret') : 'Nacre';
}

/** Tailles du texte proposées dans Réglages. */
export const ZOOM = [1, 1.12, 1.25, 1.5, 1.75];
const root = () => document.getElementById('app')!;

/* ---------- Micro-animations ----------
   Tout l'écran est redessiné à chaque changement : on n'anime que ce qui vient vraiment de changer
   (onglet, fiche ouverte, mois, bloc qui se déplie, bouton touché), jamais à chaque saisie. */
let prevView = '';
/** L'écran affiché : l'onglet et sa partie. */
const place = () => [S.tab, S.tab === 'settings' ? S.me : S.tab === 'history' ? S.hist : S.tab === 'explore' ? S.exp : S.tab === 'calendar' ? S.calView : ''].join('/');
/** Un premier écran a déjà été montré depuis le chargement de la page. */
let everShown = false;
const prev = { tab: '', sheet: '', depth: 0, month: '', year: 0, toast: '', shell: false, err: '', errAt: 0, say: '' };
let sayT: any = 0;
let lastTap: { sel: string; at: number } | null = null;
const tapSig = (el: HTMLElement) => {
  const keys = ['a', 'v', 'f', 'k', 'flow', 'tab', 'date', 'sheet', 'page', 'id', 'kind'];
  return keys.filter((k) => el.dataset[k] !== undefined).map((k) => `[data-${k}="${CSS.escape(el.dataset[k]!)}"]`).join('');
};

/** Signature d'un bouton (ses data-*) : le retrouver après un nouveau rendu, pour ne pas perdre le focus (lecteur d'écran, clavier). */
// data-same : une flèche dont la cible change à chaque appui (mois, année) reste la même flèche.
const sig = (x: Element | null) => (x instanceof HTMLElement && x.dataset.a ? x.dataset.same || JSON.stringify(Object.entries(x.dataset).filter(([k]) => !/^(reveal|hold|on)$/.test(k)).sort()) : '');
const findSig = (el: HTMLElement, s: string) => (s ? [...el.querySelectorAll<HTMLElement>('[data-a]')].find((x) => sig(x) === s) || null : null);
/** Dans la fiche du dessus d'abord : l'accueil, inerte derrière, a souvent un bouton jumeau (essai au lecteur d'écran, 0.116). */
const findTop = (el: HTMLElement, s: string) => { const sh = [...el.querySelectorAll<HTMLElement>('.sheet')].pop(); return (sh && findSig(sh, s)) || (S.sheets.length ? null : findSig(el, s)); };
const openers: string[] = []; // bouton qui a ouvert chaque feuille, pour y revenir à la fermeture

export function render() {
  const el = root();
  // Garde la position de défilement de la page et de la feuille ouverte.
  const mainScroll = window.scrollY;
  const sh = el.querySelector('.sheet-body') as HTMLElement | null;
  const sheetScroll = sh?.scrollTop || 0;
  const sheetKey = sh?.dataset.key;
  const focus = document.activeElement as HTMLInputElement | null;
  // 0.70.40 : le titre d'une feuille (focus posé à l'ouverture) a un id ; il ne doit pas compter comme un champ à
  // refocaliser, sinon le focus ne revenait jamais au bouton d'origine à la fermeture (il tombait sur la page).
  const focusId = focus?.id && !(focus.tagName === 'H2' && focus.closest('.sheet')) ? focus.id : '';
  const sel = focus && 'selectionStart' in focus ? [focus.selectionStart, focus.selectionEnd] : null;
  // Phrase de passe en cours de frappe : un nouveau rendu (retour dans l'app…) ne doit pas l'effacer.
  const typing = S.locked ? (document.getElementById('lk-phrase') as HTMLInputElement | null) : null, typed = typing?.value || '', shown = typing?.type === 'text';
  const focusSig = !focusId && focus && el.contains(focus) ? sig(focus) : '';
  // Le focus était sur un titre (posé là exprès) : il doit y rester après un nouveau rendu.
  const onTitle = !!focus && /^H[12]$/.test(focus.tagName) && el.contains(focus);
  const depthBefore = prev.depth, sheetBefore = prev.sheet;

  applyTheme();
  if (!S.state) {
    let l = 'fr';
    try { l = localStorage.getItem('nacre-l') || guessLang(); } catch {}
    setLang(l);
  }
  if (S.state) {
    setLang(S.state.settings.lang);
    try { localStorage.setItem('nacre-l', S.state.settings.lang); } catch {}
    if (!S.locked) S.a = analyze(S.state, today());
    if (S.state.onboarded) ensureContent();
  }
  let html: string;
  if (S.locked) html = views.lock();
  else if (!S.state?.onboarded) html = views.onboarding();
  else html = views.shell();
  const top = sheet();
  if (top && !S.locked) {
    const body = waiting(top.type) || (sheetViews[top.type]?.(top) ?? '');
    const key = top.type + (top.key || '');
    html += `<div class="backdrop" data-a="sheet-close"></div><section class="sheet glass" role="dialog" aria-modal="true"><button class="sheet-grip" data-a="sheet-close" aria-label="${t('Fermer')}"><i aria-hidden="true"></i></button><div class="sheet-body" data-key="${key}">${body}</div></section>`;
  }
  if (S.toast) html += `<div class="toast glass${undoSnap ? ' has-undo' : ''}${S.sheets.length || (S.state && !S.state.onboarded) ? ' up' : ''}"><span>${S.toast}</span>${undoSnap ? `<button class="toast-undo" data-a="undo">${t('Annuler|défaire')}</button>` : ''}</div>`;
  const seenReveal = new Set<string>();
  el.querySelectorAll<HTMLElement>('[data-reveal]').forEach((x) => seenReveal.add(x.dataset.reveal!));
  // « Lire la suite » ouvert : un nouveau rendu de la même vue ne doit pas le refermer.
  const label = (d: Element) => d.querySelector('summary')?.textContent || '', opened = [...el.querySelectorAll('details[open]')].map(label), onSummary = focus?.tagName === 'SUMMARY' ? focus.textContent || '' : '', viewKey = place() + '|' + S.sheets.length + '|' + (top ? top.type + (top.key || '') + (top.tab || '') + (top.page || '') : '');
  const sameDetails = viewKey === prevView; prevView = viewKey;
  const laid = settleBefore(el), left = everShown && !top && !S.locked && prev.sheet ? [...el.querySelectorAll<HTMLElement>('.backdrop:not(.leave), .sheet:not(.leave)')] : [];
  el.innerHTML = html;
  // Fiche fermée par une action (« Valider », « Annuler ») : elle descend, au lieu de disparaître d'un coup (0.187).
  if (left.length && !reduced()) for (const x of left) { if (!x.animate) continue; x.classList.remove('enter', 'next', 'back'); x.classList.add('leave', 'ghost'); x.setAttribute('inert', ''); x.setAttribute('aria-hidden', 'true'); for (const y of x.querySelectorAll('[id]')) y.removeAttribute('id'); el.append(x); setTimeout(() => x.remove(), 170); }
  if (sameDetails && opened.length) for (const d of el.querySelectorAll('details')) if (opened.includes(label(d))) d.open = true;
  if (typed && S.locked) { const f = document.getElementById('lk-phrase') as HTMLInputElement | null; if (f) { f.value = typed; if (shown) { f.type = 'text'; f.parentElement?.querySelector('[data-a="code-show"]')?.setAttribute('aria-pressed', 'true'); } } }
  document.body.classList.toggle('noscroll', !!top);
  // Fiche ouverte : la page derrière ne se lit plus et ne se touche plus.
  if (top && !S.locked) for (const x of el.children) if (!/\b(sheet|backdrop|toast|qexit)\b/.test((x as HTMLElement).className || '')) x.setAttribute('inert', '');
  const shell = !!S.state && !S.locked && !!S.state.onboarded;
  if (shell) {
    const main = el.querySelector('#main');
    if (main && prev.shell && prev.tab && prev.tab !== place()) main.classList.add('tab-enter');
    // À l'ouverture de l'app, tout est à sa place d'un coup, sans rien qui monte (0.185) ; l'entrée animée reste pour le code et la fin du premier démarrage.
    if (main && !prev.shell) main.classList.add(everShown ? 'first-enter' : 'boot-enter');
    if (S.tab === 'calendar' && prev.year && S.calYear && prev.year !== S.calYear && S.calView === 'year' && prev.tab === place()) main?.classList.add('tab-enter', S.calYear > prev.year ? 'go-l' : 'go-r');
    if (S.tab === 'calendar' && prev.month && prev.month !== S.month && prev.tab === place()) el.querySelector('.cal')?.classList.add(S.month > prev.month ? 'slide-l' : 'slide-r');
  }
  const animKey = top && !S.locked ? top.type + (top.key || '') + ':' + S.sheets.length : '';
  const sameView = shell && prev.shell && animKey === prev.sheet && place() === prev.tab;
  if (animKey && animKey !== prev.sheet) {
    const x = el.querySelector('.sheet')?.classList;
    x?.add(S.sheets.length < prev.depth ? 'back' : 'enter');
    if (prev.sheet) x?.add('next'); // une fiche en remplace une autre : le panneau reste, son contenu arrive d'un côté (0.187)
    if (!prev.sheet) el.querySelector('.backdrop')?.classList.add('enter');
  }
  if (S.toast && S.toast !== prev.toast) {
    el.querySelector('.toast')?.classList.add('enter');
    // Annonce par une zone fixe hors du rendu (une zone recréée à chaque rendu n'est pas toujours lue).
    const live = document.getElementById('live');
    if (live) live.textContent = S.toast.replace(/<[^>]*>/g, '') + (undoSnap ? ' ' + t('Bouton Annuler disponible.') : '');
  }
  // Message d'erreur d'un formulaire ou du code : lu aussitôt (il était seulement écrit en rouge).
  const err = [...el.querySelectorAll<HTMLElement>('p[data-err], .lockscreen .errline')].map((x) => x.textContent || '').join(' ').trim();
  // Le compte à rebours du verrouillage change chaque seconde : lu une fois, pas en boucle.
  const errKey = err.replace(/\d+/g, '#');
  if (err && (errKey !== prev.err || (!S.locked && Date.now() - prev.errAt > 1500))) { tell(err); prev.errAt = Date.now(); }
  else if (!err && (prev.err || !sameView)) untell();
  prev.err = errKey;
  // Interrupteurs : ils portent le nom de leur ligne (« Activé » seul ne dit rien) ; aria-checked dit l'état.
  el.querySelectorAll('.switch:not([aria-label])').forEach((x) => { const b = x.closest('.li, .row')?.querySelector('b'); if (b?.textContent) x.setAttribute('aria-label', b.textContent); });
  // Réponses et verdicts (data-say) : lus par la zone fixe, une fois, quand la frappe s'arrête. Une zone recréée à chaque rendu n'est pas lue de façon fiable.
  const say = S.locked ? '' : [...el.querySelectorAll('[data-say]')].map((x) => (x as HTMLElement).innerText || x.textContent || '').join('. ').replace(/\s+/g, ' ').trim();
  if (say !== prev.say || !sameView) {
    clearTimeout(sayT);
    if (!sameView && !hold()) { const live = document.getElementById('live'); if (live) live.textContent = ''; }
    // Un message bref vient de s'afficher : la réponse le laisse finir. Une alerte ou un numéro d'aide n'attend pas.
    const urgent = !!el.querySelector('.sheet .alert:not(.info)[data-say], .sheet [data-say] a[href^="tel:"]');
    const speak = () => { if (S.locked || document.body.classList?.contains('covered')) return; /* page de garde : rien ne se dit par-dessous */ const w = urgent ? 0 : hold(); if (w) { sayT = setTimeout(speak, w); return; } const live = document.getElementById('live'); if (live) live.textContent = say; };
    if (say) sayT = setTimeout(speak, 800);
  }
  prev.say = say;
  if (sameView) el.querySelectorAll<HTMLElement>('[data-reveal]').forEach((x) => { if (!seenReveal.has(x.dataset.reveal!)) x.classList.add('reveal'); });
  if (lastTap && Date.now() - lastTap.at < 800) {
    try { el.querySelectorAll(lastTap.sel).forEach((x) => x.classList.add('pop')); } catch {}
    lastTap = null;
  }
  everShown = true;
  const swapped = !!animKey && !!prev.sheet && animKey !== prev.sheet;
  Object.assign(prev, { tab: place(), sheet: animKey, depth: S.sheets.length, month: S.month, year: S.calYear || 0, toast: S.toast, shell });

  const nb = el.querySelector('.sheet-body') as HTMLElement | null;
  const h2 = nb?.querySelector('h2');
  if (h2) { if (!h2.id) h2.id = 'sheet-title'; el.querySelector('.sheet')?.setAttribute('aria-labelledby', h2.id); }
  if (nb && nb.dataset.key === sheetKey) nb.scrollTop = sheetScroll;
  if (!top) window.scrollTo(0, mainScroll);
  if (sameView && everShown) settleAfter(el, laid); else if (swapped) settleHeight(el, laid);
  if (focusId) {
    const f = document.getElementById(focusId) as HTMLInputElement | null;
    if (f) {
      f.focus();
      if (sel && f.setSelectionRange && sel[0] !== null) try { f.setSelectionRange(sel[0], sel[1]); } catch {}
    }
  }
  const auto = el.querySelector('[data-autofocus]') as HTMLElement | null;
  // Champ qui avait le focus : gardé s'il existe encore ; s'il a disparu (fiche fermée), le focus revient au bouton d'origine (0.82.3).
  const kept = !!focusId && !!document.getElementById(focusId);
  if (auto && !kept) {
    if (top && S.sheets.length > depthBefore) { while (openers.length < S.sheets.length - 1) openers.push(''); openers.push(focusSig); }
    auto.focus();
  } else if (!kept && !S.locked) {
    // Feuille ouverte : le focus va sur son titre. Fermée : il revient au bouton qui l'avait ouverte. Sinon : il reste sur le bouton touché.
    let target: HTMLElement | null = null;
    const depth = top ? S.sheets.length : 0;
    if (depth > depthBefore) {
      while (openers.length < depth - 1) openers.push('');
      openers.push(focusSig);
      target = el.querySelector('.sheet-body h2');
    } else if (depth < depthBefore) {
      let s = '';
      while (openers.length > depth) s = openers.pop() || '';
      target = findTop(el, s) || el.querySelector(top ? '.sheet-body h2' : '#main h1');
    } else if (animKey && animKey !== sheetBefore) target = el.querySelector('.sheet-body h2'); // feuille remplacée
    else if (onSummary && sameDetails) target = [...el.querySelectorAll<HTMLElement>('summary')].find((x) => x.textContent === onSummary) || null;
    else target = findTop(el, focusSig) || (focusSig || onTitle ? el.querySelector(top ? '.sheet-body h2' : '#main h1') : null); // le bouton touché a disparu : on repart du titre
    if (target) {
      if (/^H[12]$/.test(target.tagName) && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  }
  // Écran du code : la place reste sur la touche appuyée ; si le bouton a disparu, elle va au titre.
  else if (!kept) { const x = findSig(el, focusSig) || (focusSig ? el.querySelector<HTMLElement>('.lockscreen h1') : null); if (x) { if (x.tagName === 'H1') x.tabIndex = -1; x.focus({ preventScroll: true }); } }
  const at = S.sheets.length + ':' + (S.ob?.step ?? ''), was = grewFrom.split(':'); // la pile de fiches grandit, ou l'étape change
  if (at !== grewFrom) { if (S.sheets.length > Number(was[0] || 0) || (was[1] !== undefined && was[1] !== at.split(':')[1])) grewAt = Date.now(); grewFrom = at; }
  scheduleBackSync();
  if (S.go && S.state && !S.locked && S.state.onboarded) {
    const g = S.go; S.go = '';
    setTimeout(() => handlers['go-' + g]?.(document.body, new Event('go')), 0);
  }
  for (const f of afterRender) f();
}

onContent(() => { if (S.state && !S.locked && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) render(); });
export function scrollToId(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
}

// Un champ quitté en touchant un bouton enregistre d'abord, et redessine : le bouton visé n'existait plus, et l'appui était perdu. On attend la fin de l'appui.
let pressing = false; const later: (() => void)[] = [];
const flushLater = () => setTimeout(() => { pressing = false; for (const f of later.splice(0)) f(); }, 0);
/** Quand une fiche ou une étape vient d'apparaître. */
let grewAt = 0, grewFrom = '';
/** Branche les écouteurs une seule fois, sur le document. */
export function listen() {
  document.addEventListener('click', async (ev) => {
    const el = (ev.target as HTMLElement).closest('[data-a]') as HTMLElement | null;
    if (!el) return;
    // Deuxième appui d'une double-touche : la fiche vient de s'ouvrir (ou se ferme) sous le doigt, il ne doit rien cocher.
    if (ev.detail > 0 && el.dataset.a !== 'undo' && el.dataset.a !== 'quick-exit' && (closing || Date.now() - grewAt < 380)) { ev.preventDefault(); return; }
    for (const f of later.splice(0)) f(); // ce qui vient d'être tapé s'enregistre avant l'action du bouton
    const fn = handlers[el.dataset.a!];
    if (fn) {
      lastTap = { sel: tapSig(el), at: Date.now() };
      ev.preventDefault();
      await fn(el, ev);
      tellStep(el);
    }
  });
  document.addEventListener('mousedown', () => { pressing = true; setTimeout(() => { if (pressing) flushLater(); }, 1500); }, true);
  document.addEventListener('mouseup', flushLater, true);
  const inp = async (ev: Event) => {
    const el = (ev.target as HTMLElement).closest('[data-in]') as HTMLElement | null;
    if (!el) return;
    const name = el.dataset.in!;
    const lazy = el.dataset.on || 'input';
    if (ev.type !== lazy && !(lazy === 'input' && ev.type === 'change' && (el as HTMLInputElement).type === 'file')) return;
    // 0.70.52 : le « max » d'un champ date n'est pas appliqué quand on tape la date au clavier. Pour les dates qui doivent
    // être passées (max = aujourd'hui ou avant), une date future est refusée ici, pour tous les champs à la fois.
    const f = el as HTMLInputElement;
    if (f.type === 'date' && f.value && f.max && f.max <= today() && f.value > f.max) {
      f.value = f.defaultValue && f.defaultValue <= f.max ? f.defaultValue : '';
      toast(t('Choisis une date passée.'));
      return;
    }
    if (ev.type === 'change' && pressing && lazy === 'change') { later.push(() => { if (S.state && !S.locked) inputs[name]?.(el, ev); }); return; }
    await inputs[name]?.(el, ev);
  };
  document.addEventListener('input', inp);
  document.addEventListener('change', inp);
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && sheet()) closeSheet();
    // Clavier : Tab reste dans la feuille ouverte (fenêtre modale).
    if (ev.key === 'Tab' && sheet()) {
      const sh = document.querySelector('.sheet');
      const items = sh ? [...sh.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => !(x as HTMLButtonElement).disabled && x.offsetParent !== null) : [];
      if (items.length) {
        const first = items[0], last = items[items.length - 1], cur = document.activeElement as HTMLElement;
        if (ev.shiftKey && (cur === first || !sh!.contains(cur))) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && (cur === last || !sh!.contains(cur))) { ev.preventDefault(); first.focus(); }
      }
    }
    const el = ev.target as HTMLElement;
    if (ev.key === 'Enter' && el.dataset?.enter) {
      ev.preventDefault();
      handlers[el.dataset.enter]?.(el, ev);
    }
  });
}

/* ---------- Bouton retour du téléphone ----------
   Une « garde » dans l'historique du navigateur : tant qu'il y a quelque chose à fermer
   (fiche, étape du premier lancement, autre onglet qu'Aujourd'hui), le retour ferme ça au lieu de quitter l'app. */
const backFns: (() => (() => void) | null)[] = [];
/** Les modules ajoutent leurs propres cas (écran verrouillé, premier lancement). */
export const onBack = (f: () => (() => void) | null) => backFns.push(f);
function backTarget(): (() => void) | null {
  for (const f of backFns) { const r = f(); if (r) return r; }
  if (S.locked || !S.state?.onboarded) return null;
  if (S.sheets.length) return () => closeSheet();
  if (S.tab !== 'today') return () => { S.tab = 'today' as Tab; render(); window.scrollTo(0, 0); };
  return null;
}
let skipPop = 0;
/** Sortie rapide en cours : on ne touche plus à l'historique, sinon le départ est annulé. */
let leaving = false; export const setLeaving = () => { leaving = true; };
export const hasGuard = () => { try { return !!history.state?.nacre; } catch { return false; } };
export function syncBack() {
  if (leaving) return;
  try {
    const need = !!backTarget();
    if (need && !hasGuard()) history.pushState({ nacre: 1 }, '');
    else if (!need && hasGuard()) { skipPop++; history.back(); }
  } catch { /* historique indisponible */ }
}
window.addEventListener('popstate', () => {
  if (skipPop) { skipPop--; return; }
  const fn = backTarget();
  if (fn) fn();
  setTimeout(syncBack, 0);
});
let syncT: any = 0;
export const scheduleBackSync = () => { clearTimeout(syncT); syncT = setTimeout(syncBack, 0); };

on('sheet-close', () => closeSheet());
on('tab', (el) => {
  S.tab = el.dataset.tab as Tab; S.me = '';
  if (el.dataset.part) (S as any)[S.tab === 'history' ? 'hist' : 'exp'] = el.dataset.part;
  S.ringSel = '';
  S.calEdit = false;
  S.sheets = [];
  render();
  window.scrollTo(0, 0);
});
on('open', (el) => openSheet({ type: el.dataset.sheet!, ...el.dataset }));

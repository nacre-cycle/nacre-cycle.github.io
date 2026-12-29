// Bloc 1 de la 0.12 (2026-12-19) : ce que les grosses apps ont et qu'on peut faire sans serveur.
// Notifications (best effort, Android installé), raccourcis de l'icône, export vers l'agenda,
// partage avec un ou une partenaire (envoyé par la personne elle-même), plaquette de pilule.
import { gestDates } from './extras.ts';
import { hardDates } from './moodcard.ts';
import { phaseKnown } from './when.ts';
import { likely } from './chances.ts';
import { nextText } from './chances.ts';
import { isDecoy } from './store.ts';
import { myRemDates } from './myrem.ts';
import { S, on, sheetView, commit, openSheet, replaceSheet, toast, onRender } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon, noteIcon } from './icons.ts';
import { t, tn, fmtRange, fmtDM, colon } from './i18n.ts';
import { inLochia, type Analysis } from './cycles.ts';
import { quantile } from './predict.ts';
import type { State } from './model.ts';
import { justBleed } from './bleeds.ts';
import { flowLabel } from './labels.ts';
import { monthlyDates, phaseOf } from './more.ts';
import { contraDates } from './extras.ts';
import { treatDates } from './treat.ts';
import { isPlus } from './plus.ts';

/* ---------- Notifications ----------
   Le navigateur ne sait pas programmer une notification à une heure précise. Sur Android, une app installée
   peut être réveillée environ une fois par jour (« synchronisation périodique ») : le service worker regarde
   alors s'il y a un rappel prévu ce jour-là. Pour ça, il lui faut une petite liste en clair : des dates et un
   texte neutre, jamais le mot « règles » ni aucune donnée de santé. Rien ne quitte le téléphone. */
const DB = 'nacre-notif';
function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function kvSet(k: string, v: unknown) {
  const db = await idb();
  await new Promise<void>((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
  db.close();
}

/** Les rappels des 21 prochains jours : une date, un texte neutre. */
export function notifPlan(s: State, a: Analysis): { d: string; b: string }[] {
  const r = s.settings.remind, T = today();
  const items: { d: string; b: string }[] = [];
  const add = (d: string, b: string) => { if (d >= T && !items.some((x) => x.d === d)) items.push({ d, b }); };
  // Pilule : chaque jour de comprimé actif.
  if (r.pill && s.profile.contra === 'pill' && a.kind === 'pack' && a.pack && !a.ptest) {
    for (let i = 0; i < 21; i++) {
      const day = ((a.pack.day - 1 + i) % 28) + 1;
      if (day <= a.pack.active) add(addDays(T, i), t('C\'est le moment de ton rappel du jour.'));
    }
  }
  if (r.period && a.kind === 'normal' && a.next && !a.inPeriod) add(addDays(likely(a), -r.periodDays), t('Un petit rappel t\'attend dans ton carnet.'));
  // Seulement les jours où une carte attend vraiment sur l'accueil (0.94).
  const visits = isPlus() ? (s.settings.visits || []).flatMap((v) => [addDays(v.date, -1), v.date]).filter((d) => d <= addDays(T, 20)) : [];
  for (const d of [...contraDates(s, a), ...monthlyDates(s, a), ...hardDates(s, a), ...visits, ...myRemDates(a), ...treatDates(s, T)]) add(d, t('Un petit rappel t\'attend dans ton carnet.'));
  if (r.daily) for (let i = 0; i < 21; i++) add(addDays(T, i), t('Comment s\'est passée ta journée ? Note-la en un geste.'));
  return items.sort((x, y) => (x.d < y.d ? -1 : 1));
}

let lastPlan = '', planT: any = 0;
function syncNotif() {
  clearTimeout(planT);
  planT = setTimeout(() => {
    if (!S.state || S.locked || !S.a || isDecoy()) return; // l'autre carnet ne touche pas aux rappels du vrai
    const st = S.state.settings;
    const plan = st.notif ? { on: true, title: st.discreet ? t('Carnet|discret') : 'Nacre', icon: noteIcon(!!st.discreet), items: notifPlan(S.state, S.a) } : { on: false, items: [] };
    const js = JSON.stringify(plan);
    if (js === lastPlan) return;
    lastPlan = js;
    kvSet('plan', plan).catch(() => {});
  }, 1500);
}
onRender(syncNotif);

const swReady = (): Promise<ServiceWorkerRegistration | null> => ('serviceWorker' in navigator)
  ? Promise.race([navigator.serviceWorker.ready, new Promise<null>((r) => setTimeout(() => r(null), 1500))])
  : Promise.resolve(null);

async function registerBg(): Promise<boolean> {
  try {
    const reg: any = await swReady();
    if (!reg?.periodicSync) return false;
    const perm = await navigator.permissions.query({ name: 'periodic-background-sync' as PermissionName });
    if (perm.state !== 'granted') return false;
    await reg.periodicSync.register('nacre-rappel', { minInterval: 12 * 3600 * 1000 });
    return true;
  } catch { return false; }
}

/** Allumées, et autorisées par ce téléphone : un réglage venu d'une sauvegarde ne suffit pas. */
const notifLive = () => !!S.state.settings.notif && 'Notification' in window && Notification.permission === 'granted';
export function notifSection(): string {
  const st = S.state.settings;
  const supported = 'Notification' in window;
  const live = notifLive(), status = !st.notif ? '' : !live ? (supported ? `<p class="small" style="margin:0 16px 12px;color:var(--amber-tx)">${t('Pas encore autorisées sur ce téléphone. Active-les ici pour recevoir tes rappels.')}</p>` : '')
    : st.notifBg ? `<p class="small" style="margin:0 16px 12px">${t('Actif. Android choisit l\'heure, en général une fois par jour. Le texte ne dit rien de ta santé. Les dates des rappels ne sont pas chiffrées sur ce téléphone.')}</p>`
      : `<p class="small" style="margin:0 16px 12px;color:var(--amber-tx)">${t('Ton navigateur ne permet pas encore les rappels quand Nacre est fermée. Installe Nacre sur l\'écran d\'accueil (avec Chrome sur Android), puis désactive et réactive les notifications.')}</p>`;
  return `<p class="section-title" role="heading" aria-level="3">${t('Sur ce téléphone')}</p><section class="list glass">
    <div class="li">${icon('bell')}<span class="lt"><b>${t('Notifications')}</b><small>${supported ? t('Expérimental : texte neutre, jamais de détail de santé') : t('Pas disponibles dans ce navigateur')}</small></span><button class="switch" role="switch" aria-checked="${live}" data-a="notif-tog" ${supported ? '' : 'disabled'}><span class="sr">${live ? t('Activé') : t('Désactivé')}</span></button></div>
    ${status}
    ${live ? `<div data-reveal="ntest" style="padding:0 16px 14px"><button class="btn soft" data-a="notif-test">${t('Essayer une notification')}</button></div>` : ''}
  </section>`;
}
on('notif-tog', async () => {
  if (notifLive()) {
    commit((s) => { s.settings.notif = false; s.settings.notifBg = false; });
    try { const reg: any = await swReady(); await reg?.periodicSync?.unregister('nacre-rappel'); } catch {}
    return;
  }
  if (!('Notification' in window)) return;
  const p = await Notification.requestPermission();
  if (p !== 'granted') { toast(t('Notifications refusées. Tu peux les autoriser dans les réglages du navigateur.')); return; }
  const bg = await registerBg();
  commit((s) => { s.settings.notif = true; s.settings.notifBg = bg; });
});
on('notif-test', async () => {
  const title = S.state.settings.discreet ? t('Carnet|discret') : 'Nacre';
  const opts = { body: t('Un petit rappel t\'attend dans ton carnet.'), icon: noteIcon(!!S.state.settings.discreet), tag: 'nacre' };
  try {
    const reg = await swReady();
    if (reg) await reg.showNotification(title, opts); else new Notification(title, opts);
  } catch { toast(t('Impossible d\'afficher la notification sur ce navigateur.')); }
});

/* ---------- Raccourcis de l'icône (appui long) : ?go=log, ?go=start ---------- */
on('go-log', () => openSheet({ type: 'day', date: today() }));
on('go-start', () => {
  if (S.a.inPeriod || S.a.kind === 'pregnancy' || inLochia(S.state, today())) { openSheet({ type: 'day', date: today() }); return; }
  openSheet({ type: 'gostart' });
});
const FLOWNOW = ['spotting', 'light', 'medium', 'heavy', 'xheavy'] as const;
sheetView('gostart', () => justBleed(S.state, S.a) ? `<h2>${t('Quel saignement aujourd\'hui ?')}</h2>
  <div class="chips" style="margin:14px 0">${FLOWNOW.map((f) => `<button class="chip" data-a="bleed-now" data-v="${f}">${flowLabel(f)}</button>`).join('')}</div>
  <button class="btn soft" data-a="open" data-sheet="startday">${t('Il a commencé un autre jour')}</button>` : `<h2>${S.state.profile.mode === 'hormone' ? t('Ton saignement a commencé aujourd\'hui ?') : t('Tes règles ont commencé aujourd\'hui ?')}</h2>
  <div class="btns" style="margin-top:14px"><button class="btn" data-a="period-start-close">${t('Oui, aujourd\'hui')}</button><button class="btn soft" data-a="open" data-sheet="startday">${t('Un autre jour')}</button></div>`);

/* ---------- Export vers l'agenda (.ics) ---------- */
const ymd = (d: string) => d.replace(/-/g, '');
function icsWindows(a: Analysis, fert: boolean) {
  const out: { from: string; to: string; kind: 'p' | 'f' | 'g'; what?: string }[] = [];
  if (!a.next || !a.center) return out;
  // En retard : la fourchette passée ne sert plus ; on couvre les prochains jours, où elles restent attendues.
  if (a.late > 0 && a.dist && a.lastStart) out.push({ from: today(), to: [addDays(a.lastStart, quantile(a.dist, 0.5)), today()].sort()[1], kind: 'p' });
  else out.push({ ...a.next, kind: 'p' });
  a.upcoming.filter((w) => w.to >= today()).forEach((w) => out.push({ ...w, kind: 'p' }));
  if (fert && a.fertile) for (let k = 0; k <= 3; k++) {
    const from = addDays(a.fertile.from, k * a.len), to = addDays(a.fertile.to, k * a.len);
    if (to >= today()) out.push({ from, to, kind: 'f' });
  }
  // Anneau et patch : le retrait, le changement et la pose des quatre prochaines semaines (0.148).
  if (a.kind === 'pack' && a.pack && S.state) for (const g of gestDates(S.state, a, 28)) out.push({ from: g.d, to: g.d, kind: 'g', what: g.what });
  return out.sort((x, y) => (x.from < y.from ? -1 : 1));
}
// 0.70.54 : norme des agendas (RFC 5545) — virgule, point-virgule, barre oblique inverse et retour à la ligne échappés,
// lignes de plus de 75 octets repliées (les phrases traduites, en allemand surtout, dépassaient).
const icsTxt = (s: string) => s.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');
export function icsFold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = []; let cur = '', max = 75;
  for (const ch of line) {
    if (enc.encode(cur + ch).length > max) { parts.push(cur); cur = ''; max = 74; }
    cur += ch;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}
export function icsText(a: Analysis, clear: boolean, fert: boolean, hide = !clear) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const ev = icsWindows(a, fert).map((w, i) => [
    'BEGIN:VEVENT',
    `UID:${ymd(w.from)}-${w.kind}-${i}@${hide ? 'carnet' : 'nacre'}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(w.from)}`,
    `DTEND;VALUE=DATE:${ymd(addDays(w.to, 1))}`,
    `SUMMARY:${icsTxt(clear ? (w.what || w.kind === 'p' ? w.what || t('Règles prévues') : t('Fenêtre fertile estimée')) : t('Rappel'))}`,
    `DESCRIPTION:${clear && !w.what ? icsTxt(t('Estimation, ne pas utiliser comme contraception.')) : ''}`,
    'TRANSP:TRANSPARENT',
    'END:VEVENT',
  ].map(icsFold).join('\r\n'));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${hide ? t('Carnet|discret') : 'Nacre'}//FR`, 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR', ''].join('\r\n');
}
export async function shareFile(name: string, type: string, data: BlobPart) {
  const file = new File([data], name, { type });
  try {
    if ((navigator as any).canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
  } catch (e: any) { if (e?.name === 'AbortError') return; }
  const url = URL.createObjectURL(file);
  const el = document.createElement('a');
  el.href = url; el.download = name;
  document.body.appendChild(el); el.click(); el.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
/** En mode discret, le texte neutre est proposé d'abord. */
const icsClear = (sh: any) => (sh.clear ?? (S.state.settings.discreet ? '0' : '1')) !== '0';
sheetView('ics', (sh) => {
  const a = S.a;
  const clear = icsClear(sh), fert = sh.fert === '1' && !!a.fertile;
  if (!a.next) return `<h2>${t('Ajouter à mon agenda')}</h2><p class="muted">${t('Il faut une prévision pour l\'ajouter à ton agenda : note d\'abord tes règles.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const n = icsWindows(a, fert).length;
  return `<h2>${t('Ajouter à mon agenda')}</h2>
  <p class="muted">${t('Nacre crée un fichier avec tes prochaines règles prévues. Ouvre-le avec l\'agenda de ton téléphone. Rien n\'est envoyé : c\'est toi qui l\'importes, et tu peux aussi le transmettre.')}</p>
  <h3>${t('Texte des événements')}</h3>
  <div class="seg"><button data-a="ics-set" data-k="clear" data-v="1" aria-pressed="${clear}">${t('Clair|texte')}</button><button data-a="ics-set" data-k="clear" data-v="0" aria-pressed="${!clear}">${t('Discret (« Rappel »)')}</button></div>
  ${a.fertile ? `<h3>${t('Fenêtre fertile')}</h3><div class="seg"><button data-a="ics-set" data-k="fert" data-v="0" aria-pressed="${!fert}">${t('Sans')}</button><button data-a="ics-set" data-k="fert" data-v="1" aria-pressed="${fert}">${t('Avec')}</button></div>` : ''}
  <p class="small">${tn(n, '{n} événement.', '{n} événements.') + ' ' + t('L\'agenda ne se met pas à jour tout seul : refais un fichier si tes prévisions changent.')}</p>
  <button class="btn" data-a="ics-go">${icon('calendar', 20)} ${t('Créer le fichier agenda')}</button>`;
});
on('ics-set', (el) => { const sh = S.sheets[S.sheets.length - 1]; replaceSheet({ ...sh, [el.dataset.k!]: el.dataset.v }); });
on('ics-go', async () => {
  const sh = S.sheets[S.sheets.length - 1];
  const clear = icsClear(sh), hide = !clear || !!S.state.settings.discreet;
  await shareFile(hide ? 'carnet.ics' : 'nacre.ics', 'text/calendar', icsText(S.a, clear, sh.fert === '1' && !!S.a.fertile, hide));
});

/* ---------- Partager avec un ou une partenaire (sans serveur) ---------- */
const PHASE_NAME = () => ({ period: t('règles'), follicular: t('première partie du cycle'), fertile: t('fenêtre fertile estimée'), luteal: t('deuxième partie du cycle') } as Record<string, string>);
const SUPPORT = () => ({
  period: t('fatigue et crampes ; la chaleur, le repos et un peu de patience aident.'),
  follicular: t('plus d\'énergie : un bon moment pour des projets à deux.'),
  fertile: t('une bonne énergie, parfois une libido plus forte.'),
  luteal: t('une humeur plus fragile en fin de phase : la douceur aide.'),
} as Record<string, string>);
function partnerText(sh: any): string {
  const a = S.a, T = today();
  const lines = [t('Petit point sur mon cycle :')];
  const ph = a.inPeriod || phaseKnown(S.state, a) ? phaseOf(a) : null; // une phase devinée ne se partage pas
  if (sh.next !== '0' && a.next) lines.push('• ' + (a.inPeriod ? t('J\'ai mes règles en ce moment.') : a.late > 0 ? t('Mes règles sont un peu en retard.') : t('Prochaines règles : {r}.', { r: nextText(a).replace(/^./, (c) => c.toLowerCase()) })));
  // Confidentialité : sans le partage de la fenêtre fertile, rien ne doit la laisser deviner.
  const hideFert = sh.fert !== '1' && ph === 'fertile';
  if (sh.phase !== '0' && ph) lines.push('• ' + t('Aujourd\'hui : {p}.', { p: hideFert ? t('milieu de cycle') : PHASE_NAME()[ph] }));
  if (sh.fert === '1' && a.fertile && a.fertile.to >= T) lines.push('• ' + t('Fenêtre fertile estimée : {r} (estimation, pas une contraception).', { r: fmtRange(a.fertile.from, a.fertile.to).replace(/^./, (c) => c.toLowerCase()) }));
  if (sh.help !== '0' && ph) lines.push('• ' + t('En ce moment, souvent : {h}', { h: hideFert ? t('une bonne énergie.') : SUPPORT()[ph] }));
  return lines.length > 1 ? lines.join('\n') : '';
}
sheetView('partner', (sh) => {
  const a = S.a;
  const tog = (k: string, label: string, def: boolean) => { const v = sh[k] === undefined ? def : sh[k] === '1'; return `<button class="chip" data-a="partner-set" data-k="${k}" data-v="${v ? '0' : '1'}" aria-pressed="${v}">${label}</button>`; };
  const norm = { ...sh, next: sh.next ?? '1', phase: sh.phase ?? '1', help: sh.help ?? '1', fert: sh.fert ?? '0' };
  const msg = partnerText(norm), off = msg ? '' : ' disabled';
  return `<h2>${t('Partager avec un ou une partenaire')}</h2>
  <p class="muted">${t('Pas de compte, pas de serveur : Nacre prépare un petit message, et c\'est toi qui l\'envoies, à qui tu veux, quand tu veux.')}</p>
  <h3>${t('Ce que je partage')}</h3>
  <div class="chips">${tog('next', t('Prochaines règles'), true)}${phaseOf(a) ? tog('phase', t('Phase du jour'), true) + tog('help', t('Ce que je ressens souvent'), true) : ''}${a.fertile ? tog('fert', t('Fenêtre fertile'), false) : ''}</div>
  <div class="card glass prose" style="white-space:pre-line;margin-top:12px">${esc(msg || t('Rien à partager pour l\'instant : aucune information n\'est choisie, ou Nacre n\'a pas de prévision en ce moment.'))}</div>
  <div class="btns"><button class="btn" data-a="partner-go"${off}>${icon('share', 20)} ${t('Envoyer')}</button><button class="btn soft" data-a="partner-copy"${off}>${t('Copier')}</button></div>
  ${a.next && a.kind === 'normal' ? `<button class="btn soft" data-a="partner-img" style="margin-top:12px">${icon('calendar', 20)} ${t('Image des 3 prochains mois')}</button>` : ''}
  ${a.next ? `<button class="link" data-a="open" data-sheet="ics" style="margin-top:12px">${t('Partager aussi les dates en fichier agenda')}</button>` : ''}`;
});
on('partner-set', (el) => { const sh = S.sheets[S.sheets.length - 1]; replaceSheet({ ...sh, [el.dataset.k!]: el.dataset.v }); });
const curPartner = () => { const sh = S.sheets[S.sheets.length - 1]; return partnerText({ ...sh, next: sh.next ?? '1', phase: sh.phase ?? '1', help: sh.help ?? '1', fert: sh.fert ?? '0' }); };
on('partner-go', async () => {
  const text = curPartner();
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e: any) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast(t('Message copié : colle-le dans ta messagerie.')); } catch { toast(t('Copie impossible sur ce navigateur.')); }
});
on('partner-img', async () => {
  const sh = S.sheets[S.sheets.length - 1];
  const { partnerImage } = await import('./partnerimg.ts');
  const blob = await partnerImage(S.a, (sh.fert ?? '0') === '1' && !!S.a.fertile, !!S.state.settings.discreet);
  await shareFile(t('mes-3-prochains-mois') + '.png', 'image/png', blob);
});
on('partner-copy', async () => {
  try { await navigator.clipboard.writeText(curPartner()); toast(t('Message copié : colle-le dans ta messagerie.')); } catch { toast(t('Copie impossible sur ce navigateur.')); }
});

/* ---------- Plaquette de pilule ---------- */
export function pillPack(s: State, a: Analysis): string {
  if (!a.pack) return '';
  const T = today();
  const start = addDays(T, -(a.pack.day - 1));
  let took = 0, lost = 0;
  let cells = '';
  for (let i = 1; i <= 28; i++) {
    const d = addDays(start, i - 1);
    const v = s.days[d]?.pill;
    if (v === 'taken') took++; else if (v === 'missed') lost++;
    const cls = i > a.pack.active ? 'brk' : v === 'taken' ? 'ok' : v === 'missed' ? 'miss' : d < T ? 'gap' : '';
    cells += `<i class="${cls}${d === T ? ' now' : ''}" title="${fmtDM(d)}">${i > a.pack.active ? '' : i}</i>`;
  }
  return `<div class="pack" role="img" aria-label="${t('Comprimé {n} sur {m}', { n: Math.min(a.pack.day, a.pack.active), m: a.pack.active })}. ${t('Prise')}${colon()} ${took}, ${t('Oubliée')}${colon()} ${lost}">${cells}</div>
  <p class="small" style="margin:8px 0 0">${t('Comprimé {n} sur {m}', { n: Math.min(a.pack.day, a.pack.active), m: a.pack.active })} · <button class="link" data-a="open" data-sheet="urgent" data-what="pill">${t('J\'ai oublié ma pilule')}</button></p>`;
}

export const toolPages: Record<string, () => string> = {
  missedpill: () => `<h2>${t('Oubli de pilule : que faire ?')}</h2><button class="btn soft" data-a="open" data-sheet="urgent" data-what="pill">${t('Répondre à quelques questions')}</button><div class="prose">
    <p><b>${t('La notice de ta pilule fait foi.')}</b> ${t('Voici les repères généraux. En cas de doute, un ou une pharmacienne peut te répondre tout de suite, sans rendez-vous.')}</p>
    <h3>${t('Pilule combinée (œstrogène et progestatif)')}</h3>
    <ul><li>${t('Moins de 12 heures de retard : prends-la dès que tu y penses, puis la suivante à l\'heure habituelle. La protection est maintenue.')}</li>
    <li>${t('Plus de 12 heures : prends la dernière pilule oubliée tout de suite (même si ça fait deux le même jour), continue la plaquette normalement, et utilise des préservatifs pendant les 7 jours suivants (jusqu\'aux prochaines règles si tu prends une contraception d\'urgence).')}</li>
    <li>${t('Si l\'oubli tombe dans les 7 derniers comprimés actifs : enchaîne directement avec la plaquette suivante, sans faire de pause.')}</li><li>${t('Un comprimé inactif oublié (placebo) ne change rien : jette-le.')}</li></ul>
    <h3>${t('Pilule progestative seule')}</h3>
    <p>${t('Le délai de tolérance est de 12 heures pour certaines (désogestrel), de 3 heures seulement pour d\'autres. Au-delà : prends-la tout de suite, continue, et utilise des préservatifs pendant 7 jours (ou la durée indiquée par la notice).')}</p>
    <h3>${t('Un rapport sans protection ?')}</h3>
    <p>${t('Si tu as eu un rapport dans les 5 jours avant l\'oubli, ou depuis, la contraception d\'urgence est possible : en pharmacie, sans ordonnance (gratuite en France), le plus tôt possible.')}</p>
    <p class="small">${t('Des vomissements ou une forte diarrhée dans les 4 heures après la prise comptent comme un oubli.')}</p></div>`,
};

void diff;

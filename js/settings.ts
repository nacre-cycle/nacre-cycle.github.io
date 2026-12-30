// Réglages (cahier des charges §11) : profil, saisie, prévisions, alertes, rappels, sécurité, apparence, données, aide.
import { wombLabel } from './womb.ts';
import { modeKey, noWomb, pickMode, type ModeKey } from './womb.ts';
import { wombSub } from './wombview.ts';
import { stepName } from './live.ts';
import { holeLink } from './extras.ts';
import { injList, methodFrom, putInj } from './when.ts';
import { keepRisk } from './risk.ts';
import { installed } from './install.ts';
import { condName, conds, healthCards } from './health.ts';
import { stats, getAge } from './cycles.ts';
import { canStop, lastPositive } from './cycles.ts';
import { MIN_PHRASE, codeInput, codeValue, isPhrase, weakPhrase } from './codefield.ts';
import { ZOOM, S, on, onInput, onLock, sheetView, commit, openSheet, closeSheet, replaceSheet, toast, render, onRender, undoable } from './app.ts';
import { APP_VERSION, addDays, diff, today } from './core.ts';
import { gestForm } from './ring.ts';
import { dueOf, packInfo, packNow, startPack, hormoSince, pillLeft } from './when.ts';
import { ALERT_IDS, ALERT_LABELS } from './alerts.ts';
import { icon } from './icons.ts';
import { dueDays, getLang, t, tn, LANGS, fmtNum, fmtShort, fmtStamp, colon } from './i18n.ts';
import { deviceEnd } from './iud.ts';
import { milkRow } from './afterborn.ts';
import { contraLabel, modeLabel, regimenLabel } from './labels.ts';
import type { State, Contra } from './model.ts';
import { HORMONAL } from './model.ts';
import { screen } from './today.ts';
import { topBar } from './top.ts';
import { soft } from './glyphs.ts';
import { obj, objOf, type Obj, modeObj } from './obj.ts';
import * as store from './store.ts';
import { codeErr } from './codeerr.ts';
import { notifSection } from './tools.ts';
import { canPearl } from './pearls.ts';
import { isPlus, paletteRow, plusBadge } from './plus.ts';
import { eraseLabel } from './safety.ts';

const sw = (act: string, on: boolean, extra = '') => `<button class="switch" role="switch" aria-checked="${on}" data-a="${act}" ${extra}><span class="sr">${on ? t('Activé') : t('Désactivé')}</span></button>`;
const liObj = (attrs: string) => { const o = objOf(/data-sheet="(\w+)"/.exec(attrs)?.[1] || ''); return o ? obj(o, 36) : ''; };
/** « o:lune » : un objet ; sinon l'icône au trait. */
const pic = (ic: string) => (ic.startsWith('o:') ? obj(ic.slice(2) as Obj, 36) : icon(ic));
const li = (ic: string, title: string, sub: string, attrs: string, right = icon('chev', 18, 'chev')) =>
  `<button class="li" ${attrs}>${liObj(attrs) || pic(ic)}<span class="lt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right}</button>`;
const liSw = (ic: string, title: string, sub: string, act: string, val: boolean, extra = '') =>
  `<div class="li">${pic(ic)}<span class="lt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${sw(act, val, extra)}</div>`;

// Installation sur l'écran d'accueil (Chrome Android) : le navigateur propose l'événement, on le garde pour le bouton.
let installEvt: any = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (S.state && !S.locked && S.tab === 'settings') render(); }); // ailleurs, rien à redessiner
on('install', async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; render(); });

// Recherche dans les réglages : filtre les lignes sans redessiner l'écran (le clavier reste ouvert).
const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Autres mots pour chaque ligne, dans les 6 langues (sans accents) : on cherche « mot de passe », pas « code de verrouillage ». */
const WORDS: Record<string, string> = {
  'info:privacy': 'confidentialite vie privee donnees privacy data privacidad datos privacidade dados datenschutz daten dati', 'info:help': 'violence ecoute detresse suicide aide help ayuda ajuda hilfe aiuto',
  mode: 'allaitement allaiter breastfeeding lactancia amamentacao stillen allattamento perimenopause testosterone enceinte grossesse accouchement fausse couche ivg menopause pregnant pregnancy miscarriage embarazada embarazo gravida gravidez schwanger incinta gravidanza',
  contra: 'pilule sterilet implant anneau patch diu pill iud ring pastilla pildora anticonceptivo pilula anticoncepcional pille spirale pillola',
  birth: 'age anniversaire birthday edad idade alter eta',
  categories: 'symptome humeur poids temperature glaire rapports symptoms weight sintomas peso gewicht stimmung sintomi umore',
  'set-fertile': 'ovulation fecondite fertility ovulacion fertilidad ovulacao fertilidade eisprung fruchtbar ovulazione fertilita', alerts: 'message alerte sante warnings avisos hinweise avvisi',
  reminders: 'pilule traitement medicament medicine medication pill pastilla medicamento tratamiento tratamento pilula pille medikament behandlung pillola farmaco notification alarme rappel reminder alarm recordatorio notificacion lembrete notificacao notificacoes erinnerung mitteilung promemoria notifica',
  pin: 'mdp mot de passe password pin code verrou contrasena clave codigo bloqueo senha bloqueio passwort sperre blocco',
  bio: 'face id empreinte visage fingerprint face huella cara digital rosto fingerabdruck gesicht impronta volto',
  decoy: 'faux code secret fake falso falscher', 'set-ring': 'cercle anneau collier perle 3d accueil ring circle necklace pearl beads circulo collar perla colar perola kreis kette perlen cerchio collana perle', 'set-discreet': 'cacher masquer nom icone hide name ocultar nombre esconder nome verstecken verbergen nascondere',
  autoerase: 'effacer supprimer delete borrar apagar loschen cancellare', wipe: 'effacer supprimer reset delete erase borrar eliminar apagar excluir loschen entfernen cancellare eliminare',
  export: 'sauvegarde copie nouveau telephone changer backup new phone copia seguridad nuevo telefono backup novo celular sicherung neues handy nuovo telefono',
  import: 'sauvegarde nouveau telephone recuperer flo clue restore new phone recuperar restaurar wiederherstellen ripristina',
  csv: 'excel tableur spreadsheet hoja planilha tabelle foglio', report: 'frauenarzt frauenarztin medecin docteur gyneco sage femme pdf imprimer doctor print medico ginecologa imprimir arzt drucken medico stampa',
  ics: 'calendrier agenda google calendar kalender', partner: 'copain copine mari conjoint partner pareja parceiro compagno', home: 'cartes accueil ecran cards tarjetas inicio cartoes karten startseite schede',
  urgent: 'pilule oubliee lendemain preservatif urgence missed pill condom emergency olvido preservativo esquecimento camisinha vergessen kondom dimenticanza', plus: 'prix payer abonnement price precio preco preis prezzo',
};
// Le filtre tient quand l'écran se redessine (interrupteur touché, fiche refermée) ; il s'efface en quittant l'onglet ou au verrouillage.
let setQ = '';
onRender(() => {
  if (S.locked || S.tab !== 'settings' || S.me) { setQ = ''; return; }
  const el = document.getElementById('set-q') as HTMLInputElement | null;
  if (setQ && el && el.value !== setQ) { el.value = setQ; el.dispatchEvent(new Event('input', { bubbles: true })); }
});
onInput('set-q', (el) => {
  setQ = (el as HTMLInputElement).value;
  const q = norm((el as HTMLInputElement).value.trim());
  const extra = (row: HTMLElement) => { const k = row.dataset.sheet || row.dataset.a || row.querySelector<HTMLElement>('[data-a]')?.dataset.a || ''; return (WORDS[k] || '') + (row.dataset.page ? ' ' + (WORDS['info:' + row.dataset.page] || '') : '') + (k === 'pin' ? ' ' + WORDS.bio : '') + (norm(row.innerText || '').startsWith(norm(t('Langue'))) ? ' anglais espagnol allemand italien portugais traduction language idioma sprache lingua' : norm(row.innerText || '').startsWith(norm(t('Thème'))) ? ' mode nuit sombre noir dark night oscuro escuro dunkel scuro notte' : norm(row.innerText || '').startsWith(norm(t('Taille du texte'))) ? ' police lettre lettres gros grosse grosses petit zoom font letters bigger size letra tamano grande tamanho schrift grosse carattere caratteri' : ''); };
  const text = (row: HTMLElement) => ' ' + (norm(row.innerText || '') + ' ' + extra(row)).replace(/[^a-z0-9+]+/g, ' ');
  // La phrase entière d'abord ; sinon chaque mot utile (« changer mon code », « notifications »), sans sa terminaison.
  const all = [...(el.closest('main') || document).querySelectorAll<HTMLElement>('section.list > .li')].map(text);
  const ws = q.split(/[^a-z0-9]+/).filter((x) => x.length > 3);
  // Un mot en trouve un autre s'il en est le début, ou s'ils ne diffèrent que par la fin : « rappel » n'est pas « rapport », « contraste » n'est pas « contraseña » (0.167).
  const same = (w: string, y: string) => { let k = 0; while (k < w.length && w[k] === y[k]) k++; return k === y.length || (k === w.length && k >= 5) || (k >= 4 && Math.max(w.length, y.length) - k <= 1) || (k >= 6 && Math.max(w.length, y.length) - k <= 2); };
  const hits = (x: string) => { const w = x.split(/[^a-z0-9]+/); return ws.filter((y) => w.some((z) => same(z, y))).length; };
  const whole = !q || all.some((x) => x.includes(' ' + q)) || !ws.length, most = whole ? 0 : Math.max(...all.map(hits));
  const match = (row: HTMLElement | null) => { if (!row) return false; const x = text(row); return whole ? x.includes(' ' + q) || (ws.length === 1 && ws[0] === q && hits(x) > 0) : most > 0 && hits(x) === most; };
  const main = el.closest('main') || document;
  let any = false;
  main.querySelectorAll<HTMLElement>('section.list').forEach((sec) => {
    let n = 0;
    sec.querySelectorAll<HTMLElement>(':scope > .li, :scope > div:not(.li)').forEach((row) => {
      // Les blocs sans titre (sélecteurs sous une ligne) suivent la ligne qui les précède.
      const head = row.classList.contains('li') ? row : (row.previousElementSibling as HTMLElement | null);
      const hit = !q || match(head);
      row.hidden = !hit;
      if (hit) n++;
    });
    sec.hidden = !n;
    const title = sec.previousElementSibling as HTMLElement | null;
    if (title?.classList.contains('section-title')) title.hidden = !n;
    if (n) any = true;
  });
  main.querySelectorAll<HTMLElement>('.me-hub').forEach((x) => { x.hidden = !!q; });
  main.querySelectorAll<HTMLElement>('.me-all').forEach((x) => { x.hidden = !q && !S.me; });
  main.querySelectorAll<HTMLElement>('.shield, .plusentry').forEach((x) => { x.hidden = !!q && !(x.dataset.sheet === 'plus' && ('nacre+ ' + WORDS.plus).includes(q)); if (q && !x.hidden) any = true; });
  const none = main.querySelector<HTMLElement>('.setq-none');
  if (none) none.hidden = any;
});

const lockLabel = (n: number) => (n === 0 ? t('Immédiatement') : n === 60 ? t('Après 1 minute') : n === 300 ? t('Après 5 minutes') : t('Après 15 minutes'));

screen('settings', () => {
  const s = S.state, p = s.profile, st = s.settings;
  const prot = store.isProtected();
  const cyc = p.cycleLen ? t('Cycle de {n} jours', { n: p.cycleLen }) : p.variable ? t('Cycle très variable') : t('Cycle : je ne sais pas');
  // « Ta protection » : ce qui protège déjà tes données, et ce qu'il reste à activer, en un coup d'œil.
  const days = st.lastExport ? Math.floor((Date.now() - st.lastExport) / 864e5) : null;
  const checks: [boolean, string, string][] = [
    [true, t('Chiffré et seulement sur ton téléphone'), ''],
    [prot, prot ? t('Code de verrouillage activé') : t('Ajouter un code de verrouillage'), 'data-a="open" data-sheet="pin"'],
    [days !== null && days <= 45, days === null ? t('Faire une première sauvegarde') : days <= 45 ? t('Sauvegarde récente') : t('Sauvegarde ancienne : en refaire une'), 'data-a="open" data-sheet="export"'],
  ];
  const nOk = checks.filter((c) => c[0]).length;
  const shield = `<section class="card glass shield"><div class="sh-head"><span class="sh-ring" style="--p:${Math.round((nOk / checks.length) * 100)}">${icon('lock', 20)}</span><span><b>${t('Ta protection')}</b><small>${nOk === checks.length ? t('Tout est en place') : tn(checks.length - nOk, '{n} chose à faire', '{n} choses à faire')}</small></span></div>
    ${checks.map(([ok, label, attrs]) => ok ? `<div class="sh-row ok">${icon('check', 16)}<span>${label}</span></div>` : `<button class="sh-row todo" ${attrs}>${icon('plus', 16)}<span>${label}</span>${icon('chev', 16, 'chev')}</button>`).join('')}
  </section>`;
  // Six sujets (0.157). Chacun s'ouvre sur sa page ; toutes les lignes restent dans la page, cachées, pour la recherche.
  const SEC: Record<string, [string, string]> = {
    body: [t('Mon corps'), `
    ${li('user', t('Ma situation'), modeLabel(modeKey(p)), 'data-a="open" data-sheet="mode"')}
    ${li('heart', t('Ma santé, en clair'), conds().length ? (S.state.settings.discreet ? tn(conds().length, '{n} élément', '{n} éléments') : conds().map(condName).join(', ')) : t('Ce qu\'on m\'a déjà dit'), 'data-a="open" data-sheet="health"')}
    ${li('pill', t('Contraception'), contraLabel(p.contra) + (['pill', 'ring', 'patch'].includes(p.contra) ? ' · ' + regimenLabel(p.regimen) : ''), 'data-a="open" data-sheet="contra"')}
    ${li('calendar', t('Durées habituelles'), S.a?.kind === 'normal' && S.a.used.length >= 2 && stats(S.state, S.a).avgCycle ? t('D\'après tes cycles : {c} jours · règles de {p} jours', { c: stats(S.state, S.a).avgCycle!, p: Math.round(stats(S.state, S.a).avgPeriod || S.a.periodLen) }) : cyc + (p.periodLen ? ' · ' + t('règles de {n} jours', { n: p.periodLen }) : ''), 'data-a="open" data-sheet="durations"')}
    ${li('o:bougie', t('Année de naissance'), p.birthYear ? String(p.birthYear) : t('Non renseignée'), 'data-a="open" data-sheet="birth"')}`],
    note: [t('Ce que je note'), `
    ${li('note', t('Ce que je note'), t('Catégories, symptômes, humeurs'), 'data-a="open" data-sheet="categories"')}
    ${liSw('o:fleur', t('Fenêtre fertile estimée'), HORMONAL.includes(p.contra) ? t('Masquée avec ta contraception') : t('Estimation, jamais de « jours sûrs »'), 'set-fertile', st.fertile)}`],
    bells: [t('Rappels et alertes'), `
    ${li('bell', t('Rappels'), t('Dans l\'app et en notification'), 'data-a="open" data-sheet="reminders"')}
    ${li('bell', t('Alertes santé'), t('Activer ou désactiver chaque message'), 'data-a="open" data-sheet="alerts"')}
    ${li('bell', t('Mes rappels à moi'), t('Un rendez-vous, une prise, une date'), 'data-a="open" data-sheet="myrem"')}
    ${li('history', t('Journal des alertes'), t('Ce que Nacre t\'a déjà signalé'), 'data-a="open" data-sheet="alertlog"')}`],
    safe: [t('Sécurité et discrétion'), `
    ${li('lock', t('Code de verrouillage'), prot ? t('Activé') : t('Désactivé (recommandé : l\'activer)'), 'data-a="open" data-sheet="pin"')}
    ${prot ? li('o:telephone', t('Déverrouiller avec le téléphone'), store.hasBio() ? t('Activé (empreinte, visage ou code du téléphone)') : t('Secours si tu oublies ton code'), 'data-a="open" data-sheet="bio"') : ''}
    ${prot ? li('o:horloge', t('Verrouillage automatique'), lockLabel(st.autolock), 'data-a="open" data-sheet="autolock"') : ''}
    ${prot ? li('o:cle', t('Faux code'), store.hasDecoy() ? t('Activé') : t('Ouvre un carnet sans tes données'), 'data-a="open" data-sheet="decoy"') : ''}
    ${liSw('o:lune', t('Mode discret'), t('Nom « Carnet », pas de logo, notifications neutres'), 'set-discreet', st.discreet)}
    ${st.discreet ? liSw('o:livre', t('Page de garde'), t('À l\'ouverture, rien que « Carnet » : un appui montre la suite'), 'set-cover', !!st.cover) : ''}
    ${liSw('o:valise', t('Sortie rapide'), prot ? t('Un bouton en haut cache et verrouille l\'app') : st.quickExit ? t('Sans code, le bouton cache l\'app mais ne la verrouille pas') : t('Ajoute d\'abord un code pour que Nacre se verrouille'), 'set-qexit', !!st.quickExit)}
    ${li('o:sablier', t('Effacement automatique'), eraseLabel(st.autoErase || 0), 'data-a="open" data-sheet="autoerase"')}`],
    look: [t('Affichage'), `
    <div class="li">${obj('soleil', 36)}<span class="lt"><b>${t('Thème')}</b></span></div>
    <div style="padding:0 16px 14px"><div class="seg">${(['auto', 'light', 'dark'] as const).map((k) => `<button data-a="set-theme" data-v="${k}" aria-pressed="${st.theme === k}">${({ auto: t('Automatique'), light: t('Clair'), dark: t('Sombre') })[k]}</button>`).join('')}</div></div>
    ${li('today', t('Mon accueil'), t('Choisir et ranger les cartes'), 'data-a="open" data-sheet="home"')}
    ${canPearl() ? liSw('o:collier', t('Collier de perles en 3D'), t('Sur l\'accueil, à la place du cercle simple'), 'set-ring', st.ring !== 'simple') : ''}
    <div class="li">${obj('loupe', 36)}<span class="lt"><b>${t('Taille du texte')}</b></span></div>
    <div style="padding:0 16px 14px"><div class="seg">${ZOOM.map((z, k) => `<button data-a="set-zoom" data-v="${k}" aria-pressed="${(st.textSize || 0) === k}">${fmtNum(Math.round(z * 100))} %</button>`).join('')}</div></div>
    <div class="li">${obj('fleur', 36)}<span class="lt"><b>${t('Couleurs')} ${isPlus() ? '' : plusBadge()}</b></span></div>
    <div style="padding:0 16px 14px">${paletteRow()}</div>
    <div class="li">${obj('bulle', 36)}<span class="lt"><b>${t('Langue')}</b><small>${t('Traductions autres que le français : à relire')}</small></span></div>
    <div style="padding:0 16px 14px"><select class="field" data-in="set-lang" data-on="change" aria-label="${t('Langue')}">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" lang="${k}" ${st.lang === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select></div>`],
    data: [t('Mes données'), `
    ${li('down', t('Sauvegarder (fichier chiffré)'), st.lastExport ? t('Dernière sauvegarde : {d}', { d: fmtStamp(st.lastExport) }) : t('Jamais sauvegardé'), 'data-a="open" data-sheet="export"')}
    ${li('up', t('Restaurer ou importer'), t('Fichier .nacre, Flo, Clue, drip, Apple Santé'), 'data-a="open" data-sheet="import"')}
    ${li('o:courbes', t('Exporter en tableau (CSV)'), t('Lisible, non chiffré'), 'data-a="open" data-sheet="csv"')}
    ${li('print', t('Rapport pour ma consultation'), '', 'data-a="open" data-sheet="report"')}
    ${li('calendar', t('Ajouter à mon agenda'), t('Prochaines règles dans l\'agenda du téléphone'), 'data-a="open" data-sheet="ics"')}
    ${li('heart', t('Partager avec un ou une partenaire'), t('Un message que tu envoies toi-même'), 'data-a="open" data-sheet="partner"')}
    ${s.demo ? li('trash', t('Tout retirer (démonstration et mes notes)'), '', 'data-a="demo-off"') : ''}
    ${li('trash', t('Tout supprimer'), t('Efface tout de ce téléphone'), 'data-a="open" data-sheet="wipe"')}`],
    help: [t('Aide et à propos'), `
    ${installed() ? '' : li('down', t('Installer Nacre sur l\'écran d\'accueil'), t('S\'ouvre comme une app, même sans connexion'), installEvt ? 'data-a="install"' : 'data-a="open" data-sheet="install"')}
    ${li('book', t('Bibliothèque'), t('Dans l\'onglet Explorer'), 'data-a="tab" data-tab="explore" data-part="read"')}
    ${noWomb(S.state.profile) ? '' : li('sos', t('Oubli ou rapport à risque ?'), t('Oubli de pilule, contraception d\'urgence : quoi faire maintenant'), 'data-a="open" data-sheet="urgent"')}
    ${li('info', t('Questions fréquentes'), '', 'data-a="open" data-sheet="info" data-page="faq"')}
    ${li('sos', t('Signes d\'urgence'), '', 'data-a="open" data-sheet="info" data-page="emergency"')}
    ${li('heart', t('Ressources d\'aide'), t('Numéros utiles, gratuits'), 'data-a="open" data-sheet="info" data-page="help"')}
    ${li('book', t('Repères et sources'), '', 'data-a="open" data-sheet="info" data-page="sources"')}
    ${li('shield', t('Ce que Nacre voit et ne voit pas'), '', 'data-a="open" data-sheet="info" data-page="privacy"')}
    ${li('spark', t('Nouveautés'), t('Ce qui a changé, version par version'), 'data-a="open" data-sheet="changelog"')}
    ${li('info', t('À propos'), '', 'data-a="open" data-sheet="info" data-page="about"')}
    ${li('down', t('Rechercher une mise à jour'), t('Version {v}', { v: APP_VERSION }), 'data-a="check-update"', '')}`],
  };
  const group = (k: string, title = true) => `${title ? `<p class="section-title" role="heading" aria-level="2">${SEC[k][0]}</p>` : ''}<section class="list glass">${SEC[k][1]}</section>`;
  if (S.me && SEC[S.me]) return `<header class="top"><button class="iconbtn glass" data-a="me" data-v="" aria-label="${t('Retour')}">${icon('left')}</button><div class="tt"><small class="date">${t('Moi')}</small><h1>${SEC[S.me][0]}</h1></div></header>${S.me === 'safe' ? shield : ''}${group(S.me, false)}`;
  const tile = (k: string, o: Obj, sub: string) => `<button class="tile glass" data-a="me" data-v="${k}">${obj(o)}<b>${soft(SEC[k][0])}</b><small>${sub}</small></button>`;
  const quick = (ic: string, o: Obj, title: string, page: string) => `<button class="li" data-a="open" data-sheet="info" data-page="${page}">${o ? obj(o, 36) : icon(ic)}<span class="lt"><b>${title}</b></span>${icon('chev', 18, 'chev')}</button>`;
  const bells = Object.values(st.remind).filter((x) => x === true).length;
  return `${topBar(t('Moi'), t('Réglages')).replace(/<button class="iconbtn me[\s\S]*?<\/button>/, '')}
  <div class="setq">${icon('search', 18)}<input class="field" type="search" id="set-q" data-in="set-q" placeholder="${t('Chercher un réglage')}" aria-label="${t('Chercher un réglage')}" autocomplete="off"></div>
  <p class="setq-none small muted" hidden>${t('Aucun réglage ne correspond.')}</p>
  <div class="me-hub">
  <button class="card glass meme" data-a="open" data-sheet="mode">${st.discreet ? icon('user', 28) : obj('perle', 60)}<span class="lt"><small>${t('Ma situation')}</small><b>${modeLabel(modeKey(p))}</b><small>${p.contra && p.contra !== 'none' ? contraLabel(p.contra) : t('Nacre s\'y adapte partout')}</small></span>${icon('chev', 18, 'chev')}</button>
  ${shield}
  <div class="tiles">
    ${tile('body', 'coeur', t('Situation, contraception, durées'))}${tile('note', 'cartes', t('Catégories, symptômes, humeurs'))}${tile('bells', 'cloche', tn(bells, '{n} rappel actif', '{n} rappels actifs'))}${tile('safe', 'cadenas', prot ? t('Code activé') : t('Code à ajouter'))}${tile('look', 'nuancier', t('Thème, taille, langue'))}${tile('data', 'coffre', days === null ? t('Jamais sauvegardé') : t('Dernière sauvegarde : {d}', { d: fmtStamp(st.lastExport!) }))}
  </div>
  <div class="list glass">${quick('sos', 'bouee', t('Signes d\'urgence'), 'emergency')}${quick('heart', 'telephone', t('Ressources d\'aide'), 'help')}<button class="li" data-a="me" data-v="help">${obj('bulle', 36)}<span class="lt"><b>${SEC.help[0]}</b><small>${t('Questions, sources, nouveautés, mise à jour')}</small></span>${icon('chev', 18, 'chev')}</button></div>
  </div>
  <button class="card glass plusentry" data-a="open" data-sheet="plus">${obj('coquillage', 56)}<span class="lt"><b>${t('Nacre+')}</b><small>${isPlus() ? t('Activé : merci !') : t('Couleurs, comparaison des cycles, bilans…')}</small></span>${icon('chev', 18, 'chev')}</button>
  <div class="me-all" hidden>${Object.keys(SEC).map((k) => group(k)).join('')}</div>`;
});

on('check-update', async (el) => {
  const sub = el.querySelector('small');
  if (sub) sub.textContent = t('Recherche…');
  const r = await (window as any).nacreCheckUpdate?.();
  if (r === 'installing') { if (sub) sub.textContent = t('Installation…'); return; }
  if (sub) sub.textContent = t('Version {v}', { v: APP_VERSION });
  toast(r === 'offline' ? t('Pas de connexion : réessaie plus tard.') : t('Nacre est à jour (version {v}).', { v: APP_VERSION }));
});
on('set-fertile', () => commit((s) => { s.settings.fertile = !s.settings.fertile; }));
on('set-discreet', () => commit((s) => { s.settings.discreet = !s.settings.discreet; if (s.settings.discreet && s.settings.cover === undefined) s.settings.cover = true; }));
on('set-cover', () => commit((s) => { s.settings.cover = !s.settings.cover; }));
on('set-theme', (el) => commit((s) => { s.settings.theme = el.dataset.v as any; }));
onInput('set-lang', (el) => commit((s) => { s.settings.lang = (el as HTMLSelectElement).value; }));

/* ---------- Situation ---------- */
const MODES: ModeKey[] = ['standard', 'conception', 'pregnancy', 'postpartum', 'perimenopause', 'hormone', 'nowomb'];
export const modeHelp = (m: ModeKey) => ({
  nowomb: t('Après une hystérectomie. Plus de prévision, de retard ni de test de grossesse.'),
  standard: t('Prévisions des règles et de la fenêtre fertile.'),
  conception: t('Fenêtre fertile mise en avant, température et tests d\'ovulation.'),
  pregnancy: t('Semaines de grossesse, suivi et signes à surveiller. Prévisions en pause.'),
  postpartum: t('Prévisions en pause jusqu\'au retour des règles.'),
  perimenopause: t('Cycles qui changent, bouffées de chaleur, sommeil.'),
  hormone: t('Saignements qui s\'espacent ou s\'arrêtent, sans alerte de retard. Pour un traitement de la ménopause, choisis « Périménopause ».'),
})[m];
/** Les fins de grossesse notées, avec de quoi retirer une erreur. */
const lostList = (p: State['profile']) => { const ds = [...(p.losses || []).map((x) => x.end), ...(p.pregEnd && p.mode !== 'pregnancy' ? [p.pregEnd] : [])].sort().reverse(); return ds.length ? `<details class="card glass" style="margin-top:12px"><summary>${t('Fins de grossesse notées')}</summary>${ds.map((d) => `<div class="row between" style="margin-top:8px"><span>${fmtShort(d)}</span><button class="link" data-a="loss-del" data-d="${d}">${t('Retirer')}</button></div>`).join('')}<p class="small" style="margin:8px 0 0">${t('Elles servent au rapport, et à ne pas compter ces saignements comme des règles.')}</p></details>` : ''; };
sheetView('mode', () => {
  const p = S.state.profile;
  const extra = noWomb(p) ? wombSub(sw) : p.mode === 'hormone' ? `<button class="btn soft" data-a="open" data-sheet="treat">${t('Noter mon traitement et recevoir un rappel')}</button>` : p.mode === 'pregnancy'
    ? `<label class="lab" for="m-preg">${t('Premier jour des dernières règles avant la grossesse')}</label><input class="field" type="date" id="m-preg" max="${today()}" value="${S.state.profile.dueBy ? '' : S.a.pregRef || ''}" data-in="m-preg" data-on="change"><label class="lab" for="m-due">${dueLabel()}</label><input class="field" type="date" id="m-due" min="${today()}" value="${S.a.pregRef ? dueOf(S.state.profile, S.a.pregRef) : ''}" data-in="m-due" data-on="change"><button class="btn soft" data-a="m-stop" style="margin-top:12px">${t('Ma grossesse s\'est arrêtée')}</button>`
    : p.mode === 'postpartum'
      ? `<label class="lab" for="m-birth">${t('Date de l\'accouchement')}</label><input class="field" type="date" id="m-birth" max="${today()}" value="${p.birth || ''}" data-in="m-birth" data-on="change">
         ${p.loss ? '' : `<div class="li" style="padding:12px 0">${icon('baby')}<span class="lt"><b>${t('J\'allaite')}</b><small>${t('Les règles reviennent souvent plus tard')}</small></span>${sw('m-bf', !!p.breastfeeding)}</div>`}
         <div class="li" style="padding:12px 0">${icon('heart')}<span class="lt"><b>${t('J\'ai perdu mon bébé')}</b><small>${t('Nacre ne parlera plus de bébé, d\'allaitement ni de nouvelle grossesse')}</small></span>${sw('m-loss', !!p.loss)}</div>`
      : '';
  return `<h2>${t('Ma situation')}</h2><p class="muted">${t('Nacre adapte les prévisions, les alertes et ce que tu peux noter.')}</p>
  ${MODES.map((m) => `<button class="choice glass" data-a="m-set" data-v="${m}" aria-pressed="${modeKey(p) === m}">${modeObj(m)}<span class="grow">${modeLabel(m)}<small>${modeHelp(m)}</small></span>${modeKey(p) === m ? icon('check', 20) : ''}</button>${modeKey(p) === m && extra ? `<div class="obsub">${extra}</div>` : ''}`).join('')}
  ${milkRow(p) ? `<div class="row" style="margin:10px 0 0"><span class="grow"><b>${t('J\'allaite')}</b><br><span class="small">${t('Les règles reviennent souvent plus tard')}</span></span>${sw('m-bf', !!p.breastfeeding)}</div>` : ''}
  ${p.mode !== 'pregnancy' && canStop(S.state, S.a) ? `<button class="btn soft" data-a="m-stop">${t('Ma grossesse s\'est arrêtée')}</button>` : ''}
  ${lostList(p)}
  ${noWomb(p) ? '' : `<div class="row" style="margin:10px 0 0"><span class="grow"><b>${t('Cycles irréguliers connus')}</b><br><span class="small">${t('SOPK ou autre : fourchettes plus larges, pas d\'alerte d\'irrégularité.')}</span></span>${sw('m-irr', !!p.irregular)}</div>`}
  <button class="btn soft" data-a="sheet-close">${t('Terminé')}</button>`;
});
on('m-set', (el) => commit((s) => {
  const was = s.profile.mode, m = pickMode(s.profile, el.dataset.v!, s.days), p = s.profile;
  s.profile.mode = m;
  // Choisi par erreur puis quitté aussitôt : la date mise par défaut s'en va avec.
  const undone = was === 'postpartum' && !!p.birthAuto && !!p.birth && diff(p.birth, today()) <= 2;
  // Une grossesse précédait-elle ? Alors quitter « post-partum » ne peut pas tout effacer : une vraie naissance (dès le lendemain) garde sa date,
  // et le jour même, c'est une grossesse terminée autrement. Dans les deux cas, les alertes des semaines suivantes restent actives.
  const wasPreg = [p.pregIn, p.pregStart].some((x) => !!x && diff(x, today()) <= 300);
  const wrong = undone && m !== 'postpartum' && (m === 'pregnancy' || !wasPreg || p.birth === today());
  if (wrong && wasPreg && m !== 'pregnancy') p.pregEnd = today();
  if (wrong) { delete p.birth; delete p.birthAuto; }
  // Retour au mode grossesse dans les 3 semaines : c'est la même grossesse (appui par erreur ailleurs), sa date est gardée.
  let back = false;
  if (m === 'pregnancy' && was !== m) {
    // La même grossesse, seulement après une erreur : accouchement tapé puis annulé, ou mode quitté depuis moins de 3 semaines sans nouveau test.
    back = (undone && wrong) || (!!p.pregEnd && diff(p.pregEnd, today()) <= 21 && !(S.a.ptest && S.a.ptest > p.pregEnd));
    if (p.pregEnd && !back) { keepLoss(s); delete p.pregStart; delete p.dueBy; }
    if (!back) p.pregIn = today();
    delete p.pregEnd;
  }
  // Début de grossesse : les dernières règles commencées il y a au moins 3 semaines (un saignement plus récent n'est pas ce début : aucun
  // test n'est positif si tôt). Un début plus ancien que ces règles, ou de plus de 300 jours, vient d'une grossesse précédente.
  if (m === 'pregnancy' && was !== 'pregnancy' && !(back && p.pregStart)) {
    const since = S.a.lossAt && (!S.a.lastStart || S.a.lastStart < S.a.lossAt) ? S.a.lossAt : undefined; // enceinte de nouveau avant le retour des règles
    const lmp = since || S.a.periods.filter((x) => diff(x.start, today()) >= 21 && (!p.birth || x.start > p.birth) && (!S.a.ptest || x.start < S.a.ptest)).pop()?.start || (S.a.lastStart && diff(S.a.lastStart, today()) >= 21 ? S.a.lastStart : undefined);
    if (!p.pregStart || diff(p.pregStart, today()) > 300 || (p.birth && p.pregStart < p.birth) || (lmp && p.pregStart < addDays(lmp, -7))) { p.pregStart = lmp; delete p.dueBy; }
  }
  // Grossesse interrompue : les règles d'avant ne disent plus rien. (Mode choisi et quitté aussitôt : simple erreur.)
  if (was === 'pregnancy' && m !== 'pregnancy' && m !== 'postpartum') { if (!p.pregIn || diff(p.pregIn, today()) > 1) p.pregEnd = today(); else { const l = p.losses?.[p.losses.length - 1]; if (l && !p.pregEnd && diff(l.end, today()) <= 90) { p.pregEnd = l.end; if (p.pregStart && p.pregStart >= l.a) delete p.pregStart; p.losses = p.losses!.slice(0, -1); if (!p.losses.length) delete p.losses; } /* choisi par erreur : la perte récente reprend sa place, avec ses alertes */ } }
  // Fin du mode grossesse (naissance, fausse couche, IVG…) : l'ancien test positif ne doit pas revenir.
  if (was === 'pregnancy' && m !== 'pregnancy') s.settings.ptestOff = lastPositive(s, today(), 300) || undefined;
  // Nouvel accouchement : la date du précédent ne doit pas servir. Mais un appui par erreur sur « grossesse » ne doit rien effacer :
  // il faut que le précédent date de plus de 200 jours.
  if (m === 'postpartum' && (!p.birth || (was === 'pregnancy' && diff(p.birth, today()) > 200))) { if (p.birth) delete p.loss; p.birth = today(); p.birthAuto = true; }
  if (m === 'pregnancy' && was !== m) { if (!back) delete s.settings.lossKind; delete s.settings.lossSaid; } // une autre grossesse : ce qui a été dit de la précédente ne vaut plus
  if (m === 'postpartum' && p.pregEnd && diff(p.pregEnd, today()) > 60) keepLoss(s); // une perte d'avant, pas cette naissance
  if (m === 'postpartum') delete p.pregEnd; // naissance : ce n'était pas une grossesse interrompue
  if (m === 'conception') { s.settings.fertile = true; if (was !== m) s.settings.show.sex = s.settings.show.temp = true; } // rapports et tests d'ovulation : la base de « Mes essais »
}));
/** « Ma grossesse s'est arrêtée » : toujours enregistrée, même le lendemain du passage en mode grossesse (une autre situation choisie aussitôt dans la liste reste une simple erreur).
    La feuille se ferme et l'accompagnement s'ouvre ; « Annuler » reste possible. */
/** Une autre grossesse commence, ou s'arrête : la perte d'avant garde ses dates. */
function keepLoss(s: State) { const p = s.profile, a = S.a; if (!p.pregEnd || !a.lossAt || p.losses?.some((x) => x.end === p.pregEnd)) return; p.losses = [...(p.losses || []), { a: a.lossAt, b: a.lossTo || a.lossAt, end: p.pregEnd }].slice(-8); }
/** Arrêt dit après un simple test positif, sans passer par le mode grossesse : elle part des dernières règles d'avant le test, jamais du saignement en cours. */
function fromTest(s: State) { keepLoss(s); const p = s.profile, pos = lastPositive(s, today(), 84), lmp = pos && S.a.periods.filter((x) => x.start < pos && diff(x.start, pos) >= 14).pop()?.start; delete p.dueBy; if (lmp && diff(lmp, today()) <= 300) p.pregStart = lmp; else delete p.pregStart; p.pregIn = pos || today(); }
on('loss-del', (el) => undoable(t('Retiré.'), (s) => { const p = s.profile, d = el.dataset.d; if (p.pregEnd === d) { delete p.pregEnd; if (s.settings.ptestOff && s.settings.ptestOff <= d! && diff(s.settings.ptestOff, today()) <= 84) delete s.settings.ptestOff; /* le test redevient d'actualité */ delete s.settings.lossKind; delete s.settings.lossSaid; } p.losses = (p.losses || []).filter((x) => x.end !== d); if (!p.losses.length) delete p.losses; }));
on('m-stop', () => {
  undoable(t('C\'est noté. Prends le temps qu\'il te faut.'), (s) => { const p = s.profile; if (p.mode !== 'pregnancy') fromTest(s); p.mode = 'standard'; p.pregEnd = today(); s.settings.ptestOff = lastPositive(s, today(), 300) || undefined; delete s.settings.lossOff; delete s.settings.lossKind; delete s.settings.ttc; s.settings.lossSaid = p.pregEnd; });
  S.sheets = [{ type: 'loss' }]; render();
});
/** Depuis la carte de grossesse : change de mode, puis ouvre « Ma situation » pour corriger la date. */
on('m-born', () => { commit((s) => { const p = s.profile; p.mode = 'postpartum'; if (!p.birth || diff(p.birth, today()) > 200) { delete p.loss; p.birth = today(); p.birthAuto = true; } }); openSheet({ type: 'mode' }); });
on('m-irr', () => commit((s) => { s.profile.irregular = !s.profile.irregular; }));
on('m-loss', () => commit((s) => { if (s.profile.loss) delete s.profile.loss; else { s.profile.loss = true; delete s.profile.breastfeeding; delete s.settings.babyRun; } }));
on('m-bf', () => commit((s) => { s.profile.breastfeeding = !s.profile.breastfeeding; }));
/** En France, la date du terme est fixée à 41 SA ; ailleurs, à 40 semaines. */
export { dueDays };
export const dueLabel = () => (getLang() === 'fr' ? t('Ou la date du terme (41 SA) donnée par ton suivi') : t('Ou la date prévue d\'accouchement (40 semaines)'));
/** Date du terme → premier jour des dernières règles ; rien si elle est impossible. */
export const fromDue = (due: string): string | undefined => { const r = /^\d{4}-\d\d-\d\d$/.test(due) ? addDays(due, -dueDays()) : ''; return r && r <= today() && diff(r, today()) <= 301 ? r : undefined; };
onInput('m-due', (el) => { const r = fromDue((el as HTMLInputElement).value); if (r) commit((s) => { s.profile.pregStart = r; s.profile.dueBy = (el as HTMLInputElement).value; }); else { toast(t('Cette date ne correspond pas à une grossesse en cours.')); render(); } });
onInput('m-preg', (el) => commit((s) => { s.profile.pregStart = (el as HTMLInputElement).value || undefined; delete s.profile.dueBy; }));
onInput('m-birth', (el) => commit((s) => { s.profile.birth = (el as HTMLInputElement).value || undefined; delete s.profile.birthAuto; }));

/* ---------- Contraception ---------- */
export const CONTRAS: Contra[] = ['none', 'condom', 'copper', 'pill', 'hiud', 'implant', 'injection', 'ring', 'patch', 'other_h', 'other_nh'];
export function contraBody(prefix: string, c: Contra, regimen?: string, packStart?: string) {
  const reg = ['pill', 'ring', 'patch'].includes(c)
    ? `<h3>${c === 'pill' ? t('Comment tu la prends') : t('Comment tu l\'utilises')}</h3><div class="chips">${(c === 'pill' ? ['21_7', '24_4', 'cont'] : ['21_7', 'cont']).map((r) => `<button class="chip" data-a="${prefix}-reg" data-v="${r}" aria-pressed="${(regimen || '21_7') === r}">${regimenLabel(r)}</button>`).join('')}</div>
       ${(regimen || '21_7') !== 'cont' ? `<label class="lab" for="${prefix}-pack">${c === 'pill' ? t('Premier jour de ta plaquette actuelle') : t('Premier jour du cycle actuel (pose)')}</label><input class="field" type="date" id="${prefix}-pack" max="${today()}" value="${packStart || ''}" data-in="${prefix}-pack" data-on="change">${gestForm(c, regimen, packStart)}` : ''}`
    : '';
  // Dates de rappel : seulement dans les réglages (pas pendant le premier lancement).
  const p = prefix === 'ct' ? S.state?.profile : null;
  let dates = '';
  if (c === 'injection') {
    const own = prefix === 'ct', dv: any = own ? p || {} : S.ob.draft, usual = getLang() === 'pt' ? 0 : 12;
    dates = `<label class="lab" for="${prefix}-cdate">${t('Date de la dernière injection')}</label><input class="field" type="date" id="${prefix}-cdate" max="${today()}" value="${dv.contraDate || ''}" data-in="${own ? 'c-date' : 'ob-cdate'}" data-on="change">${own ? holeLink(S.state.profile) : ''}
    ${own ? '' : `<p class="small">${t('Facultatif : Nacre te préviendra avant la prochaine.')}</p>`}${own || dv.contraDate ? `<h3>${t('Intervalle entre deux injections')}</h3><div class="chips">${(getLang() === 'pt' ? [4, 8, 10, 12, 13] : [8, 10, 12, 13]).map((w) => `<button class="chip" data-a="${own ? 'c-inj' : 'ob-inj'}" data-v="${w}" aria-pressed="${(dv.injWeeks || usual) === w}">${w === 4 ? t('1 mois (injection mensuelle)') : t('{n} semaines', { n: w })}</button>`).join('')}</div>` : ''}`;
  }
  // Stérilet, implant : dès la première ouverture (0.124), sinon aucun rappel de changement ne partirait. La durée se demande une fois la date donnée.
  if (c === 'hiud' || c === 'copper' || c === 'implant') {
    const own = prefix === 'ct', dv: any = { ...(own ? p : S.ob.draft), contra: c }, end = deviceEnd(dv);
    dates = `<label class="lab" for="${prefix}-cdate">${t('Date de la pose')}</label><input class="field" type="date" id="${prefix}-cdate" max="${today()}" value="${dv.contraDate || ''}" data-in="${own ? 'c-date' : 'ob-cdate'}" data-on="change">
    ${own ? '' : `<p class="small">${t('Facultatif, même approximative : Nacre te préviendra avant la date de changement.')}</p>`}${own || dv.contraDate ? `<h3>${t('Durée prévue')}</h3><div class="chips">${[3, 5, 6, 8, 10].map((y) => `<button class="chip" data-a="${own ? 'c-years' : 'ob-years'}" data-v="${y}" aria-pressed="${dv.contraYears === y}">${t('{n} ans', { n: y })}</button>`).join('')}</div><p class="small">${t('Celle indiquée par ton ou ta professionnelle de santé. Nacre te préviendra avant la fin.')}</p>` : ''}${end ? `<p class="small"><b>${end < today() ? t('La durée prévue de ta contraception est dépassée depuis le {d}. Prends rendez-vous pour la faire vérifier ou changer.', { d: fmtShort(end) }) : t('À changer vers le {d}.', { d: fmtShort(end) })}</b></p>` : ''}`;
  }
  if (p && c === 'pill' && regimen === 'cont') dates = `<label class="lab" for="${prefix}-pack">${t('Premier jour de ta plaquette actuelle')}</label><input class="field" type="date" id="${prefix}-pack" max="${today()}" value="${packStart || ''}" data-in="${prefix}-pack" data-on="change"><p class="small">${t('Facultatif : sert seulement à suivre ton stock de plaquettes.')}</p>`;
  if (p && (c === 'ring' || c === 'patch') && regimen === 'cont') dates = `<label class="lab" for="${prefix}-pack">${t('Date de la dernière pose')}</label><input class="field" type="date" id="${prefix}-pack" max="${today()}" value="${packStart || ''}" data-in="${prefix}-pack" data-on="change">${gestForm(c, regimen, packStart)}`;
  // Œstrogènes après une naissance : 6 semaines, et 6 mois en allaitant (les mêmes repères que l'article et « Dis-le »).
  const q: any = prefix === 'ob' ? (S.ob.draft.mode === 'postpartum' ? S.ob.draft : null) : S.state?.profile, age = q?.birth ? diff(q.birth, today()) : -1, gone = !!q?.loss;
  const estro = !['pill', 'ring', 'patch'].includes(c) || age < 0 ? '' : gone ? (age < 42 ? `<section class="card glass alert info" style="margin-top:12px"><p class="small" style="margin:0">${t('Après un accouchement, les contraceptions avec œstrogènes (certaines pilules, l\'anneau, le patch) attendent en général 6 semaines. Vérifie la tienne avec ta sage-femme, ton médecin ou en pharmacie.')}</p></section>` : '') : age < 42 || (q!.breastfeeding && age < 183) ? `<section class="card glass alert info" style="margin-top:12px"><b>${t('Après une naissance')}</b><p class="small" style="margin:4px 0 0">${c === 'pill' ? t('Les pilules avec œstrogènes attendent en général 6 semaines, et 6 mois si tu allaites. Celles sans œstrogènes conviennent souvent plus tôt. Vérifie la tienne avec ta sage-femme, ton médecin ou en pharmacie.') : t('L\'anneau et le patch contiennent des œstrogènes : en général, ils attendent 6 semaines, et 6 mois si tu allaites. Vérifie avec ta sage-femme ou ton médecin.')}</p></section>` : '';
  return `<div class="chips" style="margin-top:12px">${CONTRAS.map((k) => `<button class="chip" data-a="${prefix}-set" data-v="${k}" aria-pressed="${c === k}">${contraLabel(k)}</button>`).join('')}</div>${c === 'patch' && ((getAge(S.state, today()) ?? (S.ob.draft.birthYear ? Number(today().slice(0, 4)) - Number(S.ob.draft.birthYear) : 0)) >= 40 || S.state?.profile.mode === 'perimenopause' || S.ob.draft.mode === 'perimenopause') ? `<section class="card glass alert info" style="margin-top:12px"><p class="small" style="margin:0">${t('Patch de la ménopause ? Ce n\'est pas une contraception : choisis « Aucune », et ajoute-le dans « Mes traitements ».')}</p></section>` : ''}${estro}${reg}${dates}`;
}
/** La dernière méthode hormonale quittée, et sa ligne dans l'historique : la date se corrige aux deux endroits (0.143). */
const stopLog = (p: any) => { const x = (p.before || []).at(-1); return p.contraStop && !HORMONAL.includes(p.contra) && x && x.m === p.contraPrev && x.to === p.contraStop && diff(p.contraStop, today()) <= 365 ? x : null; };
const stopMin = (x: any): string => [addDays(today(), -365), x.from ? addDays(x.from, 1) : '', x.last || ''].sort().pop()!; // ni avant son début, ni avant la dernière injection ou la pose
function stopField(p: any): string { const x = stopLog(p); return x ? `<label class="lab" for="ct-stop">${t('Date d\'arrêt : {m}', { m: contraLabel(x.m) })}</label><input class="field" type="date" id="ct-stop" min="${stopMin(x)}" max="${today()}" value="${x.to}" data-in="ct-stop" data-on="change">` : ''; }
onInput('ct-stop', (el) => {
  const v = (el as HTMLInputElement).value, x = stopLog(S.state.profile); if (!x || v < stopMin(x) || v > today()) return render();
  commit((s) => { const q = s.profile as any, y = stopLog(q), old = q.contraStop; y.to = v; q.contraStop = v; if (q.contra === 'none') for (const k of ['contraFrom', 'contraSince']) if (q[k] === old) q[k] = v; });
});
sheetView('contra', () => {
  const p = S.state.profile;
  return `<h2>${t('Contraception')}</h2><p class="muted">${['hiud', 'implant', 'injection'].includes(p.contra) ? t('Avec cette contraception, les saignements peuvent être irréguliers ou s\'arrêter : Nacre n\'estime ni règles ni ovulation.') : ['ring', 'patch'].includes(p.contra) ? t('Elle change les prévisions : il n\'y a pas d\'ovulation à estimer, et les saignements viennent en général pendant la semaine de pause.') : t('Elle change les prévisions : avec une contraception hormonale, il n\'y a pas d\'ovulation à estimer, et les saignements suivent souvent la plaquette.')}</p>
  ${healthCards(['contra', 'epi'])}${contraBody('ct', p.contra, p.regimen, p.regimen === 'cont' && p.contra !== 'pill' ? p.packStart : packNow(p, today()))}
  ${stockBlock()}${stopField(p)}
  <button class="btn soft" data-a="sheet-close">${t('Terminé')}</button>`;
});
/* Stock de plaquettes (0.65) : pilule prise avec une pause, plaquette actuelle connue. */
function stockBlock(): string {
  const p = S.state.profile;
  const pk = p.contra === 'pill' ? packInfo(p.regimen, p.packStart, today()) : null;
  if (!pk) return '';
  const left = p.pillStock ? pillLeft(p.pillStock, pk.active, today()).left : 0;
  return `<h3>${t('Plaquettes qu\'il te reste')}</h3>
  <p class="small" style="margin:0 0 8px">${t('Celle en cours comprise. Nacre te prévient quand tu entames la dernière, pour penser à l\'ordonnance ou à la pharmacie.')}</p>
  <div class="stepper"><button class="glass" data-a="ct-stock" data-d="-1" aria-label="${stepName(t('Plaquettes qu\'il te reste'), t('Moins'))}">−</button><output aria-live="off" aria-label="${stepName(t('Plaquettes qu\'il te reste'), left > 0 ? String(left) : t('Non suivi'))}">${left > 0 ? left : t('Non suivi')}</output><button class="glass" data-a="ct-stock" data-d="1" aria-label="${stepName(t('Plaquettes qu\'il te reste'), t('Plus'))}">+</button></div>`;
}
on('ct-stock', (el) => commit((s) => {
  const pk = packInfo(s.profile.regimen, s.profile.packStart, today());
  if (!pk) return;
  const cur = s.profile.pillStock ? pillLeft(s.profile.pillStock, pk.active, today()).left : 0;
  const n = Math.min(13, Math.max(0, cur + Number(el.dataset.d)));
  const from = addDays(today(), -(pk.day - 1)); // début de la plaquette en cours
  if (n === 0) delete s.profile.pillStock; else s.profile.pillStock = { n, from };
}));
/** Dates propres à chaque méthode (plaquette, pose, injection), gardées le temps de la session : changer par erreur puis revenir ne perd rien. */
const kept: Record<string, Record<string, unknown>> = {}; // valable le jour même seulement
const METHOD_KEYS = ['packStart', 'pillStock', 'contraDate', 'injs', 'contraYears', 'injWeeks', 'packPrev', 'contraStop', 'contraFrom'] as const;
let stopWas: { v: string; m: string; on: string } | null = null; // un arrêt effacé par une méthode hormonale essayée le jour même
onLock(() => { for (const k in kept) delete kept[k]; stopWas = null; });
on('ct-set', (el) => commit((s) => {
  const prev = s.profile.contra;
  const next = el.dataset.v as Contra;
  if (prev === next) return;
  // Les dates de l'ancienne méthode ne valent pas pour la nouvelle (une pose de stérilet n'est pas une date d'injection).
  const q = s.profile as any; keepRisk(s, S.a);
  if (q.contraSince && HORMONAL.includes(prev) && HORMONAL.includes(next)) q.contraSince = hormoSince(q); // même période : son vrai début reste connu
  // La méthode quittée reste connue du rapport (0.135). Choisie hier ou aujourd'hui : simple erreur, rien à garder.
  const since = q.contraFrom ?? q.contraSince, from = methodFrom(q), log = q.before || []; let back: any = null;
  if (log.length && (log[log.length - 1].on || log[log.length - 1].to) === today() && log[log.length - 1].m === next) back = log.pop(); else if (prev !== 'none' && (!since || diff(since, today()) > 1)) log.push({ m: prev, to: today(), on: today(), ...(from ? { from } : {}), ...(q.contraDate ? { last: q.contraDate } : {}), ...(prev === 'injection' && (q.injWeeks || getLang() !== 'pt') ? { w: q.injWeeks || 12 } : {}), ...(q.contraFrom ? { cf: q.contraFrom } : {}), ...(q.contraSince ? { cs: q.contraSince } : {}) });
  if (log.length) q.before = log.slice(-6); else delete q.before;
  kept[prev] = { ...Object.fromEntries(METHOD_KEYS.map((k) => [k, q[k]])), contraFrom: q.contraFrom ?? q.contraSince, regimen: q.regimen, on: today() };
  for (const k of METHOD_KEYS) if (k !== 'contraStop') delete q[k];
  if (HORMONAL.includes(prev) && !HORMONAL.includes(next)) { if (!q.contraSince || diff(q.contraSince, today()) > 1) { s.profile.contraStop = today(); s.profile.contraPrev = prev; if (q.contraSince) q.hormoStart = q.contraSince; else delete q.hormoStart; } } // choisie hier ou aujourd'hui : simple erreur
  // Première méthode hormonale : sert à savoir dans quels cycles l'ovulation a un sens. Choisie puis retirée aussitôt : simple erreur.
  if (HORMONAL.includes(next)) { if (!HORMONAL.includes(prev) && !q.hormoFrom && !q.contraPrev && !q.contraStop) q.hormoFrom = today(); }
  else if (q.hormoFrom && !q.contraStop && diff(q.hormoFrom, today()) <= 1) delete q.hormoFrom;
  if (HORMONAL.includes(next)) { if (q.contraStop) stopWas = { v: q.contraStop, m: q.contraPrev, on: today() }; delete s.profile.contraStop; }
  if (HORMONAL.includes(prev) && !HORMONAL.includes(next) && !q.contraStop && stopWas?.on === today()) { q.contraStop = stopWas.v; q.contraPrev = stopWas.m; }
  s.profile.contra = next;
  q.contraFrom = today();
  if (!(HORMONAL.includes(prev) && HORMONAL.includes(next))) q.contraSince = today(); // d'une méthode hormonale à une autre : la même période
  if (kept[next]?.on === today()) for (const k of METHOD_KEYS) if (k === 'contraStop' && q.contraStop) continue; else if (kept[next][k] !== undefined) q[k] = kept[next][k]; else if (k === 'contraStop') delete q[k];
  if (back && !q.contraDate && back.last) q.contraDate = back.last; // revenue le jour même, après un verrouillage
  if (back) { if (back.cf) q.contraFrom = back.cf; else delete q.contraFrom; if (back.cs) q.contraSince = back.cs; else delete q.contraSince; }
  if (kept[next]?.on === today() && kept[next].regimen) q.regimen = kept[next].regimen;
  if (['pill', 'ring', 'patch'].includes(next) && (!s.profile.regimen || (next !== 'pill' && s.profile.regimen === '24_4'))) s.profile.regimen = '21_7'; // l'anneau et le patch n'ont pas de rythme 24/4
}));
/** La date tapée au clavier passe par 0002, 0020, 0202 : rien avant 1990. Et chaque essai repart de la liste qu'il y avait à l'ouverture : une faute de frappe ne laisse rien derrière elle (0.132). */
const injFrom = () => { const sh = S.sheets[S.sheets.length - 1] as any, p = S.state.profile, from = sh?.inj?.c === p.contra ? sh.inj : { c: p.contra, list: injList(p) }; if (sh) sh.inj = from; return from.list as { d: string; w: number }[]; };
onInput('c-date', (el) => {
  const v = (el as HTMLInputElement).value; if (v && (v < '1990' || v > today())) return;
  const list = injFrom(); commit((s) => { if (s.profile.contra === 'injection') putInj(s.profile, list, v); else s.profile.contraDate = v || undefined; });
});
on('c-inj', (el) => { injFrom(); /* l'intervalle dit maintenant ne vaut pas pour les injections d'avant */ commit((s) => { s.profile.injWeeks = Number(el.dataset.v); }); });
on('c-years', (el) => commit((s) => { s.profile.contraYears = Number(el.dataset.v); }));
/** Une plaquette qui commence : un rapport que la précédente couvrait déjà le reste ; ceux d'avant la pilule, non. */
const beginPack = (s: State, d: string) => { const p = s.profile; if (s.settings.riskOpen && p.packStart && p.packStart < s.settings.riskOpen && diff(p.packStart, d) >= 21) s.settings.riskOpen = p.packStart; if (p.contraSince && p.packStart && diff(p.packStart, d) >= 21) p.contraSince = hormoSince(p); /* le vrai début ne se perd pas quand les plaquettes avancent */ startPack(p, d, today()); };
on('ct-new', () => undoable(t('C\'est noté : comprimé 1 aujourd\'hui.'), (s) => beginPack(s, today())));
on('ct-reg', (el) => commit((s) => { s.profile.regimen = el.dataset.v as any; }));
onInput('ct-pack', (el) => commit((s) => { const v = (el as HTMLInputElement).value; if (v) beginPack(s, v); else delete s.profile.packStart; }));

/* ---------- Durées, année de naissance ---------- */
sheetView('durations', () => {
  const p = S.state.profile;
  return `<h2>${t('Durées habituelles')}</h2><p class="muted">${t('Utilisées tant que Nacre n\'a pas assez de cycles notés. Ensuite, ce sont tes vrais cycles qui comptent.')}</p>
  <h3>${t('Durée du cycle')}</h3>
  <div class="stepper"><button class="glass" data-a="du" data-f="cycleLen" data-d="-1" aria-label="${t('Durée du cycle')}${colon()} ${t('Moins')}">−</button><output>${p.cycleLen || '–'}</output><button class="glass" data-a="du" data-f="cycleLen" data-d="1" aria-label="${t('Durée du cycle')}${colon()} ${t('Plus')}">+</button></div>
  <div class="chips" style="justify-content:center"><button class="chip" data-a="du-unknown" aria-pressed="${!p.cycleLen && !p.variable}">${t('Je ne sais pas')}</button><button class="chip" data-a="du-var" aria-pressed="${!!p.variable}">${t('Très variable')}</button></div>
  <h3>${t('Durée des règles')}</h3>
  <div class="stepper"><button class="glass" data-a="du" data-f="periodLen" data-d="-1" aria-label="${t('Durée des règles')}${colon()} ${t('Moins')}">−</button><output>${p.periodLen || '–'}</output><button class="glass" data-a="du" data-f="periodLen" data-d="1" aria-label="${t('Durée des règles')}${colon()} ${t('Plus')}">+</button></div>
  <p class="sr" data-say>${p.cycleLen ? `${t('Durée du cycle')}${colon()} ${tn(p.cycleLen, '{n} jour', '{n} jours')}.` : ''} ${p.periodLen ? `${t('Durée des règles')}${colon()} ${tn(p.periodLen, '{n} jour', '{n} jours')}.` : ''}</p>
  <button class="btn soft" data-a="sheet-close">${t('Terminé')}</button>`;
});
on('du', (el) => commit((s) => {
  const f = el.dataset.f as 'cycleLen' | 'periodLen';
  const def = f === 'cycleLen' ? 28 : 5;
  const [min, max] = f === 'cycleLen' ? [15, 90] : [1, 15];
  s.profile[f] = Math.min(max, Math.max(min, (s.profile[f] || def) + (s.profile[f] ? Number(el.dataset.d) : 0)));
  if (f === 'cycleLen') s.profile.variable = false;
}));
on('du-unknown', () => commit((s) => { delete s.profile.cycleLen; s.profile.variable = false; }));
on('du-var', () => commit((s) => { s.profile.variable = !s.profile.variable; if (s.profile.variable) delete s.profile.cycleLen; }));

sheetView('birth', () => {
  const y = Number(today().slice(0, 4));
  return `<h2>${t('Année de naissance')}</h2><p class="muted">${t('Les repères changent selon l\'âge (adolescence, après 40 ans). Facultatif.')}</p>
  <select class="field" style="margin-top:12px" data-in="birth" data-on="change" aria-label="${t('Année de naissance')}"><option value="">${t('Je préfère ne pas le dire')}</option>${Array.from({ length: 60 }, (_, i) => y - 9 - i).map((v) => `<option ${S.state.profile.birthYear === v ? 'selected' : ''}>${v}</option>`).join('')}</select>
  <button class="btn soft" data-a="sheet-close">${t('Terminé')}</button>`;
});
onInput('birth', (el) => commit((s) => { const v = Number((el as HTMLSelectElement).value); if (v) s.profile.birthYear = v; else delete s.profile.birthYear; }));

/* ---------- Catégories de saisie ---------- */
sheetView('categories', () => {
  const sh = S.state.settings.show;
  const row = (k: keyof typeof sh, ic: Obj, title: string, sub: string) => `<div class="li" style="padding:10px 0">${obj(ic, 36)}<span class="lt"><b>${title}</b><small>${sub}</small></span>${sw('cat', sh[k], `data-k="${k}"`)}</div>`;
  return `<h2>${t('Ce que je note')}</h2><p class="muted">${t('Affiche seulement ce qui t\'est utile. Le flux, la douleur, les symptômes, l\'humeur et la note sont toujours là.')}</p>
  ${row('energy', 'soleil', t('Énergie et sommeil'), '')}
  ${row('sleepH', 'lune', t('Heures de sommeil'), '')}
  ${row('weight', 'courbes', t('Poids'), t('Masqué par défaut'))}
  ${row('water', 'gourde', t('Eau'), t('Verres bus dans la journée'))}
  ${row('act', 'haltere', t('Activité physique'), '')}
  ${row('libido', 'coeur', t('Libido'), '')}
  ${row('stress', 'nuage', t('Stress'), '')}
  ${row('prod', 'serviette', t('Protections'), t('Serviette, tampon, coupe… pendant les règles'))}
  ${row('meds', 'pilules', t('Médicaments'), t('Antidouleurs, fer…'))}
  ${row('dis', 'goutte', t('Pertes'), '')}
  ${row('sex', 'fleur', t('Rapports'), t('Masqué par défaut'))}
  ${row('temp', 'thermometre', t('Température, tests, glaire'), t('Toujours affichés si tu souhaites une grossesse'))}
  <section class="list glass" style="margin-top:12px">${li('spark', t('Mes symptômes'), t('Masquer, ajouter, symptômes en plus'), 'data-a="open" data-sheet="custom" data-kind="sym"')}${li('smile', t('Mes humeurs'), t('Masquer, ajouter'), 'data-a="open" data-sheet="custom" data-kind="mood"')}${li('note', t('Mes étiquettes'), t('Tes propres mots-clés'), 'data-a="open" data-sheet="custom" data-kind="tags"')}</section>
  <button class="btn" data-a="sheet-close">${t('Terminé')}</button>`;
});
on('cat', (el) => commit((s) => { const k = el.dataset.k as keyof typeof s.settings.show; s.settings.show[k] = !s.settings.show[k]; }));

/* ---------- Alertes, rappels ---------- */
sheetView('alerts', () => {
  const dis = S.state.settings.disabledAlerts;
  return `<h2>${t('Alertes santé')}</h2><p class="muted">${t('Des messages calmes quand quelque chose mérite peut-être un avis médical. Jamais de diagnostic, jamais de notification.')}</p>
  <section class="list glass" style="margin-top:12px">${ALERT_IDS.map((id) => `<div class="li"><span class="lt"><b>${t(wombLabel(S.state.profile, id) || ALERT_LABELS[id])}</b></span>${sw('al-tog', !dis.includes(id), `data-id="${id}"`)}</div>`).join('')}</section>
  <p class="small">${t('La page des signes d\'urgence reste toujours accessible dans l\'aide.')}</p>
  <button class="btn soft" data-a="open" data-sheet="alertlog">${t('Journal des alertes')}</button>`;
});
on('al-tog', (el) => commit((s) => {
  const id = el.dataset.id!;
  const d = s.settings.disabledAlerts;
  s.settings.disabledAlerts = d.includes(id) ? d.filter((x) => x !== id) : [...d, id];
}));
sheetView('reminders', () => {
  const r = S.state.settings.remind;
  const mine = (S.state.settings.myRem || []).length, preg = S.state.profile.mode === 'pregnancy'; // enceinte : ceux du cycle et de la contraception attendent
  return `<h2>${t('Rappels')}</h2><p class="muted">${t('Ils s\'affichent dans l\'app, à l\'ouverture. Pour en recevoir aussi sur ton téléphone, active les notifications.')}</p>
  ${notifSection()}
  <section class="list glass" style="margin-top:12px"><button class="li" data-a="open" data-sheet="myrem">${icon('bell')}<span class="lt"><b>${t('Mes rappels')}</b><small>${mine ? tn(mine, '{n} rappel personnalisé', '{n} rappels personnalisés') : t('Rendez-vous, médicament, test… à toi de choisir')}</small></span>${icon('chev', 18, 'chev')}</button></section>
  <section class="list glass" style="margin-top:12px">
    ${preg ? '' : `<div class="li"><span class="lt"><b>${t('Règles à venir')}</b><small>${t('Quelques jours avant qu\'elles deviennent probables')}</small></span>${sw('rm', r.period, 'data-k="period"')}</div>
    ${r.period ? `<div data-reveal="pdays" style="padding:0 16px 14px"><div class="seg">${[1, 2, 3].map((n) => `<button data-a="rm-days" data-v="${n}" aria-pressed="${r.periodDays === n}">${t('{n} j avant', { n })}</button>`).join('')}</div></div>` : ''}
    <div class="li"><span class="lt"><b>${t('Pilule du jour')}</b><small>${t('Pour une pilule avec pause, ou dans l\'année après une naissance')}</small></span>${sw('rm', r.pill, 'data-k="pill"')}</div>
    <div class="li"><span class="lt"><b>${t('Contraception')}</b><small>${t('Anneau, patch, injection, stérilet, implant')}</small></span>${sw('rm', r.contra, 'data-k="contra"')}</div>
    <div class="li"><span class="lt"><b>${t('Tes habitudes')}</b><small>${t('Avant tes règles : ce que tu notes souvent')}</small></span>${sw('rm', r.habits, 'data-k="habits"')}</div>
    <div class="li"><span class="lt"><b>${t('Mes jours difficiles')}</b><small>${t('2 jours avant qu\'ils reviennent d\'habitude, si ton rythme est net')}</small></span>${sw('rm', !!r.hard, 'data-k="hard"')}</div>
    <div class="li"><span class="lt"><b>${t('Fils du stérilet')}</b><small>${t('Une fois par mois, après tes règles')}</small></span>${sw('rm', r.strings, 'data-k="strings"')}</div>
    <div class="li"><span class="lt"><b>${t('Autopalpation des seins')}</b><small>${t('Une fois par mois, après tes règles')}</small></span>${sw('rm', r.breast, 'data-k="breast"')}</div>`}
    <div class="li"><span class="lt"><b>${t('Noter ma journée')}</b><small>${t('Un rappel chaque jour, par notification seulement')}</small></span>${sw('rm', r.daily, 'data-k="daily"')}</div>
    <div class="li"><span class="lt"><b>${t('Sauvegarde mensuelle')}</b><small>${t('Recommandé : c\'est ton seul filet de sécurité')}</small></span>${sw('rm', r.export, 'data-k="export"')}</div>
  </section>
  <button class="btn soft" data-a="sheet-close">${t('Terminé')}</button>`;
});
on('rm', (el) => commit((s) => { const k = el.dataset.k as 'period' | 'pill' | 'export' | 'contra' | 'habits' | 'strings' | 'breast' | 'daily'; s.settings.remind[k] = !s.settings.remind[k]; }));
on('rm-days', (el) => commit((s) => { s.settings.remind.periodDays = Number(el.dataset.v); }));

/* ---------- Code, verrou du téléphone, verrouillage automatique ---------- */
/** Code oublié alors que l'app est ouverte : le verrou du téléphone s'il est activé, sinon la sauvegarde, tant qu'elle est encore possible (0.139). */
const forgotHtml = (bioFail = false) => (store.hasBio() ? `<button class="btn soft" data-a="pin-bio" style="margin-top:12px">${icon('finger', 20)} ${t('Code oublié : confirmer avec le téléphone')}</button>` : '') + (store.hasBio() && !bioFail ? ''
  : `<details class="card glass" style="margin-top:14px"><summary>${t('Code oublié ?')}</summary><p class="small" style="margin:8px 0">${t('Tant que Nacre est ouverte, fais une sauvegarde : elle a son propre mot de passe. Ensuite, sur l\'écran verrouillé, « Code oublié ? » permet de tout effacer, puis de la restaurer.')}</p><button class="btn soft" data-a="open" data-sheet="export">${t('Sauvegarder (fichier chiffré)')}</button></details>`);
on('pin-bio', async () => {
  const sh = S.sheets[S.sheets.length - 1], step = sh.step;
  const confirmed = await store.confirmBio();
  if (S.locked || !S.sheets.includes(sh)) return; // verrouillée ou fermée pendant la demande
  if (!confirmed) return replaceSheet({ ...sh, err: t('Le téléphone n\'a pas confirmé. Réessaie.'), bioFail: true });
  if (step === 'old-change') return replaceSheet({ type: 'pin', step: 'new' });
  await dropPin(sh);
});
/** Retire le code, une fois la personne confirmée. */
async function dropPin(sh: any) {
  if (S.locked || !S.state) return;
  if (store.isDecoy()) return replaceSheet({ ...sh, err: t('Impossible d\'enregistrer sur ce téléphone. Réessaie.') });
  try { await store.removePin(S.state); } catch { return replaceSheet({ ...sh, err: t('Impossible d\'enregistrer sur ce téléphone. Réessaie.') }); }
  closeSheet();
  toast(t('Code désactivé.'));
}
sheetView('pin', (sh) => {
  const prot = store.isProtected();
  const step = sh.step || (prot ? 'menu' : 'new');
  if (step === 'menu') {
    return `<h2>${t('Code de verrouillage')}</h2><p class="muted">${t('Ton code protège la clé de chiffrement de tes données.')}</p>
    <button class="btn" data-a="pin-step" data-step="old-change">${t('Changer le code')}</button>
    <button class="btn soft" data-a="pin-step" data-step="old-remove">${t('Désactiver le code')}</button>`;
  }
  // Phrase : celle qu'on choisit (sh.phrase, imposée avec le faux code) ou celle qui protège déjà le carnet.
  const ph = step.startsWith('old') ? isPhrase() : sh.phrase ?? isPhrase();
  const titles: Record<string, string> = {
    new: ph ? t('Choisis une phrase de passe') : t('Choisis un code'), confirm: ph ? t('Confirme ta phrase') : t('Confirme ton code'), 'old-change': ph ? t('Ta phrase actuelle') : t('Ton code actuel'), 'old-remove': ph ? t('Ta phrase actuelle') : t('Ton code actuel'),
  };
  return `<h2>${titles[step]}</h2>
  <p class="muted">${step === 'new' ? (ph ? t('10 caractères au moins. Quatre mots sans rapport entre eux font une très bonne phrase, facile à retenir.') : t('4 à 6 chiffres. Évite ta date de naissance ou 1234.')) : step === 'confirm' ? t('Tape-le une deuxième fois.') : t('Pour confirmer que c\'est bien toi.')}</p>
  <div style="margin-top:14px">${codeInput('pin-in', titles[step], ph, 'data-enter="pin-next" data-autofocus')}</div>
  ${sh.err ? `<p class="small" data-err style="color:var(--danger)">${sh.err}</p>` : ''}
  <button class="btn" data-a="pin-next">${t('Continuer')}</button>
  ${step.startsWith('old') ? forgotHtml(!!sh.bioFail) : ''}
  ${step === 'new' ? `<button class="link" style="margin-top:12px" data-a="pin-kind">${ph ? t('Plutôt un code à chiffres') : t('Plutôt une phrase de passe (bien plus sûre)')}</button><p class="small" style="margin:8px 0 0">${t('Si tu l\'oublies, personne ne pourra le retrouver, même nous : tes données seront perdues, sauf si tu as une sauvegarde ou le déverrouillage avec le téléphone.')}</p>` : ''}`;
});
on('pin-step', (el) => replaceSheet({ type: 'pin', step: el.dataset.step }));
on('pin-kind', () => { const sh = S.sheets[S.sheets.length - 1]; replaceSheet({ type: 'pin', step: 'new', phrase: !(sh.phrase ?? isPhrase()) }); });
on('pin-next', async () => {
  const sh = S.sheets[S.sheets.length - 1];
  const v = codeValue('pin-in');
  const step = sh.step || (store.isProtected() ? 'menu' : 'new');
  // Avec le faux code, le type de code ne peut pas changer : la réponse est la même qu'un enregistrement raté, sans en dire plus.
  if (step === 'new' && store.forcedLen() && (sh.phrase ?? isPhrase()) !== isPhrase()) return replaceSheet({ ...sh, step, err: t('Impossible d\'enregistrer sur ce téléphone. Réessaie.') });
  if (step === 'new' && (sh.phrase ?? isPhrase())) {
    if (weakPhrase(v)) return replaceSheet({ ...sh, step, err: t('La phrase doit faire au moins {n} caractères, assez variés.', { n: MIN_PHRASE }) });
    return replaceSheet({ type: 'pin', step: 'confirm', first: v, phrase: true });
  }
  if (step === 'new') {
    if (!/^\d{4,6}$/.test(v)) return replaceSheet({ ...sh, step, err: t('Le code doit faire de 4 à 6 chiffres.') });
    const fl = store.forcedLen();
    if (fl && v.length !== fl) return replaceSheet({ ...sh, step, err: t('Le code doit faire {n} chiffres.', { n: fl }) });
    if (/^(\d)\1+$/.test(v) || '0123456789'.includes(v) || '9876543210'.includes(v)) return replaceSheet({ ...sh, step, err: t('Ce code est trop facile à deviner.') });
    return replaceSheet({ type: 'pin', step: 'confirm', first: v });
  }
  if (step === 'confirm') {
    if (v !== sh.first) return replaceSheet({ type: 'pin', step: 'new', phrase: sh.phrase, err: sh.phrase ? t('Les deux phrases ne correspondent pas. Recommence.') : t('Les deux codes ne correspondent pas. Recommence.') });
    let bioLost = false, decoyLost = false;
    try { ({ bioLost, decoyLost } = await store.setPin(S.state, v)); } catch { return replaceSheet({ type: 'pin', step: 'new', phrase: sh.phrase, err: t('Impossible d\'enregistrer sur ce téléphone. Réessaie.') }); }
    closeSheet();
    toast(decoyLost ? t('Code enregistré. Ton faux code a été retiré, car il doit ressembler au vrai : choisis-en un nouveau.') : bioLost ? t('Code enregistré. Réactive le déverrouillage par le téléphone dans Réglages.') : t('Code activé. Tes données sont protégées par ton code.'));
    return;
  }
  if (step === 'old-change' || step === 'old-remove') {
    const right = await store.checkPin(v);
    if (S.locked || !S.sheets.includes(sh)) return; // verrouillée pendant la vérification
    if (!right) { return replaceSheet({ ...sh, err: codeErr() }); }
    if (step === 'old-change') return replaceSheet({ type: 'pin', step: 'new' });
    await dropPin(sh);
  }
});

sheetView('bio', (sh) => {
  const has = store.hasBio();
  if (!store.bioSupported()) return `<h2>${t('Déverrouiller avec le téléphone')}</h2><p class="muted">${t('Ce navigateur ne permet pas cette option. Elle fonctionne avec Chrome sur Android, sur le site sécurisé de Nacre.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  return `<h2>${t('Déverrouiller avec le téléphone')}</h2>
  <p class="muted">${t('Utilise l\'empreinte, le visage ou le code de ton téléphone pour ouvrir Nacre. C\'est aussi ton secours si tu oublies ton code : tes données ne sont pas perdues.')}</p>
  <p class="small">${t('Techniquement : une clé d\'accès (passkey) gardée par ton téléphone protège une deuxième copie de ta clé de chiffrement. Ton empreinte ne quitte jamais le téléphone.')}</p>
  <label class="lab" for="bio-pin">${t('Ton code Nacre, pour confirmer')}</label>
  ${codeInput('bio-pin', t('Ton code Nacre, pour confirmer'), isPhrase())}
  ${sh.err ? `<p class="small" data-err style="color:var(--danger)">${sh.err}</p>` : ''}
  <button class="btn" data-a="${has ? 'bio-off' : 'bio-on'}">${has ? t('Désactiver') : t('Activer')}</button>`;
});
on('bio-on', async () => {
  const pin = codeValue('bio-pin');
  const r = await store.enableBio(S.state, pin); if (S.locked) return;
  const sh = S.sheets[S.sheets.length - 1];
  if (r === 'ok') { closeSheet(); toast(t('C\'est activé.')); return; }
  const err = { badpin: codeErr(), cancel: t('Opération annulée.'), unsupported: t('Ton téléphone ou ton navigateur ne permet pas encore cette option (il faut une clé d\'accès compatible).') }[r];
  replaceSheet({ ...sh, err });
});
on('bio-off', async () => {
  const pin = codeValue('bio-pin');
  if (await store.disableBio(S.state, pin)) { closeSheet(); toast(t('Désactivé.')); }
  else if (!S.locked) replaceSheet({ ...S.sheets[S.sheets.length - 1], err: codeErr() });
});

sheetView('autolock', () => `<h2>${t('Verrouillage automatique')}</h2><p class="muted">${t('Quand tu quittes Nacre, son contenu est masqué. Elle demande ton code si tu reviens après ce délai.')}</p>
  ${[0, 60, 300, 900].map((n) => `<button class="choice glass" data-a="autolock" data-v="${n}" aria-pressed="${S.state.settings.autolock === n}"><span class="grow">${lockLabel(n)}</span>${S.state.settings.autolock === n ? icon('check', 20) : ''}</button>`).join('')}`);
on('autolock', (el) => { commit((s) => { s.settings.autolock = Number(el.dataset.v); }); closeSheet(); });

void openSheet; void render;

on('set-zoom', (el) => {
  commit((s) => { s.settings.textSize = Number(el.dataset.v) || 0; });
  // Le zoom décale toute la page : on garde le réglage sous le doigt.
  document.querySelector('[data-a="set-zoom"][aria-pressed="true"]')?.scrollIntoView({ block: 'center' });
});

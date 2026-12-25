// Données : sauvegarde chiffrée .nacre, restauration et fusion, import Flo/Clue/drip, export CSV,
// suppression totale, données de démonstration (cahier des charges §10).
import { S, on, onInput, sheetView, commit, closeAll, closeSheet, openSheet, replaceSheet, toast, render, offerUndo, undoable, type Sheet } from './app.ts';
import { addDays, esc, today } from './core.ts';
import { openFile, sealFile } from './crypto.ts';
import { icon } from './icons.ts';
import { t, tn, fmtLong, fmtShort, colon } from './i18n.ts';
import { mergeDays, orderDay, type ImportResult } from './importers.ts';
import { openImport } from './importfile.ts';
import { normalize, isEmptyDay, cleanDays, type Day, type Flow, type State } from './model.ts';
import * as store from './store.ts';
import { csvText } from './csv.ts';
import { doneText, freeOf, fuse, phoneOnly, twin } from './fusion.ts';

/** Propose le fichier : partage natif du téléphone si possible, sinon téléchargement. Dit lequel des deux a eu lieu ; faux si la personne a renoncé. */
async function deliver(name: string, content: string, type: string): Promise<'shared' | 'saved' | false> {
  const blob = new Blob([content], { type });
  const file = new File([blob], name, { type });
  const nav: any = navigator;
  if (nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title: name }); return 'shared'; } catch (e: any) { if (e?.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'saved';
}

const strength = (pw: string) => {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^a-zA-Z0-9]/.test(pw) || pw.split(' ').length >= 3) s++;
  return Math.min(4, s);
};

sheetView('export', (sh) => `<h2>${t('Sauvegarder')}</h2>
  <p class="muted">${t('Crée un fichier .nacre chiffré avec un mot de passe que tu choisis. Garde-le où tu veux : ton cloud personnel, un email à toi-même, une clé USB.')}</p>
  <label class="lab" for="ex-pw">${t('Mot de passe de la sauvegarde')}</label>
  <input class="field" id="ex-pw" type="password" autocomplete="new-password" data-in="ex-pw" value="${esc(sh.pw || '')}">
  <div class="row" style="margin-top:8px;gap:4px">${[0, 1, 2, 3].map((i) => `<i style="flex:1;height:5px;border-radius:3px;background:${i < (sh.st || 0) ? ['var(--danger)', 'var(--amber)', 'var(--lilac)', 'var(--mint)'][(sh.st || 1) - 1] : 'var(--line)'}"></i>`).join('')}</div>
  <p class="small">${[t('Au moins 8 caractères. Une phrase de plusieurs mots est idéale.'), t('Trop faible'), t('Moyen|mot de passe'), t('Bon'), t('Excellent')][sh.st || 0]}</p>
  <label class="lab" for="ex-pw2">${t('Confirme le mot de passe')}</label>
  <input class="field" id="ex-pw2" type="password" autocomplete="new-password">
  ${sh.err ? `<p class="small" data-err style="color:var(--danger)">${sh.err}</p>` : ''}
  <p class="small" style="margin-top:10px">${t('Sans ce mot de passe, personne ne pourra ouvrir la sauvegarde, pas même nous. Note-le bien.')}</p>
  <button class="btn" data-a="ex-go">${icon('down', 20)} ${t('Créer la sauvegarde')}</button>`);
onInput('ex-pw', (el) => {
  const sh = S.sheets[S.sheets.length - 1];
  sh.pw = (el as HTMLInputElement).value;
  const st = sh.pw ? strength(sh.pw) || 1 : 0;
  if (st !== sh.st) { sh.st = st; render(); }
});
on('ex-go', async () => {
  const sh = S.sheets[S.sheets.length - 1];
  const pw = (document.getElementById('ex-pw') as HTMLInputElement).value;
  const pw2 = (document.getElementById('ex-pw2') as HTMLInputElement).value;
  if (pw.length < 8) return replaceSheet({ ...sh, pw, err: t('Le mot de passe doit faire au moins 8 caractères.') });
  if (pw !== pw2) return replaceSheet({ ...sh, pw, err: t('Les deux mots de passe ne correspondent pas.') });
  toast(t('Chiffrement…'));
  // La date de cette sauvegarde est aussi dans le fichier : une fois restauré, l'app ne dira pas « jamais sauvegardé ».
  const content = await sealFile(JSON.stringify({ ...S.state, decoyOn: undefined, settings: { ...S.state.settings, lastExport: Date.now() } }), pw);
  const name = `${S.state.settings.discreet ? 'carnet' : 'nacre'}-${today()}.nacre`;
  const how = await deliver(name, content, 'application/octet-stream');
  if (!how || S.locked || !S.state) return; // verrouillée pendant le partage : le fichier est parti, l'état n'est plus là
  commit((s) => { s.settings.lastExport = Date.now(); });
  if (how === 'saved') { if (!S.locked) { if (S.sheets.length) replaceSheet({ type: 'exportdone', name }); else openSheet({ type: 'exportdone', name }); } return; }
  closeSheet();
  toast(t('Sauvegarde créée.'));
});

/** Fichier téléchargé, pas partagé : il est encore dans ce téléphone, et se perdrait avec lui (0.139). */
sheetView('exportdone', (sh) => `<h2>${t('Sauvegarde créée.')}</h2><p>${t('Ton fichier est dans les téléchargements de ce téléphone :')}<br><b style="overflow-wrap:anywhere">${esc(String(sh.name || ''))}</b></p><p class="muted">${t('Envoie-le-toi par email ou mets-le dans ton cloud. S\'il reste seulement ici, il sera perdu avec le téléphone.')}</p><button class="btn" data-a="sheet-close">${t('C\'est compris')}</button>`);

/* ---------- Import ---------- */
/** Catégories de l'écran de résultat. Un titre de colonne inconnu reste tel quel. */
const catLabel = (k: string) => { const l: Record<string, string> = {
  spotting: t('Traces de sang'), flow: t('Flux'), pain: t('Douleur'), sym: t('Symptômes'), mood: t('Humeur'), energy: t('Énergie'), stress: t('Stress'), sleep: t('Sommeil'), temp: t('Température'), mucus: t('Pertes'), cervix: t('Col de l\'utérus'),
  tests: t('Tests d\'ovulation ou de grossesse'), sex: t('Vie intime'), contra: t('Contraception'), meds: t('Médicaments'), prod: t('Protections'), weight: t('Poids'), act: t('Activité physique'), tags: t('Étiquettes'), note: t('Notes'), visits: t('Rendez-vous'), other: t('Autres informations'), date: t('Dates illisibles'),
}; return Object.hasOwn(l, k) ? l[k] : k; };
const FIELD: Record<string, string> = { flow: 'flow', pain: 'pain', painAreas: 'pain', sym: 'sym', hot: 'sym', night: 'sym', mood: 'mood', energy: 'energy', stress: 'stress', sleep: 'sleep', sleepH: 'sleep', temp: 'temp', dis: 'mucus', mucus: 'mucus', lh: 'tests', ptest: 'tests', sex: 'sex', sexy: 'sex', libido: 'sex', pill: 'contra', meds: 'meds', prod: 'prod', pbac: 'prod', weight: 'weight', act: 'act', tags: 'tags', note: 'note', water: 'other', bp: 'other', baby: 'other', kicks: 'other', contr: 'other', tx: 'other', lochia: 'other' };
/** Ce qui sera repris en plus des règles : catégorie → nombre de jours. */
function taken(days: Record<string, Day>): [string, number][] {
  const n: Record<string, number> = {};
  for (const x of Object.values(days)) for (const k of new Set(Object.keys(x).map((f) => (f === 'flow' ? (x.flow === 'spotting' ? 'spotting' : '') : FIELD[f] || '')))) if (k) n[k] = (n[k] || 0) + 1;
  return Object.entries(n);
}
const catList = (l: [string, number][]) => l.sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => `${esc(catLabel(k))}${colon()} ${k === 'date' ? n : tn(n, '{n} jour', '{n} jours')}`).join(' · ') + (l.length > 14 ? '…' : '');
/** Résumé avant d'importer : ce que Nacre reprend, puis ce qu'il laisse de côté. */
function importSummary(r: ImportResult): string {
  const p = (x: string) => `<p class="small" style="margin:6px 0 0">${x}</p>`, more = taken(r.days), left = [...(r.left || [])].map(([k, x]) => [k, x.size] as [string, number]);
  const out = [
    left.length ? catList(left) : '',
    r.unread?.length ? t('Pas compris, donc pas importé : {l}.', { l: esc(r.unread.join(', ')) }) : '',
    r.lost ? tn(r.lost, '{n} jour daté dans le futur : c\'est souvent une prévision, pas une saisie.', '{n} jours datés dans le futur : ce sont souvent des prévisions, pas des saisies.') : '',
    r.skipped ? tn(r.skipped, '{n} fichier du ZIP n\'a pas été lu.', '{n} fichiers du ZIP n\'ont pas été lus.') : '',
    r.guess ? t('Nacre connaît mal ce type de fichier : d\'autres informations ont pu lui échapper.') : '',
  ].filter(Boolean);
  return (r.vague?.size ? `<p class="small">${tn(r.vague.size, 'Pour {n} jour de règles, le fichier ne dit pas la quantité : Nacre note un flux moyen. Tu pourras le corriger.', 'Pour {n} jours de règles, le fichier ne dit pas la quantité : Nacre note un flux moyen. Tu pourras le corriger.')}</p>` : '')
    + (more.length ? `<section class="card glass" style="margin-top:12px"><b>${t('Nacre reprend aussi')}</b>${p(catList(more))}</section>` : '')
    + (out.length ? `<section class="card glass" style="margin-top:12px" data-left><b>${t('Nacre laisse de côté')}</b>${out.map(p).join('')}${p(t('Garde ton fichier d\'origine : c\'est lui qui contient encore ces informations.'))}</section>` : '');
}
/** Le bouton qui ouvre le sélecteur de fichiers. */
const picker = (label: string, soft = false) => `<label class="btn${soft ? ' soft' : ''}" style="margin-top:16px">${icon('up', 20)} ${label}<input type="file" class="sr" data-in="im-file" accept=".nacre,.json,.csv,.cluedata,.zip,.txt,.xml,application/json,text/csv,application/zip"></label>`;
const importError = (code?: string) => ({
  'apple-empty': t('Cet export Apple Santé ne contient pas de données de cycle (règles, température, tests, symptômes).'),
  damaged: t('Ce fichier est abîmé ou incomplet. Télécharge-le à nouveau, puis réessaie.'),
  'too-big': t('Ce fichier est trop gros pour un suivi de règles. Vérifie que c\'est le bon.'),
  'zip-other': t('Nacre ne peut pas ouvrir ce ZIP sur ce téléphone. Ouvre-le sur un ordinateur, puis choisis ici le fichier .json, .csv ou .xml qu\'il contient.'),
} as Record<string, string>)[code || ''] || t('Ce fichier n\'a pas été reconnu. Si c\'est un export d\'une autre app, envoie-nous un exemple anonymisé pour qu\'on l\'ajoute.');

sheetView('import', (sh) => {
  if (sh.step === 'nacre') {
    return `<h2>${t('Ouvrir la sauvegarde')}</h2><p class="muted">${esc(sh.name)}</p>
    <label class="lab" for="im-pw">${t('Mot de passe de la sauvegarde')}</label>
    <input class="field" id="im-pw" type="password" autocomplete="current-password" data-enter="im-open" data-autofocus>
    ${sh.err ? `<p class="small" data-err style="color:var(--danger)">${sh.err}</p>` : ''}
    <button class="btn" data-a="im-open">${t('Ouvrir')}</button>`;
  }
  if (sh.step === 'zip') {
    return `<h2>${t('Fichier protégé')}</h2><p class="muted">${esc(sh.name)}</p>
    <p>${t('Ce ZIP est protégé par un mot de passe. Nacre l\'ouvre sur ton téléphone, rien n\'est envoyé.')}</p>
    <div class="prose small"><ul><li><b>Clue</b>${colon()} ${t('le mot de passe s\'affiche dans Clue, sur l\'écran où tu demandes tes données. Si tu ne l\'as plus, refais la demande et copie-le.')}</li><li>${t('Autre app : regarde sur l\'écran d\'export, ou dans l\'email reçu.')}</li></ul></div>
    <label class="lab" for="im-zpw">${t('Mot de passe du fichier')}</label>
    <input class="field" id="im-zpw" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-enter="im-unzip" value="${esc(sh.pw || '')}">
    ${sh.err ? `<p class="small" data-err style="color:var(--danger)">${sh.err}</p>` : ''}
    <button class="btn" data-a="im-unzip">${t('Ouvrir')}</button>
    <p class="small" style="margin-top:16px">${t('Ça ne marche pas ? Ouvre le ZIP sur un ordinateur, puis choisis ici le fichier .json ou .csv qu\'il contient.')}</p>
    ${picker(t('Choisir un autre fichier'), true)}`;
  }
  if (sh.step === 'restore') {
    const st: State = sh.state;
    const n = Object.keys(st.days).length;
    return `<h2>${t('Sauvegarde ouverte')}</h2><p class="muted">${tn(n, '{n} jour noté', '{n} jours notés')}${n ? ' · ' + t('du {a} au {b}', { a: fmtShort(Object.keys(st.days).sort()[0]), b: fmtShort(Object.keys(st.days).sort().pop()!) }) : ''}</p>
    <button class="choice glass" data-a="im-restore" data-v="replace"><span class="grow">${t('Remplacer')}<small>${t('Nouveau téléphone : tout reprendre depuis la sauvegarde (réglages compris).') + ' ' + t('Ton code n\'est pas dans la sauvegarde : choisis-en un ensuite.')}</small></span></button>
    <button class="choice glass" data-a="im-restore" data-v="merge"><span class="grow">${t('Fusionner')}<small>${t('Ajouter la sauvegarde à ce qui est déjà sur ce téléphone, sans rien effacer. Si les deux ne disent pas la même chose, la réponse de ce téléphone est gardée.')}</small></span></button>`;
  }
  if (sh.step === 'other') {
    const r: ImportResult = sh.result;
    const name = ({ drip: 'drip', clue: 'Clue', flo: 'Flo', apple: t('Apple Santé'), samsung: 'Samsung Health', nacre: t('un tableau Nacre (CSV)'), csv: t('tableau CSV'), json: t('fichier JSON'), unknown: '?' } as any)[r.source];
    return `<h2>${t('Import depuis {app}', { app: name })}</h2>
    <p class="muted">${!r.otherDays ? t('Trouvé : {p}.', { p: tn(r.periodDays, '{n} jour de règles', '{n} jours de règles') }) : t('Trouvé : {p} et {o}.', { p: tn(r.periodDays, '{n} jour de règles', '{n} jours de règles'), o: tn(r.otherDays, '{n} autre jour avec des informations', '{n} autres jours avec des informations') })}</p>
    ${r.alt && r.sample ? `<section class="card glass"><b>${t('Dans ce fichier, « {d} » veut dire :', { d: esc(r.sample) })}</b><div class="chips" style="margin-top:10px">${[r, r.alt].map((x, i) => ({ x, i, d: orderDay(r.sample!, !!x.mf) })).sort((p, q) => (p.d < q.d ? -1 : 1)).map((o) => `<button class="chip" data-a="im-order" data-v="${o.i}" aria-pressed="${!o.i}">${fmtLong(o.d)}</button>`).join('')}</div></section>` : ''}
    <p class="small">${t('du {a} au {b}', { a: fmtShort(Object.keys(r.days).sort()[0]), b: fmtShort(Object.keys(r.days).sort().pop()!) })}</p>
    ${importSummary(r)}
    <p class="small" style="margin-top:12px">${t('Les jours déjà notés dans Nacre sont gardés ; l\'import complète seulement ce qui manque. Vérifie ensuite ton calendrier.')}</p>
    <button class="btn" data-a="im-other">${t('Importer')}</button>`;
  }
  return `<h2>${t('Restaurer ou importer')}</h2>
  <p class="muted">${t('Choisis un fichier : une sauvegarde .nacre, ou un export de Flo, Clue, drip ou Apple Santé. Tout se passe sur ton téléphone, rien n\'est envoyé.')}</p>
  ${picker(t('Choisir un fichier'))}
  ${sh.err ? `<p class="small" data-err style="color:var(--danger)">${sh.err}</p>` : ''}
  <h3>${t('Où trouver ces fichiers ?')}</h3>
  <div class="prose small"><ul>
  <li><b>Clue</b>${colon()} ${t('menu, Réglages, puis « Télécharger mes données ». Copie le mot de passe affiché à l\'écran : Nacre te le demandera. Le lien reçu par email expire au bout de 72 heures.')}</li>
  <li><b>Flo</b>${colon()} ${t('demande l\'export de tes données au support depuis l\'app.')}</li>
  <li><b>drip</b>${colon()} ${t('Réglages, puis « Données », puis « Exporter ».')}</li>
  <li><b>${t('Apple Santé')}</b>${colon()} ${t('touche ta photo en haut à droite, puis « Exporter toutes les données de santé ». Choisis ensuite le fichier ZIP créé : export.zip, ou un nom proche comme exportation.zip.')}</li>
  <li><b>Nacre</b>${colon()} ${t('un tableau CSV exporté par Nacre se réimporte tel quel, même retouché dans un tableur.')}</li>
  </ul><p>${t('Choisis le ZIP tel quel, sans l\'ouvrir. S\'il a un mot de passe, Nacre te le demande.')}</p></div>
  <section class="card glass" style="margin-top:14px"><b>${t('Pas encore de fichier ?')}</b><p class="small" style="margin:4px 0 10px">${t('L\'export d\'une autre app peut prendre quelques jours. En attendant, note tes dernières règles de mémoire : 3 ou 4 dates suffisent pour de premières prévisions.')}</p><button class="btn soft" data-a="open" data-sheet="pastp">${t('Ajouter des règles passées')}</button></section>`;
});
/** Ouvre le fichier choisi et passe à l'écran suivant. Si la personne ferme la fiche, choisit un autre fichier ou si Nacre se verrouille pendant la lecture, on ne fait plus rien. */
let reading: File | null = null; // choisir un fichier envoie deux signaux (« input » puis « change ») : une seule lecture
async function readChosen(f: File, sh: Sheet, pw?: string) {
  const alive = () => reading === f && S.sheets[S.sheets.length - 1] === sh; // ni fiche fermée, ni autre fichier choisi entre-temps
  if (reading === f) return;
  reading = f;
  try {
    const r = await openImport(f, { pw, alive, onApple: () => { if (alive()) toast(t('Lecture de l\'export Apple Santé… cela peut prendre un moment.')); } });
    if (!alive()) return;
    if (r.locked) replaceSheet({ type: 'import', step: 'zip', name: f.name, file: f });
    else if (r.nacre !== undefined) replaceSheet({ type: 'import', step: 'nacre', name: f.name, text: r.nacre });
    else replaceSheet({ type: 'import', step: 'other', result: r.result });
  } catch (e: any) {
    if (!alive()) return;
    const code = e?.message;
    if (pw !== undefined && /^(?:zip-password|damaged)$/.test(code)) replaceSheet({ ...sh, pw, err: t('Mot de passe incorrect, ou fichier abîmé.') });
    else replaceSheet({ type: 'import', err: importError(code) });
  } finally { if (reading === f) reading = null; }
}
onInput('im-file', async (el) => {
  const f = (el as HTMLInputElement).files?.[0];
  if (f) await readChosen(f, S.sheets[S.sheets.length - 1]);
});
on('im-unzip', async () => {
  const sh = S.sheets[S.sheets.length - 1], pw = (document.getElementById('im-zpw') as HTMLInputElement).value.trim(); // un copier-coller emporte souvent une espace
  if (!pw) return;
  sh.pw = pw;
  await readChosen(sh.file, sh, pw);
});
on('im-open', async () => {
  const sh = S.sheets[S.sheets.length - 1];
  const pw = (document.getElementById('im-pw') as HTMLInputElement).value;
  try {
    const st = normalize(JSON.parse(await openFile(sh.text, pw)));
    replaceSheet({ type: 'import', step: 'restore', state: st });
  } catch {
    replaceSheet({ ...sh, err: t('Mot de passe incorrect, ou fichier abîmé.') });
  }
});
on('im-restore', (el) => {
  const st: State = S.sheets[S.sheets.length - 1].state;
  const snap = JSON.stringify(S.state);
  if (el.dataset.v === 'replace') {
    // 0.70.44 : dire combien de jours notés ici disparaîtraient (sauvegarde plus ancienne que le téléphone).
    const lost = S.state.demo ? 0 : Object.keys(S.state.days).filter((d) => !isEmptyDay(S.state.days[d]) && !st.days[d]).length;
    const ask = t('Remplacer toutes les données de ce téléphone par celles de la sauvegarde ?') + (lost ? '\n\n' + tn(lost, '{n} jour noté sur ce téléphone n\'est pas dans la sauvegarde : il sera effacé.', '{n} jours notés sur ce téléphone ne sont pas dans la sauvegarde : ils seront effacés.') : '');
    if (!confirm(ask)) return;
    const keepLang = S.state.settings.lang;
    S.state = { ...st, decoyOn: S.state.decoyOn, onboarded: true, obPending: undefined, obDraft: undefined, settings: { ...st.settings, lang: st.settings.lang || keepLang, ...phoneOnly(S.state) } };
  } else {
    commit((s) => {
      dropDemo(s);
      // Première ouverture : la sauvegarde contient déjà les réponses (situation, contraception, âge, santé). Sans elles, une personne enceinte serait suivie comme si elle ne l'était pas.
      if (s.obPending) { s.profile = JSON.parse(JSON.stringify(st.profile)); s.settings = { ...JSON.parse(JSON.stringify(st.settings)), lang: st.settings.lang || s.settings.lang, ...phoneOnly(s) }; }
      delete s.obDraft;
      delete s.obPending;
      fuse(s, st);
      s.cycles.excluded = [...new Set([...s.cycles.excluded, ...freeOf(st.cycles.excluded, s.cycles.kept)])];
      s.cycles.kept = [...new Set([...(s.cycles.kept || []), ...freeOf(st.cycles.kept || [], s.cycles.excluded)])];
      // Les listes auxquelles les jours font référence viennent avec eux ; ce qui existe déjà ici n'est pas touché.
      const here = s.settings as any, there = st.settings as any;
      for (const k of ['treat', 'myRem', 'visits', 'moments']) if (there[k]?.length) here[k] = [...(here[k] || []), ...there[k].filter((x: any) => !(here[k] || []).some((y: any) => y.id === x.id || (k === 'treat' && twin(y, x))))];
      for (const k of ['customSym', 'customMood', 'tags']) if (there[k]?.length) here[k] = [...new Set([...(here[k] || []), ...there[k]])];
    });
  }
  store.save(S.state);
  closeAll();
  offerUndo(snap, doneText(JSON.parse(snap), st, el.dataset.v !== 'replace'));
});
/** Jour/mois ambigu : on lit le fichier dans l'autre ordre. */
on('im-order', (el) => {
  const sh = S.sheets[S.sheets.length - 1], r: ImportResult = sh.result;
  if (el.dataset.v === '1' && r.alt) { const { alt, sample, ...rest } = r; replaceSheet({ ...sh, result: { ...alt, alt: rest, sample } }); }
});
on('im-other', () => {
  const r: ImportResult = S.sheets[S.sheets.length - 1].result;
  const snap = JSON.stringify(S.state);
  commit((s) => { dropDemo(s); s.days = mergeDays(s.days, cleanDays(r.days)); }); // 0.70.61 : jours importés nettoyés comme une sauvegarde
  closeAll();
  offerUndo(snap, t('Import terminé.'));
});

/* ---------- CSV ---------- */
sheetView('csv', (sh) => `<h2>${t('Exporter en tableau')}</h2>
  <p class="muted">${t('Un fichier CSV lisible par un tableur (Excel, Google Sheets, LibreOffice).')}</p>
  <p class="section-title" role="heading" aria-level="3">${t('Période')}</p>
  <div class="chips">${([['all', t('Tout')], ['12', t('12 derniers mois')], ['3', t('3 derniers mois')]] as const).map(([k, l]) => `<button class="chip sm" data-a="csv-per" data-v="${k}" aria-pressed="${(sh.per || 'all') === k}">${l}</button>`).join('')}</div>
  <section class="list glass" style="margin:14px 0"><div class="li">${icon('note')}<span class="lt"><b>${t('Inclure mes notes')}</b><small>${t('Elles sont souvent très personnelles.')}</small></span><button class="switch" role="switch" aria-checked="${!!sh.notes}" data-a="csv-notes"><span class="sr">${sh.notes ? t('Activé') : t('Désactivé')}</span></button></div></section>
  <div class="card glass alert"><b>${t('Attention')}</b><p class="small" style="margin:4px 0 0">${t('Ce fichier n\'est pas protégé : toute personne qui y a accès peut le lire. Pour une sauvegarde, préfère le fichier chiffré .nacre.')}</p></div>
  <button class="btn" data-a="csv-go">${icon('file', 20)} ${t('Créer le fichier CSV')}</button>`);
on('csv-per', (el) => { const sh = S.sheets[S.sheets.length - 1]; sh.per = el.dataset.v; replaceSheet({ ...sh }); });
on('csv-notes', () => { const sh = S.sheets[S.sheets.length - 1]; sh.notes = !sh.notes; replaceSheet({ ...sh }); });
on('csv-go', async () => {
  const sh = S.sheets[S.sheets.length - 1];
  const per = sh.per || 'all';
  const from = per === 'all' ? undefined : addDays(today(), -Math.round(Number(per) * 30.44));
  const text = csvText(S.state.days, { from, notes: !!sh.notes, names: Object.fromEntries((S.state.settings.treat || []).map((x) => [x.id, x.name])) });
  if (await deliver(`${S.state.settings.discreet ? 'carnet' : 'nacre'}-${today()}.csv`, text, 'text/csv')) { closeSheet(); toast(t('Fichier créé.')); }
});

/* ---------- Tout supprimer ---------- */
sheetView('wipe', (sh) => `<h2>${t('Tout supprimer')}</h2>
  <p class="muted">${t('Efface définitivement toutes tes données et tous tes réglages de ce téléphone. C\'est irréversible. Les sauvegardes déjà créées (fichiers .nacre) ne sont pas concernées.')}</p>
  <label class="lab" for="wipe-in">${t('Tape SUPPRIMER pour confirmer')}</label>
  <input class="field" id="wipe-in" autocomplete="off" autocapitalize="characters">
  ${sh.err ? `<p class="small" data-err style="color:var(--danger)">${sh.err}</p>` : ''}
  <button class="btn danger" data-a="wipe-go">${icon('trash', 20)} ${t('Supprimer définitivement')}</button>`);
on('wipe-go', async () => {
  const v = (document.getElementById('wipe-in') as HTMLInputElement).value.trim().toUpperCase();
  if (v !== t('SUPPRIMER').toUpperCase() && v !== 'SUPPRIMER') return replaceSheet({ ...S.sheets[S.sheets.length - 1], err: t('Tape exactement SUPPRIMER.') });
  const lang = S.state.settings.lang;
  await store.wipe();
  try { localStorage.setItem('nacre-l', lang); } catch {}
  location.reload();
});

/* ---------- Données de démonstration ---------- */
/** Génère 8 cycles réalistes pour essayer l'app (marqués comme démonstration, retirables). */
export function demoDays(seed = 0): Record<string, Day> {
  const days: Record<string, Day> = {};
  let lens = [29, 27, 30, 28, 31, 28, 29, 27];
  let rnd = seed || 7;
  const r = () => ((rnd = (rnd * 9301 + 49297) % 233280) / 233280);
  // Avec une graine : un autre rythme à chaque fois (second carnet).
  if (seed) { const mu = 26 + Math.round(r() * 6); lens = Array.from({ length: 6 + Math.round(r() * 4) }, () => mu + Math.round((r() - 0.5) * 5)); }
  let start = addDays(today(), -lens.reduce((x, y) => x + y, 0) - (seed ? Math.round(r() * 22) : 9));
  for (const L of [...lens, 0]) {
    const plen = 4 + Math.round(r() * 2);
    const flows: Flow[] = ['medium', 'heavy', 'medium', 'light', 'light', 'light'];
    for (let i = 0; i < plen; i++) {
      const d = addDays(start, i);
      if (d > today()) break;
      days[d] = { flow: flows[i], pain: i === 0 ? 2 + (r() > 0.6 ? 1 : 0) : i === 1 ? 1 : undefined, sym: i < 2 ? ['cramps', ...(r() > 0.5 ? ['fatigue'] : [])] : undefined };
      if (!days[d].pain) delete days[d].pain;
      if (!days[d].sym) delete days[d].sym;
    }
    const pre = addDays(start, L - 2);
    if (L && pre <= today()) days[pre] = { mood: ['irritable'], sym: ['bloating', 'breasts'] };
    start = addDays(start, L);
    if (!L) break;
  }
  return days;
}
/** Les vraies données remplacent la démonstration : elle ne doit jamais se mêler aux prévisions. */
function dropDemo(s: State) {
  if (!s.demo) return;
  // Seuls les jours de la démonstration partent : ce qu'on a noté soi-même (avant ou pendant) porte une heure de saisie (`u`) et reste.
  // La démonstration a pu être ajoutée il y a quelques semaines : on retrouve de combien de jours elle est décalée.
  const demo = demoDays(), base = Object.entries(demo).map(([d, x]) => [d, JSON.stringify(x)] as const), bare = Object.keys(s.days).filter((d) => !s.days[d].u);
  const own = Object.fromEntries(bare.map((d) => [d, JSON.stringify(s.days[d])]));
  let shift = 0, best: string[] = [];
  for (let k = 0; k <= 800; k++) { const hit = base.map(([d, x]) => [addDays(d, -k), x]).filter(([d, x]) => own[d] === x).map(([d]) => d); if (hit.length > best.length) { best = hit; shift = k; } }
  const sure = best.length >= 3;
  for (const d of sure ? best : bare) delete s.days[d];
  // Un jour de la démonstration touché à la main : on lui retire ce qui venait d'elle, on garde ce qui a été ajouté.
  if (sure) for (const [k] of base) {
    const d = addDays(k, -shift), x: any = s.days[d], from: any = demo[k];
    const strip = (y: any) => { delete y.flow; delete y.auto; delete y.end; };
    // Jours remplis d'office à la suite de fausses règles (« Mes règles sont finies »).
    if (from.flow) for (let e = addDays(d, 1); s.days[e]?.auto; e = addDays(e, 1)) { const y = { ...s.days[e] }; strip(y); if (isEmptyDay(y)) delete s.days[e]; else s.days[e] = y; }
    if (!x) continue;
    const y = { ...x };
    if (y.flow === from.flow) strip(y);
    if (y.pain === from.pain) delete y.pain;
    for (const f of ['sym', 'mood']) if (from[f] && y[f]) { y[f] = y[f].filter((v: string) => !from[f].includes(v)); if (!y[f].length) delete y[f]; }
    if (isEmptyDay(y)) delete s.days[d]; else s.days[d] = y;
  }
  s.alerts = { dismissed: {}, log: [] };
  s.cycles = { excluded: s.cycles.excluded.filter((d) => s.days[d]), kept: s.cycles.kept.filter((d) => s.days[d]) };
  delete s.demo; delete s.periodDone;
}
on('demo-on', () => commit((s) => { s.days = { ...demoDays(), ...s.days }; s.demo = true; }));
on('demo-off', () => {
  if (!confirm(t('Retirer toutes les données (démonstration comprise) ?'))) return;
  undoable(t('Données retirées.'), (s) => { s.days = {}; s.alerts = { dismissed: {}, log: [] }; s.cycles = { excluded: [], kept: [] }; delete s.demo; delete s.periodDone; });
});


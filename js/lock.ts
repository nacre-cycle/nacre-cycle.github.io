// Écran de verrouillage (code à 4-6 chiffres, ou verrou du téléphone) et premier lancement (cahier des charges §2 et §9).
import { modeObj } from './obj.ts';
import { gestLine } from './ring.ts';
import { atRisk, installStep } from './install.ts';
import { nextText } from './chances.ts';
import { analyze } from './cycles.ts';
import { dropUndo, S, on, onBack, onInput, onRender, view, commit, render, toast } from './app.ts';
import { addDays, today, isIso } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, getLang, fmtDM } from './i18n.ts';
import { modeLabel } from './labels.ts';
import { HORMONAL, type Contra, type Mode, type State } from './model.ts';
import { CONTRAS, contraBody, modeHelp, dueDays, dueLabel, fromDue } from './settings.ts';
import { bg } from './today.ts';
import { codeInput, codeValue, isPhrase } from './codefield.ts';
import * as store from './store.ts';
import { daysSaid, stepName, tell } from './live.ts';
import { covered } from './cover.ts';
import { currentMinor } from './changelog.ts';
import { waitText } from './codeerr.ts';
import { freshenDecoy } from './safety.ts';
import { neverFits, neverSaid } from './never.ts';

/* ---------- Verrou ---------- */
let pin = '';
let err = false;
let busy = false;
let forgot = false;
let bioErr = false, bioFail = false; // le téléphone n'a pas confirmé : le message, et l'autre issue dans « Code oublié ? » jusqu'à l'ouverture (0.155)
const noBio = () => t('Le téléphone n\'a pas confirmé. Réessaie.');

const dots = (len: number) => Array.from({ length: len }, (_, i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('');
view('lock', () => {
  const m = store.getMeta();
  const len = m?.pin?.len || 4, phrase = isPhrase();
  const wait = store.lockedFor();
  const discreet = localStorage.getItem('nacre-d') === '1';
  if (forgot) {
    return `${bg()}<div class="lockscreen"><div style="max-width:380px">
      <h1 style="font-size:24px">${t('Code oublié ?')}</h1>
      <p class="muted">${store.hasBio() ? t('Déverrouille avec le verrou de ton téléphone, puis choisis un nouveau code dans les réglages.') : t('Ton code protège la clé de chiffrement : sans lui, Nacre ne peut pas lire tes données. Si tu as une sauvegarde .nacre, tu peux tout effacer puis la restaurer avec son mot de passe.')}</p>
      ${store.hasBio() ? `<button class="btn" data-a="lk-bio">${icon('finger', 20)} ${t('Déverrouiller avec le téléphone')}</button>` : ''}
      ${bioErr ? `<p class="muted errline">${noBio()}</p>` : ''}${bioFail && store.hasBio() ? `<p class="muted">${t('Ton code protège la clé de chiffrement : sans lui, Nacre ne peut pas lire tes données. Si tu as une sauvegarde .nacre, tu peux tout effacer puis la restaurer avec son mot de passe.')}</p>` : ''}
      <button class="btn soft" data-a="lk-wipe">${t('Tout effacer et recommencer')}</button>
      <button class="link" data-a="lk-back">${t('Retour')}</button></div></div>`;
  }
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => `<button class="glass" data-a="lk-key" data-k="${k}">${k}</button>`).join('');
  return `${bg()}<div class="lockscreen">
    ${discreet ? '' : '<span class="pearl big lkp" data-pearl="white" aria-hidden="true"></span>'}
    <h1 style="font-size:22px;margin:0">${discreet ? t('Carnet|discret') : 'Nacre'}</h1>
    <p style="margin:6px 0 0" class="muted${err || wait || bioErr ? ' errline' : ''}">${wait ? waitText(wait) : busy ? t('Ouverture…') : bioErr ? noBio() : err ? (phrase ? t('Phrase incorrecte') : t('Code incorrect')) : phrase ? t('Tape ta phrase de passe') : t('Tape ton code')}</p>
    ${wait && bioErr ? `<p style="margin:6px 0 0" class="muted errline">${noBio()}</p>` : ''}
    ${phrase ? `<div class="lkphrase">${codeInput('lk-phrase', t('Phrase de passe'), true, `data-enter="lk-open" data-autofocus ${busy || wait ? 'disabled' : ''}`)}
      <button class="btn" data-a="lk-open" ${busy || wait ? 'disabled' : ''}>${t('Ouvrir')}</button>
      ${store.hasBio() ? `<button class="btn soft" data-a="lk-bio">${icon('finger', 20)} ${t('Déverrouiller avec le téléphone')}</button>` : ''}</div>` : `<div class="pins ${err ? 'err' : ''}" aria-hidden="true">${dots(len)}</div>
    <div class="keypad">${keys}
      ${store.hasBio() ? `<button class="ghost" data-a="lk-bio" aria-label="${t('Déverrouiller avec le téléphone')}">${icon('finger', 26)}</button>` : '<span></span>'}
      <button class="glass" data-a="lk-key" data-k="0">0</button>
      <button class="ghost" data-a="lk-del" aria-label="${t('Effacer')}">${icon('left', 24)}</button>
    </div>`}
    <button class="link" style="margin-top:22px;color:var(--ink2)" data-a="lk-forgot">${t('Code oublié ?')}</button>
    <p class="lkfoot">${icon('lock', 14)}<span>${t('Chiffré sur ce téléphone')}</span></p>
  </div>`;
});

async function unlocked(st: any) {
  if (store.isDecoy()) freshenDecoy(st);
  S.state = st;
  S.locked = false; if (S.unsaved) { S.unsaved = false; setTimeout(() => toast(t('La dernière saisie n\'a pas pu être gardée. Vérifie ta journée.')), 0); }
  S.month = today().slice(0, 7); // verrouillée le mois dernier, rouverte aujourd'hui
  pin = '';
  err = bioErr = bioFail = false;
  forgot = false;
  render();
  if (!S.sheets.length && !covered()) toTitle('#main h1, .ob h1'); // sinon le lecteur d'écran repart du haut de la page, sans rien dire
}
let waitTimer: any = 0;
/** Combien de chiffres sont tapés, jamais lesquels : les ronds se voient, ils ne s'entendaient pas. */
const tellPin = () => { const m = store.getMeta()?.pin?.len || 4, n = pin.length; tell(n < 2 ? t('{n} chiffre sur {m}', { n, m }) : t('{n} chiffres sur {m}', { n, m })); };
/** Un chiffre de plus ou de moins : seuls les ronds sont redessinés. Le clavier reste en place, donc le lecteur d'écran aussi, et il ne relit pas la touche appuyée. */
const typed = () => {
  const p = document.querySelector('.lockscreen .pins');
  if (!p || document.querySelector('.lockscreen .errline')) render(); else p.innerHTML = dots(store.getMeta()?.pin?.len || 4);
  tellPin();
};
on('lk-key', async (el) => {
  if (busy || store.lockedFor() > 0) return;
  const len = store.getMeta()?.pin?.len || 4;
  err = bioErr = false;
  pin += el.dataset.k;
  if (pin.length < len) return typed();
  return tryOpen();
});
on('lk-open', () => {
  if (busy || store.lockedFor() > 0) return;
  pin = codeValue('lk-phrase');
  if (pin) return tryOpen();
});
async function tryOpen() {
  err = bioErr = false;
  busy = true;
  render();
  let st: any = null;
  try { st = await store.unlockPin(pin); } catch (e) { console.error(e); toast(t('Nacre n\'a pas pu lire ses données. Ferme et rouvre l\'app.')); } finally { busy = false; }
  if (st) return unlocked(st);
  pin = '';
  err = true;
  const f = document.getElementById('lk-phrase') as HTMLInputElement | null;
  if (f) f.value = '';
  try { navigator.vibrate?.([40, 60, 40]); } catch { /* pas de vibreur */ }
  render();
}
/** Une seconde de moins : seul le nombre change. Redessiner l'écran reprendrait la place du lecteur d'écran à chaque seconde. */
const tick = () => { const n = store.lockedFor(), p = document.querySelector('.lockscreen .errline'); if (!n) render(); else if (p && !forgot) p.textContent = waitText(n); /* « Code oublié ? » : cette ligne y dit autre chose */ };
/** Pendant l'attente, le compte à rebours s'affiche et le champ se débloque à la fin, même si l'app vient d'être rouverte. */
onRender(() => {
  if (waitTimer || !S.locked || forgot || store.lockedFor() <= 0) return;
  waitTimer = setInterval(() => { if (!S.locked || !store.lockedFor()) { clearInterval(waitTimer); waitTimer = 0; } if (S.locked) tick(); }, 1000);
});
/** App quittée avec une phrase à moitié tapée : on ne la laisse pas dans le champ. */
document.addEventListener('visibilitychange', () => { const f = document.getElementById('lk-phrase') as HTMLInputElement | null; if (document.hidden && f) { f.value = ''; f.type = 'password'; } });
on('lk-del', () => { pin = pin.slice(0, -1); err = bioErr = false; typed(); });
on('lk-bio', async () => { if (bioErr) { bioErr = false; render(); } // le même message, une deuxième fois, se voit et s'entend
  const st = await store.unlockBio().catch(() => null); if (st) return unlocked(st);
  if (S.locked) { bioErr = bioFail = true; err = false; render(); } });
on('lk-forgot', () => { forgot = true; bioErr = false; render(); });
onBack(() => (S.locked && forgot ? () => { forgot = false; render(); } : null));
onBack(() => (!S.locked && S.state && !S.state.onboarded && !S.sheets.length && S.ob.step > 0 ? () => obBack() : null));
on('lk-back', () => { forgot = false; bioErr = false; render(); });
on('lk-wipe', async () => {
  if (!confirm(t('Effacer définitivement toutes les données de Nacre sur ce téléphone ?'))) return;
  await store.wipe();
  location.reload();
});
/** Clavier physique sur l'écran de verrouillage. */
document.addEventListener('keydown', (e) => {
  if (!S.locked || forgot) return;
  if (/^\d$/.test(e.key)) (document.querySelector(`[data-a="lk-key"][data-k="${e.key}"]`) as HTMLElement)?.click();
  if (e.key === 'Backspace') (document.querySelector('[data-a="lk-del"]') as HTMLElement)?.click();
});

/* ---------- Premier lancement ---------- */
/** La situation d'abord : on ne demande ensuite que ce qui a un sens (pas de durée de cycle ni de contraception à une personne enceinte,
 * pas de dernières règles juste après un accouchement). */
/** La contraception avant les règles (0.127) : sans cycle, ni dernières règles ni durées ; avec une plaquette dont le début est connu, elle suffit ; sous hormones, pas de durée de cycle. */
const PACKS = ['pill', 'ring', 'patch'];
const noCycleYet = (d: any) => ['hiud', 'implant', 'injection', 'other_h'].includes(d.contra) || (PACKS.includes(d.contra) && d.regimen === 'cont');
const stepsFor = (d: any = {}) => { const m = d.mode as Mode | undefined, asks = m !== 'pregnancy' && m !== 'conception', nc = asks && m !== 'hormone' && noCycleYet(d), pack = asks && m !== 'hormone' && PACKS.includes(d.contra) && !nc;
  return ['welcome', 'situation', 'age', 'contra', 'last', 'durations', 'lock', 'done'].filter((x) =>
    !((m === 'pregnancy' && (x === 'durations' || x === 'contra')) || (m === 'postpartum' && (x === 'last' || x === 'durations')) || (m === 'conception' && x === 'contra')
      || (x === 'durations' && neverSaid(d)) || (nc && (x === 'last' || x === 'durations')) || (pack && (x === 'durations' || (x === 'last' && !!d.packStart)))
      || (m !== 'pregnancy' && (x === 'last' || x === 'durations') && Object.values(S.state.days).some((y) => y.flow)))); }; // historique importé : déjà connu

view('onboarding', () => {
  const dr = S.ob.draft, STEPS = stepsFor(dr);
  const step = STEPS[S.ob.step];
  const T = today();
  const nSteps = STEPS.length - 2;
  const prog = `<div class="obtop"><button class="iconbtn" data-a="ob-back" aria-label="${t('Retour')}">${icon('left')}</button><div class="progress" aria-hidden="true">${STEPS.slice(1, -1).map((_, i) => `<i class="${i < S.ob.step ? 'on' : ''}"></i>`).join('')}</div><span class="small" aria-live="polite">${t('{a} sur {b}', { a: Math.min(S.ob.step, nSteps), b: nSteps })}</span></div>`;
  const nav = (next = t('Continuer'), skip = true) => `<button class="btn" data-a="ob-next">${next}</button>${skip ? `<button class="btn soft" data-a="ob-skip">${t('Passer')}</button>` : ''}`;
  let body = '';
  if (step === 'welcome' && atRisk() && !S.ob.ios) return `${bg()}<div class="ob">${installStep()}</div>`;
  if (step === 'welcome') {
    return `${bg()}<div class="ob"><div class="body" style="display:flex;flex-direction:column;justify-content:center">
      <span class="pearl big obp" data-pearl="white" aria-hidden="true"></span>
      <h1 class="center">${t('Bienvenue dans Nacre')}</h1>
      <p class="center muted" style="font-size:17px">${t('Tes données restent sur ton téléphone. Elles ne sont jamais envoyées.')}</p>
      <ul class="bullets">
        <li>${icon('shield')}<span>${t('Tout est chiffré sur ton téléphone. Pas de compte, pas de publicité, pas de traceur.')}</span></li>
        <li>${icon('calendar')}<span>${t('Note tes règles en deux gestes : Nacre apprend ton rythme et te donne des prévisions honnêtes, en fourchette.')}</span></li>
        <li>${icon('bell')}<span>${t('Des repères santé calmes et sourcés, jamais de diagnostic.')}</span></li>
      </ul></div>
      <button class="btn" data-a="ob-next">${t('Commencer')}</button>
      <button class="btn soft" data-a="ob-restore">${t('Reprendre mon historique')}</button>
      <p class="center small" style="margin:8px 0 0">${t('Depuis Flo, Clue, drip, Apple Santé, ou une sauvegarde de Nacre.')}</p>
      <div class="center"><button class="link" data-a="ob-zoom">${t('Aa Agrandir le texte')}</button></div></div>`;
  }
  if (step === 'last') {
    body = `<h1>${dr.mode === 'pregnancy' ? t('Premier jour des dernières règles avant la grossesse') : t('Quand ont commencé tes dernières règles ?')}</h1><p class="muted">${t('Le premier jour de saignement. Une date approximative suffit.')}</p>
      <input class="field" type="date" id="ob-last" aria-label="${t('Quand ont commencé tes dernières règles ?')}" max="${T}" value="${dr.dueBy ? '' : dr.lastStart || ''}" data-in="ob-last" data-on="change" style="margin-top:16px">
      <div class="chips" style="margin-top:12px">${dr.mode === 'pregnancy' ? '' : `<button class="chip" data-a="ob-lastnow" aria-pressed="${dr.lastStart === T}">${t('Elles ont commencé aujourd\'hui')}</button>`}<button class="chip" data-a="ob-lastnone" aria-pressed="${dr.lastStart === null && !neverSaid(dr)}">${t('Je ne sais plus')}</button>${neverFits(dr) ? `<button class="chip" data-a="ob-never" aria-pressed="${neverSaid(dr)}">${t('Pas encore de premières règles')}</button>` : ''}</div>
      <p class="small" style="margin:14px 0 6px">${t('Ou il y a environ :')}</p>
      <div class="chips">${(dr.mode === 'pregnancy' ? [42, 56, 84, 140, 196, 238] : [7, 14, 21, 28, 42, 61, 92]).map((n) => `<button class="chip" data-a="ob-lastago" data-v="${n}" aria-pressed="${dr.lastStart === addDays(T, -n)}">${n === 61 ? t('2 mois') : n === 92 ? t('3 mois ou plus') : tn(n / 7, '{n} semaine', '{n} semaines')}</button>`).join('')}</div>
      ${dr.mode === 'pregnancy' ? `<label class="lab" for="ob-due" style="margin-top:16px">${dueLabel()}</label><input class="field" type="date" id="ob-due" min="${T}" value="${dr.lastStart ? dr.dueBy || addDays(dr.lastStart, dueDays()) : ''}" data-in="ob-due" data-on="change">` : ''}`;
  }
  if (step === 'durations') {
    body = `<h1>${t('Tes durées habituelles')}</h1><p class="muted">${t('Un cycle va du premier jour des règles au premier jour des suivantes.')}</p>
      <h3 style="margin-top:20px">${t('Durée du cycle')}</h3>
      <div class="stepper"><button class="glass" data-a="ob-du" data-f="cycleLen" data-d="-1" aria-label="${stepName(t('Durée du cycle'), t('Moins'))}">−</button><output aria-live="off" aria-label="${dr.cyc === 'known' ? t('Choisi : {x}', { x: daysSaid(dr.cycleLen || 28) }) : daysSaid(dr.cycleLen || 28)}"${dr.cyc === 'known' ? '' : ' class="idle"'}>${dr.cycleLen || 28}</output><button class="glass" data-a="ob-du" data-f="cycleLen" data-d="1" aria-label="${stepName(t('Durée du cycle'), t('Plus'))}">+</button></div>
      <div class="chips" style="justify-content:center"><button class="chip" data-a="ob-cyc" data-v="unknown" aria-pressed="${!dr.cyc || dr.cyc === 'unknown'}">${t('Je ne sais pas')}</button><button class="chip" data-a="ob-cyc" data-v="var" aria-pressed="${dr.cyc === 'var'}">${t('Très variable')}</button></div>
      <h3 style="margin-top:20px">${t('Durée des règles')}</h3>
      <div class="stepper"><button class="glass" data-a="ob-du" data-f="periodLen" data-d="-1" aria-label="${stepName(t('Durée des règles'), t('Moins'))}">−</button><output aria-live="off" aria-label="${daysSaid(dr.periodLen || 5)}">${dr.periodLen || 5}</output><button class="glass" data-a="ob-du" data-f="periodLen" data-d="1" aria-label="${stepName(t('Durée des règles'), t('Plus'))}">+</button></div>`;
  }
  if (step === 'contra') {
    body = `<h1>${t('Tu utilises une contraception ?')}</h1><p class="muted">${t('Ça change les prévisions. Tu pourras la modifier à tout moment.')}</p>${contraBody('ob', dr.contra || 'none', dr.regimen, dr.packStart)}`;
  }
  if (step === 'situation') {
    const modes: Mode[] = ['standard', 'conception', 'pregnancy', 'postpartum', 'perimenopause', 'hormone'];
    body = `<h1>${t('Ta situation en ce moment')}</h1><p class="muted">${t('Nacre s\'adapte. Choisis ce qui te correspond le mieux.')}</p>
      ${modes.map((m) => `<button class="choice glass" data-a="ob-mode" data-v="${m}" aria-pressed="${(dr.mode || 'standard') === m}">${modeObj(m)}<span class="grow">${modeLabel(m)}<small>${modeHelp(m)}</small></span></button>${m === 'postpartum' && dr.mode === m ? `<div class="obsub"><label class="lab" for="ob-birth">${t('Date de l\'accouchement')}</label><input class="field" type="date" id="ob-birth" max="${T}" value="${dr.birth || ''}" data-in="ob-birth" data-on="change"><div class="chips" style="margin-top:10px"><button class="chip" data-a="ob-bf" aria-pressed="${!!dr.breastfeeding}">${t('J\'allaite')}</button></div></div>` : ''}${m === 'conception' && dr.mode === m ? `<div class="obsub"><label class="lab" for="ob-ttc">${t('Depuis quel mois essaies-tu ?')}</label><input class="field" type="month" id="ob-ttc" placeholder="2026-09" max="${T.slice(0, 7)}" value="${dr.ttc || ''}" data-in="ob-ttc" data-on="change"><p class="small" style="margin:8px 0 0">${t('Facultatif : Nacre te dira quand demander un avis.')}</p></div>` : ''}`).join('')}`;
  }
  if (step === 'age') {
    const y = Number(T.slice(0, 4));
    body = `<h1>${t('Ton année de naissance')}</h1><p class="muted">${t('Les repères de santé changent selon l\'âge, par exemple à l\'adolescence ou après 40 ans. C\'est facultatif, et ça reste sur ton téléphone.')}</p>
      <select class="field" style="margin-top:16px" data-in="ob-age" data-on="change" aria-label="${t('Année de naissance')}"><option value="">${t('Je préfère ne pas le dire')}</option>${Array.from({ length: 60 }, (_, i) => y - 9 - i).map((v) => `<option ${dr.birthYear === v ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
  }
  if (step === 'lock') {
    body = `<h1>${t('Protéger Nacre par un code ?')}</h1><p class="muted">${t('Recommandé : ton code protège la clé de chiffrement de tes données. Tu peux aussi le faire plus tard dans les réglages.')}</p><p class="small">${t('Si tu l\'oublies, personne ne pourra le retrouver, même nous : tes données seront perdues, sauf si tu as une sauvegarde ou le déverrouillage avec le téléphone.')}</p>
      <label class="lab" for="ob-pin">${t('Code de 4 à 6 chiffres')}</label>
      <input class="field" id="ob-pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" style="font-size:24px;letter-spacing:.4em;text-align:center">
      <label class="lab" for="ob-pin2">${t('Confirme le code')}</label>
      <input class="field" id="ob-pin2" type="password" inputmode="numeric" maxlength="6" autocomplete="off" style="font-size:24px;letter-spacing:.4em;text-align:center">
      ${dr.pinErr ? `<p class="small" data-err style="color:var(--danger)">${dr.pinErr}</p>` : ''}`;
    return `${bg()}<div class="ob">${prog}<div class="body">${body}</div><button class="btn" data-a="ob-pin">${t('Activer le code')}</button><button class="btn soft" data-a="ob-skip">${t('Plus tard')}</button></div>`;
  }
  if (step === 'done') {
    return `${bg()}<div class="ob"><div class="body" style="display:flex;flex-direction:column;justify-content:center">
      <span class="pearl big obp" data-pearl="white" aria-hidden="true"></span><h1 class="center">${t('C\'est prêt')}</h1>
      ${(() => {
        // La même prévision que l'accueil, calculée de la même façon : jamais deux dates différentes à une touche d'écart.
        let a; try { const c = JSON.parse(JSON.stringify(S.state)) as State; fill(c, { ...dr }); a = analyze(c, T); } catch { return ''; }
        // Une plaquette connue : la place d'aujourd'hui, comme sur l'accueil. Sans cycle : le dire tout de suite, au lieu de rien.
        if (a.kind === 'pack' && a.pack) { const k = a.pack; return `<section class="card glass center obfirst"><p class="eyebrow">${t('Aujourd\'hui')}</p><b>${k.inBreak ? t('Pause, jour {n}', { n: k.day - k.active }) : dr.contra === 'pill' ? t('Comprimé {n} sur {m}', { n: k.day, m: k.active }) : t('Jour {n} sur {m}', { n: k.day, m: k.active })}</b>${dr.contra === 'pill' ? `<small>${t('Nouvelle plaquette le {d}', { d: fmtDM(addDays(k.breakEnd, 1)) })}</small>` : `<small>${gestLine(dr.contra, dr.regimen, dr.packStart)}</small>`}</section>`; }
        if (a.kind === 'suppressed' && dr.mode !== 'hormone') return `<section class="card glass center obfirst"><p class="eyebrow">${t('Prévisions')}</p><b>${t('Pas de prévision avec ta contraception')}</b><small>${t('Avec ta contraception, les saignements peuvent être imprévisibles. Tu peux quand même les noter, pour toi ou pour une consultation.')}</small></section>`;
        // Testostérone : la phrase de l'accueil, jamais « tes règles peuvent arriver d'un jour à l'autre ».
        if (dr.mode === 'hormone' && a.kind === 'normal' && a.late > 0) return `<section class="card glass center obfirst"><p class="eyebrow">${t('Traitement hormonal')}</p><small>${t('Avec la testostérone, les saignements s\'espacent puis s\'arrêtent souvent en quelques mois. S\'ils reviennent, note-les : Nacre repartira de là, sans alerte de retard.')}</small></section>`;
        if (!a.next || a.kind !== 'normal' || a.inPeriod) return '';
        return `<section class="card glass center obfirst"><p class="eyebrow">${t('Première estimation')}</p>${a.late > 0 || a.next.from <= T ? `<b>${t('Tes règles peuvent arriver d\'un jour à l\'autre, ou plus tard.')}</b>` : `<b>${t('Prochaines règles : {r}', { r: nextText(a).replace(/^./, (x) => (getLang() === 'de' ? x : x.toLowerCase())) })}</b><small>${dr.mode === 'perimenopause' || dr.cyc === 'var' ? t('Quand les cycles changent beaucoup, la fourchette peut rester large.') : t('La fourchette se resserre à chaque cycle noté.')}</small>`}</section>`;
      })()}
      <p class="center muted">${t('Une dernière chose : tes données sont seulement sur ce téléphone. Crée de temps en temps une sauvegarde chiffrée dans Réglages. Nacre te le rappellera chaque mois.')}</p></div>
      <button class="btn" data-a="ob-finish">${t('Découvrir Nacre')}</button></div>`;
  }
  return `${bg()}<div class="ob">${prog}<div class="body">${body}</div>${step === 'last' ? (dr.lastStart === undefined ? `<button class="btn soft" data-a="ob-skip">${t('Passer')}</button>` : nav(undefined, false)) : nav(undefined, step === 'age')}</div>`; // ailleurs, une réponse est déjà choisie : « Passer » ferait doublon
});

const dr = () => S.ob.draft;
/** Page rechargée ou app fermée au milieu : on reprend à la même question. Le code n'est jamais gardé. */
const keep = () => {
  const { pin, pinErr, ...draft } = dr(), at = stepsFor(dr()).indexOf('lock');
  // Code choisi mais pas encore posé : si l'app se ferme ici, on le redemande. Sans ça, elle s'ouvrirait sans code alors qu'on se croit protégé.
  S.state.obDraft = { v: 2, step: pin ? Math.min(S.ob.step, at) : S.ob.step, draft }; store.save(S.state);
};
on('ob-zoom', () => { S.state.settings.textSize = ((S.state.settings.textSize || 0) + 1) % 4; store.save(S.state); render(); });
onRender(() => { const x = S.state?.obDraft; if (!x || S.locked || S.state.onboarded || S.ob.step || Object.keys(S.ob.draft).length || S.ob.back) return; S.ob.step = Math.min(x.v === 2 ? x.step : Math.min(x.step, 3) /* brouillon d'avant la 0.127 : l'ordre des questions a changé, on reprend à la contraception, et le code se redemande */, stepsFor(x.draft).length - 1); S.ob.draft = { ...x.draft }; if (S.ob.step) setTimeout(render, 0); });
const next = () => { S.ob.step = Math.min(stepsFor(dr()).length - 1, S.ob.step + 1); keep(); render(); window.scrollTo(0, 0); toTitle(); };
/** Question suivante : le titre reçoit le focus, donc il est lu. */
const toTitle = (sel = '.ob h1') => { const h = document.querySelector<HTMLElement>(sel); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
on('ob-next', next);
// « Plus tard » après être revenu sur ses pas : le code choisi juste avant ne doit pas être posé quand même.
on('ob-skip', () => { if (stepsFor(dr())[S.ob.step] === 'lock') { delete dr().pin; delete dr().pinErr; } next(); });
// Première ouverture : seule une sauvegarde de Nacre contient déjà les réponses. Fiche fermée, ou historique venu d'une autre app :
// on revient aux questions, sinon contraception et grossesse ne seraient jamais demandées.
// « obPending » est enregistré avec l'état : app fermée au milieu, ou restauration annulée, les questions reviennent quand même.
onRender(() => {
  if (!S.state?.obPending || S.sheets.length || S.locked) return;
  delete S.state.obPending;
  S.state.onboarded = false; S.tab = 'today'; S.ob.step = Object.keys(S.state.days).length ? 1 : 0;
  dropUndo(); store.save(S.state); setTimeout(render, 0);
});
on('ob-restore', () => { S.state.onboarded = true; S.state.obPending = true; S.tab = 'settings'; S.me = 'data'; S.sheets = [{ type: 'import' }]; render(); });
onInput('ob-due', (el) => { const r = fromDue((el as HTMLInputElement).value); if (r) { S.ob.draft.lastStart = r; S.ob.draft.dueBy = (el as HTMLInputElement).value; } else toast(t('Cette date ne correspond pas à une grossesse en cours.')); render(); });
onInput('ob-last', (el) => {
  // 0.70.51 : une date tapée dans le futur (le max du champ n'est pas toujours appliqué au clavier) était acceptée.
  const v = (el as HTMLInputElement).value;
  if (v && (!isIso(v) || v > today())) { (el as HTMLInputElement).value = dr().lastStart || ''; toast(t('Choisis une date passée.')); return; }
  dr().lastStart = v || undefined; delete dr().dueBy; render();
});
on('ob-lastnow', () => { dr().lastStart = today(); delete dr().dueBy; render(); });
on('ob-never', () => { dr().lastStart = null; dr().never = true; delete dr().dueBy; render(); });
on('ob-lastnone', () => { dr().lastStart = null; delete dr().never; delete dr().dueBy; render(); });
on('ob-lastago', (el) => { dr().lastStart = addDays(today(), -Number(el.dataset.v)); delete dr().dueBy; render(); });
/** Retour, par le bouton de l'écran ou celui du téléphone : la même chose. */
function obBack() { S.ob.step = Math.max(0, S.ob.step - 1); S.ob.back = true; keep(); render(); window.scrollTo(0, 0); toTitle(); }
on('ob-back', obBack);
on('ob-du', (el) => {
  const f = el.dataset.f!;
  const [min, max, def] = f === 'cycleLen' ? [15, 90, 28] : [1, 15, 5];
  // Premier appui : la durée affichée devient la réponse ; les suivants l'ajustent.
  if (f === 'cycleLen' && dr().cyc !== 'known') dr()[f] = dr()[f] || def;
  else dr()[f] = Math.min(max, Math.max(min, (dr()[f] || def) + Number(el.dataset.d)));
  if (f === 'cycleLen') dr().cyc = 'known';
  render();
});
on('ob-cyc', (el) => { dr().cyc = dr().cyc === el.dataset.v ? 'known' : el.dataset.v; render(); });
on('ob-set', (el) => { if (dr().contra !== el.dataset.v) { delete dr().contraDate; delete dr().contraYears; delete dr().injWeeks; delete dr().packStart; } dr().contra = el.dataset.v as Contra; if (['pill', 'ring', 'patch'].includes(dr().contra) && (!dr().regimen || (dr().contra !== 'pill' && dr().regimen === '24_4'))) dr().regimen = '21_7'; render(); });
on('ob-reg', (el) => { dr().regimen = el.dataset.v; render(); });
onInput('ob-cdate', (el) => { const v = (el as HTMLInputElement).value; if (v && v <= today() && v >= '1990') dr().contraDate = v; else { delete dr().contraDate; delete dr().contraYears; if (v && v < '1990') return; /* année en cours de frappe (« 0002 ») : ne pas vider le champ */ } render(); });
on('ob-years', (el) => { const y = Number(el.dataset.v); if (dr().contraYears === y) delete dr().contraYears; else dr().contraYears = y; render(); });
onInput('ob-pack', (el) => { const v = (el as HTMLInputElement).value; if (v && v <= today() && v >= '1990') dr().packStart = v; else { delete dr().packStart; if (v && v < '1990') return; } render(); });
on('ob-inj', (el) => { dr().injWeeks = Number(el.dataset.v); render(); });
on('ob-mode', (el) => { dr().mode = el.dataset.v as Mode; if (dr().mode !== 'pregnancy' && dr().dueBy) { delete dr().dueBy; delete dr().lastStart; } render(); }); // un terme n'est pas une date de règles
on('ob-bf', () => { dr().breastfeeding = !dr().breastfeeding; render(); });
onInput('ob-ttc', (el) => { const v = (el as HTMLInputElement).value; dr().ttc = /^\d{4}-(0[1-9]|1[0-2])$/.test(v) && v >= '2000-01' && v <= today().slice(0, 7) ? v : undefined; });
onInput('ob-birth', (el) => { dr().birth = (el as HTMLInputElement).value || undefined; });
onInput('ob-age', (el) => { dr().birthYear = Number((el as HTMLSelectElement).value) || undefined; });
on('ob-pin', async () => {
  const a = (document.getElementById('ob-pin') as HTMLInputElement).value;
  const b = (document.getElementById('ob-pin2') as HTMLInputElement).value;
  if (!/^\d{4,6}$/.test(a)) { dr().pinErr = t('Le code doit faire de 4 à 6 chiffres.'); return render(); }
  if (/^(\d)\1+$/.test(a) || '0123456789'.includes(a) || '9876543210'.includes(a)) { dr().pinErr = t('Ce code est trop facile à deviner.'); return render(); }
  if (a !== b) { dr().pinErr = t('Les deux codes ne correspondent pas.'); return render(); }
  dr().pinErr = '';
  dr().pin = a;
  next();
});
on('ob-finish', async () => {
  const d = dr();
  await commitOnboarding(d);
});
/** Les réponses, posées dans un état (le vrai, ou une copie pour l'aperçu). */
function fill(s: State, d: any) {
  const p = s.profile;
  // Une réponse donnée avant de changer de situation ne compte que si la question se pose encore.
  const asked = stepsFor(d);
  if (!asked.includes('last')) delete d.lastStart;
  if (!asked.includes('durations')) { delete d.cyc; delete d.cycleLen; delete d.periodLen; }
  if (!asked.includes('contra')) { delete d.contra; delete d.regimen; delete d.packStart; delete d.contraDate; delete d.contraYears; delete d.injWeeks; }
  const due = d.mode === 'pregnancy' && d.dueBy; // terme donné par le suivi : ce n'est pas la date de vraies règles, rien ne s'invente dans le calendrier
  if (d.lastStart && !due) {
    p.lastStart = d.lastStart;
    // On note aussi ces règles dans le calendrier (flux moyen, modifiable), sur la durée habituelle.
    const len = d.periodLen || 5;
    for (let i = 0; i < len; i++) {
      const x = addDays(d.lastStart, i);
      if (x > today()) break;
      s.days[x] = { flow: 'medium', auto: i > 0 ? true : undefined, u: Date.now() };
      if (!s.days[x].auto) delete s.days[x].auto;
    }
  }
  if (neverSaid(d)) p.notYet = true;
  if (d.cyc === 'known' || (!d.cyc && d.cycleLen)) p.cycleLen = d.cycleLen || 28;
  if (d.cyc === 'var') p.variable = true;
  if (d.periodLen) p.periodLen = d.periodLen;
  if (d.contra) p.contra = d.contra;
  if (d.regimen) p.regimen = d.regimen === '24_4' && p.contra !== 'pill' ? '21_7' : d.regimen;
  if (d.packStart) p.packStart = d.packStart;
  if (d.contraDate && ['hiud', 'copper', 'implant'].includes(p.contra)) { p.contraDate = d.contraDate; if (d.contraYears) p.contraYears = d.contraYears; }
  if (d.contraDate && p.contra === 'injection') { p.contraDate = d.contraDate; if (d.injWeeks) p.injWeeks = d.injWeeks; }
  if (d.mode) p.mode = d.mode;
  if (d.birth && d.mode === 'postpartum') p.birth = d.birth;
  if (d.mode === 'postpartum' && d.breastfeeding) p.breastfeeding = true;
  // Projet bébé : rapports et température sont la base de « Mes essais » (comme dans Réglages).
  if (d.mode === 'conception') { s.settings.show.sex = s.settings.show.temp = true; if (d.ttc) s.settings.ttc = d.ttc; }
  if (d.mode === 'pregnancy') { p.pregStart = d.lastStart || undefined; if (due) p.dueBy = d.dueBy; }
  if (d.birthYear) p.birthYear = d.birthYear;
  // Avant 18 ans, la fenêtre fertile est éteinte au départ (Réglages permet de l'afficher).
  if (d.birthYear && Number(today().slice(0, 4)) - d.birthYear < 18 && p.mode === 'standard') s.settings.fertile = false;
  if (HORMONAL.includes(p.contra)) s.settings.fertile = true;
}
async function commitOnboarding(d: any) {
  const s = S.state;
  fill(s, d);
  delete s.obDraft;
  s.onboarded = true;
  s.settings.seenLog = currentMinor();
  if (d.pin && store.forcedLen() && d.pin.length !== store.forcedLen()) toast(t('Impossible d\'enregistrer sur ce téléphone. Réessaie.'));
  else if (d.pin) { try { await store.setPin(s, d.pin); } catch { toast(t('Impossible d\'enregistrer sur ce téléphone. Réessaie.')); } }
  commit();
}
void CONTRAS;

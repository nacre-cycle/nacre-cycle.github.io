// S'entraîner et se détendre (0.100) : périnée guidé, étirements dessinés, sons apaisants fabriqués sur l'appareil (aucun fichier, aucun réseau).
import { obj, type Obj } from './obj.ts';
import { S, on, onInput, onLock, onRender, sheetView, commit, render, replaceSheet, toast } from './app.ts';
import { addDays, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn } from './i18n.ts';

const top = () => S.sheets[S.sheets.length - 1];
/* ---------- Séances faites ---------- */
type Ex = 'pelvic' | 'stretch';
const doneDays = (k: Ex) => S.state.settings.ex?.[k] || [];
const mark = (k: Ex) => commit((s) => { const e = (s.settings.ex ||= {}), T = today(); e[k] = [...new Set([...(e[k] || []), T])].sort().slice(-60); });
/** Compte doux, sur 7 jours : pas de série à ne pas casser. */
function week(k: Ex) {
  const T = today(), n = doneDays(k).filter((d) => d > addDays(T, -7) && d <= T).length;
  return n ? `<p class="small center">${tn(n, 'Fait {n} jour sur les 7 derniers.', 'Fait {n} jours sur les 7 derniers.')}</p>` : '';
}
/** L'écran reste allumé pendant un exercice, si le téléphone le permet. */
let wake: any = null;
const awake = (yes: boolean) => { try { if (yes) (navigator as any).wakeLock?.request('screen').then((w: any) => { if (timer) wake = w; else w.release?.(); }).catch(() => {}); else { wake?.release?.(); wake = null; } } catch { /* pas pris en charge */ } };
const buzz = (n: number | number[]) => { try { navigator.vibrate?.(n); } catch { /* rien */ } };
let timer: any = 0;
const stop = () => { clearInterval(timer); timer = 0; awake(false); };

/* ---------- Périnée ---------- */
interface Prog { k: string; on: number; off: number; n: number }
const PROGS: Prog[] = [{ k: 'short', on: 2, off: 2, n: 10 }, { k: 'hold', on: 5, off: 5, n: 8 }, { k: 'long', on: 8, off: 8, n: 8 }];
const progName = (k: string) => ({ short: [t('Rapide'), t('Serrer 2 secondes, relâcher 2')], hold: [t('Tenir'), t('Serrer 5 secondes, relâcher 5')], long: [t('Tenir longtemps'), t('Serrer 8 secondes, relâcher 8')] } as Record<string, string[]>)[k];
sheetView('kegel', (sh) => {
  const pr = PROGS.find((x) => x.k === sh.prog) || PROGS[0], run = sh.run === '1';
  if (!run) stop();
  const wait = S.state.profile.mode === 'postpartum' ? `<p class="call tip">${t('Après un accouchement, attends l\'accord de la personne qui te suit. En France, la rééducation commence en général 6 à 8 semaines après.')}</p>` : '';
  return `<h2>${t('Exercices du périnée')}</h2><p class="muted">${t('Serre comme pour retenir un gaz et une envie d\'uriner, vers l\'intérieur et vers le haut. Le ventre et les fesses restent détendus, et tu continues à respirer. Ne t\'entraîne pas pendant que tu urines.')}</p>
  <div class="prose">${wait}</div>
  <div class="kg ${run ? 'run' : ''}"><div class="kg-c" id="kg-c" data-pearl="lilac" aria-hidden="true"></div><b id="kg-s" aria-live="polite">${run ? t('Prépare-toi') : progName(pr.k)[0]}</b><span id="kg-n" class="small">${run ? '' : tn(pr.n, '{n} répétition', '{n} répétitions')}</span></div>
  ${run ? `<button class="btn soft" data-a="kg-stop">${t('Arrêter')}</button>` : `<div class="seg" role="group" aria-label="${t('Exercice')}">${PROGS.map((x) => `<button data-a="kg-p" data-v="${x.k}" aria-pressed="${x.k === pr.k}">${progName(x.k)[0]}</button>`).join('')}</div><p class="small center">${progName(pr.k)[1]}</p><button class="btn" data-a="kg-go">${t('Commencer')}</button>${week('pelvic')}`}
  <p class="small">${t('Arrête si tu as mal. Si tu n\'arrives pas à relâcher, ou si les rapports sont douloureux, renforcer n\'aide pas toujours : demande un avis.')} ${run ? '' : `<button class="link" data-a="open" data-sheet="path" data-id="pelvic">${t('Apprendre les bons gestes')}</button>`}</p>`;
});
on('kg-p', (el) => replaceSheet({ ...top(), prog: el.dataset.v }));
on('kg-stop', () => { stop(); replaceSheet({ ...top(), run: '0' }); });
on('kg-go', () => {
  const pr = PROGS.find((x) => x.k === top().prog) || PROGS[0], lead = 3, one = pr.on + pr.off;
  let t0 = Date.now(), tick = t0;
  replaceSheet({ ...top(), run: '1' });
  stop();
  let last = '';
  timer = setInterval(() => {
    const st = document.getElementById('kg-s'), nb = document.getElementById('kg-n'), c = document.getElementById('kg-c');
    if (!st || top()?.type !== 'kegel') { stop(); return; }
    // Téléphone en veille : la séance reprend où elle en était, elle ne se termine pas toute seule.
    const now = Date.now(); if (now - tick > 2000) t0 += now - tick; tick = now;
    const s = (now - t0) / 1000 - lead;
    if (s < 0) return;
    const rep = Math.floor(s / one);
    if (rep >= pr.n) { stop(); buzz([60, 60, 60]); mark('pelvic'); replaceSheet({ ...top(), run: '0' }); toast(t('Séance terminée. Bravo.')); return; }
    const squeeze = s % one < pr.on, step = squeeze ? t('Serre') : t('Relâche');
    if (last !== step + rep) { last = step + rep; st.textContent = step; if (nb) nb.textContent = `${rep + 1} / ${pr.n}`; c?.classList.toggle('on', squeeze); if (c) c.style.transitionDuration = Math.min(1.2, squeeze ? pr.on * 0.6 : pr.off * 0.5) + 's'; buzz(squeeze ? 40 : 15); }
  }, 100);
  awake(true);
});

/* ---------- Étirements ---------- */
const L = (d: string, w = 13) => `<path d="${d}" stroke-width="${w}"/>`, HEAD = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="12.5"/>`;
const FLOOR = '<path class="fl" d="M12 120H208"/>';
/** Silhouettes de profil, traits arrondis : [dessin, permis enceinte]. */
const POSE: Record<string, [string, boolean]> = {
  child: [L('M66 78Q98 70 134 98', 20) + L('M66 80L98 110H46') + L('M134 98Q160 108 194 111', 10) + HEAD(152, 98), true],
  cat: [L('M72 68Q106 38 142 66', 20) + L('M74 70V111H40') + L('M142 68V111', 11) + HEAD(163, 80), true],
  butterfly: [L('M110 54V94', 22) + L('M106 98L56 100L104 112') + L('M114 98L164 100L116 112') + L('M104 56L88 82L106 104', 9) + L('M116 56L132 82L114 104', 9) + HEAD(110, 30), true],
  knees: [L('M62 107H116', 20) + L('M118 104L106 66L146 74') + L('M72 98L116 74', 9) + HEAD(40, 101), false],
  sphinx: [L('M86 109Q112 104 130 78', 20) + L('M86 111H26') + L('M130 80V111H164', 10) + HEAD(144, 56), false],
  bridge: [L('M62 106L116 74', 20) + L('M116 74L152 72L156 112') + L('M64 110H112', 9) + HEAD(42, 104), false],
  wall: [L('M62 108H120', 20) + L('M124 106L136 28') + L('M66 106L36 84', 9) + HEAD(40, 104) + '<path class="fl" d="M150 14V120"/>', false],
};
const poseText = (k: string) => ({
  child: [t('Posture de l\'enfant'), t('À genoux, assieds-toi vers les talons et allonge les bras devant toi. Écarte les genoux si le ventre gêne.')],
  cat: [t('Dos rond, dos plat'), t('À quatre pattes, arrondis le dos en expirant, puis reviens à plat en inspirant. Lentement.')],
  butterfly: [t('Papillon'), t('En position assise, plante des pieds jointe, laisse les genoux descendre sans appuyer dessus.')],
  knees: [t('Genoux vers la poitrine'), t('Sur le dos, ramène les genoux vers toi et balance-toi doucement d\'un côté à l\'autre.')],
  sphinx: [t('Sphinx'), t('Sur le ventre, en appui sur les avant-bras, ouvre la poitrine sans forcer dans le bas du dos.')],
  bridge: [t('Pont'), t('Sur le dos, pieds au sol, monte le bassin en expirant et redescends lentement.')],
  wall: [t('Jambes au mur'), t('Sur le dos, jambes posées contre un mur. Relâche le ventre et respire.')],
} as Record<string, string[]>)[k];
const pregnant = () => S.state.profile.mode === 'pregnancy' || S.a?.kind === 'pregnancy' || !!S.a?.ptest;
const poses = () => Object.keys(POSE).filter((k) => !pregnant() || POSE[k][1]);
const draw = (k: string, title = true) => `<svg class="pose" viewBox="0 0 220 128" ${title ? `role="img" aria-label="${poseText(k)[0]}"` : 'aria-hidden="true"'}>${FLOOR}<g>${POSE[k][0]}</g></svg>`;
const HOLD = 40;
sheetView('stretch', (sh) => {
  const ps = poses(), run = sh.i !== undefined;
  if (!run) {
    stop();
    return `<h2>${t('Étirements doux')}</h2><p class="muted">${t('Quelques minutes pour détendre le ventre et le dos. Tu peux garder chaque posture plus ou moins longtemps, et sauter celles qui ne te vont pas.')}</p>
      ${S.state.profile.mode === 'postpartum' ? `<p class="small">${t('Après un accouchement, attends l\'accord de la personne qui te suit, surtout après une césarienne.')}</p>` : ''}
      <button class="btn" data-a="sx-go" data-i="0">${t('Commencer')} · ${tn(Math.round(ps.length * HOLD / 60), '{n} minute', '{n} minutes')}</button>${week('stretch')}
      <section class="list glass" style="margin-top:14px">${ps.map((k, i) => `<button class="li" data-a="sx-go" data-i="${i}">${draw(k, false)}<span class="lt"><b>${poseText(k)[0]}</b></span>${icon('chev', 18, 'chev')}</button>`).join('')}</section>
      <p class="small">${t('Ça tire un peu : d\'accord. Ça fait mal : on arrête. Enceinte, demande un avis avant de commencer, et passe le papillon si ton bassin te fait mal. Vertige, saignement, perte de liquide ou contractions : arrête et appelle ta maternité.')}</p>`;
  }
  const i = Math.min(ps.length - 1, Number(sh.i)), k = ps[i];
  return `<p class="eyebrow">${t('Posture {a} sur {b}', { a: i + 1, b: ps.length })}</p><h2 aria-describedby="sx-d">${poseText(k)[0]}</h2><div class="posebox">${draw(k)}</div><p class="center" id="sx-d" style="min-height:66px">${poseText(k)[1]}</p>
    <div class="pth-b" aria-hidden="true"><i id="sx-b" style="width:0"></i></div><p class="center small" id="sx-t">${sh.pause ? t('En pause') : ''}</p>
    <div class="btns"><button class="btn soft" data-a="sx-pause">${sh.pause ? t('Reprendre') : t('Pause')}</button><button class="btn" data-a="sx-next">${i === ps.length - 1 ? t('Terminer') : t('Suivante')}</button></div>`;
});
function go(i: number) {
  if (i >= poses().length) { stop(); buzz([60, 60, 60]); mark('stretch'); replaceSheet({ type: 'stretch' }); toast(t('Séance terminée. Bravo.')); return; }
  replaceSheet({ type: 'stretch', i, left: HOLD, key: 'p' + i });
  runPose();
}
function runPose() {
  stop();
  let at = Date.now(), left = Number(top().left ?? HOLD);
  timer = setInterval(() => {
    const sh = top(), b = document.getElementById('sx-b'), x = document.getElementById('sx-t');
    if (sh?.type !== 'stretch' || sh.i === undefined || !b) { stop(); return; }
    const now = Date.now(); if (now - at < 2000) left -= (now - at) / 1000; at = now; sh.left = left;
    if (left <= 0) { buzz(60); go(Number(sh.i) + 1); return; }
    b.style.width = Math.round((1 - left / HOLD) * 100) + '%';
    if (x) x.textContent = t('{n} s', { n: Math.ceil(left) });
  }, 250);
  awake(true);
}
on('sx-go', (el) => go(Number(el.dataset.i)));
on('sx-next', () => go(Number(top().i) + 1));
on('sx-pause', () => { const sh = top(); sh.pause = !sh.pause; if (sh.pause) stop(); render(); if (!sh.pause) runPose(); });

/* ---------- Sons apaisants ---------- */
const SOUNDS = ['rain', 'waves', 'wind', 'brown'];
const SND_OBJ: Record<string, Obj> = { rain: 'nuage', waves: 'coquillage', wind: 'feuille', brown: 'lune' };
const sndName = (k: string) => ({ rain: t('Pluie'), waves: t('Vagues'), wind: t('Vent'), brown: t('Bruit sourd') } as Record<string, string>)[k];
let ctx: AudioContext | null = null, out: GainNode | null = null, playing = '', endAt = 0, endT: any = 0;
function noise(c: AudioContext, brown: boolean) {
  const n = c.sampleRate * 6, buf = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = brown ? last * 3.5 : w * 0.5; }
    for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); } } // raccord sans « clic »
  const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = (n - 4000) / c.sampleRate; s.start(); return s;
}
function lfo(c: AudioContext, target: AudioParam, hz: number, depth: number) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = depth; o.connect(g).connect(target); o.start(); }
function filter(c: AudioContext, type: BiquadFilterType, f: number, q = 0.7) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
function play(k: string) {
  halt(true);
  try {
    const c = ctx = new AudioContext(); out = c.createGain(); out.gain.value = 0; out.connect(c.destination);
    const lvl = c.createGain(); lvl.connect(out);
    if (k === 'rain') { lvl.gain.value = 0.5; noise(c, false).connect(filter(c, 'highpass', 700)).connect(filter(c, 'lowpass', 6500)).connect(lvl); const low = c.createGain(); low.gain.value = 0.5; noise(c, true).connect(low).connect(lvl); }
    else if (k === 'waves') { lvl.gain.value = 0.55; lfo(c, lvl.gain, 0.09, 0.42); const f = filter(c, 'lowpass', 900); lfo(c, f.frequency, 0.09, 500); noise(c, false).connect(f).connect(lvl); }
    else if (k === 'wind') { lvl.gain.value = 0.8; lfo(c, lvl.gain, 0.13, 0.35); const f = filter(c, 'bandpass', 420, 1.4); lfo(c, f.frequency, 0.07, 180); noise(c, false).connect(f).connect(lvl); }
    else { lvl.gain.value = 0.9; noise(c, true).connect(filter(c, 'lowpass', 420)).connect(lvl); }
    out.gain.linearRampToValueAtTime(vol(), c.currentTime + 1.5);
    playing = k; c.resume?.();
  } catch { toast(t('Le son n\'est pas disponible sur ce navigateur.')); }
}
const vol = () => Number(S.state?.settings.sndVol ?? 60) / 100;
function halt(now = false) {
  clearTimeout(endT); endT = 0; endAt = 0;
  const c = ctx, g = out; ctx = null; out = null; playing = '';
  if (!c) return;
  if (now || !g) { c.close().catch(() => {}); return; }
  g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + 2.5); setTimeout(() => c.close().catch(() => {}), 2700);
}
sheetView('sounds', (sh) => {
  const min = Number(sh.min ?? 20);
  return `<h2>${t('Sons apaisants')}</h2><p class="muted">${t('Pour dormir, se concentrer ou couvrir le bruit autour. Le son est fabriqué par ton téléphone.')}</p>
    <div class="tiles snd">${SOUNDS.map((k) => `<button class="tile glass" data-a="snd" data-v="${k}" aria-pressed="${playing === k}">${obj(SND_OBJ[k], 44)}<b>${sndName(k)}</b><small>${playing === k ? t('En cours, touche pour arrêter') : t('Écouter')}</small><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button>`).join('')}</div>
    <label class="lab" for="snd-v">${t('Volume')}</label><input id="snd-v" class="range" type="range" min="5" max="100" step="5" value="${Math.round(vol() * 100)}" data-in="snd-v">
    <p class="lab">${t('S\'arrête après')}</p><div class="seg">${[10, 20, 45, 0].map((m) => `<button data-a="snd-min" data-v="${m}" aria-pressed="${min === m}">${m ? t('{n} min', { n: m }) : t('Jamais')}</button>`).join('')}</div>
    <p class="small">${t('Garde cette fiche ouverte. Selon le téléphone, le son peut s\'arrêter quand l\'écran s\'éteint.')}</p>`;
});
const arm = () => { clearTimeout(endT); const m = Number(top()?.min ?? 20); endAt = m && playing ? Date.now() + m * 60000 : 0; if (endAt) endT = setTimeout(() => { halt(); if (top()?.type === 'sounds') render(); }, m * 60000); };
on('snd', (el) => { const k = el.dataset.v!; if (playing === k) halt(); else { play(k); arm(); } render(); });
on('snd-min', (el) => { top().min = Number(el.dataset.v); arm(); render(); });
onInput('snd-v', (el) => { const v = Number((el as HTMLInputElement).value) || 60; S.state.settings.sndVol = v; if (out && ctx) out.gain.setTargetAtTime(v / 100, ctx.currentTime, 0.1); });
// Fiche fermée : le son s'arrête. Écran verrouillé : il continue jusqu'à la fin du minuteur ; sans minuteur, il s'arrête.
onLock(() => { if (playing && !endAt) halt(); });
onRender(() => { if (playing && !S.locked && top()?.type !== 'sounds') halt(); if (timer && !['kegel', 'stretch'].includes(top()?.type)) stop(); });

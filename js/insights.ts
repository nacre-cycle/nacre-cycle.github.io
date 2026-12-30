// Bloc 3 de la 0.14 (2026-12-19) : prévision des symptômes, courbes et tendances selon la phase,
// moment pour soi (respiration guidée), chances de conception en mots, « Quand consulter ? ».
// Tout est calculé sur le téléphone. Jamais de diagnostic, jamais de chiffre de fertilité.
import { obj } from './obj.ts';
import { noWomb } from './womb.ts';
import { tels } from './care.ts';
import { HARD_MOODS, pmsSummary } from './pmssum.ts';
import { noCyc, noCycSince } from './bleeds.ts';
import { conceptionShare } from './chances.ts';
import { pearl } from './glyphs.ts';
import { emptyState } from './empty.ts';
import { whenToAsk } from './ttc.ts';
import { bpFlag } from './bp.ts';
import { periodScore } from './flow.ts';
import { S, on, sheetView, replaceSheet } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtDM, fmtNum, fmtWd, colon } from './i18n.ts';
import { cut } from './coupe.ts';
import { moodLabel, symLabel } from './labels.ts';
import { welch } from './stat.ts';
import { computeAlerts } from './alerts.ts';
import { isTeen, lochiaEnd, type Analysis, type Cycle } from './cycles.ts';
import { NOAINS } from './library.ts';
import { BLEED, HORMONAL, LOW_MOODS, shownMood, type Day, type State } from './model.ts';
import { ovuKnown } from './when.ts';
import { afterTest, beforePregnancy } from './reportfacts.ts';
import { analyze } from './cycles.ts';
import { midFlag } from './ring.ts';
import { level, weekAhead } from './week.ts';
import { painSigns } from './pain.ts';
import { painSummary } from './painsum.ts';
import { habitsSoon } from './extras.ts';

/* ---------- Ta semaine à venir (0.77) ---------- */
export function weekCard(s: State, a: Analysis): string {
  const rows = weekAhead(s, a);
  if (!rows.length) return '';
  const T = today(), ds = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(T, i));
  const name = (k: string) => (k === 'pain' ? t('Douleur') : k === 'flow' ? t('Règles') : k[0] === 's' ? symLabel(k.slice(2)) : moodLabel(k.slice(2)));
  const say = rows.map((r) => { const d = ds.filter((_, i) => level(r.p[i]) >= 2); const d1 = d.length ? d : ds.filter((_, i) => level(r.p[i]) === 1); return `${name(r.k)}${colon()} ${d.length ? t('probable') : t('possible')} ${d1.map(fmtDM).join(', ')}`; }).join('. ');
  return `<section class="card glass wk7"><h3>${t('Ta semaine à venir')}</h3>
    <div class="wk7-g" role="img" aria-label="${esc(say)}">${ds.map((d, i) => `<b class="${i ? '' : 'now'}">${i ? fmtWd(d) : t('Auj.')}</b>`).join('')}
    ${rows.map((r) => `<span class="wk7-n">${/^[sm]:/.test(r.k) ? pearl(r.k.slice(2), 22) : ''}${esc(name(r.k))}</span>${r.p.map((p) => `<i class="l${level(p)}${r.k === 'flow' ? ' fl' : ''}"></i>`).join('')}`).join('')}</div>
    <p class="small wk7-l" aria-hidden="true"><span><i class="l1"></i>${t('possible')}</span><span><i class="l2"></i>${t('probable')}</span><span><i class="l3"></i>${t('presque à chaque cycle')}</span></p>
    <p class="small" style="margin:8px 0 0">${t('D\'après ce que tu as noté aux mêmes moments de tes cycles. Une tendance, pas une certitude.')}</p></section>`;
}

/* ---------- Prévision : ce que tu notes souvent à ce moment du cycle ---------- */
export function forecastCard(s: State, a: Analysis): string {
  if (a.kind !== 'normal' || a.cycleDay === null || !a.lastStart || !a.center) return '';
  if (habitsSoon(s, a)) return ''; // la carte « avant tes règles » s'en charge déjà
  const cs = a.cycles.filter((c) => !c.excluded).slice(-6);
  if (cs.length < 2) return '';
  const T = today(), cd = a.cycleDay, left = diff(T, a.center);
  const firstHalf = cd <= Math.round(a.len / 2);
  const count: Record<string, number> = {};
  for (const c of cs) {
    const ref = firstHalf ? addDays(c.start, cd - 1) : addDays(c.next, -left);
    const seen = new Set<string>();
    for (let k = -1; k <= 1; k++) {
      const d: Day | undefined = s.days[addDays(ref, k)];
      for (const x of d?.sym || []) seen.add('s:' + x);
      for (const x of shownMood(d?.mood)) seen.add('m:' + x);
      if ((d?.pain || 0) >= 2) seen.add('p:');
    }
    seen.forEach((x) => { count[x] = (count[x] || 0) + 1; });
  }
  const need = Math.max(2, Math.ceil(cs.length / 2));
  const top = Object.entries(count).filter(([, n]) => n >= need).sort((x, y) => y[1] - x[1]).slice(0, 4);
  if (!top.length) return '';
  const label = (k: string) => k.startsWith('s:') ? symLabel(k.slice(2)) : k.startsWith('m:') ? moodLabel(k.slice(2)) : t('Douleur moyenne ou forte');
  return `<section class="card glass"><p class="eyebrow">${t('Souvent à ce moment de ton cycle')}</p>
    <div class="chips" style="margin-top:6px">${top.map(([k, n]) => `<span class="chip">${/^[sm]:/.test(k) ? pearl(k.slice(2), 22) : ''}${esc(label(k))} · ${n}/${cs.length}</span>`).join('')}</div>
    <p class="small" style="margin:8px 0 0">${tn(cs.length, 'D\'après ton dernier cycle complet, autour du même jour.', 'D\'après tes {n} derniers cycles complets, autour du même jour.')}</p></section>`;
}

/* ---------- Phase d'un jour passé (pour les tendances) ---------- */
type Ph = 'period' | 'follicular' | 'fertile' | 'luteal';
function phaseInCycle(s: State, c: Cycle, d: string): Ph {
  if (d <= c.period.end || BLEED.includes(s.days[d]?.flow as any)) return 'period';
  const ov = addDays(c.next, -14);
  if (d > ov) return 'luteal';
  if (d >= addDays(ov, -5)) return 'fertile';
  return 'follicular';
}
const PH_NAMES = () => ({ period: t('Règles'), follicular: t('Folliculaire'), fertile: t('Fertile'), luteal: t('Lutéale') } as Record<Ph, string>);
const PH_LONG = () => ({ period: t('pendant tes règles'), follicular: t('après tes règles (phase folliculaire)'), fertile: t('pendant ta fenêtre fertile estimée'), luteal: t('après l\'ovulation (phase lutéale)') } as Record<Ph, string>);

type NumField = 'energy' | 'sleep' | 'stress' | 'libido' | 'pain';
const phaseCycles = (s: State, a: Analysis) => a.cycles.filter((x) => !x.excluded && !x.flagged && ovuKnown(s, x)).slice(-6);
function byPhase(s: State, a: Analysis, f: NumField) {
  const acc: Record<Ph, number[]> = { period: [], follicular: [], fertile: [], luteal: [] };
  for (const c of phaseCycles(s, a)) {
    for (let d = c.start; d < c.next; d = addDays(d, 1)) {
      const v = s.days[d]?.[f];
      if (typeof v === 'number' && (f === 'pain' || v > 0)) acc[phaseInCycle(s, c, d)].push(v);
    }
  }
  const avg = (xs: number[]) => (xs.length ? xs.reduce((x, y) => x + y, 0) / xs.length : null);
  return { period: avg(acc.period), follicular: avg(acc.follicular), fertile: avg(acc.fertile), luteal: avg(acc.luteal), raw: acc, n: Object.values(acc).reduce((x, y) => x + y.length, 0) };
}

/** Courbe simple (SVG) : points datés. */
function line(pts: { d: string; v: number }[], from: string, to: string, unit: string) {
  const W = 300, H = 110, span = Math.max(1, diff(from, to));
  const lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v));
  const pad = (hi - lo) * 0.15 || 1;
  const x = (d: string) => 10 + (diff(from, d) / span) * (W - 20), y = (v: number) => H - 16 - ((v - lo + pad) / (hi - lo + 2 * pad)) * (H - 30);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.d).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img"><path d="${path}" fill="none" stroke="var(--lilac)" stroke-width="2"/>${pts.map((p) => `<circle cx="${x(p.d).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="2.6" fill="var(--lilac)"/>`).join('')}
    <text x="10" y="${H - 2}" font-size="9" fill="var(--ink3)">${fmtDM(from)}</text><text x="${W - 10}" y="${H - 2}" font-size="9" fill="var(--ink3)" text-anchor="end">${fmtDM(to)}</text>
    <text x="10" y="10" font-size="9" fill="var(--ink3)">${fmtNum(hi)} ${unit}</text><text x="${W - 10}" y="10" font-size="9" fill="var(--ink3)" text-anchor="end">${t('min. {v}', { v: fmtNum(lo) })} ${unit}</text></svg>`;
}
function bars30(s: State, f: 'sleepH' | 'water', max: number, unit: string) {
  const T = today();
  let out = '', n = 0, sum = 0;
  for (let i = 29; i >= 0; i--) {
    const d = addDays(T, -i), v = s.days[d]?.[f];
    if (typeof v === 'number') { n++; sum += v; }
    out += `<i style="height:${typeof v === 'number' ? Math.max(6, Math.min(100, (v / max) * 100)) : 0}%" title="${fmtDM(d)}${typeof v === 'number' ? ' · ' + fmtNum(v) + ' ' + unit : ''}"></i>`;
  }
  return n >= 3 ? { html: `<div class="mini30" role="img" aria-label="${esc(t('En moyenne {v} {u}, sur {n} jours notés.', { v: fmtNum(sum / n), u: unit, n }).replace(' ,', ','))}">${out}</div>`, avg: sum / n } : null;
}

sheetView('trends', () => {
  const s = S.state, a = S.a, T = today();
  let out = `<h2>${t('Courbes')}</h2><p class="muted">${t('Ce que tes saisies racontent, calculé sur ton téléphone.')}</p>`;
  let any = false;
  // Selon la phase.
  const fields: [NumField, string, string[]][] = [
    ['energy', t('Énergie'), [t('basse'), t('moyenne'), t('haute')]],
    ['sleep', t('Qualité du sommeil'), [t('mauvaise'), t('moyenne'), t('bonne')]],
    ['stress', t('Stress'), [t('faible'), t('moyen'), t('élevé')]],
    ['libido', t('Libido'), [t('basse'), t('habituelle'), t('haute')]],
    ['pain', t('Douleur'), [t('aucune'), t('légère'), t('moyenne'), t('forte')]],
  ];
  const rows: string[] = [], facts: string[] = [];
  for (const [f, name] of fields) {
    const r = byPhase(s, a, f);
    if (r.n < 6 || (['period', 'follicular', 'fertile', 'luteal'] as Ph[]).filter((p) => r[p] !== null).length < 2) continue;
    const max = f === 'pain' ? 3 : 3;
    const cells = (['period', 'follicular', 'fertile', 'luteal'] as Ph[]).map((p) => { const v = r[p]; return `<span class="pc">${v === null ? '–' : `<i style="width:${Math.max(8, (v / max) * 100)}%"></i>`}</span>`; }).join('');
    const said = (['period', 'follicular', 'fertile', 'luteal'] as Ph[]).filter((p) => r[p] !== null).map((p) => `${PH_NAMES()[p]} ${fmtNum(r[p]!)}`).join(', ');
    rows.push(`<div class="prow" role="img" aria-label="${esc(`${name}${colon()} ${said} (${t('sur {n}', { n: max })})`)}"><b>${name}</b>${cells}</div>`);
    const vals = (['period', 'follicular', 'fertile', 'luteal'] as Ph[]).filter((p) => r[p] !== null).map((p) => [p, r[p]!] as [Ph, number]);
    if (vals.length >= 3) {
      const hi = vals.reduce((x, y) => (y[1] > x[1] ? y : x)), lo = vals.reduce((x, y) => (y[1] < x[1] ? y : x));
      // Le maximum doit dépasser nettement chacune des autres phases, avec assez de notes : 5 réglages × 4 phases sont comparés.
      if (hi[1] - lo[1] >= 0.5 && vals.every(([p]) => p === hi[0] || r.raw[p].length < 5 || welch(r.raw[hi[0]], r.raw[p]) >= 2) && welch(r.raw[hi[0]], r.raw[lo[0]]) >= 3.3) facts.push(t('{f} : en moyenne au plus haut {p}.', { f: name, p: PH_LONG()[hi[0]] }));
    }
  }
  if (rows.length) {
    any = true;
    out += `<section class="card glass"><h3>${t('Selon la phase du cycle')}</h3><div class="prow head"><b></b>${(['period', 'follicular', 'fertile', 'luteal'] as Ph[]).map((p) => `<span class="pc">${cut(PH_NAMES()[p])}</span>`).join('')}</div>${rows.join('')}
      ${facts.length ? `<ul class="small" style="margin:10px 0 0;padding-left:18px">${facts.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <p class="small" style="margin-top:8px">${tn(phaseCycles(s, a).length, 'Moyennes sur {n} cycle complet. Barre plus longue = valeur plus haute.', 'Moyennes sur tes {n} derniers cycles complets. Barre plus longue = valeur plus haute.')}</p></section>`;
  }
  // Poids.
  const from = addDays(T, -182);
  const w = Object.keys(s.days).filter((d) => d >= from && typeof s.days[d].weight === 'number').sort().map((d) => ({ d, v: s.days[d].weight! }));
  if (w.length >= 2) {
    any = true;
    const delta = w[w.length - 1].v - w[0].v;
    out += `<section class="card glass"><h3>${t('Poids (6 mois)')}</h3>${line(w, w[0].d, w[w.length - 1].d, 'kg')}<p class="small" style="margin:6px 0 0">${t('Dernière mesure : {v} kg', { v: fmtNum(w[w.length - 1].v) })} · ${delta === 0 ? t('stable') : (delta > 0 ? '+' : '−') + fmtNum(Math.abs(delta)) + ' kg'}</p><p class="small">${t('Le poids varie souvent d\'1 à 2 kg au fil du cycle (eau retenue avant les règles).')}</p></section>`;
  }
  const sl = bars30(s, 'sleepH', 12, 'h');
  if (sl) { any = true; out += `<section class="card glass"><h3>${t('Sommeil (30 jours)')}</h3>${sl.html}<p class="small" style="margin:6px 0 0">${t('En moyenne {v} h par nuit.', { v: fmtNum(sl.avg) })}</p></section>`; }
  const wa = bars30(s, 'water', 12, '');
  if (wa) { any = true; out += `<section class="card glass"><h3>${t('Eau (30 jours)')}</h3>${wa.html}<p class="small" style="margin:6px 0 0">${t('En moyenne {v} verres par jour.', { v: fmtNum(wa.avg) })}</p></section>`; }
  if (!any) out += `${emptyState('curves', t('Pas encore assez de données'), t('Note ton énergie, ton sommeil, ton stress ou ton poids pendant un ou deux cycles : les courbes apparaîtront ici.'))}<p class="small">${t('Ces catégories s\'activent dans Réglages, « Ce que je note ».')}</p>`;
  return out + `<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});

/* ---------- Moment pour soi : respiration guidée ---------- */
let breathT: any = 0;
function stopBreath() { clearInterval(breathT); breathT = 0; }
sheetView('breathe', (sh) => {
  const run = sh.run === '1';
  if (!run) stopBreath();
  const mins = Number(sh.min || 3);
  return `<h2>${t('Un moment pour soi')}</h2>
  <p class="muted">${t('Respirer lentement (inspirer 4 secondes, expirer 6) aide à relâcher les tensions, les crampes et le stress.')}</p>
  <div class="breath ${run ? 'run' : ''}"><div class="bcircle" data-pearl="white" aria-hidden="true"></div><b id="bstep" aria-live="polite">${run ? t('Inspire…') : t('Installe-toi confortablement.')}</b><span id="bleft" class="small"></span></div>
  ${run ? `<button class="btn soft" data-a="breathe-stop">${t('Arrêter')}</button>` : `<div class="seg" style="margin-bottom:12px">${[1, 3, 5].map((m) => `<button data-a="breathe-min" data-v="${m}" aria-pressed="${mins === m}">${tn(m, '{n} minute', '{n} minutes')}</button>`).join('')}</div><button class="btn" data-a="breathe-go">${t('Commencer')}</button>`}
  <h3>${t('Soulager les crampes')}</h3>
  <ul class="small" style="padding-left:18px;margin:6px 0 14px;display:grid;gap:4px">
    <li>${t('La chaleur : bouillotte sur le ventre ou le bas du dos, bain chaud.')}</li>
    <li>${t('Bouger doucement : marche, étirements, position de l\'enfant (yoga).')}</li>
    <li>${t('Masser le bas du ventre en cercles, dans le sens des aiguilles d\'une montre.')}</li>
    <li>${t('Un antidouleur en vente libre, pris tôt, est souvent plus efficace : demande conseil en pharmacie.')} ${NOAINS()}</li>
  </ul>
  <button class="link" data-a="open" data-sheet="info" data-page="pain">${t('Et si la douleur est trop forte ?')}</button>`;
});
on('breathe-min', (el) => { const sh = S.sheets[S.sheets.length - 1]; replaceSheet({ ...sh, min: el.dataset.v }); });
on('breathe-stop', () => { stopBreath(); const sh = S.sheets[S.sheets.length - 1]; replaceSheet({ ...sh, run: '0' }); });
on('breathe-go', () => {
  const sh = S.sheets[S.sheets.length - 1];
  replaceSheet({ ...sh, run: '1' });
  const total = Number(sh.min || 3) * 60;
  const t0 = Date.now();
  stopBreath();
  const tick = () => {
    const el = document.getElementById('bstep'), left = document.getElementById('bleft');
    if (!el || S.sheets[S.sheets.length - 1]?.type !== 'breathe') { stopBreath(); return; }
    const s = Math.floor((Date.now() - t0) / 1000);
    if (s >= total) { stopBreath(); replaceSheet({ ...S.sheets[S.sheets.length - 1], run: '0' }); const b = document.getElementById('bstep'); if (b) b.textContent = t('Bravo. Prends ton temps pour revenir.'); return; }
    // 0.70.46 : n'écrire que quand la phase change (le lecteur d'écran n'annonce que « Inspire… / Expire… », pas le compte à rebours).
    const step = s % 10 < 4 ? t('Inspire…') : t('Expire…');
    if (el.textContent !== step) el.textContent = step;
    if (left) left.textContent = t('{m} min {s} s', { m: Math.floor((total - s) / 60), s: String((total - s) % 60).padStart(2, '0') });
  };
  tick();
  breathT = setInterval(tick, 250);
});
export function selfCareCard(s: State, a: Analysis): string {
  const d = s.days[today()];
  if (a.ptest || (s.profile.mode === 'pregnancy' && (d?.pain || 0) >= 2) || !(a.inPeriod || (d?.pain || 0) >= 2 || (d?.stress || 0) >= 3)) return '';
  return `<button class="card glass selfcare" data-a="open" data-sheet="breathe">${obj('lotus', 42)}<span class="lt"><b>${t('Un moment pour soi')}</b><small>${t('Respiration guidée et conseils contre les crampes')}</small></span>${icon('chev', 18, 'chev')}</button>`;
}

/* ---------- Mode conception : chances en mots, jamais en chiffre ---------- */
export function chancesLine(s: State, a: Analysis): string {
  if (s.profile.mode !== 'conception' || a.kind !== 'normal' || !a.fertile) return '';
  const T = today();
  if (T > a.fertile.to || a.late > 0) return ''; // après la fenêtre, « chances faibles » se lit comme « pas enceinte »
  const d = s.days[T], y = s.days[addDays(T, -1)];
  let lvl = 0;
  if (T >= a.fertile.from && T <= a.fertile.to) lvl = conceptionShare(a, T) >= 0.65 ? 2 : 1;
  if (a.lhPositive && T >= a.lhPositive && T <= (a.ovulation?.to ?? a.lhPositive)) lvl = 2;
  if (d?.mucus === 'eggwhite' || d?.mucus === 'watery' || y?.mucus === 'eggwhite') lvl = Math.max(lvl, d?.mucus === 'eggwhite' ? 2 : 1);
  if (a.ovuConfirmed && T > addDays(a.ovuConfirmed, 1)) lvl = 0;
  const name = [t('faibles'), t('moyennes'), t('élevées')][lvl];
  // Seulement ce qui a vraiment été noté cette semaine, ou repéré ce cycle (0.184) : pas de « ta glaire » quand personne ne l'a notée.
  const near = (f: 'mucus' | 'lh') => [0, 1, 2, 3, 4, 5, 6].some((i) => !!s.days[addDays(T, -i)]?.[f]), mu = near('mucus'), lh = near('lh') || a.signal?.kind === 'lh';
  const from = () => mu && lh ? t('D\'après ta fenêtre estimée, ta glaire et tes tests d\'ovulation. Ce n\'est pas une contraception.') : lh ? t('D\'après ta fenêtre estimée et tes tests d\'ovulation. Ce n\'est pas une contraception.') : mu ? t('D\'après ta fenêtre estimée et ta glaire. Ce n\'est pas une contraception.') : t('D\'après ta fenêtre estimée. Note ta glaire ou tes tests d\'ovulation pour affiner.');
  return `<div class="sep small chances"><span>${t('Chances de conception aujourd\'hui :')} <b>${name}</b></span><span class="conf" aria-hidden="true">${[0, 1, 2].map((i) => `<i class="${i <= lvl ? 'on' : ''}"></i>`).join('')}</span></div>
    <p class="small" style="margin:4px 0 0;color:var(--ink3)">${from()}</p>`;
}

/* ---------- Quand consulter ? Des repères, jamais un diagnostic ---------- */
interface Flag { title: string; why: string; page: string; id?: string; urgent?: boolean }
function consultFlags0(s: State, a: Analysis): Flag[] {
  // D'abord ce qui presse : une alerte urgente du jour, même fermée sur l'accueil, reste écrite ici.
  const al = computeAlerts(s, a), out: Flag[] = al.filter((x) => x.urgent).map((x) => ({ title: t(x.title), why: t(x.text, x.p) + (x.more ? ' ' + t(x.more) : ''), page: x.link || 'emergency', id: x.id, urgent: x.id !== 'A10' }));
  // « Idées noires » notées ces 30 derniers jours : jamais oublié ici, quel que soit le mode.
  for (let i = 0; i < 30; i++) if (s.days[addDays(a.today, -i)]?.mood?.includes('dark')) { out.push({ title: t('Idées noires notées'), why: t('Tu n\'as pas à affronter ça sans aide. Des personnes formées répondent, sans juger.'), page: 'help', id: 'dark', urgent: true }); break; }
  // Essais qui durent : dit ici comme dans « Mes essais ».
  if (s.profile.mode === 'conception' && !a.ptest && whenToAsk(s, a.today) === 'now') out.push({ title: t('C\'est le bon moment pour demander un bilan'), why: t('Rien ne dit qu\'il y a un problème. Un bilan pour les deux partenaires permet de comprendre et de ne pas perdre de temps.'), page: 'fertilitycheck', id: 'ttc' });
  if (a.ptest) out.push({ title: t('Test de grossesse positif'), why: s.profile.mode === 'conception' ? t('Prends rendez-vous avec une sage-femme ou un ou une médecin.') + ' ' + t('Saignement ou mal au ventre : demande un avis le jour même. S\'ils sont forts, appelle le 15 ou le 112.') : t('Que tu souhaites poursuivre cette grossesse ou non, prends rendez-vous avec une sage-femme ou un ou une médecin.'), page: 'earlypreg', id: 'ptest' });
  // Ce que l'accueil signale est toujours repris ici, même la première fois.
  const home = () => {
    for (const [id, page] of [['A17', a.dry ? 'heavy' : noWomb(s.profile) ? 'emergency' : 'hormone'], ['A4', 'heavy'], ['A5', 'heavy'], ['A7', 'late'], ['A14', 'missedpill'], ['A6', 'late'], ['A9', 'pain'], ['A1', 'pcos'], ['A2', 'pcos'], ['A3', 'pcos'], ['A8', 'spotting']]) {
      const x = al.find((y) => y.id === id);
      if (!x || out.some((f) => f.id === id || f.page === page || f.title === t(x.title)) || (!['A4', 'A5', 'A7', 'A14'].includes(id) && s.settings.disabledAlerts.includes(id))) continue;
      out.push({ title: t(x.title), why: t(x.text, x.p) + (x.more ? ' ' + t(x.more) : ''), page, id });
    }
    return out;
  };
  if (a.kind === 'pregnancy') return out;
  if (a.ptest) return home();
  // Un cycle semble reparti après un test positif : le saignement a pu être la fin de cette grossesse.
  const at = a.lossAt ? null : afterTest(s, a);
  if (at) out.push({ title: t('Saignement après un test positif'), why: t('Tu as noté un test positif le {d}, puis un saignement. Si tu n\'en as pas encore parlé, un contrôle est conseillé.', { d: fmtDM(at.pos) }), page: 'earlypreg', id: 'afterTest' });
  // Seulement les 6 derniers mois, et depuis le début de la contraception hormonale en cours : avant, les règles ne disent plus rien d'aujourd'hui.
  // En périménopause les règles s'espacent : 6 mois ne contiennent plus que 1 ou 2 règles, et le signal disparaissait juste avant la consultation (0.131).
  const pr = s.profile, peri = pr.mode === 'perimenopause', since = [addDays(a.today, peri ? -365 : -183), HORMONAL.includes(pr.contra) ? (pr.contra !== 'injection' && pr.contraDate) || pr.contraSince || '' : ''].sort()[1];
  const recent = beforePregnancy(s, a).periods.filter((p) => p.start >= since), ps = recent.filter((p) => diff(p.end, a.today) >= 2).slice(peri ? -6 : -3);
  if (ps.length >= 2) {
    const painful = ps.filter((p) => { for (let d = addDays(p.start, -1); d <= p.end; d = addDays(d, 1)) if ((s.days[d]?.pain || 0) >= 3) return true; return false; }).length;
    if (painful >= 2) out.push({ title: t('Douleurs fortes pendant les règles'), why: t('Notées pendant {n} de tes {m} dernières règles.', { n: painful, m: ps.length }), page: 'pain' });
    const hs = ps.filter((p) => p.run > 7 || p.days.filter((d) => ['heavy', 'xheavy'].includes(s.days[d]?.flow || '')).length >= 2), heavy = hs.length;
    const onlyLong = heavy >= 2 && noCyc(s, a) && hs.every((p) => !p.days.some((d) => ['heavy', 'xheavy'].includes(s.days[d]?.flow || '')) && p.start >= noCycSince(s.profile)); // longs, mais légers, et tous sous cette contraception
    if (onlyLong) out.push({ title: t('Saignement long'), why: t('Plus de 7 jours pour {n} de tes {m} derniers saignements.', { n: heavy, m: ps.length }), page: 'heavy' });
    else if (heavy >= 2) out.push({ title: t('Règles abondantes ou longues'), why: t('Pendant {n} de tes {m} dernières règles (flux abondant plusieurs jours ou plus de 7 jours).', { n: heavy, m: ps.length }) + (peri ? ' ' + t('Les dernières abondantes ou longues ont commencé le {d}.', { d: fmtDM(hs[hs.length - 1].start) }) : ''), page: 'heavy' });
  }
  // Journal de la douleur (0.73) : signes notés sur 6 mois.
  if (!out.some((f) => f.page === 'pain')) {
    const sg = painSigns(painSummary(s, a, addDays(a.today, -183), a.today));
    if (sg.length) out.push({ title: t('Douleurs à faire évaluer'), why: sg[0] + (sg.length > 1 ? ' ' + tn(sg.length - 1, '(et {n} autre signe)', '(et {n} autres signes)') : ''), page: 'endometriosis' });
  }
  // Score de flux (PBAC) de 100 ou plus sur des règles récentes.
  const scored = recent.slice(-3).map((p) => periodScore(s, p)).filter((n): n is number => n !== null);
  if (scored.some((n) => n >= 100) && !out.some((f) => f.page === 'heavy')) out.push({ title: t('Score de flux élevé'), why: t('Score de {n} sur des règles récentes : 100 ou plus est un repère de règles abondantes.', { n: Math.max(...scored) }), page: 'heavy' });
  // Saignements entre les règles (hors des règles et des 2 jours autour).
  const from = addDays(a.today, -90);
  const lochia = lochiaEnd(s); // les saignements d'après naissance ne sont pas « entre les règles »
  const inOrNear = (d: string) => a.periods.some((p) => d >= addDays(p.start, -2) && d <= addDays(p.end, 2));
  const ended = (d: string) => !!a.lossAt && d >= a.lossAt && !a.periods.some((p) => p.start > a.lossAt! && p.start <= d); // fin d'une grossesse : jamais « entre les règles »
  const mids = a.cycles.filter((c) => c.mid && c.mid >= from).length;
  const between = mids + Object.keys(s.days).filter((d) => d >= from && d <= a.today && s.days[d].flow && !inOrNear(d) && !(lochia && d >= s.profile.birth! && d <= lochia) && !ended(d)).length;
  if (between >= 2 && a.kind === 'normal') out.push({ title: t('Saignements entre les règles'), why: tn(between, '{n} jour sur les 3 derniers mois.', '{n} jours sur les 3 derniers mois.'), page: 'heavy' });
  if (a.kind === 'normal') {
    const cs = a.cycles.filter((c) => !c.excluded && !c.flagged && !c.horm && c.next >= since && (!s.profile.birth || c.start > s.profile.birth)).slice(-6);
    const lim = isTeen(s, a.today) || s.profile.mode === 'perimenopause' ? 45 : 35, odd = cs.filter((c) => c.length < 21 || c.length > lim).length;
    if (odd >= (lim === 35 ? 3 : 2) || cs.some((c, i) => i && [c, cs[i - 1]].every((x) => x.length < 21 || x.length > lim))) out.push({ title: t('Cycles très courts ou très longs'), why: t('{n} de tes {m} derniers cycles durent moins de 21 jours ou plus de {x} jours.', { x: lim, n: odd, m: cs.length }), page: s.profile.mode === 'perimenopause' ? 'peri' : 'pcos' });
    if (a.daysSinceLast !== null && a.daysSinceLast >= 90 && s.profile.mode !== 'perimenopause') out.push({ title: t('Pas de règles depuis 3 mois'), why: tn(a.daysSinceLast, 'Dernières règles il y a {n} jour.', 'Dernières règles il y a {n} jours.'), page: 'late' });
  }
  // Humeur très basse avant les règles, cycle après cycle.
  const cs = a.cycles.filter((c) => !c.excluded && c.next >= since).slice(-3);
  if (cs.length >= 2) {
    const cyclic = !['after', 'always', 'none'].includes(pmsSummary(s, a).verdict);
    const low = cs.filter((c) => { let n = 0; for (let d = addDays(c.next, -7); d < c.next; d = addDays(d, 1)) if (s.days[d]?.mood?.some((m) => LOW_MOODS.includes(m) || (cyclic && HARD_MOODS.includes(m)))) n++; return n >= 3; }).length;
    if (low >= 2) out.push({ title: t('Humeur difficile avant les règles'), why: t('Plusieurs jours avant {n} de tes {m} dernières règles.', { n: low, m: cs.length }), page: 'mood' });
  }
  return home();
}
/** Tout ce que les notes signalent, tension comprise (elle compte aussi enceinte, quand le reste se tait). */
export function consultFlags(s: State, a: Analysis) { const b = bpFlag(s), xs0 = consultFlags0(s, a.between ? analyze(s, a.today, true) : a), xs = [...xs0, ...midFlag(a, xs0)]; return b ? [{ ...b, page: 'bp', id: 'bp' }, ...xs] : xs; }
sheetView('consult', () => {
  const fl = consultFlags(S.state, S.a);
  return `<h2>${t('Quand consulter ?')}</h2>
  <p class="muted">${t('Nacre relit ce que tu as noté et te signale ce qui mérite d\'en parler à un ou une professionnelle de santé. Ce n\'est pas un diagnostic : seul un examen peut en poser un.')}</p>
  ${fl.length ? `<section class="list glass" style="margin-top:12px">${fl.map((f) => `<button class="li" data-a="open" ${f.page === 'bp' ? 'data-sheet="bp"' : `data-sheet="info" data-page="${f.page}"`}>${icon('info')}<span class="lt"><b>${esc(f.title)}</b><small>${esc(f.why)}</small></span>${icon('chev', 18, 'chev')}</button>${f.id === 'dark' ? `<div style="padding:0 14px 14px">${tels('d')}</div>` : ''}`).join('')}</section>
    <p class="small">${t('Ça vaut la peine d\'en parler lors d\'une consultation. Le rapport de Nacre aide à montrer ce que tu vis.')}</p>
    <button class="btn" data-a="open" data-sheet="report">${icon('print', 20)} ${t('Préparer le rapport')}</button>`
    : `<div class="card glass" style="margin-top:12px"><b>${t('Rien de particulier dans ce que tu as noté.')}</b><p class="small" style="margin:6px 0 0">${t('Si quelque chose t\'inquiète, consulte quand même : tu connais ton corps mieux que n\'importe quelle app.')}</p></div>`}
  <h3>${t('Toujours sans attendre')}</h3>
  <p class="small">${t('Douleur très violente et brutale, saignement très abondant avec malaise, saignement pendant une grossesse, forte fièvre pendant les règles.')} <button class="link" data-a="open" data-sheet="info" data-page="emergency">${t('Signes d\'urgence')}</button></p>`;
});

void fmtDM;

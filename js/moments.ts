// Mes moments (Nacre+, 0.47.0, nuit du 2026-12-21) : un événement à venir (vacances, compétition, examen…)
// et la probabilité que les règles tombent dessus, d'après les prévisions sur 12 cycles (year.ts).
// Méthode : le début des règles est incertain dans la fourchette, plus probable au centre (poids triangulaire) ;
// on additionne les débuts possibles dont les règles (durée habituelle) touchent l'événement. Résultat en mots, jamais en faux pourcentage.
import { S, on, onInput, sheetView, commit, render } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, fmtDM, fmtRange } from './i18n.ts';
import type { Analysis } from './cycles.ts';
import { forecast } from './year.ts';
import { isPlus, plusLock } from './plus.ts';

export interface Moment { id: string; label: string; from: string; to: string }
type Level = 'high' | 'mid' | 'low' | 'none' | 'unknown';

/** Probabilité (0 à 1) que des règles touchent l'événement, et la fenêtre concernée. */
export function momentRisk(m: Moment, a: Analysis): { p: number; win: { from: string; to: string } | null } {
  const fc = forecast(a, 14);
  if (!fc.length) return { p: -1, win: null };
  const L = Math.max(2, Math.round(a.periodLen || 5));
  let best = 0, win: { from: string; to: string } | null = null;
  for (const w of fc) {
    const h = diff(w.from, w.center);
    let tot = 0, hit = 0;
    for (let s = w.from; s <= w.to; s = addDays(s, 1)) {
      const wt = h + 1 - Math.abs(diff(w.center, s));
      tot += wt;
      const e = addDays(s, L - 1);
      if (s <= m.to && e >= m.from) hit += wt;
    }
    const p = tot ? hit / tot : 0;
    if (p > best) { best = p; win = { from: w.from, to: addDays(w.to, L - 1) }; }
  }
  return { p: best, win };
}

const level = (p: number): Level => p < 0 ? 'unknown' : p >= 0.6 ? 'high' : p >= 0.25 ? 'mid' : p >= 0.05 ? 'low' : 'none';
const LEVEL_TXT = (): Record<Level, string> => ({ high: t('Règles probables'), mid: t('Règles possibles'), low: t('Peu probable'), none: t('Très peu probable'), unknown: t('Pas encore assez de données') });
const ADVICE = (): Record<Level, string> => ({
  high: t('Prévois des protections pour toute la durée, et ce qui te soulage d\'habitude (antidouleur, bouillotte, tenue confortable).'),
  mid: t('Glisse des protections dans ton sac, au cas où. Tu verras quelques jours avant si la fourchette se précise.'),
  low: t('Les règles devraient tomber avant ou après. Une protection de secours ne prend pas de place.'),
  none: t('D\'après tes cycles, ce moment tombe en dehors de tes règles. Les cycles peuvent varier : c\'est une estimation.'),
  unknown: t('Note au moins un début de règles pour que Nacre puisse estimer ce moment.'),
});

function momentCard(m: Moment, a: Analysis): string {
  const { p, win } = momentRisk(m, a);
  const lv = level(p);
  const dates = m.from === m.to ? fmtDM(m.from) : fmtRange(m.from, m.to);
  const inDays = diff(today(), m.from);
  return `<section class="card glass moment ${lv}">
    <div class="row"><span class="grow"><b>${esc(m.label)}</b><small>${dates}${inDays > 0 ? ' · ' + (inDays === 1 ? t('demain') : t('dans {n} jours', { n: inDays })) : ''}</small></span>
    <button class="iconbtn" data-a="mo-del" data-id="${m.id}" aria-label="${t('Supprimer {x}', { x: esc(m.label) })}">${icon('trash', 18)}</button></div>
    <span class="mlv">${LEVEL_TXT()[lv]}</span>
    ${win && lv !== 'none' ? `<p class="small" style="margin:6px 0 0">${t('Règles attendues {r}.', { r: fmtRange(win.from, win.to).replace(/^./, (c) => c.toLowerCase()) })}</p>` : ''}
    <p class="small muted" style="margin:6px 0 0">${ADVICE()[lv]}</p>
  </section>`;
}

sheetView('moments', (sh) => {
  const head = `<h2>${t('Mes moments')}</h2><p class="muted">${t('Vacances, compétition, examen, mariage… Nacre estime si tes règles risquent de tomber dessus, jusqu\'à un an à l\'avance.')}</p>`;
  if (!isPlus()) return head + plusLock(t('Mes moments'), t('Savoir à l\'avance si un événement tombe pendant tes règles')) + `<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const T = today();
  const list = (S.state.settings.moments || []).filter((m) => m.to >= T).sort((x, y) => (x.from < y.from ? -1 : 1));
  return `${head}
  ${list.map((m) => momentCard(m, S.a)).join('')}
  <p class="section-title">${t('Nouveau moment')}</p>
  <section class="card glass mrform">
    <label class="lab" for="mo-l">${t('Quoi ?')}</label>
    <input class="field" id="mo-l" maxlength="50" placeholder="${t('Ex. : vacances à la mer')}" value="${esc(sh.l || '')}" data-in="mo-l" autocomplete="off">
    <div class="mo-dates">
      <label class="lab">${t('Du')}<input class="field" type="date" id="mo-from" min="${T}" max="${addDays(T, 400)}" value="${sh.from || ''}" data-in="mo-from" data-on="change"></label>
      <label class="lab">${t('Au')}<input class="field" type="date" id="mo-to" min="${sh.from || T}" max="${addDays(T, 400)}" value="${sh.to || ''}" data-in="mo-to" data-on="change"></label>
    </div>
    ${sh.err ? `<p class="small" style="color:var(--danger);margin:8px 0 0">${sh.err}</p>` : ''}
    <button class="btn" data-a="mo-add" style="margin-top:14px">${t('Ajouter')}</button>
  </section>
  <p class="small" style="margin:10px 2px">${t('Estimation à partir de tes cycles, plus large quand on regarde loin. Ne sert pas de contraception.')}</p>
  <button class="btn soft" data-a="sheet-close">${t('Terminé')}</button>`;
});

/** Sur l'accueil : un moment dans les 10 prochains jours avec des règles probables ou possibles. */
export function momentSoon(a: Analysis): string {
  if (!isPlus() || a.kind !== 'normal') return '';
  const T = today();
  for (const m of S.state.settings.moments || []) {
    const n = diff(T, m.from);
    if (n < 0 || n > 10) continue;
    const lv = level(momentRisk(m, a).p);
    if (lv !== 'high' && lv !== 'mid') continue;
    return `<button class="card glass alert info moment-soon" data-a="open" data-sheet="moments"><b>${esc(m.label)} · ${n === 0 ? t('aujourd\'hui') : n === 1 ? t('demain') : t('dans {n} jours', { n })}</b><span class="small">${LEVEL_TXT()[lv]} : ${lv === 'high' ? t('pense à tes protections.') : t('glisse des protections dans ton sac.')}</span></button>`;
  }
  return '';
}

const top = () => S.sheets[S.sheets.length - 1];
onInput('mo-l', (el) => { top().l = (el as HTMLInputElement).value; });
onInput('mo-from', (el) => { const sh = top(); sh.from = (el as HTMLInputElement).value; if (!sh.to || sh.to < sh.from) sh.to = sh.from; render(); });
onInput('mo-to', (el) => { top().to = (el as HTMLInputElement).value; });
on('mo-add', () => {
  const sh = top();
  const label = String(sh.l || '').trim();
  if (!label) { sh.err = t('Donne un nom à ce moment.'); return render(); }
  if (!sh.from) { sh.err = t('Choisis la date de début.'); return render(); }
  const m: Moment = { id: Date.now().toString(36), label, from: sh.from, to: sh.to && sh.to >= sh.from ? sh.to : sh.from };
  sh.l = ''; sh.from = ''; sh.to = ''; sh.err = '';
  commit((s) => { s.settings.moments = [...(s.settings.moments || []), m]; });
});
on('mo-del', (el) => commit((s) => { s.settings.moments = (s.settings.moments || []).filter((m) => m.id !== el.dataset.id); }));

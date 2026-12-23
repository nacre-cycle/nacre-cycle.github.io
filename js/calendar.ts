// Calendrier mensuel et historique des cycles avec statistiques (cahier des charges §5).
import { scoreLine } from './flow.ts';
import { isPlus, plusBadge } from './plus.ts';
import { yearView } from './year.ts';
import { S, on, onLock, commit, render, openSheet } from './app.ts';
import { addDays, diff, esc, parse, today } from './core.ts';
import { stats, maxFlow, maxPain, isTeen } from './cycles.ts';
import { habitsCard, painTrend, recapYear } from './extras.ts';
import { bleedChance, cycleDay } from './when.ts';
import { nextText, odds } from './chances.ts';
import { icon } from './icons.ts';
import { consultFlags } from './insights.ts';
import { fmtMon } from './i18n.ts';
import { t, tn, fmtMonth, fmtShort, fmtRange, fmtNum, weekdaysShort } from './i18n.ts';
import { symLabel, flowLabel, moodLabel, painLabel } from './labels.ts';
import { pearl, pearlTop } from './glyphs.ts';
import { fmtLong } from './i18n.ts';
import { isEmptyDay, shownMood, type Day } from './model.ts';
import { screen } from './today.ts';

const inWin = (d: string, w: { from: string; to: string } | null) => !!w && d >= w.from && d <= w.to;

function dayClasses(d: string) {
  const s = S.state, a = S.a, T = today();
  const day = s.days[d];
  const c: string[] = [];
  if (day?.flow && day.flow !== 'spotting') c.push('bleed');
  else if (day?.flow === 'spotting') c.push('spot');
  else if (d >= T && (a.kind === 'pack' ? inWin(d, a.next) : bleedChance(a, d) >= 0.2)) c.push('pred');
  if (!c.includes('bleed') && a.kind === 'normal') {
    if (inWin(d, a.fertile)) c.push('fert');
    if (inWin(d, a.ovulation)) c.push('ovu');
  }
  const rest = day ? { ...day, flow: undefined } : undefined;
  if (rest && !isEmptyDay(rest)) c.push('entry');
  if (d === T) c.push('today');
  if (d > T) c.push('future');
  return c.join(' ');
}

screen('calendar', () => {
  const m = S.month;
  const first = m + '-01';
  const start = addDays(first, -((parse(first).getDay() + 6) % 7)); // lundi
  const T = today();
  const sel = S.calSel || T;
  const layers = calLayers();
  if (S.calLayer && !layers.some(([k]) => k === S.calLayer)) S.calLayer = '';
  const layer = S.calLayer;
  let cells = weekdaysShort().map((w) => `<span class="wd" aria-hidden="true">${w}</span>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    if (i >= 35 && d.slice(0, 7) !== m) break;
    const out = d.slice(0, 7) !== m;
    // Ce que les couleurs disent, aussi pour le lecteur d'écran.
    const p = out || S.calEdit || layer ? 0 : bleedChance(S.a, d);
    const on = !!layer && !out && layerHas(d, layer);
    const pk = on ? layerPearl(d, layer) : '';
    const cls = out || S.calEdit ? '' : layer ? `${S.state.days[d]?.flow && S.state.days[d].flow !== 'spotting' ? 'bleed dim ' : ''}${on ? (pk ? 'per ' : 'lay ') : ''}${d === T ? 'today ' : ''}${d > T ? 'future' : ''}` : dayClasses(d);
    const has = (k: string) => (' ' + cls + ' ').includes(' ' + k + ' ');
    const label = esc([d === T ? t('Aujourd\'hui') + ', ' + fmtLong(d) : fmtLong(d),
      has('bleed') ? t('Règles') : has('spot') ? t('Traces de sang') : has('pred') ? t('Règles prévues') : '',
      has('ovu') ? t('Ovulation estimée') : has('fert') ? t('Fenêtre fertile estimée') : '',
      on ? (layer === 'moods' ? shownMood(S.state.days[d].mood).map(moodLabel).join(', ') : layers.find(([k]) => k === layer)![1]) : has('entry') ? t('Jour noté') : ''].filter(Boolean).join(', '));
    cells += out
      ? `<span class="cd out"></span>`
      : S.calEdit
        ? `<button class="cd${d === T ? ' today' : ''}${d > T ? ' future' : ''}${S.state.days[d]?.flow && S.state.days[d].flow !== 'spotting' ? ' on' : ''}" ${d > T ? 'disabled' : `data-a="cal-toggle" data-date="${d}"`} aria-pressed="${!!S.state.days[d]?.flow && S.state.days[d].flow !== 'spotting'}" aria-label="${label}">${Number(d.slice(8))}</button>`
        : `<button class="cd ${cls}${d === sel ? ' sel' : ''}" data-a="cal-sel" data-date="${d}" data-key="${d}" aria-pressed="${d === sel}" aria-label="${label}"${p >= 0.08 && !cls.includes('bleed') ? ` style="--p:${Math.round(p * 62)}%"` : ''}>${pk}${Number(d.slice(8))}</button>`;
  }
  const a = S.a;
  const info: string[] = [];
  if (a.next && a.kind === 'normal') info.push(`<div class="row"><span class="sw pred"></span><span class="grow">${t('Prochaines règles')} : ${nextText(a).replace(/^./, (c) => c.toLowerCase())}</span></div>`);
  if (a.next && a.kind === 'pack') info.push(`<div class="row"><span class="sw pred"></span><span class="grow">${t('Saignement de pause attendu')} : ${nextText(a).replace(/^./, (c) => c.toLowerCase())}</span></div>`);
  if (a.fertile) info.push(`<div class="row"><span class="sw fert"></span><span class="grow">${t('Fenêtre fertile estimée')} : ${fmtRange(a.fertile.from, a.fertile.to).replace(/^./, (c) => c.toLowerCase())}</span></div>`);
  const prev = addDays(first, -1).slice(0, 7);
  const next = addDays(first, 32).slice(0, 7);
  const seg = `<div class="seg calseg"><button data-a="cal-view" data-v="month" aria-pressed="${S.calView === 'month'}">${t('Mois')}</button><button data-a="cal-view" data-v="year" aria-pressed="${S.calView === 'year'}">${t('Année')}</button></div>`;
  if (S.calView === 'year') return `<header class="top"><h1>${t('Calendrier')}</h1></header>${seg}${yearView()}`;
  return `<header class="top"><h1>${t('Calendrier')}</h1>${m !== T.slice(0, 7) ? `<button class="chip glass" data-a="cal-today">${t('Aujourd\'hui')}</button>` : ''}</header>
  ${seg}
  <section class="card glass">
    <div class="calhead"><button class="iconbtn" data-a="cal-go" data-m="${prev}" aria-label="${t('Mois précédent')}">${icon('left')}</button><h2>${fmtMonth(first)}</h2><button class="iconbtn" data-a="cal-go" data-m="${next}" aria-label="${t('Mois suivant')}">${icon('right')}</button></div>
    ${S.calEdit ? `<p class="caledit-hint">${t('Touche chaque jour de saignement pour l\'ajouter ou l\'enlever.')} <button class="link" data-a="open" data-sheet="pastp">${t('Ajouter plusieurs mois d\'un coup')}</button></p>` : ''}
    <div class="cal${S.calEdit ? ' editing' : ''}" id="calgrid">${cells}</div>
    ${S.calEdit || layers.length < 2 ? '' : `<div class="chips scrollx cal-lay" role="group" aria-label="${t('Afficher dans le calendrier')}"><button class="chip sm" data-a="cal-lay" data-v="" aria-pressed="${!layer}">${t('Tout')}</button>${layers.map(([k, l]) => `<button class="chip sm" data-a="cal-lay" data-v="${esc(k)}" aria-pressed="${k === layer}">${k[1] === ':' ? pearl(k.slice(2), 22) : k === 'moods' ? pearl('happy', 22) : ''}${esc(l)}</button>`).join('')}</div>`}
    ${!S.calEdit && layer === 'moods' ? moodCount(m) : ''}
    ${S.calEdit ? '' : dayPeek(sel)}
    ${S.calEdit ? `<button class="btn" data-a="cal-edit" style="margin-top:12px">${t('Terminé')}</button>` : `<button class="btn soft caleditbtn" data-a="cal-edit">${icon('drop', 18)} ${t('Modifier mes règles')}</button>`}
    <details class="callegend-d"${S.calEdit ? ' hidden' : ''}><summary>${t('Légende')}</summary><div class="callegend">
      <span><i class="sw bleed"></i>${t('Règles notées')}</span><span><i class="sw pred"></i>${t('Règles prévues : plus c\'est rose, plus c\'est probable')}</span>
      <span><i class="sw spot"></i>${t('Traces de sang')}</span><span><i class="sw entry"></i>${t('Autre saisie')}</span>
      ${S.state.settings.fertile ? `<span><i class="sw fert"></i>${t('Fenêtre fertile estimée')}</span><span><i class="sw ovu"></i>${t('Ovulation estimée')}</span>` : ''}
    </div></details>
  </section>
  ${info.length ? `<section class="card glass small" style="display:grid;gap:10px;color:var(--ink2)">${info.join('')}</section>` : ''}
  ${S.a.next ? `<section class="list glass" style="margin-top:14px">
    <button class="li" data-a="open" data-sheet="ics">${icon('calendar')}<span class="lt"><b>${t('Ajouter à mon agenda')}</b><small>${t('Tes prochaines règles dans l\'agenda du téléphone')}</small></span>${icon('chev', 18, 'chev')}</button>
    <button class="li" data-a="open" data-sheet="partner">${icon('heart')}<span class="lt"><b>${t('Partager avec un ou une partenaire')}</b><small>${t('Un message que tu envoies toi-même')}</small></span>${icon('chev', 18, 'chev')}</button>
  </section>` : ''}`;
});
on('cal-go', (el) => { S.month = el.dataset.m!; if (el.dataset.view) S.calView = 'month'; render(); });
on('cal-today', () => { S.month = today().slice(0, 7); S.calSel = ''; render(); });
// Toucher un jour le choisit (aperçu sous la grille) ; le toucher une deuxième fois ouvre sa fiche.
on('cal-sel', (el) => {
  const d = el.dataset.date!, T = today();
  if ((S.calSel || T) === d && d <= T) return openSheet({ type: 'day', date: d });
  S.calSel = d === T ? '' : d;
  render();
});

/** Ce qu'on peut isoler dans le calendrier : la douleur et les signes les plus notés (12 derniers mois). */
function calLayers(): [string, string][] {
  const n: Record<string, number> = {}, from = addDays(today(), -365);
  let pain = 0;
  for (const d in S.state.days) if (d >= from) { const x = S.state.days[d]; if (x.pain) pain++; for (const k of x.sym || []) n['s:' + k] = (n['s:' + k] || 0) + 1; for (const k of shownMood(x.mood)) n['m:' + k] = (n['m:' + k] || 0) + 1; }
  const top = Object.entries(n).filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k]) => [k, k[0] === 's' ? symLabel(k.slice(2)) : moodLabel(k.slice(2))] as [string, string]);
  const moods = Object.keys(S.state.days).filter((d) => d >= from && shownMood(S.state.days[d].mood).length).length;
  return [...(moods >= 3 ? [['moods', t('Mes humeurs')] as [string, string]] : []), ...(pain >= 2 ? [['pain', t('Douleur')] as [string, string]] : []), ...top];
}
/** La perle du jour quand on isole une humeur ou un symptôme : l'humeur notée en premier, ou le signe choisi. */
function layerPearl(d: string, k: string): string {
  if (k === 'pain') return '';
  return pearl(k === 'moods' ? shownMood(S.state.days[d].mood)[0] : k.slice(2), 28);
}
/** Les humeurs du mois affiché, comptées. */
function moodCount(m: string): string {
  const n: Record<string, number> = {};
  for (const d in S.state.days) if (d.slice(0, 7) === m) for (const k of shownMood(S.state.days[d].mood)) n[k] = (n[k] || 0) + 1;
  const xs = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return `<div class="mcount">${xs.length ? xs.map(([k, c]) => `<span>${pearl(k, 24)}${esc(moodLabel(k))} <b>${c}</b></span>`).join('') : `<span>${t('Aucune humeur notée ce mois-ci.')}</span>`}</div>`;
}
const layerHas = (d: string, k: string) => { const x = S.state.days[d]; return !!x && (k === 'pain' ? (x.pain || 0) > 0 : k === 'moods' ? shownMood(x.mood).length > 0 : k[0] === 's' ? !!x.sym?.includes(k.slice(2)) : !!x.mood?.includes(k.slice(2))); };
on('cal-lay', (el) => { S.calLayer = el.dataset.v || ''; render(); });

/** Jour du cycle pour une date passée ou future (estimation au-delà des prochaines règles). */
const cycleDayOf = (d: string) => cycleDay(S.a, d, today());

/** Aperçu du jour choisi : où il se situe dans le cycle et ce qui est noté. */
function dayPeek(d: string): string {
  const s = S.state, a = S.a, T = today();
  const day = s.days[d] || {};
  const cls = dayClasses(d);
  const cd = a.kind === 'normal' || a.kind === 'pack' ? cycleDayOf(d) : null;
  const status: string[] = [];
  if (day.flow) status.push(`<span class="pk rose">${day.flow === 'spotting' ? t('Traces de sang') : t('Règles · {f}', { f: flowLabel(day.flow).toLowerCase() })}</span>`);
  else if (/\bpred\b/.test(cls)) status.push(`<span class="pk rose ghost">${t('Règles possibles')}${a.kind === 'normal' ? ` · ${odds(bleedChance(a, d))}` : ''}</span>`);
  if (/\bovu\b/.test(cls)) status.push(`<span class="pk lilac">${t('Ovulation estimée')}</span>`);
  else if (/\bfert\b/.test(cls)) status.push(`<span class="pk lilac ghost">${t('Fenêtre fertile estimée')}</span>`);
  const logged = [
    ...(day.sym || []).map((k) => pearl(k, 22) + esc(symLabel(k) + (day.symHi?.includes(k) ? ' ++' : ''))),
    ...(day.mood || []).map((k) => pearl(k, 22) + esc(moodLabel(k))),
    day.pain ? esc(t('Douleur {p}', { p: painLabel(day.pain).toLowerCase() })) : '',
    ...(day.tags || []).map(esc),
  ].filter(Boolean);
  const more = logged.length > 6 ? `<span class="chip sm ghost">+${logged.length - 6}</span>` : '';
  const chips = logged.slice(0, 6).map((x) => `<span class="chip sm static">${x}</span>`).join('') + more;
  const note = day.note ? `<p class="small peek-note">« ${esc([...day.note].slice(0, 90).join(''))}${day.note.length > 90 ? '…' : ''} »</p>` : '';
  const empty = !day.flow && isEmptyDay(day);
  const action = d > T
    ? `<p class="small" style="margin:10px 0 0">${t('Prévision : tu pourras noter ce jour le moment venu.')}</p>`
    : `<button class="btn ${empty ? '' : 'soft'} peek-btn" data-a="open" data-sheet="day" data-date="${d}">${empty ? `${icon('plus', 18)} ${t('Noter ce jour')}` : t('Voir et modifier')}</button>`;
  return `<div class="peek" aria-live="polite">
    <div class="peek-h"><b>${d === T ? t('Aujourd\'hui') : fmtLong(d)}</b>${cd ? `<span class="small">${t('Jour {n} du cycle', { n: cd })}</span>` : ''}</div>
    ${status.length ? `<div class="peek-st">${status.join('')}</div>` : ''}
    ${chips ? `<div class="chips peek-c">${chips}</div>` : (d <= T && empty ? `<p class="small" style="margin:6px 0 0">${d === T ? t('Rien de noté aujourd\'hui.') : t('Rien de noté ce jour-là.')}</p>` : '')}
    ${note}${action}
  </div>`;
}
// Mode « Modifier mes règles » : chaque toucher ajoute ou enlève un jour de saignement (flux moyen), sans ouvrir la fiche.
on('cal-edit', () => { S.calEdit = !S.calEdit; tried.clear(); render(); });
/** Le jour tel qu'il était avant le premier toucher : un second toucher le rend entier (flux, protections comptées, traces de sang). */
const tried = new Map<string, { day: Day; after: string }>();
onLock(() => tried.clear());
on('cal-toggle', (el) => {
  const d = el.dataset.date!;
  if (d > today()) return;
  const was = tried.get(d), cur: Day = S.state.days[d] || {};
  tried.delete(d);
  // Seulement ce que le premier toucher a changé, et si rien d'autre ne l'a modifié depuis : le reste du jour n'est jamais touché.
  if (was && (cur.flow || '') === was.after) {
    commit((s) => {
      const x: any = { ...(s.days[d] || {}), u: Date.now() };
      for (const k of ['flow', 'auto', 'pbac', 'end']) if ((was.day as any)[k] !== undefined) x[k] = (was.day as any)[k]; else delete x[k];
      if (isEmptyDay(x)) delete s.days[d]; else s.days[d] = x;
    });
    return;
  }
  tried.set(d, { day: { ...cur }, after: cur.flow && cur.flow !== 'spotting' ? '' : 'medium' });
  commit((s) => {
    const x = { ...(s.days[d] || {}) };
    if (x.flow && x.flow !== 'spotting') { delete x.flow; delete x.auto; delete x.pbac; delete x.end; }
    else { x.flow = 'medium'; delete x.auto; }
    x.u = Date.now();
    if (isEmptyDay(x)) delete s.days[d]; else s.days[d] = x;
  });
});
// Glisser horizontalement sur la grille pour changer de mois.
let swX = 0, swY = 0, swOn = false;
document.addEventListener('touchstart', (e) => {
  const g = (e.target as HTMLElement).closest?.('#calgrid');
  swOn = !!g && e.touches.length === 1;
  if (swOn) { swX = e.touches[0].clientX; swY = e.touches[0].clientY; }
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!swOn) return;
  swOn = false;
  const dx = e.changedTouches[0].clientX - swX, dy = e.changedTouches[0].clientY - swY;
  if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
  const first = S.month + '-01';
  S.month = dx < 0 ? addDays(first, 32).slice(0, 7) : addDays(first, -1).slice(0, 7);
  render();
}, { passive: true });

/* ---------- Historique ---------- */
screen('history', () => {
  const s = S.state, a = S.a;
  const st = stats(s, a);
  const cs = a.cycles.slice(-12);
  // Enceinte ou après une naissance : il n'y a pas de cycles à montrer, mais il y a des notes.
  if (!a.periods.length && ['pregnancy', 'postpartum'].includes(s.profile.mode)) {
    const go = (sheet: string, ic: string, title: string, sub: string) => `<button class="tile glass" data-a="open" data-sheet="${sheet}">${icon(ic, 20)}<b>${title}</b><small>${sub}</small></button>`;
    return `<header class="top"><h1>${t('Historique')}</h1></header><section class="card glass"><h3>${t('Les cycles sont en pause')}</h3><p class="muted">${t('Ils réapparaîtront ici quand tes règles reviendront. En attendant, retrouve ce que tu notes.')}</p></section>
      <div class="tiles">${go('trends', 'sun', t('Courbes'), t('Énergie, sommeil, stress'))}${go('symstats', 'search', t('Analyse par symptôme'), t('Quand ça revient'))}${go('notes', 'note', t('Mes notes'), t('Toutes tes notes, avec recherche'))}${go('painlog', 'pulse', t('Ma douleur'), t('Où, comment, ce qui soulage'))}${go('report', 'print', t('Rapport'), t('Tes notes, prêtes à montrer'))}${s.profile.mode === 'postpartum' && !s.profile.loss ? go('baby', 'baby', t('Carnet du bébé'), t('Repas, couches, sommeil')) : go('treat', 'pill', t('Mes traitements'), t('Fer, hormones… à cocher'))}</div>`;
  }
  if (!a.periods.length) {
    return `<header class="top"><h1>${t('Historique')}</h1></header><section class="card glass"><h3>${t('Pas encore d\'historique')}</h3><p class="muted">${t('Tes cycles apparaîtront ici dès que tu auras noté tes règles deux fois.')}</p>${!s.demo ? `<button class="btn soft" data-a="demo-on">${t('Essayer avec des données de démonstration')}</button>` : ''}</section>`;
  }
  const maxL = Math.max(40, ...cs.map((c) => c.length));
  const hPct = (L: number) => Math.max(12, ((L - 10) / (maxL - 10)) * 100);
  const bars = cs.map((c) => `<div class="bar ${c.flagged || c.excluded ? 'flag' : ''}" title="${c.length}"><span>${c.length}</span><i style="height:${hPct(c.length)}%"><em style="height:${(c.period.len / c.length) * 100}%"></em></i><small>${esc(fmtMon(c.start))}</small></div>`).join('');
  const avgLine = st.avgCycle ? `<div class="bavg" style="bottom:${(18 + hPct(st.avgCycle) * 0.92).toFixed(1)}px"></div>` : '';
  // « Ton rythme » : moyenne, régularité, et où se situent tes cycles par rapport aux repères habituels.
  const teen = isTeen(s, today());
  const lo = 15, hi = 50, pos = (v: number) => ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100;
  const nlo = 21, nhi = teen ? 45 : 35;
  const spread = st.min !== null && st.max !== null ? st.max - st.min : null;
  const verdict = spread === null || st.n < 3 ? t('Encore quelques cycles pour juger ta régularité') : spread <= 7 ? t('Cycles réguliers') : spread <= 9 ? t('Cycles un peu variables') : t('Cycles variables');
  const statsHtml = `<section class="card glass rhythm">
    <p class="eyebrow">${t('Ton rythme')}</p>
    <div class="rh-top"><b>${st.avgCycle ?? '–'}</b><span>${t('jours en moyenne par cycle')}<em>${verdict}</em></span></div>
    ${st.min !== null && st.max !== null ? `<div class="rh-scale" role="img" aria-label="${st.min === st.max ? t('Ton cycle a duré {a} jours ; les repères habituels vont de {c} à {d} jours.', { a: st.min, c: nlo, d: nhi }) : t('Tes cycles vont de {a} à {b} jours ; les repères habituels vont de {c} à {d} jours.', { a: st.min, b: st.max, c: nlo, d: nhi })}">
      <i class="rh-norm" style="left:${pos(nlo)}%;width:${pos(nhi) - pos(nlo)}%"></i>
      <i class="rh-you" style="left:${pos(st.min)}%;width:${Math.max(2, pos(st.max) - pos(st.min))}%"></i>
      ${st.avgCycle ? `<i class="rh-avg" style="left:${pos(st.avgCycle)}%"></i>` : ''}
    </div>
    <div class="rh-leg"><span><i class="dot you"></i>${st.min === st.max ? t('Ton cycle : {a} j', { a: st.min }) : t('Tes cycles : {a} à {b} j', { a: st.min, b: st.max })}</span><span><i class="dot norm"></i>${t('Repères : {a} à {b} j', { a: nlo, b: nhi })}</span></div>` : ''}
    <div class="rh-mini">
      <div><b>${st.avgPeriod !== null ? fmtNum(st.avgPeriod) : '–'}</b><span>${t('jours de règles')}</span></div>
      <div><b>${st.n}</b><span>${tn(st.n, 'cycle complet', 'cycles complets')}</span></div>
      <div><b>${a.periods.length}</b><span>${tn(a.periods.length, 'règles notées', 'règles notées')}</span></div>
    </div>
  </section>`;
  const tile = (sheet: string, ic: string, title: string, sub: string, plus = false) => `<button class="tile glass" data-a="open" data-sheet="${sheet}">${icon(ic, 20)}<b>${title}${plus && !isPlus() ? ' ' + plusBadge() : ''}</b><small>${sub}</small></button>`;
  const tiles = `
    <p class="section-title" role="heading" aria-level="2">${t('Comprendre mon cycle')}</p><div class="tiles">
    ${tile('cyclelab', 'today', t('Le cycle, jour par jour'), t('Ce qui se passe dans ton corps'))}
    ${tile('trends', 'sun', t('Courbes'), t('Énergie, sommeil, stress'))}
    ${tile('compare', 'history', t('Comparer'), t('Cycles côte à côte'))}
    ${tile('review', 'spark', t('Bilan du cycle'), t('Ce qui a changé'), true)}
    </div>
    <p class="section-title" role="heading" aria-level="2">${t('Douleur, humeur, symptômes')}</p><div class="tiles">
    ${tile('painlog', 'pulse', t('Ma douleur'), t('Où, comment, ce qui soulage'))}
    ${tile('pms', 'moon', t('Avant mes règles'), t('Syndrome prémenstruel ou pas ?'))}
    ${tile('symstats', 'search', t('Analyse par symptôme'), t('Quand ça revient'))}
    ${tile('links', 'pulse', t('Ce qui va avec quoi'), t('Habitudes et symptômes'), true)}
    </div>
    <p class="section-title" role="heading" aria-level="2">${t('Santé et rendez-vous')}</p><div class="tiles">
    ${tile('consult', 'info', t('Quand consulter ?'), (() => { const n = consultFlags(s, a).length; return n ? tn(n, '{n} point à signaler', '{n} points à signaler') : t('Rien à signaler'); })())}
    ${tile('report', 'print', t('Rapport pour ma consultation'), t('Résumé imprimable ou en PDF'))}
    ${tile('visits', 'file', t('Carnet de consultation'), t('Mes questions, ce qu\'on m\'a dit'), true)}
    ${tile('beforeafter', 'pill', t('Avant / après'), t('Depuis un traitement'), true)}
    ${tile('moments', 'calendar', t('Mes moments'), t('Un événement pendant mes règles ?'), true)}
    </div>`;
  const current = a.lastStart && a.kind !== 'pregnancy' ? `<div class="cyc"><div class="grow"><b>${t('Cycle en cours')}</b><div class="small">${t('Depuis le {d}', { d: fmtShort(a.lastStart) })} · ${tn(a.cycleDay || 0, '{n} jour', '{n} jours')}</div></div></div>` : '';
  const rows = [...a.cycles].reverse().map((c) => {
    const flag = c.excluded
      ? `<div class="small" style="margin-top:6px">${t('Exclu du calcul des prévisions.')} <button class="link" data-a="cyc-keep" data-s="${c.start}">${t('Remettre dans le calcul')}</button></div>`
      : c.flagged
        ? `<div class="small" style="margin-top:6px;color:var(--amber-tx)">${t('Durée inhabituelle : saisie oubliée ?')}</div><div class="row" style="gap:14px"><button class="link" data-a="cyc-excl" data-s="${c.start}">${t('Exclure du calcul')}</button><button class="link" style="color:var(--ink2)" data-a="cyc-ok" data-s="${c.start}">${t('Garder ce cycle')}</button></div>`
        : '';
    const fl = maxFlow(s, c.period);
    const pain = maxPain(s, c.period.start, c.period.end);
    const extra = [fl >= 3 ? flowLabel(fl === 4 ? 'xheavy' : 'heavy') : '', pain >= 3 ? t('Douleur forte') : ''].filter(Boolean).join(' · ');
    return `<div class="cyc"><div class="grow">
      <div class="row between"><b>${fmtShort(c.start)}</b><span class="small">${tn(c.length, '{n} jour', '{n} jours')}</span></div>
      <div class="small">${tn(c.period.len, '{n} jour de règles', '{n} jours de règles')}${extra ? ' · ' + extra : ''}</div>${scoreLine(s, c.period)}
      <div class="track"><em style="width:${Math.min(100, (c.period.len / c.length) * 100)}%"></em></div>${flag}</div></div>`;
  }).join('');
  // Courbe de température du cycle en cours (conception, ou si la température est notée).
  let tempChart = '';
  if (a.lastStart) {
    const pts: { i: number; t: number; d: string }[] = [];
    for (let d = a.lastStart, i = 0; d <= today(); d = addDays(d, 1), i++) if (typeof s.days[d]?.temp === 'number' && !s.days[d].tempOut) pts.push({ i, t: s.days[d].temp!, d });
    if (pts.length >= 2) {
      const W = 300, H = 120, n = Math.max(a.len, pts[pts.length - 1].i + 1);
      const lo = Math.min(...pts.map((p) => p.t)) - 0.1, hi = Math.max(...pts.map((p) => p.t)) + 0.1;
      const x = (i: number) => 10 + (i / (n - 1)) * (W - 20), y = (v: number) => H - 14 - ((v - lo) / (hi - lo)) * (H - 28);
      const path = pts.map((p, k) => `${k ? 'L' : 'M'}${x(p.i).toFixed(1)},${y(p.t).toFixed(1)}`).join(' ');
      const ov = a.ovuConfirmed ? `<line x1="${x(diff(a.lastStart, a.ovuConfirmed)).toFixed(1)}" x2="${x(diff(a.lastStart, a.ovuConfirmed)).toFixed(1)}" y1="6" y2="${H - 10}" stroke="var(--lilac)" stroke-dasharray="3 3"/>` : '';
      tempChart = `<section class="card glass"><h3>${t('Température au réveil')}</h3><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${t('Courbe de température du cycle en cours')}">${ov}<path d="${path}" fill="none" stroke="var(--rose)" stroke-width="2"/>${pts.map((p) => `<circle cx="${x(p.i).toFixed(1)}" cy="${y(p.t).toFixed(1)}" r="3" fill="var(--rose)"/>`).join('')}<text x="10" y="${H - 2}" font-size="9" fill="var(--ink3)">${t('J1')}</text><text x="${W - 10}" y="${H - 2}" font-size="9" fill="var(--ink3)" text-anchor="end">${t('J{n}', { n })}</text><text x="10" y="10" font-size="9" fill="var(--ink3)">${fmtNum(hi - 0.1)} °C</text></svg>${a.ovuConfirmed ? `<p class="small">${t('Montée de température détectée : ovulation probable le {d}.', { d: fmtShort(a.ovuConfirmed) })}</p>` : `<p class="small">${t('Une montée durable d\'environ 0,2 °C après l\'ovulation confirme qu\'elle a eu lieu.')}</p>`}<button class="link" data-a="open" data-sheet="temps" style="margin-top:6px">${t('Courbe détaillée')}${isPlus() ? '' : ' ' + plusBadge()}</button></section>`;
    }
  }
  // Bouffées de chaleur (périménopause) sur 30 jours.
  let hot = '';
  if (s.profile.mode === 'perimenopause') {
    let days = 0, total = 0, nights = 0;
    for (let d = addDays(today(), -29); d <= today(); d = addDays(d, 1)) { const x = s.days[d]; if (x?.hot) { days++; total += x.hot; } if (x?.night) nights++; }
    hot = `<section class="card glass"><h3>${t('30 derniers jours')}</h3><p class="muted" style="margin:0">${tn(days, '{n} jour avec des bouffées de chaleur', '{n} jours avec des bouffées de chaleur')} · ${tn(nights, '{n} nuit avec des sueurs', '{n} nuits avec des sueurs')}</p><p class="small">${t('Si ces symptômes te gênent, il existe des solutions : tu peux en parler à un ou une professionnelle de santé.')}</p><button class="link" data-a="open" data-sheet="perilog">${t('Mes signes, mois par mois')}</button></section>`;
  }
  const top = st.top.length ? `<section class="card glass"><h3>${t('Symptômes les plus fréquents')}</h3><div class="pgrid" style="margin-top:10px">${st.top.map(([k, n]) => pearlTop(k, esc(symLabel(k)), n)).join('')}</div></section>` : '';
  return `<header class="top"><h1>${t('Historique')}</h1></header>
  ${statsHtml}
  ${cs.length ? `<section class="card glass"><h3>${t('Durée des derniers cycles')}</h3><div class="bars lab" aria-hidden="true">${avgLine}${bars}</div><ul class="sr">${cs.map((c) => `<li>${esc(t('Cycle commencé le {d} : {n} jours, dont {p} jours de règles.', { d: fmtShort(c.start), n: c.length, p: c.period.len }))}</li>`).join('')}</ul><p class="small bleg"><span><i class="dot rose"></i>${t('règles')}</span><span><i class="dot lilac"></i>${t('reste du cycle')}</span>${st.avgCycle ? `<span><i class="dash"></i>${t('moyenne')}</span>` : ''}</p></section>` : ''}
  ${tiles}
  ${tempChart}${hot}${top}${habitsCard(s, a)}${painTrend(s, a)}
  <p class="section-title" role="heading" aria-level="2">${t('Mes cycles')}</p>
  <section class="list glass">${current}${rows || `<div class="cyc small">${t('Le premier cycle complet apparaîtra après tes prochaines règles.')} <button class="link" data-a="open" data-sheet="pastp">${t('Ajouter des règles passées')}</button></div>`}</section>
  <p class="section-title" role="heading" aria-level="2">${t('Garder une trace')}</p>
  <section class="list glass">
    <button class="li" data-a="open" data-sheet="notes">${icon('note')}<span class="lt"><b>${t('Mes notes')}</b><small>${t('Toutes tes notes, avec recherche')}</small></span>${icon('chev', 18, 'chev')}</button>
    <button class="li" data-a="open" data-sheet="year" data-y="${(recapYear() ?? Number(today().slice(0, 4)))}">${icon('spark')}<span class="lt"><b>${t('Ton année en résumé')}</b><small>${recapYear() ?? today().slice(0, 4)}</small></span>${icon('chev', 18, 'chev')}</button>
    <button class="li" data-a="open" data-sheet="alertlog">${icon('bell')}<span class="lt"><b>${t('Journal des alertes')}</b><small>${tn(s.alerts.log.length, '{n} message', '{n} messages')}</small></span>${icon('chev', 18, 'chev')}</button>
  </section>`;
});
on('cyc-excl', (el) => commit((s) => { s.cycles.excluded = [...new Set([...s.cycles.excluded, el.dataset.s!])]; }));
on('cyc-keep', (el) => commit((s) => { s.cycles.excluded = s.cycles.excluded.filter((x) => Math.abs(diff(x, el.dataset.s!)) > 3); s.cycles.kept = [...new Set([...s.cycles.kept, el.dataset.s!])]; }));
on('cyc-ok', (el) => commit((s) => { s.cycles.kept = [...new Set([...s.cycles.kept, el.dataset.s!])]; }));
void diff; void openSheet;

// Calendrier mensuel et historique des cycles avec statistiques (cahier des charges §5).
import { cut } from './coupe.ts';
import { noWomb } from './womb.ts';
import { readOut, tell } from './live.ts';
import { scoreLine } from './flow.ts';
import { isPlus, plusBadge } from './plus.ts';
import { yearView } from './year.ts';
import { S, on, onLock, commit, render, openSheet } from './app.ts';
import { addDays, diff, esc, parse, today } from './core.ts';
import { stats, maxFlow, maxPain, isTeen, settling } from './cycles.ts';
import { beforeOnly, bleedDays, bleeds, byMonth, natural, noCyc } from './bleeds.ts';
import { habitsCard, painTrend, recapYear } from './extras.ts';
import { midLine, midUndo } from './ring.ts';
import { dueOf, hormoSince, packDayOf, bleedChance, cycleDay, ovuTight } from './when.ts';
import { bleedKey, noForecast, noNext, notPeriod, ongoing } from './bleedword.ts';
import { nextText, odds } from './chances.ts';
import { icon } from './icons.ts';
import { consultFlags } from './insights.ts';
import { fmtMon, colon } from './i18n.ts';
import { t, tn, fmtMonth, fmtShort, fmtSpan, fmtRange, fmtNum, weekdaysShort } from './i18n.ts';
import { symLabel, flowLabel, medLabel, moodLabel, painLabel } from './labels.ts';
import { pearl } from './glyphs.ts';
import { changesCard } from './noticed.ts';
import { necklaceCard } from './necklace.ts';
import { tool, tools } from './tiles.ts';
import { objOr } from './obj.ts';
import { findLinks, linkLine } from './links.ts';
import { fmtLong } from './i18n.ts';
import { isEmptyDay, shownMood, symsOf, type Day } from './model.ts';
import { screen } from './today.ts';
import { tempOff } from './tempera.ts';
import { notYet } from './never.ts';
import { parts, topBar } from './top.ts';
import { comingRem } from './myrem.ts';

const inWin = (d: string, w: { from: string; to: string } | null) => !!w && d >= w.from && d <= w.to;

/** Ce qui est prévu ce jour-là : un rappel daté, un rendez-vous, un moment (vacances, examen…). Un petit losange sur la grille. Le passé n'y est plus : il quitte aussi les listes. */
function plansOn(d: string): string[] {
  if (d < today()) return [];
  const st = S.state.settings, due = S.a?.kind === 'pregnancy' && S.a.pregRef ? dueOf(S.state.profile, S.a.pregRef) : '', out = [...(d === due ? [t('Terme estimé')] : []), ... (st.myRem || []).filter((r) => r.rep === 'none' && r.date === d && !r.done?.includes(d)).map((r) => r.label)];
  if (isPlus()) { out.push(...(st.visits || []).filter((v) => v.date === d).map((v) => v.who)); out.push(...(st.moments || []).filter((m) => m.to >= today() && d >= m.from && d <= m.to).map((m) => m.label)); }
  return out;
}
const anyPlan = () => { const st = S.state.settings, T = today(); return (S.a?.kind === 'pregnancy' && !!S.a.pregRef) || (st.myRem || []).some((r) => r.rep === 'none' && r.date >= T && !r.done?.includes(r.date)) || (isPlus() && ((st.visits || []).some((v) => v.date >= T) || (st.moments || []).some((m) => m.to >= T))); };
function dayClasses(d: string) {
  const s = S.state, a = S.a, T = today();
  const day = s.days[d];
  const c: string[] = [];
  if (day?.flow && day.flow !== 'spotting') c.push('bleed');
  else if (day?.flow === 'spotting') c.push('spot');
  else if (d >= T && !noForecast(S.state, S.a, d) && (a.kind === 'pack' ? inWin(d, a.next) : bleedChance(a, d) >= 0.2 || (a.kind === 'normal' && !!a.next && inWin(d, a.next) && diff(a.next.from, a.next.to) <= 14))) c.push('pred');
  if (!c.includes('bleed') && a.kind === 'normal' && !noNext(s, a)) {
    if (inWin(d, a.fertile)) c.push('fert');
    if (inWin(d, a.ovulation) && ovuTight(a)) c.push('ovu');
  }
  const rest = day ? { ...day, flow: undefined } : undefined;
  if (rest && !isEmptyDay(rest)) c.push('entry');
  if (d === T) c.push('today');
  if (d > T) c.push('future');
  if (plansOn(d).length) c.push('mom');
  return c.join(' ');
}

screen('calendar', () => {
  const m = S.month;
  const first = m + '-01';
  const start = addDays(first, -((parse(first).getDay() + 6) % 7)); // lundi
  const T = today();
  const sel = S.calSel || T;
  const layers = calLayers();
  // Un signe choisi depuis l'analyse, même s'il n'est pas dans les plus notés.
  if (S.calLayer && !layers.some(([k]) => k === S.calLayer)) { const k = S.calLayer; if (/^[sm]:/.test(k) && Object.keys(S.state.days).some((d) => layerHas(d, k))) layers.unshift([k, k[0] === 's' ? symLabel(k.slice(2)) : moodLabel(k.slice(2))]); else S.calLayer = ''; }
  const layer = S.calLayer;
  let cells = weekdaysShort().map((w) => `<span class="wd" aria-hidden="true">${w}</span>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    if (i >= 35 && d.slice(0, 7) !== m) break;
    const out = d.slice(0, 7) !== m;
    // Ce que les couleurs disent, aussi pour le lecteur d'écran.
    const p = out || S.calEdit || layer || noForecast(S.state, S.a, d) ? 0 : bleedChance(S.a, d);
    const on = !!layer && !out && layerHas(d, layer);
    const pk = on ? layerPearl(d, layer) : '';
    const cls = out || S.calEdit ? '' : layer ? `${S.state.days[d]?.flow && S.state.days[d].flow !== 'spotting' ? 'bleed dim ' : ''}${on ? (pk ? 'per ' : layer === 'pain' && (S.state.days[d].pain || 0) >= 3 ? 'lay full ' : 'lay ') : ''}${d === T ? 'today ' : ''}${d > T ? 'future' : ''}` : dayClasses(d);
    const has = (k: string) => (' ' + cls + ' ').includes(' ' + k + ' ');
    const label = esc([d === T ? t('Aujourd\'hui') + ', ' + fmtLong(d) : fmtLong(d),
      has('bleed') ? (notPeriod(S.state, S.a, d) ? t('Saignement') : t('Règles')) : has('spot') ? t('Traces de sang') : !out && !layer && !S.calEdit && ongoing(S.state, S.a, d) ? (notPeriod(S.state, S.a, d) ? t('Saignement') : t('Règles')) : has('pred') ? (d === T ? t('Règles possibles') : t('Règles prévues')) : '',
      has('ovu') ? t('Ovulation estimée') : has('fert') ? t('Fenêtre fertile estimée') : '',
      on ? (layer === 'moods' ? shownMood(S.state.days[d].mood).map(moodLabel).join(', ') : layer === 'pain' ? `${t('Douleur')}, ${painLabel(S.state.days[d].pain || 0)}` : layers.find(([k]) => k === layer)![1]) : has('entry') ? t('Jour noté') : '', has('mom') ? plansOn(d).join(', ') : ''].filter(Boolean).join(', '));
    cells += out
      ? `<span class="cd out"></span>`
      : S.calEdit
        ? `<button class="cd${d === T ? ' today' : ''}${d > T ? ' future' : ''}${S.state.days[d]?.flow && S.state.days[d].flow !== 'spotting' ? ' on' : ''}" ${d > T ? 'disabled' : `data-a="cal-toggle" data-date="${d}"`} aria-pressed="${!!S.state.days[d]?.flow && S.state.days[d].flow !== 'spotting'}" aria-label="${label}">${Number(d.slice(8))}</button>`
        : `<button class="cd ${cls}${d === sel ? ' sel' : ''}" data-a="cal-sel" data-date="${d}" data-key="${d}" aria-pressed="${d === sel}" aria-label="${label}"${p >= 0.08 && !cls.includes('bleed') ? ` style="--p:${Math.round(p * 62)}%"` : ''}>${pk}${has('mom') ? '<i class="mo" aria-hidden="true"></i>' : ''}${Number(d.slice(8))}</button>`;
  }
  const a = S.a;
  const info: string[] = [], odd = noNext(S.state, a);
  // En retard : jamais une date déjà passée (0.166). Le retard se dit avec les mots de l'accueil.
  if (a.next && a.kind === 'normal' && !odd && a.late > 0) info.push(`<div class="row"><span class="sw pred"></span><span class="grow">${S.state.profile.mode === 'perimenopause' || settling(S.state, a) ? tn(a.daysSinceLast || 0, '{n} jour depuis tes dernières règles', '{n} jours depuis tes dernières règles') : `${t('Prochaines règles')}${colon()} ${tn(a.late, 'En retard de {n} jour par rapport à la fourchette', 'En retard de {n} jours par rapport à la fourchette').replace(/^./, (c) => c.toLowerCase())}`}</span></div>`);
  else if (a.next && a.kind === 'normal' && !odd) info.push(`<div class="row"><span class="sw pred"></span><span class="grow">${t('Début des prochaines règles')}${colon()} ${nextText(a).replace(/^./, (c) => c.toLowerCase())}</span></div>`);
  if (a.next && a.kind === 'pack') info.push(`<div class="row"><span class="sw pred"></span><span class="grow">${t('Saignement de pause attendu')}${colon()} ${nextText(a).replace(/^./, (c) => c.toLowerCase())}</span></div>`);
  if (a.fertile && !odd && a.fertile.to >= T) info.push(`<div class="row"><span class="sw fert"></span><span class="grow">${t('Fenêtre fertile estimée')}${colon()} ${fmtRange(a.fertile.from, a.fertile.to).replace(/^./, (c) => c.toLowerCase())}</span></div>`);
  const prev = addDays(first, -1).slice(0, 7);
  const next = addDays(first, 32).slice(0, 7);
  const seg = parts('calView', [['month', t('Mois')], ['year', t('Année')], ['next', t('À venir')]], t('Calendrier'));
  if (S.calView === 'year') return `${topBar(t('Calendrier'))}${seg}${yearView()}`;
  if (S.calView === 'next') return `${topBar(t('Calendrier'))}${seg}${comingUp(info)}`;
  return `${topBar(t('Calendrier'), '', m !== T.slice(0, 7) ? `<button class="chip glass" data-a="cal-today">${t('Aujourd\'hui')}</button>` : '')}
  ${seg}
  <section class="card glass">
    <div class="calhead"><button class="iconbtn" data-a="cal-go" data-same="cal-prev" data-m="${prev}" aria-label="${t('Mois précédent')}">${icon('left')}</button><h2>${fmtMonth(first)}</h2><button class="iconbtn" data-a="cal-go" data-same="cal-next" data-m="${next}" aria-label="${t('Mois suivant')}">${icon('right')}</button></div>
    ${S.calEdit ? `<p class="caledit-hint">${t('Touche chaque jour de saignement pour l\'ajouter ou l\'enlever.')} <button class="link" data-a="open" data-sheet="pastp">${t('Ajouter plusieurs mois d\'un coup')}</button></p>` : ''}
    <div class="cal${S.calEdit ? ' editing' : ''}" id="calgrid">${cells}</div>
    ${S.calEdit || layers.length < 2 ? '' : `<div class="chips scrollx cal-lay" role="group" aria-label="${t('Afficher dans le calendrier')}"><button class="chip sm" data-a="cal-lay" data-v="" aria-pressed="${!layer}">${t('Tout')}</button>${layers.map(([k, l]) => `<button class="chip sm" data-a="cal-lay" data-v="${esc(k)}" aria-pressed="${k === layer}">${k[1] === ':' ? pearl(k.slice(2), 22) : k === 'moods' ? pearl('happy', 22) : ''}${esc(l)}</button>`).join('')}</div>`}
    ${!S.calEdit && layer === 'moods' ? moodCount(m) : ''}
    ${S.calEdit ? '' : dayPeek(sel)}
    ${S.calEdit ? `<button class="btn" data-a="cal-edit" style="margin-top:12px">${t('Terminé')}</button>` : `<button class="btn soft caleditbtn" data-a="cal-edit">${icon('drop', 18)} ${bleedKey(S.state, a) ? t('Modifier mes saignements') : t('Modifier mes règles')}</button>`}
    <details class="callegend-d"${S.calEdit ? ' hidden' : ''}><summary>${t('Légende')}</summary><div class="callegend">
      <span><i class="sw bleed"></i>${bleedKey(S.state, a) ? t('Saignement noté') : t('Règles notées')}</span>${a.kind === 'pregnancy' || noWomb(S.state.profile) ? '' : `<span><i class="sw pred"></i>${t('Règles prévues : plus c\'est rose, plus c\'est probable')}</span>`}
      <span><i class="sw spot"></i>${t('Traces de sang')}</span><span class="k-entry"><i class="sw entry"></i>${t('Autre saisie')}</span>${anyPlan() ? `<span><i class="sw mo-k"></i>${t('Prévu ce jour-là')}</span>` : ''}
      ${S.state.settings.fertile && a.kind !== 'pregnancy' && !noWomb(S.state.profile) ? `<span><i class="sw fert"></i>${t('Fenêtre fertile estimée')}</span><span><i class="sw ovu"></i>${t('Ovulation estimée')}</span>` : ''}
    </div></details>
  </section>`;
});
/** « À venir » : ce qui est estimé, ce qui est prévu, ce qui se partage. */
function comingUp(info: string[]): string {
  const li = (sheet: string, ic: string, title: string, sub: string, extra = '') => `<button class="li" data-a="open" data-sheet="${sheet}" ${extra}>${objOr(sheet, ic)}<span class="lt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${icon('chev', 18, 'chev')}</button>`;
  const next = !!S.a.next && !noNext(S.state, S.a), mine = comingRem();
  return `${info.length ? `<section class="card glass comeup">${info.join('')}<button class="link" data-a="open" data-sheet="previsions">${t('Voir le détail')} ${icon('chev', 16)}</button></section>` : `<section class="card glass"><h3>${t('Pas de prévision pour l\'instant')}</h3><p class="muted" style="margin:0">${t('Tes rendez-vous et tes rappels restent ici.')}</p></section>`}
  <p class="section-title" role="heading" aria-level="2">${t('Prévu')}</p><section class="list glass">${mine.map(({ r, d }) => li('myrem', 'bell', esc(r.label), esc(fmtLong(d)))).join('')}${li('myrem', 'bell', t('Prévoir un rendez-vous ou un rappel'), '', `data-date="${today()}"`)}
    ${next ? li('moments', 'spark', t('Un événement prévu ?') + (isPlus() ? '' : ' ' + plusBadge()), t('Vacances, examen : tes règles tomberont-elles dessus ?')) : isPlus() && S.state.settings.moments?.some((m) => m.to >= today()) ? li('moments', 'spark', t('Mes moments'), '') : ''}</section>
  ${next ? `<p class="section-title" role="heading" aria-level="2">${t('Partager')}</p><section class="list glass">${li('ics', 'calendar', t('Ajouter à mon agenda'), t('Tes prochaines règles dans l\'agenda du téléphone'))}${li('partner', 'heart', t('Partager avec un ou une partenaire'), t('Un message que tu envoies toi-même'))}</section>` : ''}
  ${notYet() || noWomb(S.state.profile) ? '' : `<p class="section-title" role="heading" aria-level="2">${t('Avant')}</p><section class="list glass">${li('pastp', 'drop', t('Ajouter des règles passées'), '')}</section>`}`;
}
/** Le mois qui s'affiche, dit après une flèche. */
const tellMonth = () => tell(fmtMonth(S.month + '-01'));
on('cal-go', (el) => { S.month = el.dataset.m!; if (el.dataset.view) S.calView = 'month'; render(); tellMonth(); });
on('cal-today', () => { S.month = today().slice(0, 7); S.calSel = ''; render(); tellMonth(); });
// Toucher un jour le choisit (aperçu sous la grille) ; le toucher une deuxième fois ouvre sa fiche.
on('cal-sel', (el) => {
  const d = el.dataset.date!, T = today();
  if ((S.calSel || T) === d && d <= T) return openSheet({ type: 'day', date: d });
  S.calSel = d === T ? '' : d;
  render();
  // Le jour se lit déjà sur son bouton : ici, ce qui y est noté et ce que fait un deuxième appui.
  tell([readOut('.peek-h .small, .peek .pk, .peek-c .chip, .peek > p'), d <= T ? t('Touche encore ce jour pour l\'ouvrir.') : ''].filter(Boolean).join('. '));
});

/** Ce qu'on peut isoler dans le calendrier : la douleur et les signes les plus notés (12 derniers mois). */
function calLayers(): [string, string][] {
  const n: Record<string, number> = {}, from = addDays(today(), -365);
  let pain = 0;
  for (const d in S.state.days) if (d >= from) { const x = S.state.days[d]; if (x.pain) pain++; for (const k of symsOf(x)) n['s:' + k] = (n['s:' + k] || 0) + 1; for (const k of shownMood(x.mood)) n['m:' + k] = (n['m:' + k] || 0) + 1; }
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
const layerHas = (d: string, k: string) => { const x = S.state.days[d]; return !!x && (k === 'pain' ? (x.pain || 0) > 0 : k === 'moods' ? shownMood(x.mood).length > 0 : k[0] === 's' ? symsOf(x).includes(k.slice(2)) : !!x.mood?.includes(k.slice(2))); };
on('cal-lay', (el) => { S.calLayer = el.dataset.v || ''; render(); });

/** Jour du cycle pour une date passée ou future (estimation au-delà des prochaines règles). */
const cycleDayOf = (d: string) => {
  const a = S.a, T = today();
  if (d <= T || a.kind !== 'normal' || !a.next) return cycleDay(a, d, T);
  // Règles attendues : on continue de compter jusqu'à la fin de la fourchette, puis plus rien. Le numéro sautait de 30 à 3 du jour au lendemain (essai d'usage, 0.110).
  return d <= a.next.to ? diff(a.lastStart!, d) + 1 : null;
};

/** Aperçu du jour choisi : où il se situe dans le cycle et ce qui est noté. */
/** Sous pilule, anneau ou patch avec pause : la place dans la plaquette, pas un « jour du cycle » (0.121). */
function packLabel(d: string): string {
  const p = S.state.profile, k = packDayOf(p, d); if (!k) return '';
  return `<span class="small">${k.day > k.active ? t('Pause, jour {n}', { n: k.day - k.active }) : p.contra === 'pill' ? t('Comprimé {n} sur {m}', { n: k.day, m: k.active }) : t('Jour {n} sur {m}', { n: k.day, m: k.active })}</span>`;
}
function dayPeek(d: string): string {
  const s = S.state, a = S.a, T = today();
  const day = s.days[d] || {};
  const cls = dayClasses(d);
  const cd = a.kind === 'normal' || a.kind === 'pack' ? cycleDayOf(d) : null;
  const status: string[] = [];
  if (day.flow) status.push(`<span class="pk rose">${day.flow === 'spotting' ? t('Traces de sang') : notPeriod(S.state, S.a, d) ? t('Saignement · {f}', { f: flowLabel(day.flow).toLowerCase() }) : t('Règles · {f}', { f: flowLabel(day.flow).toLowerCase() })}</span>`);
  else if (ongoing(S.state, S.a, d)) status.push(`<span class="pk rose ghost">${notPeriod(S.state, S.a, d) ? t('Saignement') : t('Règles')}</span>`);
  else if (/\bpred\b/.test(cls)) status.push(`<span class="pk rose ghost">${t('Règles possibles')}${a.kind === 'normal' ? ` · ${odds(bleedChance(a, d))}` : ''}</span>`);
  if (/\bovu\b/.test(cls)) status.push(`<span class="pk lilac">${t('Ovulation estimée')}</span>`);
  else if (/\bfert\b/.test(cls)) status.push(`<span class="pk lilac ghost">${t('Fenêtre fertile estimée')}</span>`);
  for (const x of plansOn(d).slice(0, 3)) status.push(`<span class="pk plan">${esc(x)}</span>`);
  if (day.pill) status.push(`<span class="pk plan">${t('Pilule')}${colon()} ${(day.pill === 'taken' ? t('Prise') : t('Oubliée')).toLowerCase()}</span>`);
  const logged = [
    ...(day.sym || []).map((k) => pearl(k, 22) + esc(symLabel(k) + (day.symHi?.includes(k) ? ' ++' : ''))),
    ...(day.mood || []).map((k) => pearl(k, 22) + esc(moodLabel(k))),
    day.pain ? esc(t('Douleur {p}', { p: painLabel(day.pain).toLowerCase() })) : '',
    ...(day.tags || []).map(esc),
    day.hot ? esc(`${t('Bouffées de chaleur')}${colon()} ${day.hot}`) : '', day.night ? esc(t('Sueurs nocturnes')) : '', day.sleep ? pearl('lv-s' + day.sleep, 22) + esc(`${t('Sommeil')}${colon()} ${[t('Mauvais'), t('Moyen|sommeil'), t('Bon|sommeil')][day.sleep - 1].toLowerCase()}`) : '', day.sleepH ? esc(t('{n} h de sommeil', { n: fmtNum(day.sleepH) })) : '', day.bp?.length ? esc(`${t('Tension')}${colon()} ${day.bp[day.bp.length - 1].s}/${day.bp[day.bp.length - 1].d}`) : '', day.energy ? esc(`${t('Énergie')}${colon()} ${[t('Basse'), t('Moyenne'), t('Haute')][day.energy - 1].toLowerCase()}`) : '',
    day.temp ? esc(`${fmtNum(day.temp)} °C`) : '', day.lh ? esc(`${t('Test d\'ovulation')}${colon()} ${(day.lh === 'pos' ? t('Positif') : t('Négatif')).toLowerCase()}`) : '', day.ptest ? esc(`${t('Test de grossesse')}${colon()} ${(day.ptest === 'pos' ? t('Positif') : t('Négatif')).toLowerCase()}`) : '',
    ...(day.meds || []).map((k) => esc(medLabel(k))), day.sex && day.sex !== 'none' ? esc(t('Rapport|sexe')) : '',
  ].filter(Boolean);
  const more = logged.length > 6 ? `<span class="chip sm ghost">+${logged.length - 6}</span>` : '';
  const chips = logged.slice(0, 6).map((x) => `<span class="chip sm static">${x}</span>`).join('') + more;
  const note = day.note ? `<p class="small peek-note">« ${esc([...day.note].slice(0, 90).join(''))}${day.note.length > 90 ? '…' : ''} »</p>` : '';
  const empty = !day.flow && isEmptyDay(day);
  const action = d > T
    ? `<p class="small" style="margin:10px 0 0">${t('Prévision : tu pourras noter ce jour le moment venu.')}</p><button class="btn soft peek-btn" data-a="open" data-sheet="myrem" data-date="${d}">${icon('plus', 18)} ${t('Prévoir un rendez-vous ou un rappel')}</button>`
    : `<button class="btn ${empty ? '' : 'soft'} peek-btn" data-a="open" data-sheet="day" data-date="${d}">${empty ? `${icon('plus', 18)} ${t('Noter ce jour')}` : t('Voir et modifier')}</button>`;
  return `<div class="peek">
    <div class="peek-h"><b>${d === T ? t('Aujourd\'hui') : fmtLong(d)}</b>${a.kind === 'pack' && !(d < hormoSince(s.profile)) ? packLabel(d) : cd ? `<span class="small">${t('Jour {n} du cycle', { n: cd })}</span>` : ''}</div>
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
/** Contraception sans cycle : les jours de saignement mois par mois, puis les derniers saignements (0.123). */
function bleedCard(): string {
  const s = S.state, T = today(), n = bleedDays(s, T), ms = byMonth(s, T), max = Math.max(10, ...ms.map((x) => x.n)), xs = bleeds(s, '', T) /* tous, y compris avant la pose */, open = !!S.histBl || xs.length <= 5;
  const name = (d: string) => esc(fmtMon(d));
  return `<section class="card glass rhythm"><p class="eyebrow">${t('Tes saignements')}</p>
    <div class="rh-top"><b>${n}</b><span>${tn(n, 'jour de saignement ces 3 derniers mois', 'jours de saignement ces 3 derniers mois')}<em>${s.profile.mode === 'hormone' ? t('Pas de prévision pour l\'instant') : t('Pas de cycle à calculer avec ta contraception')}</em></span></div>
    <h3 class="rh-h">${t('Jours de saignement par mois')}</h3><div class="bars lab" aria-hidden="true">${ms.map((x) => `<div class="bar"><span>${x.n}</span><i style="height:${Math.max(3, (x.n / max) * 100)}%">${x.n ? '<em style="height:100%"></em>' : ''}</i><small>${name(x.m)}</small></div>`).join('')}</div><ul class="sr">${ms.map((x) => `<li>${esc(fmtMonth(x.m))}${colon()} ${tn(x.n, '{n} jour', '{n} jours')}</li>`).join('')}</ul></section>
  ${xs.length ? `<p class="section-title" role="heading" aria-level="2">${t('Mes saignements')}</p><section class="list glass">${xs.slice(0, open ? xs.length : 4).map((r) => { const pain = maxPain(s, r.start, r.end), fl = maxFlow(s, r); return `<div class="cyc"><div class="grow"><div class="row between"><b>${r.len > 1 ? (r.start.slice(0, 4) === T.slice(0, 4) ? fmtSpan(r.start, r.end) : `${fmtShort(r.start)} – ${fmtShort(r.end)}`) : fmtShort(r.start)}</b><span class="small">${tn(r.days.length, '{n} jour', '{n} jours')}</span></div><div class="small">${fl ? flowLabel(['spotting', 'light', 'medium', 'heavy', 'xheavy'][fl] as any) : t('Traces de sang')}${pain >= 3 ? ' · ' + t('Douleur forte') : ''}</div></div></div>`; }).join('')}${open ? '' : `<div class="center" style="padding:4px 0 12px"><button class="link" data-a="hist-bl">${t('Voir mes {n} saignements', { n: xs.length })}</button></div>`}</section>` : ''}`;
}
on('hist-bl', () => { S.histBl = true; render(); });
screen('history', () => {
  const s = S.state, nc = noCyc(S.state, S.a), a = nc ? beforeOnly(S.state, S.a) : S.a; // sans cycle : seuls ceux d'avant la contraception en restent
  const st = stats(s, a);
  const cs = a.cycles.slice(-12);
  // Enceinte ou après une naissance : il n'y a pas de cycles à montrer, mais il y a des notes.
  if (a.kind === 'pregnancy' || (!(nc ? Object.values(s.days).some((d) => d.flow) : a.periods.length) && ['pregnancy', 'postpartum'].includes(s.profile.mode))) {
    return `${topBar(t('Suivi'))}<section class="card glass"><h3>${t('Les cycles sont en pause')}</h3><p class="muted">${t('Ils réapparaîtront ici quand tes règles reviendront. En attendant, retrouve ce que tu notes.')}</p></section>${bpList(s)}${histTools(s, a)}`;
  }
  if (noWomb(s.profile) && !a.periods.length) return `${topBar(t('Suivi'))}<section class="card glass"><h3>${t('Tes notes restent ici')}</h3><p class="muted">${t('Pas de cycle à calculer dans ta situation. Retrouve ce que tu notes.')}</p></section>${histTools(s, a)}`;
  if (nc ? !Object.values(s.days).some((d) => d.flow) : !a.periods.length) {
    return `${topBar(t('Suivi'))}<section class="card glass"><h3>${t('Pas encore d\'historique')}</h3><p class="muted">${t('Tes cycles apparaîtront ici dès que tu auras noté tes règles.')}</p>${notYet() ? '' : `<button class="btn soft" data-a="open" data-sheet="pastp">${t('Ajouter des règles passées')}</button>`}${!s.demo && !Object.keys(s.days).length ? `<div class="center"><button class="link" data-a="demo-on">${t('Essayer avec des données de démonstration')}</button></div>` : ''}</section>${Object.keys(s.days).length ? histTools(s, a) : ''}`;
  }
  // Sous testostérone, quand les saignements s'arrêtent : l'écran n'attend pas de prochaines règles (0.166).
  const quiet = s.profile.mode === 'hormone' && (a.kind === 'suppressed' || a.lost || a.late > 0);
  const maxL = Math.max(40, ...cs.map((c) => c.length));
  const hPct = (L: number) => Math.max(12, ((L - 10) / (maxL - 10)) * 100);
  const bars = cs.map((c) => `<div class="bar ${c.flagged || c.excluded ? 'flag' : ''}${st.avgCycle && c.length < st.avgCycle ? ' low' : ''}" title="${c.length}"><span>${c.length}</span><i style="height:${hPct(c.length)}%"><em style="height:${(c.period.len / c.length) * 100}%"></em></i><small>${esc(fmtMon(c.start))}</small></div>`).join('');
  const avgLine = st.avgCycle ? `<div class="bavg" style="bottom:${(18 + hPct(st.avgCycle) * 0.92).toFixed(1)}px"></div>` : '';
  // « Ton rythme » : moyenne, régularité, et où se situent tes cycles par rapport aux repères habituels.
  const teen = isTeen(s, today());
  const lo = 15, hi = 50, pos = (v: number) => ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100;
  const nlo = 21, nhi = teen ? 45 : 35;
  const spread = st.min !== null && st.max !== null ? st.max - st.min : null;
  const since = hormoSince(s.profile), mixed = a.kind === 'pack' && cs.some((c) => c.start < since) && cs.some((c) => c.start >= since), pack = a.kind === 'pack' && cs.every((c) => c.start >= since) /* des cycles d'avant la contraception : ils restent les siens */, verdict = pack ? t('Le rythme de ta contraception, pas celui de ton cycle') : mixed ? '' /* avant et depuis la contraception : pas de verdict */ : spread === null || st.n < 3 ? t('Encore quelques cycles pour juger ta régularité') : spread <= 7 ? t('Cycles réguliers') : spread <= 9 ? t('Cycles un peu variables') : t('Cycles variables');
  const statsHtml = `<section class="card glass rhythm">
    <p class="eyebrow">${nc ? t('Avant ta contraception') : t('Ton rythme')}</p>
    ${st.avgCycle ? `<div class="rh-top"><b>${st.avgCycle}</b><span>${pack ? t('jours en moyenne entre deux saignements') : st.n >= 12 ? t('jours en moyenne, sur tes 12 derniers cycles') : t('jours en moyenne par cycle')}<em>${verdict}</em></span></div>` : a.cycleDay && a.kind !== 'suppressed' ? `<div class="rh-top"><b>${a.cycleDay}</b><span>${t('jours depuis le début du premier cycle suivi')}<em>${verdict}</em></span></div>` : ''}
    ${!pack && !mixed && st.min !== null && st.max !== null ? `<div class="rh-scale" role="img" aria-label="${st.min === st.max ? t('Ton cycle a duré {a} jours ; les repères habituels vont de {c} à {d} jours.', { a: st.min, c: nlo, d: nhi }) : t('Tes cycles vont de {a} à {b} jours ; les repères habituels vont de {c} à {d} jours.', { a: st.min, b: st.max, c: nlo, d: nhi })}">
      <i class="rh-norm" style="left:${pos(nlo)}%;width:${pos(nhi) - pos(nlo)}%"></i>
      <i class="rh-you" style="left:${pos(st.min)}%;width:${Math.max(2, pos(st.max) - pos(st.min))}%"></i>
      ${st.avgCycle ? `<i class="rh-avg" style="left:${pos(st.avgCycle)}%"></i>` : ''}
    </div>
    <div class="rh-leg"><span><i class="dot you"></i>${st.min === st.max ? t('Ton cycle : {a} j', { a: st.min }) : t('Tes cycles : {a} à {b} j', { a: st.min, b: st.max })}</span><span><i class="dot norm"></i>${t('Repères : {a} à {b} j', { a: nlo, b: nhi })}</span></div>` : ''}
    <div class="rh-mini">
      <div><b>${st.avgPeriod !== null ? fmtNum(st.avgPeriod) : '–'}</b><span>${t('jours de règles')}</span></div>
      <div><b>${a.cycles.length}</b><span>${tn(a.cycles.length, 'cycle complet', 'cycles complets')}</span></div>
      ${nc ? '' : `<div><b>${a.periods.length}</b><span>${tn(a.periods.length, 'règles notées', 'règles notées')}</span></div>`}
    </div>
    ${cs.length ? `<h3 class="rh-h">${t('Durée des derniers cycles')}</h3><div class="bars lab" aria-hidden="true">${avgLine}${bars}</div><ul class="sr">${cs.map((c) => `<li>${esc(t('Cycle commencé le {d} : {n} jours, dont {p} jours de règles.', { d: fmtShort(c.start), n: c.length, p: c.period.len }))}</li>`).join('')}</ul><p class="small bleg"><span><i class="dot rose"></i>${t('règles')}</span><span><i class="dot lilac"></i>${t('reste du cycle')}</span>${st.avgCycle ? `<span><i class="dash"></i>${t('moyenne|durée')}</span>` : ''}</p>` : ''}
  </section>`;
  const current = a.lastStart && !nc && !quiet ? `<div class="cyc"><div class="grow"><b>${t('Cycle en cours')}</b><div class="small">${t('Depuis le {d}', { d: fmtShort(a.lastStart) })} · ${tn(a.cycleDay || 0, '{n} jour', '{n} jours')}</div>${midLine(a.lastStart, '9999')}${midUndo(a.lastStart)}</div></div>` : '';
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
      <div class="row between"><b>${fmtShort(c.start)}</b><span class="small">${tn(c.length, '{n} jour', '{n} jours')}</span><button class="iconbtn cycfix" data-a="cal-fix" data-m="${(c.length < 21 ? c.next : c.start).slice(0, 7)}" aria-label="${t('Corriger dans le calendrier')}${colon()} ${fmtShort(c.start)}">${icon('calendar', 18)}</button></div>
      <div class="small">${tn(c.period.len, '{n} jour de règles', '{n} jours de règles')}${extra ? ' · ' + extra : ''}</div>${scoreLine(s, c.period)}
      <div class="track"><em style="width:${Math.min(100, (c.period.len / c.length) * 100)}%"></em></div>${flag}${midLine(c.start, c.next)}${midUndo(c.start)}</div></div>`;
  });
  // Courbe de température du cycle en cours (conception, ou si la température est notée).
  let tempChart = '';
  if (a.lastStart) {
    const pts: { i: number; t: number; d: string }[] = [];
    for (let d = a.lastStart, i = 0; d <= today(); d = addDays(d, 1), i++) if (typeof s.days[d]?.temp === 'number' && !tempOff(s.days[d])) pts.push({ i, t: s.days[d].temp!, d });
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
    let days = 0, nights = 0;
    for (let d = addDays(today(), -29); d <= today(); d = addDays(d, 1)) { const x = s.days[d]; if (x?.hot || x?.sym?.includes('hotflash')) days++; if (x?.night) nights++; }
    hot = `<section class="card glass"><h3>${t('30 derniers jours')}</h3><p class="muted" style="margin:0">${tn(days, '{n} jour avec des bouffées de chaleur', '{n} jours avec des bouffées de chaleur')} · ${tn(nights, '{n} nuit avec des sueurs', '{n} nuits avec des sueurs')}</p><p class="small">${t('Si ces symptômes te gênent, il existe des solutions : tu peux en parler à un ou une professionnelle de santé.')}</p><button class="link" data-a="open" data-sheet="perilog">${t('Mes signes, mois par mois')}</button></section>`;
  }
  const all = a.cycles.length, open = !!S.histAll || all <= 4, list = rows.slice(0, open ? rows.length : 3).join('');
  const now = !quiet && a.lastStart && a.kind === 'normal' && a.cycleDay !== null && a.cycleDay <= 60 && !a.lost ? necklaceCard(a.lastStart, a.center && a.center > today() ? a.center : addDays(today(), 1), t('Ton cycle en perles'), t('Depuis le {d}', { d: fmtShort(a.lastStart) })) : '';
  const T3 = histGroups(s, S.a), flags = consultFlags(s, S.a).length;
  const head = `${topBar(t('Suivi'))}${parts('hist', [['cycles', t('Cycles')], ['feel', t('Ressenti')], ['health', t('Santé')]], t('Suivi'))}${flags && S.hist !== 'health' ? `<button class="card glass alert hflag" data-a="open" data-sheet="consult"><span class="lt"><b>${tn(flags, '{n} point à signaler', '{n} points à signaler')}</b><small>${t('Quand consulter ?')}</small></span>${icon('chev', 18, 'chev')}</button>` : ''}`;
  if (S.hist === 'feel') return `${head}${habitsCard(s, a)}${painTrend(s, S.a)}${hot}${linksCard(s)}${tools(t('Regarder de plus près'), T3.feel)}`;
  if (S.hist === 'health') return `${head}${tools(t('Pour ma consultation'), T3.consult)}${tools(t('Garder une trace'), T3.track)}${bpList(s)}`;
  return `${head}
  ${changesCard(s, a)}
  ${now}
  ${nc || quiet ? bleedCard() : ''}${(nc || quiet) && !cs.length ? '' : statsHtml}
  ${(nc || quiet) && !all ? '' : `<p class="section-title" role="heading" aria-level="2">${nc ? t('Mes cycles d\'avant') : t('Mes cycles')}</p>
  <section class="list glass">${current}${list || `<div class="cyc small">${t('Le premier cycle complet apparaîtra après tes prochaines règles.')} <button class="link" data-a="open" data-sheet="pastp">${t('Ajouter des règles passées')}</button></div>`}${open ? '' : `<div class="center" style="padding:4px 0 12px"><button class="link" data-a="hist-all">${t('Voir mes {n} cycles', { n: all })}</button></div>`}</section>`}
  ${tempChart}${tools(t('Regarder de plus près'), T3.cycles)}`;
});
on('hist-all', () => { S.histAll = true; render(); });
/** Les outils qui lisent les notes, par partie. */
function histGroups(s: typeof S.state, a: typeof S.a) {
  const n = consultFlags(s, a).length, preg = s.profile.mode === 'pregnancy', cyc = a.periods.length > 0 && !preg, old = noCyc(s, a) ? natural(s, a).length >= 2 : cyc;
  const year = tool('year', 'spark', 'rose', t('Ton année en résumé'), '', false, `data-y="${recapYear() ?? Number(today().slice(0, 4))}"`);
  return {
    cycles: [...(cyc && old ? [tool('compare', 'history', 'lilac', t('Comparer mes cycles'))] : []), ...(cyc && !noCyc(s, a) ? [tool('review', 'spark', 'mint', t('Bilan du cycle'), '', true)] : []), year],
    feel: [...(s.profile.mode === 'perimenopause' ? [tool('perilog', 'temp', 'red', t('Ma périménopause'))] : []),
      tool('painlog', 'pulse', 'rose', t('Ma douleur')), ...(cyc ? [tool('pms', 'moon', 'lilac', cut(t('Avant mes règles')))] : []), tool('symstats', 'search', 'peach', t('Analyse par symptôme')), tool('trends', 'sun', 'gold', t('Courbes')), tool('links', 'heart', 'red', t('Ce qui va avec quoi'), '', true), tool('notes', 'note', 'gold', t('Mes notes'))],
    consult: [tool('consult', 'info', n ? 'red' : 'mint', t('Quand consulter ?'), n ? tn(n, '{n} point à signaler', '{n} points à signaler') : t('Rien à signaler')), tool('report', 'print', 'blue', t('Rapport'), t('À montrer ou en PDF')),
      tool('visits', 'file', 'gold', t('Carnet de consultation'), '', true), tool('point', 'note', 'gold', t('Faire le point')), ...(cyc && !preg ? [tool('beforeafter', 'pill', 'lilac', t('Avant / après'), '', true)] : [])],
    track: [tool('treat', 'pill', 'lilac', t('Mes traitements')), tool('prevention', 'shield', 'mint', t('Mes examens')), tool('bp', 'heart', 'red', t('Ma tension')), tool('health', 'heart', 'rose', t('Ma santé, en clair')), tool('alertlog', 'bell', 'grey', t('Journal des alertes'))],
  };
}
/** Sans cycle à montrer (grossesse, sans utérus, rien de noté) : tout sur une page. */
function histTools(s: typeof S.state, a: typeof S.a): string {
  const g = histGroups(s, a);
  return tools(t('Pour ma consultation'), g.consult) + tools(t('Regarder de plus près'), [...g.feel, ...g.cycles]) + tools(t('Garder une trace'), g.track);
}
function bpList(s: typeof S.state): string {
  const rows = Object.keys(s.days).filter((d) => s.days[d].bp?.length).sort().reverse().slice(0, 4).map((d) => { const b = s.days[d].bp!, x = b[b.length - 1]; return `<button class="li" data-a="open" data-sheet="bp"><span class="lt"><b>${x.s}/${x.d}</b><small>${fmtShort(d)}</small></span>${icon('chev', 18, 'chev')}</button>`; }).join('');
  return rows ? `<p class="section-title" role="heading" aria-level="2">${t('Ma tension')}</p><section class="list glass">${rows}</section>` : '';
}
/** Les deux liens les plus nets, en phrases (Nacre+). */
function linksCard(s: typeof S.state): string {
  if (!isPlus()) return '';
  const ls = findLinks(s); if (!ls.length) return '';
  return `<section class="card glass"><h3>${t('Ce qui va avec quoi')}</h3>${ls.slice(0, 2).map((l) => `<p class="lk-l">${linkLine(l)}</p>`).join('')}<p class="small">${t('Un lien dans tes notes, pas une cause prouvée.')}</p>${ls.length > 2 ? `<button class="link" data-a="open" data-sheet="links">${t('Tout voir ({n})', { n: ls.length })}</button>` : ''}</section>`;
}
on('cyc-excl', (el) => commit((s) => { s.cycles.excluded = [...new Set([...s.cycles.excluded, el.dataset.s!])]; }));
on('cyc-keep', (el) => commit((s) => { s.cycles.excluded = s.cycles.excluded.filter((x) => Math.abs(diff(x, el.dataset.s!)) > 3); s.cycles.kept = [...new Set([...s.cycles.kept, el.dataset.s!])]; }));
on('cyc-ok', (el) => commit((s) => { s.cycles.kept = [...new Set([...s.cycles.kept, el.dataset.s!])]; }));
void diff; void openSheet;

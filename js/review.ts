// Bilan du cycle (Nacre+) et compléments du rapport santé (0.20.0, nuit du 2026-12-21).
// Tout est calculé sur le téléphone à partir des saisies ; rien n'est envoyé.
import { isMeno } from './treat.ts';
import { pearlTop } from './glyphs.ts';
import { S, on, sheetView, commit } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { necklaceCard } from './necklace.ts';
import { t, tn, fmtDMs, fmtShort, fmtNum, colon } from './i18n.ts';
import { moodLabel, symLabel } from './labels.ts';
import { painTold, type Cycle } from './cycles.ts';
import { BLEED, shownMood, type State } from './model.ts';
import { consultFlags } from './insights.ts';
import { hasCond, healthQuestion } from './health.ts';
import { isPlus, plusLock, plusBadge } from './plus.ts';
import { bornQuestions } from './afterborn.ts';

/* ---------- Ce qu'on retient d'un cycle ---------- */
interface Sum { c: Cycle; logged: number; pain: number; strong: number; heavy: number; sym: Record<string, number>; mood: Record<string, number>; sleep: number | null; notes: number; spotting: number }
function summarize(s: State, c: Cycle): Sum {
  const out: Sum = { c, logged: 0, pain: 0, strong: 0, heavy: 0, sym: {}, mood: {}, sleep: null, notes: 0, spotting: 0 };
  let sl = 0, sn = 0;
  for (let d = c.start; d < c.next; d = addDays(d, 1)) {
    const x = s.days[d];
    if (!x) continue;
    out.logged++;
    if (x.pain) { out.pain++; if (x.pain >= 3) out.strong++; }
    if (x.flow === 'heavy' || x.flow === 'xheavy') out.heavy++;
    if (x.flow === 'spotting' && !(d >= c.period.start && d <= c.period.end)) out.spotting++;
    for (const k of x.sym || []) out.sym[k] = (out.sym[k] || 0) + 1;
    for (const k of shownMood(x.mood)) out.mood[k] = (out.mood[k] || 0) + 1;
    if (x.sleepH) { sl += x.sleepH; sn++; }
    if (x.note) out.notes++;
  }
  out.sleep = sn >= 5 ? Math.round((sl / sn) * 10) / 10 : null;
  return out;
}
const top = (r: Record<string, number>, n = 3) => Object.entries(r).sort((a, b) => b[1] - a[1]).slice(0, n);

function reviewHtml(s: State, idx: number) {
  const cs = S.a.cycles;
  const c = cs[idx];
  const cur = summarize(s, c);
  const prev = idx > 0 ? summarize(s, cs[idx - 1]) : null;
  const others = cs.slice(Math.max(0, idx - 6), idx).filter((x) => !x.excluded && !x.flagged);
  const avg = others.length ? Math.round(others.reduce((p, x) => p + x.length, 0) / others.length) : null;
  const changes: string[] = [];
  if (avg !== null) {
    const d = c.length - avg;
    changes.push(Math.abs(d) <= 2 ? t('Durée dans tes habitudes ({n} jours, moyenne {m}).', { n: c.length, m: avg }) : d > 0 ? t('Cycle plus long que d\'habitude : {n} jours au lieu de {m} en moyenne.', { n: c.length, m: avg }) : t('Cycle plus court que d\'habitude : {n} jours au lieu de {m} en moyenne.', { n: c.length, m: avg }));
  }
  if (prev) {
    const pc = cs[idx - 1], both = painTold(s.days, c.start, addDays(c.next, -1)) && painTold(s.days, pc.start, addDays(pc.next, -1));
    if (both && cur.strong > prev.strong + 1) changes.push(t('Plus de jours de douleur forte que le cycle précédent ({a} contre {b}).', { a: cur.strong, b: prev.strong }));
    else if (both && prev.strong > cur.strong + 1) changes.push(t('Moins de jours de douleur forte que le cycle précédent ({a} contre {b}).', { a: cur.strong, b: prev.strong }));
    const newSym = top(cur.sym, 5).filter(([k]) => !prev.sym[k]).map(([k]) => symLabel(k));
    if (newSym.length) changes.push(t('Nouveau ce cycle-ci : {l}.', { l: newSym.join(', ') }));
    const gone = top(prev.sym, 5).filter(([k]) => !cur.sym[k]).map(([k]) => symLabel(k));
    if (gone.length) changes.push(t('Pas noté ce cycle-ci, contrairement au précédent : {l}.', { l: gone.join(', ') }));
  }
  if (cur.spotting >= 2) changes.push(tn(cur.spotting, 'Traces de sang en dehors des règles : {n} jour.', 'Traces de sang en dehors des règles : {n} jours.'));
  const tiles = [
    [String(c.length), t('jours de cycle')],
    [String(c.period.len), t('jours de règles')],
    [painTold(s.days, c.start, addDays(c.next, -1)) ? String(cur.pain) : '–', t('jours avec douleur')],
    cur.sleep !== null ? [fmtNum(cur.sleep), t('h de sommeil en moyenne')] : [painTold(s.days, c.start, addDays(c.next, -1)) ? String(cur.strong) : '–', t('jours de douleur forte')],
  ];
  const sy = top(cur.sym), mo = top(cur.mood);
  return `<p class="muted" style="margin-top:4px">${t('Du {a} au {b}', { a: fmtDMs(c.start), b: fmtDMs(addDays(c.next, -1)) })} · ${tn(cur.logged, '{n} jour noté', '{n} jours notés')}</p>
  <div class="stats" style="margin-top:12px">${tiles.map(([v, l]) => `<div class="stat glass"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
  ${c.length <= 60 ? necklaceCard(c.start, c.next, t('Ton cycle en perles'), '').replace('<p class="eyebrow"></p>', '').replace('card glass', 'card glass rv-nk') : ''}
  ${changes.length ? `<section class="card glass" style="margin-top:12px"><h3>${t('Ce qui a changé')}</h3><ul class="rvl">${changes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
  ${sy.length ? `<section class="card glass"><h3>${t('Ce qui est revenu le plus')}</h3><div class="pgrid" style="margin-top:10px">${sy.map(([k, n]) => pearlTop(k, esc(symLabel(k)), n)).join('')}${mo.map(([k, n]) => pearlTop(k, esc(moodLabel(k)), n)).join('')}</div></section>` : ''}
  ${c.flagged ? `<p class="small">${t('Ce cycle a une durée inhabituelle : une saisie a peut-être été oubliée.')}</p>` : ''}`;
}

sheetView('review', (sh) => {
  const cs = S.a.cycles;
  if (!isPlus()) return `<h2>${t('Bilan du cycle')}</h2>${plusLock(t('Bilan du cycle'), t('À la fin de chaque cycle : ce qui a changé, ce qui revient'))}<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  if (!cs.length) return `<h2>${t('Bilan du cycle')}</h2><p class="muted">${t('Le premier bilan arrivera à la fin de ton premier cycle complet.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const idx = sh.i !== undefined ? Number(sh.i) : cs.length - 1;
  return `<div class="row between"><button class="iconbtn sm" data-a="rv-step" data-v="${idx - 1}" ${idx <= 0 ? 'disabled' : ''} aria-label="${t('Cycle précédent')}">${icon('left', 18)}</button>
    <h2 style="margin:0">${t('Bilan du cycle')}</h2>
    <button class="iconbtn sm" data-a="rv-step" data-v="${idx + 1}" ${idx >= cs.length - 1 ? 'disabled' : ''} aria-label="${t('Cycle suivant')}">${icon('right', 18)}</button></div>
  ${reviewHtml(S.state, idx)}
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});
on('rv-step', (el) => { const sh = S.sheets[S.sheets.length - 1]; sh.i = el.dataset.v; commit(() => {}); });

/** Carte de l'accueil, les 5 premiers jours d'un nouveau cycle (Nacre+ seulement : pas de publicité pour l'offre sur l'accueil). */
export function reviewCard(s: State): string {
  const a = S.a;
  if (!isPlus() || a.kind !== 'normal' || !a.cycles.length || a.cycleDay === null || a.cycleDay > 5) return '';
  const c = a.cycles[a.cycles.length - 1];
  if (s.settings.reviewSeen === c.start || c.flagged || c.excluded) return '';
  if (c.next !== a.lastStart) return ''; // entre ce cycle et aujourd'hui, il y a eu autre chose (grossesse, naissance) : « ton cycle est terminé » tomberait mal
  return `<section class="card glass rvcard"><div class="row between"><p class="eyebrow" style="margin:0">${t('Bilan du cycle')} ${plusBadge()}</p><button class="iconbtn sm" data-a="rv-hide" data-v="${c.start}" aria-label="${t('Masquer')}">${icon('close', 16)}</button></div>
    <p style="margin:6px 0 10px">${t('Ton cycle du {d} est terminé : {n} jours. Regarde ce qui a changé.', { d: fmtDMs(c.start), n: c.length })}</p>
    <button class="btn soft sm" data-a="open" data-sheet="review">${t('Voir le bilan')}</button></section>`;
}
on('rv-hide', (el) => commit((s) => { s.settings.reviewSeen = el.dataset.v; }));

/* ---------- Rapport santé : questions à poser (gratuit) et compléments Nacre+ ---------- */
/** Le rapport ouvert depuis un rendez-vous à venir : les questions écrites pour ce rendez-vous, pas encore cochées. */
function ownQuestions(): string[] {
  const id = S.sheets.filter((x) => x.type === 'visit').pop()?.id, v = (S.state.settings.visits || []).find((x) => x.id === id && x.date >= today());
  return v ? [...new Set(v.q.filter((x) => !x.ok && x.x.trim()).map((x) => x.x.trim()))] : [];
}
export function reportQuestions(): string {
  const flat = (x: string) => x.replace(/\s+/g, ' '), own = ownQuestions(), seen = own.map(flat), sug = suggestedQuestions().filter((x) => !seen.includes(flat(x))), list = (h: string, xs: string[]) => (xs.length ? `<h2>${h}</h2><ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  if (own.length) return list(t('Mes questions'), own) + list(t('Questions possibles'), sug);
  return !suggestedQuestions().length ? '' : `<h2>${t('Questions possibles')}</h2><ul>${suggestedQuestions().map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
}
/** Questions proposées d'après ce qui est noté (utilisées par le rapport et le carnet de consultation). */
export function suggestedQuestions(): string[] {
  const fl = consultFlags(S.state, S.a);
  const q: string[] = fl.map((f) => {
    // Une alerte urgente demande un appel, pas une question à garder pour plus tard.
    if (f.urgent) return '';
    if (f.id === 'ptest') return t('Mon test de grossesse est positif : quelles sont les prochaines étapes ?');
    if (S.a.ptest) return '';
    if (f.id === 'afterTest') return t('J\'ai saigné après un test de grossesse positif : faut-il un contrôle ?');
    if (f.id === 'A10') return t('J\'ai saigné après plus d\'un an sans règles : quels examens faire ?');
    if (f.id === 'A14') return t('Je n\'ai pas saigné pendant ma pause, après un oubli : que faut-il vérifier ?');
    if (f.id === 'mid') return t('Je saigne entre les règles avec ma contraception : à quoi est-ce dû, et que faire ?');
    if (f.id === 'A6') return t('Mes règles ont du retard : que faut-il vérifier ?');
    if (f.id === 'A3') return t('Mes cycles sont irréguliers : faut-il chercher une cause ?');
    if (f.title === t('Saignement long')) return t('Mes saignements durent longtemps avec ma contraception : faut-il vérifier quelque chose, et que peut-on faire ?');
    if (f.id === 'bp') return t('Ma tension est élevée : que faut-il vérifier ?');
    if (f.id === 'A17' && f.page === 'hormone') return t('Je saigne à nouveau après plusieurs mois sans saignement : que faut-il vérifier ?');
    switch (f.page) {
      case 'endometriosis': if (hasCond('endo', 'adeno')) return healthQuestion('endo', 'adeno'); return t('J\'ai noté des douleurs particulières (voir la partie Douleur) : à quoi peuvent-elles être dues, et quels examens faire ?');
      case 'pain': if (hasCond('endo', 'adeno', 'fibroid')) return healthQuestion('endo', 'adeno', 'fibroid'); return t('Mes douleurs de règles sont fortes : est-ce que ça mérite un bilan (endométriose, adénomyose) ? Quels traitements essayer ?');
      case 'heavy': return t('Mes règles sont abondantes ou j\'ai des saignements entre les règles : faut-il vérifier mon taux de fer ou faire une échographie ?');
      case 'pcos': if (hasCond('pcos', 'thyroid')) return healthQuestion('pcos', 'thyroid'); return t('Mes cycles sont très courts ou très longs : faut-il chercher une cause (thyroïde, SOPK, autre) ?');
      case 'peri': return t('Mes cycles changent beaucoup : est-ce la périménopause, et faut-il vérifier autre chose ?');
      case 'late': return t('Je n\'ai plus mes règles depuis plus de 3 mois : quels examens faire ?');
      case 'mood': if (hasCond('pmdd')) return healthQuestion('pmdd'); return t('Mon humeur chute avant mes règles chaque cycle : est-ce un syndrome prémenstruel ou un trouble dysphorique prémenstruel ? Que peut-on faire ?');
      default: return f.title;
    }
  });
  // Traitement de la ménopause : la question du rendez-vous, et celle des migraines avec aura si elles sont dites.
  const hrt = (S.state.settings.treat || []).some((x) => (!x.to || x.to >= today()) && isMeno(x.name));
  // Migraines notées sous pilule, patch ou anneau : la question du rendez-vous.
  if (['pill', 'patch', 'ring'].includes(S.state.profile.contra) && !S.a.ptest && (hasCond('aura') || hasCond('migraine') || Object.keys(S.state.days).filter((d) => d > addDays(today(), -120) && S.state.days[d].sym?.includes('migraine')).length >= 2)) q.push(t('J\'ai des migraines : ma contraception me convient-elle ?'));
  if (S.state.profile.mode === 'perimenopause' && !S.a.ptest && S.a.kind !== 'pregnancy') {
    if (hrt && hasCond('aura')) q.push(t('J\'ai des migraines avec aura : mon traitement de la ménopause (type, dose, patch ou comprimé) me convient-il ?'));
    else if (hrt) q.push(t('Mon traitement de la ménopause : est-il toujours adapté, à quelle dose, et jusqu\'à quand ?'));
    else q.push(t('Périménopause : que peut-on faire si des signes me gênent, avec ou sans hormones ?'));
  }
  // Fibrome, trouble de la coagulation ou manque de fer déjà déclarés : la question du suivi, en plus de celle sur le fer et l'échographie.
  { const k = ['fibroid', 'bleed', 'anemia'].find((x) => hasCond(x)); if (k && !S.a.ptest && fl.some((f) => f.page === 'heavy' && !f.urgent)) q.push(healthQuestion(k)); }
  if (S.state.profile.contra !== 'none' && S.a.kind !== 'pregnancy' && !S.a.ptest) q.push(t('Ma contraception actuelle est-elle toujours la plus adaptée pour moi ?'));
  q.push(...bornQuestions());
  return [...new Set(q.filter(Boolean))];
}
export function reportPlus(): string {
  if (!isPlus()) return '';
  const s = S.state, a = S.a;
  const cs = a.cycles.slice(-12);
  if (cs.length < 2) return '';
  // Courbe de la durée des cycles (imprimable : SVG simple, noir et rose).
  // Un très long intervalle non compté dans les moyennes (« * » ou « ** » dans le tableau) écraserait toute la courbe : il n'y est pas tracé, et c'est dit dessous.
  const kept = cs.filter((c) => !(c.length > 120 && (c.excluded || c.flagged))), dr = kept.length > 1 ? kept : cs;
  const W = 520, H = 120, max = Math.max(40, ...dr.map((c) => c.length)), min = Math.min(20, ...dr.map((c) => c.length));
  const x = (i: number) => 30 + (i / (dr.length - 1)) * (W - 50);
  const y = (v: number) => H - 20 - ((v - min) / (max - min)) * (H - 34);
  const pts = dr.map((c, i) => `${x(i).toFixed(1)},${y(c.length).toFixed(1)}`).join(' ');
  const chart = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:520px" role="img" aria-label="${esc(t('Durée de tes {n} derniers cycles : {l} jours.', { n: dr.length, l: dr.map((c) => c.length).join(', ') }))}">
    ${[21, 28, 35].filter((v) => v >= min && v <= max && (max - min <= 60 || v === 28)).map((v) => `<line x1="30" x2="${W - 20}" y1="${y(v)}" y2="${y(v)}" stroke="#ccc" stroke-dasharray="3 3"/><text x="4" y="${y(v) + 3}" font-size="9" fill="#777">${esc(t('{n} j', { n: v }))}</text>`).join('')}
    <polyline points="${pts}" fill="none" stroke="#CF6585" stroke-width="2"/>
    ${dr.map((c, i) => `<circle cx="${x(i)}" cy="${y(c.length)}" r="3" fill="#CF6585"/><text x="${x(i)}" y="${H - 4}" font-size="8" fill="#777" text-anchor="middle">${esc(fmtDMs(c.start))}</text>`).join('')}</svg>`;
  // Symptômes par moment du cycle : part des cycles où le symptôme apparaît pendant les règles / avant les règles / le reste du temps.
  const counts: Record<string, [number, number, number]> = {};
  for (const c of cs) {
    const seen: Record<string, [boolean, boolean, boolean]> = {};
    for (let d = c.start; d < c.next; d = addDays(d, 1)) {
      const zone = d <= c.period.end ? 0 : diff(d, c.next) <= 7 ? 1 : 2;
      for (const k of s.days[d]?.sym || []) { seen[k] = seen[k] || [false, false, false]; seen[k][zone] = true; }
    }
    for (const k in seen) { counts[k] = counts[k] || [0, 0, 0]; seen[k].forEach((v, z) => { if (v) counts[k][z]++; }); }
  }
  const rows = Object.entries(counts).sort((p, q) => q[1][0] + q[1][1] + q[1][2] - (p[1][0] + p[1][1] + p[1][2])).slice(0, 8)
    .map(([k, v]) => `<tr><td>${esc(symLabel(k))}</td>${v.map((n) => `<td>${n} / ${cs.length}</td>`).join('')}</tr>`).join('');
  let heavyDays = 0, painDays = 0, strong = 0;
  for (const c of cs) for (let d = c.start; d < c.next; d = addDays(d, 1)) { const x2 = s.days[d]; if (x2?.flow === 'heavy' || x2?.flow === 'xheavy') heavyDays++; if (x2?.pain) { painDays++; if (x2.pain >= 3) strong++; } }
  const told = cs.some((c) => painTold(s.days, c.start, addDays(c.next, -1)));
  const bleed = cs.reduce((p, c) => p + c.period.days.filter((d) => BLEED.includes(s.days[d]?.flow as any)).length, 0);
  return `<h2>${t('Durée des cycles')}</h2>${chart}${dr.length < cs.length ? `<p class="small">${t('Intervalles de plus de 120 jours non comptés dans les moyennes : ils sont dans le tableau des cycles, pas sur cette courbe.')}</p>` : ''}
  <h2>${t('Symptômes selon le moment du cycle')}</h2>
  <p style="font-size:9pt">${t('Nombre de cycles où le symptôme a été noté au moins une fois.')}</p>
  <table><thead><tr><th>${t('Symptôme')}</th><th>${t('Pendant les règles')}</th><th>${t('7 jours avant')}</th><th>${t('Reste du cycle')}</th></tr></thead><tbody>${rows || `<tr><td colspan="4">–</td></tr>`}</tbody></table>
  <h2>${t('Sur ces {n} cycles', { n: cs.length })}</h2>
  <p>${t('Jours de saignement')}${colon()} ${bleed} · ${t('Jours de flux abondant')}${colon()} ${heavyDays} · ${t('Jours avec douleur')}${colon()} ${told ? `${painDays} (${t('dont forte')}${colon()} ${strong})` : '–'}</p>
  <p style="font-size:9pt">${t('Période couverte : du {a} au {b}.', { a: fmtShort(cs[0].start), b: fmtShort(addDays(cs[cs.length - 1].next, -1)) })}</p>`;
}

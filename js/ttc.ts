// « Mes essais » (0.102, gratuit) : le cycle en cours vu pour une grossesse souhaitée. Des repères, jamais un reproche ni une promesse.
import { S, on, onInput, onLock, render, sheetView, commit } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, tn, fmtDM, fmtMY, fmtRange, fmtShort, colon } from './i18n.ts';
import { getAge, type Analysis } from './cycles.ts';
import { ovuKnown } from './when.ts';
import { articleTitle } from './library.ts';
import type { State } from './model.ts';
import { ovuClash, ovuNote } from './tempsay.ts';

const had = (s: State, d: string) => s.days[d]?.sex === 'unprotected';
const monthsBetween = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
/** Quand demander un bilan : 12 mois d'essais, 6 à partir de 35 ans (ameli) ; tout de suite avec des cycles très irréguliers. */
/** Depuis quand, hors grossesse : après une grossesse terminée, le compte d'avant ne vaut plus, on redemande. */
export const ttcFrom = (s: State): string | undefined => { const end = [s.profile.pregEnd, s.profile.birth].filter((x): x is string => !!x).sort().pop(); return s.settings.ttc && end && s.settings.ttc < end.slice(0, 7) ? undefined : s.settings.ttc; };
export function whenToAsk(s: State, T: string): 'now' | 'soon' | null {
  const p = s.profile, age = getAge(s, T);
  if (ttcFrom(s) && monthsBetween(ttcFrom(s), T) >= (age === null || age < 35 ? 12 : age >= 40 ? 0 : 6)) return 'now';
  return p.irregular || S.a?.wide ? 'soon' : null;
}
/** Une ligne de jours : règles, fenêtre estimée, rapports, glaire fertile, test d'ovulation, montée de température. */
function strip(s: State, start: string, end: string, win: { from: string; to: string } | null, T: string) {
  let out = '';
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const x = s.days[d], n = diff(start, d) + 1, cls = [x?.flow && x.flow !== 'spotting' ? 'p' : '', win && d >= win.from && d <= win.to ? 'f' : '', d === T ? 't' : '', d > T ? 'z' : ''].filter(Boolean).join(' ');
    out += `<i class="${cls}"><em>${n % 5 === 0 || n === 1 ? n : ''}</em>${had(s, d) ? '<b class="h"></b>' : ''}${x?.lh === 'pos' ? '<b class="l"></b>' : ''}${x?.mucus === 'eggwhite' || x?.mucus === 'watery' ? '<b class="m"></b>' : ''}</i>`;
  }
  return out;
}
sheetView('ttc', () => {
  const s = S.state, a: Analysis = S.a, T = today(), since = ttcFrom(s), w = a.kind === 'normal' ? a.fertile : null;
  const ask = whenToAsk(s, T), m = since ? monthsBetween(since, T) : 0;
  const end = a.lastStart ? [addDays(a.lastStart, Math.max(a.len || 28, 21) - 1), T].sort()[1] : null, len = end && a.lastStart ? diff(a.lastStart, end) : 0;
  const inWin = w ? Array.from({ length: diff(w.from, w.to) + 1 }, (_, i) => addDays(w.from, i)).filter((d) => d <= T && had(s, d)).length : 0;
  const art = (k: string) => (articleTitle(k) ? `<button class="li" data-a="art-open" data-page="${k}">${icon('book')}<span class="lt"><b>${esc(articleTitle(k))}</b></span>${icon('chev', 18, 'chev')}</button>` : '');
  const clash = ovuClash(s, a) ? ovuNote(s, a) : '', say = !w || clash ? '' : T < w.from ? t('Ta fenêtre fertile estimée commence dans {n} jours.', { n: diff(T, w.from) }) : T <= w.to ? t('Tu es dans ta fenêtre fertile estimée.') : t('Ta fenêtre fertile estimée est passée pour ce cycle.');
  // Cycles passés où l'ovulation peut être située : ce qui a été noté, sans note ni score.
  const past = a.cycles.filter((c) => (!since || c.next > since + '-01') && ovuKnown(s, c)).slice(-6).reverse().map((c) => { let h = 0, l = ''; for (let d = c.start; d < c.next; d = addDays(d, 1)) { if (had(s, d)) h++; if (s.days[d]?.lh === 'pos' && !l) l = d; } return `<div class="li"><span class="lt"><b>${fmtDM(c.start)} · ${tn(c.length, '{n} jour', '{n} jours')}</b><small>${[h ? tn(h, '{n} jour avec rapport', '{n} jours avec rapport') : '', l ? t('test positif au jour {n}', { n: diff(c.start, l) + 1 }) : ''].filter(Boolean).join(' · ') || t('Rien de noté')}</small></span></div>`; }).join('');
  return `<h2>${t('Mes essais')}</h2>
    ${since ? `<p class="muted">${m < 1 ? t('Depuis ce mois-ci.') : tn(m, 'Depuis {n} mois.|un', 'Depuis {n} mois.')} <button class="link" data-a="ttc-clear">${t('Changer')}</button></p>` : `<div class="card glass"><label class="lab" for="ttc-d" style="margin-top:0">${since === undefined && s.settings.ttc ? t('Depuis quel mois essaies-tu de nouveau ?') : t('Depuis quel mois essaies-tu ?')}</label><input class="field" type="month" id="ttc-d" placeholder="2026-09" max="${T.slice(0, 7)}" data-in="ttc-d" data-on="change"><p class="small" style="margin:8px 0 0">${t('Facultatif : Nacre te dira quand demander un avis.')}</p></div>`}
    ${a.ptest ? `<section class="card glass alert info"><b>${t('Ton test est positif')}</b><p class="small" style="margin:4px 0 8px">${t('Pour suivre ta grossesse semaine par semaine, choisis « Je suis enceinte » dans « Ma situation ».')}</p><button class="link" data-a="open" data-sheet="mode">${t('Ma situation')}</button></section>` : ask === 'now' ? `<section class="card glass alert info"><b>${t('C\'est le bon moment pour demander un bilan')}</b><p class="small" style="margin:4px 0 8px">${t('Rien ne dit qu\'il y a un problème. Un bilan pour les deux partenaires permet de comprendre et de ne pas perdre de temps.')}</p><button class="link" data-a="art-open" data-page="fertilitycheck">${t('Le bilan de fertilité')}</button></section>`
      : ask === 'soon' ? `<section class="card glass alert info"><b>${t('Avec des cycles irréguliers, n\'attends pas un an')}</b><p class="small" style="margin:4px 0 0">${t('L\'ovulation est plus difficile à repérer. Parles-en dès maintenant à une sage-femme ou à un ou une médecin.')}</p></section>` : ''}
    ${a.ptest ? '' : end && a.kind === 'normal' && a.lastStart ? `<section class="card glass"><p class="eyebrow">${t('Ce cycle')}</p><h3>${say || t('Jour {n} du cycle', { n: a.cycleDay! })}</h3>${w ? `<p class="small">${t('Fenêtre fertile estimée : {r}', { r: fmtRange(w.from, w.to).replace(/^./, (c) => c.toLowerCase()) })}</p>` : ''}
      ${clash ? `<p class="small">${clash}</p>` : ''}<div class="ttcs" style="--n:${len + 1}" role="img" aria-label="${[t('Frise du cycle : {n} jours avec rapport notés dans la fenêtre fertile.', { n: inWin }), w ? t('Fenêtre fertile estimée : {r}', { r: fmtRange(w.from, w.to) }) : '', a.lhPositive ? `${t('Test d\'ovulation positif')}${colon()} ${fmtDM(a.lhPositive)}` : ''].filter(Boolean).join('. ')}">${strip(s, a.lastStart, end, w, T)}</div>
      <div class="ttcl"><span><b class="kp"></b>${t('Règles')}</span><span><b class="kf"></b>${t('Fenêtre fertile estimée')}</span><span><b class="h"></b>${t('Rapport non protégé')}</span><span><b class="l"></b>${t('Test d\'ovulation positif')}</span><span><b class="m"></b>${t('Glaire fertile')}</span></div>
      <p class="small">${t('Un rapport tous les 2 à 3 jours pendant tout le cycle suffit. Pas besoin de viser le jour exact.')}</p>
      <button class="btn soft" data-a="open" data-sheet="day" data-date="${T}">${icon('plus', 18)} ${t('Noter ma journée')}</button></section>
      ${a.center ? `<section class="card glass"><b>${t('Quand faire un test ?')}</b><p class="small" style="margin:4px 0 0">${a.late > 0 ? t('Dès maintenant : tes règles sont en retard.') : t('Il est fiable à partir du jour où tes règles sont attendues, vers le {d}. Plus tôt, un résultat négatif peut être faux.', { d: fmtDM(a.wide && a.next ? a.next.to : a.center) })}</p></section>` : ''}`
      : `<p class="muted">${t('Note le premier jour de tes prochaines règles : la frise du cycle apparaîtra ici.')}</p>`}
    ${past ? `<p class="section-title" role="heading" aria-level="3">${t('Cycles précédents')}</p><section class="list glass">${past}</section>` : ''}
    <p class="section-title" role="heading" aria-level="3">${t('Pour aller plus loin')}</p><section class="list glass">${['preconception', 'ovtests', 'bbt', 'malefertility', 'fertilitycheck', 'ivf', 'infertmind'].map(art).join('')}</section>
    <p class="small">${t('Si les essais pèsent sur ton moral ou ton couple, tu peux en parler. Tu peux aussi faire une pause dans le suivi quand tu veux.')}</p>`;
});
onInput('ttc-d', (el) => { const v = (el as HTMLInputElement).value; if (/^\d{4}-(0[1-9]|1[0-2])$/.test(v) && v >= '2000-01' && v <= today().slice(0, 7)) commit((s) => { s.settings.ttc = v; }); });
on('ttc-clear', () => commit((s) => { delete s.settings.ttc; }));
/** Carte de l'accueil en mode conception. */
export const ttcCard = (s: State, a: Analysis): string => (s.profile.mode === 'conception' && !a.ptest
  ? `<button class="card glass selfcare" data-a="open" data-sheet="ttc"><span class="bdot" aria-hidden="true"></span><span class="lt"><b>${t('Mes essais')}</b><small>${whenToAsk(s, a.today) === 'now' ? t('C\'est le bon moment pour demander un bilan') : ttcFrom(s) ? t('Depuis {d}', { d: fmtMY(s.settings.ttc + '-01') }) : t('Ce cycle, en un coup d\'œil')}</small></span>${icon('chev', 18, 'chev')}</button>` : '');

/** Les rapports sexuels n'entrent dans le rapport de consultation que si la personne le demande. */
let withSex = false;
onLock(() => { withSex = false; });
/** À chaque ouverture du rapport, le choix repart de zéro. */
export const repSexOff = () => { withSex = false; };
on('rep-sex', () => { withSex = !withSex; render(); });
const canSex = (s: State) => s.profile.mode === 'conception' && s.settings.show.sex && Object.values(s.days).some((d) => d.sex === 'unprotected');
export const repSexHtml = (s: State): string => (canSex(s) ? `<div class="chips" style="margin:12px 0 0"><button class="chip" data-a="rep-sex" aria-pressed="${withSex}">${t('Inclure mes rapports notés')}</button></div>` : '');
/** Rapport de consultation, en essayant d'avoir un bébé : ce que la personne qui consulte demande en premier. `a` : l'analyse du rapport, sans grossesse perdue. */
export function reportTtc(s: State, a: Analysis): string {
  if (s.profile.mode !== 'conception') return '';
  const sexToo = withSex && canSex(s), last = a.periods[a.periods.length - 1]?.start;
  const now = last && last === S.a.lastStart && (S.a.next || S.a.inPeriod) && !a.cycles.some((c) => c.start === last) ? [{ start: last, next: addDays(a.today, 1), len: t('en cours') }] : [];
  const cs = [...a.cycles.filter((c) => !c.horm).slice(-6).map((c) => ({ start: c.start, next: c.next, len: `${c.length}${c.excluded ? ' *' : c.flagged ? ' **' : ''}` })), ...now].map((c) => {
    let sex = 0, lh = '', egg = 0;
    for (let d = c.start; d < c.next; d = addDays(d, 1)) { if (had(s, d)) sex++; if (s.days[d]?.lh === 'pos' && !lh) lh = d; if (s.days[d]?.mucus === 'eggwhite' || s.days[d]?.mucus === 'watery') egg++; }
    return { c, sex, lh, egg };
  });
  if (!cs.some((x) => (sexToo && x.sex) || x.lh || x.egg)) return '';
  return `<h2>${t('Essais de grossesse')}</h2><table><thead><tr><th>${t('Début')}</th><th>${t('Durée (j)')}</th><th>${t('Test d\'ovulation positif')}</th><th>${t('Glaire fertile (jours)')}</th>${sexToo ? `<th>${t('Rapports non protégés (jours)')}</th>` : ''}</tr></thead><tbody>${cs.reverse().map((x) => `<tr><td>${fmtShort(x.c.start)}</td><td>${x.c.len}</td><td>${x.lh ? t('jour {n}', { n: diff(x.c.start, x.lh) + 1 }) : '–'}</td><td>${x.egg || '–'}</td>${sexToo ? `<td>${x.sex || '–'}</td>` : ''}</tr>`).join('')}</tbody></table>`;
}

// « Avant / après » (Nacre+, 0.57.0, nuit du 2026-12-21) : comparer les cycles avant et après un changement
// (traitement, contraception, fer, sport…). Faits observés dans les notes, jamais présentés comme un effet prouvé.
import { S, on, onInput, sheetView, commit, render } from './app.ts';
import { esc, today } from './core.ts';
import { icon } from './icons.ts';
import { t, fmtDM, fmtNum } from './i18n.ts';
import { symLabel } from './labels.ts';
import { isPlus, plusLock } from './plus.ts';
import { beforeAfter, type Side } from './when.ts';

const SUGG = () => [t('Fer'), t('Nouvelle pilule'), t('Stérilet'), t('Antidouleur dès le 1er jour'), t('Sport régulier'), t('Traitement de l\'endométriose')];

function row(label: string, b: number | null, a: number | null, unit: string, min: number, fmt = (v: number) => fmtNum(v)): string {
  const v = (x: number | null) => (x === null ? '–' : (fmt(x) + unit).replace(' ', '\u00a0'));
  const d = b !== null && a !== null ? a - b : null;
  const arrow = d === null || Math.abs(d) < min ? '<span class="ba0">=</span>' : d < 0 ? `<span class="badn">${icon('down', 14)}</span>` : `<span class="baup">${icon('up', 14)}</span>`;
  return `<tr><th scope="row">${label}</th><td>${v(b)}</td><td>${v(a)}</td><td aria-hidden="true">${arrow}</td></tr>`;
}
const painFmt = (v: number) => fmtNum(v) + '/3';

function table(b: Side, a: Side): string {
  const keys = [...new Set([...Object.keys(b.sym), ...Object.keys(a.sym)])]
    .map((k) => ({ k, pb: b.told ? (b.sym[k] || 0) / b.told : null, pa: a.told ? (a.sym[k] || 0) / a.told : null }))
    .sort((x, y) => Math.max(y.pb || 0, y.pa || 0) - Math.max(x.pb || 0, x.pa || 0)).slice(0, 5);
  const pct = (v: number | null) => (v === null ? null : Math.round(v * 100));
  return `<table class="batable"><thead><tr><th></th><th>${t('Avant')}<small>${t('{n} cycles', { n: b.n })}</small></th><th>${t('Après')}<small>${t('{n} cycles', { n: a.n })}</small></th><th></th></tr></thead><tbody>
    ${row(t('Durée du cycle'), b.len, a.len, ' ' + t('j'), 1)}
    ${row(t('Durée des règles'), b.plen, a.plen, ' ' + t('j'), 1)}
    ${row(t('Douleur la plus forte'), b.pain, a.pain, '', 0.5, painFmt)}
    ${row(t('Jours douloureux'), b.painDays, a.painDays, ' ' + t('j'), 0.5)}
    ${row(t('Jours de flux abondant'), b.heavy, a.heavy, ' ' + t('j'), 0.5)}
    ${keys.map((x) => row(esc(symLabel(x.k)), pct(x.pb), pct(x.pa), ' %', 15, (v) => String(Math.round(v)))).join('')}
  </tbody></table>
  <p class="small muted" style="margin:8px 0 0">${t('Moyennes par cycle complet (6 au plus de chaque côté). Jours douloureux : douleur moyenne ou forte pendant les règles. Symptômes : part des cycles où ils ont été notés. Le cycle en cours au moment du changement n\'est pas compté.')}</p>`;
}

sheetView('beforeafter', (sh) => {
  const head = `<h2>${t('Avant / après')}</h2>`;
  if (!isPlus()) return head + `<p class="muted">${t('Compare tes cycles avant et après un changement : traitement, contraception, fer, sport…')}</p>` + plusLock(t('Avant / après'), t('Voir ce qui a changé depuis un traitement ou une nouvelle contraception')) + `<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const ba = S.state.settings.ba;
  const label = sh.l ?? ba?.label ?? '';
  const date = sh.d ?? ba?.date ?? '';
  let res = '';
  if (ba?.date) {
    const { before, after } = beforeAfter(S.a.cycles, S.state.days, ba.date);
    res = `<section class="card glass bacard"><p class="eyebrow">${esc(ba.label || t('Changement'))} · ${t('depuis le {d}', { d: fmtDM(ba.date) })}</p>
      ${before.n < 2 || after.n < 2
        ? `<p class="small" style="margin:6px 0 0">${t('Il faut au moins 2 cycles complets de chaque côté pour comparer. Pour l\'instant : {b} avant, {a} après.', { b: before.n, a: after.n })}</p>`
        : table(before, after)}
      <p class="small" style="margin:10px 0 0">${t('Ce sont des faits observés dans tes notes, pas la preuve d\'un effet : beaucoup de choses changent d\'un cycle à l\'autre. Montre-les en consultation pour en parler.')}</p></section>`;
  }
  return `${head}<p class="muted">${t('Compare tes cycles avant et après un changement : traitement, contraception, fer, sport…')}</p>
  ${res}
  <p class="section-title" role="heading" aria-level="3">${ba ? t('Changer la comparaison') : t('Quel changement ?')}</p>
  <section class="card glass mrform">
    <label class="lab" for="ba-l">${t('Quoi ?')}</label>
    <input class="field" id="ba-l" maxlength="50" value="${esc(label)}" data-in="ba-l" placeholder="${t('Ex. : fer')}" autocomplete="off">
    <div class="chips" style="margin-top:8px">${SUGG().map((x) => `<button class="chip sm" data-a="ba-sug" data-v="${esc(x)}" aria-pressed="${label === x}">${esc(x)}</button>`).join('')}</div>
    <label class="lab" for="ba-d">${t('Depuis quand ?')}</label>
    <input class="field" type="date" id="ba-d" max="${today()}" value="${date}" data-in="ba-d" data-on="change">
    ${sh.err ? `<p class="small" data-err style="color:var(--danger);margin:8px 0 0">${sh.err}</p>` : ''}
    <button class="btn" data-a="ba-save" style="margin-top:14px">${t('Comparer')}</button>
  </section>
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});
const top = () => S.sheets[S.sheets.length - 1];
onInput('ba-l', (el) => { top().l = (el as HTMLInputElement).value; });
onInput('ba-d', (el) => { top().d = (el as HTMLInputElement).value; top().err = ''; });
on('ba-sug', (el) => { top().l = el.dataset.v; render(); });
on('ba-save', () => {
  const sh = top();
  const date = sh.d ?? S.state.settings.ba?.date ?? '';
  const label = (sh.l ?? S.state.settings.ba?.label ?? '').trim();
  if (!date || date > today()) { sh.err = t('Choisis une date passée.'); render(); return; }
  delete sh.l; delete sh.d; sh.err = '';
  commit((s) => { s.settings.ba = { date, label }; });
});

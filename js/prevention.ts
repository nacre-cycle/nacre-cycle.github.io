// « Mes examens » (0.100) : dépistages et vaccins conseillés à mon âge, avec la date de la dernière fois. Repères officiels par pays (langue de l'app).
import { obj, type Obj } from './obj.ts';
import { S, on, onInput, sheetView, commit } from './app.ts';
import { esc, today } from './core.ts';
import { icon } from './icons.ts';
import { getLang, t, fmtMY } from './i18n.ts';
import { content, srcHtml } from './content.ts';
import { getAge } from './cycles.ts';

interface Exam { id: string; t: string; who: string; every: string; why: string; from: number; to: number; months: number | null }
/** Vaccins et examens de la grossesse : seulement enceinte. */
const list = (): Exam[] => ((content()?.prevention || []) as Exam[]).filter((x) => !(x.id === 'pert' || x.id === 'dentalpreg' || (x.id === 'chlam' && getLang() === 'it')) || S.state.profile.mode === 'pregnancy');
const addMonths = (ym: string, n: number) => { const m = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + n; return `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}`; };
const base = (id: string) => id.replace(/\d+$/, '');
/** Date donnée pour cet examen, ou pour le même à la tranche d'âge d'avant (frottis à 25 ans, test HPV à 30). */
const lastOf = (id: string): string | undefined => { const e = S.state.settings.exams || {}; return e[id] || Object.keys(e).filter((k) => base(k) === base(id)).map((k) => e[k]).sort().pop(); };
/** En France, le tout premier frottis se refait au bout d'un an. */
const twice = (x: Exam) => x.id === 'cervix25' && getLang() === 'fr';
type St = 'due' | 'ok' | 'soon' | 'ask' | 'once';
function stateOf(x: Exam): { s: St; next?: string } {
  const d = lastOf(x.id), now = today().slice(0, 7);
  if (!d) return { s: 'ask' };
  if (!x.months) return { s: 'once' };
  const next = addMonths(d, twice(x) && S.state.settings.examFirst ? 12 : x.months);
  return { s: next <= now ? 'due' : next <= addMonths(now, 2) ? 'soon' : 'ok', next };
}
/** Un examen dont on a donné la date arrive à échéance : une carte discrète sur l'accueil. */
export function examCard(): string {
  const age = getAge(S.state, today()), now = today().slice(0, 7), off = S.state.settings.examOff || '';
  if (age === null || off === now) return '';
  const x = list().find((e) => age >= e.from && age <= e.to && ['due', 'soon'].includes(stateOf(e).s));
  if (!x) return '';
  return `<section class="card glass alert info"><b>${esc(x.t)}</b><p class="small" style="margin:4px 0 8px">${t('Dernière fois : {d}. C\'est bientôt le moment de le refaire.', { d: fmtMY(lastOf(x.id) + '-01') })}</p><div class="row"><button class="link" data-a="open" data-sheet="prevention">${t('Mes examens')}</button><button class="link" style="color:var(--ink2)" data-a="ex-later">${t('Plus tard')}</button></div></section>`;
}
const COUNTRY = () => ({ fr: t('la France'), en: t('le Royaume-Uni'), es: t('l\'Espagne'), pt: t('le Brésil'), de: t('l\'Allemagne'), it: t('l\'Italie') } as Record<string, string>)[getLang()];
/** L'objet d'un examen : les vaccins ont le bouclier. */
const exObj = (id: string): Obj => (/^cervix/.test(id) ? 'uterus' : /^(mammo|breast)/.test(id) ? 'ruban' : /^(hpv|dt|pert)/.test(id) ? 'bouclier' : /^(colon|chlam|hiv)/.test(id) ? 'test' : id === 'bp' ? 'tension' : id === 'skin' ? 'loupe' : 'stetho');
sheetView('prevention', (sh) => {
  const age = getAge(S.state, today()), xs = list();
  const row = (x: Exam) => {
    const { s, next } = stateOf(x), open = sh.open === x.id, lab = { due: t('À refaire'), soon: t('Bientôt'), ok: next ? t('Prochain : {d}', { d: fmtMY(next + '-01') }) : '', ask: t('À compléter'), once: t('Fait') }[s];
    return `<div class="exm"><button class="li" data-a="exm-open" data-v="${x.id}" aria-expanded="${open}">${obj(exObj(x.id), 36)}<span class="lt"><b>${esc(x.t)}</b><small>${esc(x.every)}</small></span><span class="exm-s ${s}">${lab}</span></button>
      ${open ? `<div class="exm-b" data-reveal="exm"><p class="small"><b>${esc(x.who)}</b></p><p class="small">${esc(x.why)}</p><label class="lab" for="exm-${x.id}">${t('La dernière fois, c\'était en')}</label><div class="row"><input class="field" type="month" placeholder="2024-05" id="exm-${x.id}" max="${today().slice(0, 7)}" value="${lastOf(x.id) || ''}" data-in="exm-d" data-on="change" data-v="${x.id}">${lastOf(x.id) ? `<button class="iconbtn" data-a="exm-del" data-v="${x.id}" aria-label="${t('Effacer la date')}">${icon('close', 18)}</button>` : ''}</div>${twice(x) && lastOf(x.id) ? `<div class="chips" style="margin-top:10px"><button class="chip sm" data-a="exm-1" aria-pressed="${!!S.state.settings.examFirst}">${t('C\'était mon tout premier')}</button></div>` : ''}</div>` : ''}</div>`;
  };
  const mine = age === null ? xs : xs.filter((x) => age >= x.from && age <= x.to), later = age === null ? [] : xs.filter((x) => x.from > age);
  return `<h2>${t('Mes examens')}</h2><p class="muted">${t('Les examens et vaccins conseillés, selon les repères officiels pour {p}. Ton suivi peut être différent : l\'avis de la personne qui te suit passe avant.', { p: COUNTRY() })}</p>
    ${age === null ? `<button class="card glass selfcare" data-a="open" data-sheet="birth"><span class="lt"><b>${t('Indique ton année de naissance')}</b><small>${t('Pour ne voir que ce qui te concerne')}</small></span>${icon('chev', 18, 'chev')}</button>` : ''}
    ${mine.length ? `<section class="list glass" style="margin-top:12px">${mine.map(row).join('')}</section>` : `<p class="muted">${t('Rien de prévu à ton âge pour l\'instant.')}</p>`}
    ${later.length ? `<p class="section-title" role="heading" aria-level="3">${t('Plus tard')}</p><section class="list glass">${later.map((x) => `<div class="li">${obj(exObj(x.id), 36)}<span class="lt"><b>${esc(x.t)}</b><small>${t('À partir de {n} ans', { n: x.from })}</small></span></div>`).join('')}</section>` : ''}
    ${srcHtml('prev_' + getLang())}
    <p class="small">${t('Un symptôme n\'attend pas la date du prochain dépistage : consulte.')}</p>
    <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});
on('exm-open', (el) => { const sh = S.sheets[S.sheets.length - 1]; sh.open = sh.open === el.dataset.v ? '' : el.dataset.v; commit(); });
onInput('exm-d', (el) => { const v = (el as HTMLInputElement).value; if (/^\d{4}-(0[1-9]|1[0-2])$/.test(v) && v >= '1950-01' && v <= today().slice(0, 7)) commit((s) => { (s.settings.exams ||= {})[el.dataset.v!] = v; }); });
on('exm-del', (el) => commit((s) => { const e = s.settings.exams; if (e) for (const k of Object.keys(e)) if (base(k) === base(el.dataset.v!)) delete e[k]; delete s.settings.examFirst; }));
on('exm-1', () => commit((s) => { s.settings.examFirst = !s.settings.examFirst; }));
on('ex-later', () => commit((s) => { s.settings.examOff = today().slice(0, 7); }));

// Parcours guidés (0.99) : quelques étapes courtes, une par jour si on veut, dans l'ordre qu'on veut. Rien n'est obligatoire, rien ne se perd.
import { S, on, sheetView, commit, openSheet, toast, undoable } from './app.ts';
import { diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { obj, type Obj } from './obj.ts';
import { t, tn } from './i18n.ts';
import { content, md, srcHtml } from './content.ts';
import { isTeen } from './cycles.ts';
import { conds } from './health.ts';

export interface Path { id: string; t: string; s: string; i: string; steps: { t: string; b: string; go?: [string, string] }[]; end: string }
/** Parcours proposés selon la situation : les plus utiles d'abord, ceux qui n'ont pas de sens retirés. */
const FOR: Record<string, string[]> = {
  pregnancy: ['pelvic', 'sleep', 'calm', 'consult'], postpartum: ['backsport', 'pelvic', 'sleep', 'calm'], conception: ['baby', 'trying', 'cycle', 'sleep', 'calm', 'consult'],
  perimenopause: ['peri', 'sleep', 'pelvic', 'calm', 'consult'], hormone: ['calm', 'sleep', 'consult'],
};
/** Chaque parcours montre les sources qui le concernent (mots de leur titre ou de leur adresse). */
const PSRC: Record<string, RegExp> = {
  first: /starting-periods|toxic-shock|heavy-periods|protections-intimes/, cycle: /starting-periods|missed-or-late|heavy-periods/, pain: /regles-douloureuses|dysmenorrhoea/, pms: /insomnia|regles-douloureuses/, sleep: /insomnia|000757|mieux-dormir/, calm: /insomnia|000757/,
  pelvic: /leaks|keeping-fit/, baby: /trying|consultation-et|infertility|tabac/, peri: /menopause/, stop: /iud-coil|missed-or-late/, consult: /regles-douloureuses|heavy-periods/,
  trying: /trying|consultation-et|infertility/, afterloss: /miscarriage/, endo: /regles-douloureuses|dysmenorrhoea|endometrio/, pcos: /polycystic/, teen: /starting-periods|puberty/, backsport: /keeping-fit|post-pregnancy-body|leaks|running/,
};
export function paths(): Path[] {
  const all: Path[] = content()?.paths || [], p = S.state.profile;
  // Après une fausse couche ou une grossesse arrêtée, pendant six mois : ce parcours d'abord, et rien sur les bébés.
  const lost = !!S.a?.lossAt && !!p.pregEnd && diff(p.pregEnd, today()) <= 183;
  if (p.loss) return all.filter((x) => ['sleep', 'calm', 'pelvic'].includes(x.id));
  if (lost && p.mode !== 'pregnancy') return ['afterloss', 'calm', 'sleep', 'consult', ...(p.mode === 'conception' ? ['cycle'] : [])].map((id) => all.find((x) => x.id === id)!).filter(Boolean);
  const f = FOR[p.mode];
  if (f) return f.map((id) => all.find((x) => x.id === id)!).filter(Boolean);
  const teen = isTeen(S.state, today()), away = ['baby', 'peri', 'trying', 'afterloss', 'backsport', ...(teen ? ['stop', 'pelvic'] : ['first', 'teen'])], front = teen ? ['first', 'teen'] : [];
  // Une endométriose ou un SOPK déclarés : leur parcours d'abord.
  const h = conds(S.state); if (h.includes('endo') || h.includes('adeno')) front.push('endo'); if (h.includes('pcos')) front.push('pcos');
  return all.filter((x) => !away.includes(x.id)).sort((x, y) => Number(front.includes(y.id)) - Number(front.includes(x.id)));
}
const ART: Record<string, Obj> = { first: 'goutte', cycle: 'collier', pain: 'bouillotte', pms: 'nuage', sleep: 'lune', calm: 'lotus', pelvic: 'haltere', baby: 'fleur', peri: 'eventail', stop: 'pilules', consult: 'stetho', trying: 'coeur', afterloss: 'bougie', endo: 'uterus', pcos: 'etoile', teen: 'soleil', backsport: 'tapis' };
const art = (p: Path, n: number) => (ART[p.id] ? obj(ART[p.id], n) : icon(p.i, 22));
const prog = (id: string) => S.state.settings.paths?.[id]?.done || [];
const nextStep = (p: Path) => { const d = prog(p.id), i = p.steps.findIndex((_, k) => !d.includes(k)); return i < 0 ? p.steps.length - 1 : i; };
export function pathsRow(): string {
  const xs = paths();
  if (!xs.length) return '';
  const rank = (p: Path) => { const n = prog(p.id).length; return n && n < p.steps.length ? 0 : n ? 2 : 1; }; // en cours d'abord, finis à la fin
  return `<p class="section-title" role="heading" aria-level="2">${t('Parcours')}</p><div class="strs-r pths">${[...xs].sort((a, b) => rank(a) - rank(b)).map((p) => {
    const n = prog(p.id).length, tot = p.steps.length;
    return `<button class="pth glass" data-a="open" data-sheet="path" data-id="${p.id}">${art(p, 54)}<b>${esc(p.t)}</b><small>${esc(p.s)}</small><span class="pth-b" aria-hidden="true"><i style="width:${Math.round((n / tot) * 100)}%"></i></span><em>${n === tot ? t('Terminé') : n ? t('{a} sur {b}', { a: n, b: tot }) : tn(tot, '{n} étape', '{n} étapes')}</em></button>`;
  }).join('')}</div>`;
}
const find = (id: string) => ((content()?.paths || []) as Path[]).find((x) => x.id === id);
sheetView('path', (sh) => {
  const p = find(sh.id);
  if (!p) return `<h2>${t('Parcours')}</h2><p class="muted">${t('Ce parcours n\'est pas disponible.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const d = prog(p.id), all = d.length === p.steps.length, nx = nextStep(p);
  return `<div class="pth-h"><div><h2>${esc(p.t)}</h2><p class="muted" style="margin-top:2px">${esc(p.s)}</p></div>${art(p, 68)}</div>
    <ol class="pst">${p.steps.map((s, i) => `<li class="${d.includes(i) ? 'done' : i === nx && !all ? 'now' : ''}"><button data-a="open" data-sheet="pstep" data-id="${p.id}" data-i="${i}"${i === nx && !all ? ' aria-current="step"' : ''}><span class="pst-n" aria-hidden="true">${d.includes(i) ? icon('check', 16) : i + 1}</span><span class="lt"><b>${esc(s.t)}</b>${d.includes(i) ? `<small>${t('Fait')}</small>` : i === nx && !all ? `<small>${t('À faire')}</small>` : ''}</span>${icon('chev', 18, 'chev')}</button></li>`).join('')}</ol>
    ${all ? `<section class="card glass"><b>${t('Parcours terminé')}</b><p class="muted" style="margin:4px 0 0">${esc(p.end)}</p></section><div class="center"><button class="link" data-a="pth-reset" data-id="${p.id}">${t('Recommencer ce parcours')}</button></div>`
      : `<button class="btn" data-a="open" data-sheet="pstep" data-id="${p.id}" data-i="${nx}">${d.length ? t('Continuer') : t('Commencer')}</button><p class="small center">${t('Une étape par jour suffit. Va à ton rythme.')}</p>`}${srcHtml('paths', PSRC[p.id])}`;
});
sheetView('pstep', (sh) => {
  const p = find(sh.id), i = Number(sh.i) || 0, s = p?.steps[i];
  if (!p || !s) return `<h2>${t('Parcours')}</h2><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const done = prog(p.id).includes(i);
  return `<p class="eyebrow">${esc(p.t)} · ${t('Étape {a} sur {b}', { a: i + 1, b: p.steps.length })}</p><h2>${esc(s.t)}</h2><div class="prose">${md(s.b)}</div>
    ${s.go ? (() => { const [k, page] = s.go![0].split(':'); return `<button class="btn soft" data-a="open" data-sheet="${k}"${page ? ` data-page="${page}"` : ''}>${esc(s.go![1])}</button>`; })() : ''}
    <button class="btn" data-a="pth-done" data-id="${p.id}" data-i="${i}">${done ? t('Fermer') : t('C\'est fait')}</button>`;
});
on('pth-done', (el) => {
  const id = el.dataset.id!, i = Number(el.dataset.i), p = find(id);
  S.sheets.pop();
  if (!prog(id).includes(i)) {
    commit((s) => { const all = (s.settings.paths ||= {}), x = (all[id] ||= { done: [], at: '' }); x.done = [...x.done, i].sort((a, b) => a - b); x.at = today(); });
    if (S.sheets[S.sheets.length - 1]?.type !== 'path') openSheet({ type: 'path', id });
    toast(p && prog(id).length === p.steps.length ? t('Parcours terminé. Bravo.') : t('Étape notée.'));
  } else commit();
});
on('pth-reset', (el) => undoable(t('Parcours remis au début.'), (s) => { if (s.settings.paths) delete s.settings.paths[el.dataset.id!]; }));

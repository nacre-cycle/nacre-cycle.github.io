// « Ma santé, en clair » (0.102, gratuit) : ce que la personne sait déjà d'elle (endométriose, migraine avec aura…). Nacre adapte ses questions,
// ses lectures et ses mises en garde. Rien n'est deviné à partir des notes, rien ne sort du téléphone, et tout s'enlève d'un geste.
import { S, on, sheetView, commit } from './app.ts';
import { esc } from './core.ts';
import { icon } from './icons.ts';
import { getLang, t } from './i18n.ts';
import { articleTitle, setHealthPick } from './library.ts';
import { srcHtml } from './content.ts';
import type { State } from './model.ts';
import { today } from './core.ts';
import { getAge } from './cycles.ts';

/** Clé → article à lire, outil utile. L'ordre est celui de l'écran. */
const INFO: Record<string, { art: string; tool?: string }> = {
  endo: { art: 'endolife', tool: 'painlog' }, adeno: { art: 'adenomyosis', tool: 'painlog' }, pcos: { art: 'pcoslife' }, fibroid: { art: 'fibroids' }, pmdd: { art: 'pmdd', tool: 'pms' },
  migraine: { art: 'migraine' }, aura: { art: 'migraine' }, htn: { art: 'heart', tool: 'bp' }, clot: { art: 'contraception' }, diab: { art: '' }, thyroid: { art: 'thyroid' }, anemia: { art: 'iron', tool: 'treat' }, bleed: { art: 'heavy' }, epi: { art: 'pillmeds', tool: 'treat' },
};
export const condName = (k: string): string => (({
  endo: t('Endométriose'), adeno: t('Adénomyose'), pcos: t('SOPK'), fibroid: t('Fibromes'), pmdd: t('Trouble dysphorique prémenstruel'), migraine: t('Migraine sans aura'), aura: t('Migraine avec aura'), htn: t('Tension élevée'),
  clot: t('Caillot de sang (phlébite, embolie)'), diab: t('Diabète'), thyroid: t('Problème de thyroïde'), anemia: t('Manque de fer'), bleed: t('Trouble de la coagulation'), epi: t('Épilepsie'),
} as Record<string, string>)[k] || k);
export const CONDS = Object.keys(INFO);
export const conds = (s: State = S.state): string[] => { const h = Array.isArray(s.settings.health) ? s.settings.health.filter((k) => CONDS.includes(k)) : []; return h.includes('aura') ? h.filter((k) => k !== 'migraine') : h; };
export const hasCond = (...ks: string[]) => conds().some((k) => ks.includes(k));
const list = (ks: string[]) => ks.map((k) => condName(k).replace(/^./, (c) => (k === 'pcos' || getLang() === 'de' ? c : c.toLowerCase()))).join(', ');

/** Mises en garde, selon la situation et la contraception du moment. */
interface Note { urgent: boolean; k: 'contra' | 'epi' | 'preg' | 'before' | 'pain'; title: string; text: string; art: string }
export function healthNotes(s: State = S.state): Note[] {
  const h = conds(s), p = s.profile, out: Note[] = [], preg = p.mode === 'pregnancy' || !!S.a?.ptest;
  const old = (getAge(s, today()) ?? 0) >= 35, oest = h.filter((k) => ['aura', 'htn', 'clot'].includes(k) || (k === 'migraine' && old)), big = h.filter((k) => ['htn', 'diab', 'clot', 'epi', 'thyroid', 'bleed'].includes(k));
  // Au Brésil, l'injection mensuelle contient un œstrogène (celle de trois mois, non).
  const oestro = ['pill', 'patch', 'ring'].includes(p.contra || '') || (getLang() === 'pt' && p.contra === 'injection' && (p.injWeeks ?? 4) <= 5);
  if (oest.length && !preg && oestro) out.push({ urgent: true, k: 'contra', title: t('Ta contraception est à vérifier'), text: t('Tu as indiqué : {x}. Dans ce cas, même ancien ou traité, une pilule combinée (avec œstrogène), un patch ou un anneau ne conviennent en général pas : ils augmentent le risque de caillot ou d\'AVC. Si c\'est ta méthode, appelle dès aujourd\'hui la personne qui te la prescrit, ou une pharmacie, et demande s\'il faut l\'arrêter tout de suite. En attendant la réponse, utilise des préservatifs. Des méthodes sans œstrogène existent ; si ta pilule n\'en contient pas, fais-le confirmer. Jambe gonflée et douloureuse : avis médical le jour même. Douleur dans la poitrine, mal à respirer, faiblesse d\'un côté du corps ou difficulté à parler : appelle le 15 ou le 112.', { x: list(oest) }), art: 'contraception' });
  if (h.includes('epi') && !preg && ['pill', 'patch', 'ring', 'implant'].includes(p.contra || '')) out.push({ urgent: false, k: 'epi', title: t('Traitement et contraception'), text: t('Certains médicaments contre l\'épilepsie rendent la pilule, le patch, l\'anneau ou l\'implant moins sûrs. Et avec la lamotrigine, commencer ou arrêter une contraception hormonale peut changer l\'effet du traitement et le risque de crise. Vérifie le tien en pharmacie ou avec la personne qui te suit, et utilise aussi des préservatifs en attendant. N\'arrête ni ton traitement ni ta contraception sans avis.'), art: 'pillmeds' });
  if (big.length && preg) out.push({ urgent: false, k: 'preg', title: t('À dire à ta maternité'), text: t('Tu as indiqué : {x}. Si ce n\'est pas déjà fait, appelle dès aujourd\'hui la maternité ou la personne qui te suit pour le dire, avec la liste de tes médicaments : certains doivent être changés vite pendant une grossesse. N\'en arrête aucun sans avis.', { x: list(big) }), art: 'preghealth' });
  if (big.length && !preg && p.mode === 'conception') out.push({ urgent: false, k: 'before', title: t('Avant une grossesse'), text: t('Tu as indiqué : {x}. Prends rendez-vous avant d\'arrêter ta contraception : certains traitements doivent être changés avant une grossesse, et la dose de vitamine B9 peut être différente. Si tu essaies déjà, appelle cette semaine. N\'arrête aucun médicament sans avis.', { x: list(big) }), art: 'preconception' });
  if (h.includes('bleed') || h.includes('clot')) out.push({ urgent: false, k: 'pain', title: t('Antidouleurs'), text: t('Les anti-inflammatoires (comme l\'ibuprofène) et l\'aspirine peuvent augmenter les saignements : n\'en prends pas sans avis. Demande en pharmacie ou à la personne qui te suit ce qui convient. Si l\'un d\'eux t\'a été prescrit, vérifie que ton trouble est connu, mais ne l\'arrête pas sans avis.'), art: 'painrelief' });
  return out;
}
/** Trois phrases, puis la suite : l'action d'abord, le détail à portée. */
const short = (x: string) => { const xs = x.split(/(?<=[.!?]) (?=\S)/); return xs.length <= 3 ? `<p class="small" style="margin:4px 0 8px">${esc(x)}</p>` : `<p class="small" style="margin:4px 0 4px">${esc(xs.slice(0, 3).join(' '))}</p><details class="hmore"><summary>${t('Lire la suite')}</summary><p class="small">${esc(xs.slice(3).join(' '))}</p></details>`; };
export const healthCards = (only?: Note['k'][]): string => healthNotes().filter((n) => !only || only.includes(n.k)).map((n) => `<section class="card glass alert ${n.urgent ? '' : 'info'}"><b>${n.title}</b>${short(n.text)}${articleTitle(n.art) ? `<button class="link" data-a="art-open" data-page="${n.art}">${esc(articleTitle(n.art))}</button>` : ''}</section>`).join('');

/** Accueil : la mise en garde de contraception, ou ce qu'il faut dire à sa maternité, jusqu'à ce que ce soit vu. Sans nommer la maladie en mode discret. */
export function healthHome(): string {
  const n = healthNotes().find((x) => x.k === 'contra') || healthNotes().find((x) => x.k === 'preg'), key = n ? [...conds()].sort().join() + '|' + n.k + '|' + (n.k === 'contra' ? S.state.profile.contra : '') : '';
  if (!n || S.state.settings.healthOk === key) return '';
  const ok = `<button class="link" data-a="hc-ok" data-v="${esc(key)}" style="color:var(--ink2)">${t('C\'est noté, ne plus l\'afficher')}</button>`;
  return S.state.settings.discreet ? `<section class="card glass alert"><b>${t('Un message important t\'attend')}</b><div class="row"><button class="link" data-a="open" data-sheet="health">${t('Voir')}</button></div></section>` : `<section class="card glass alert"><b>${n.title}</b>${short(n.text)}<div class="row">${ok}</div></section>`;
}
on('hc-ok', (el) => commit((s) => { s.settings.healthOk = el.dataset.v; }));
sheetView('health', () => {
  const h = conds(), tool = { painlog: t('Ma douleur'), pms: t('Avant mes règles'), bp: t('Ma tension'), treat: t('Mes traitements') } as Record<string, string>;
  const arts = healthArts(), tools = [...new Set(h.map((k) => INFO[k].tool).filter(Boolean))] as string[];
  return `<h2>${t('Ma santé, en clair')}</h2><p class="muted">${t('Ce qu\'un ou une professionnelle de santé t\'a déjà dit. Nacre adapte tes lectures, tes questions de consultation et ses mises en garde, mais ne vérifie pas tout : l\'absence de message ne veut pas dire l\'absence de risque. Tout reste sur ton téléphone.')}</p>
    <div class="chips" style="margin:12px 0">${CONDS.map((k) => `<button class="chip" data-a="hc-tog" data-v="${k}" aria-pressed="${h.includes(k)}">${h.includes(k) ? icon('check', 15) : ''}${condName(k)}</button>`).join('')}</div>
    ${healthCards()}
    ${h.includes('migraine') && getAge(S.state, today()) === null ? `<p class="small">${t('Migraine et contraception : à partir de 35 ans, les conseils changent. Indique ton année de naissance dans Réglages pour que Nacre en tienne compte.')}</p>` : ''}
    ${h.length ? `<p class="section-title" role="heading" aria-level="3">${t('Utile pour toi')}</p><section class="list glass">${tools.map((k) => `<button class="li" data-a="open" data-sheet="${k}">${icon('note')}<span class="lt"><b>${tool[k]}</b></span>${icon('chev', 18, 'chev')}</button>`).join('')}${arts.map((k) => `<button class="li" data-a="art-open" data-page="${k}">${icon('book')}<span class="lt"><b>${esc(articleTitle(k))}</b></span>${icon('chev', 18, 'chev')}</button>`).join('')}</section>` : ''}
    <p class="small">${t('Tu as un doute, sans diagnostic ? « Faire le point » t\'aide à préparer un rendez-vous.')} <button class="link" data-a="open" data-sheet="point">${t('Faire le point')}</button></p>${srcHtml('health')}`;
});
on('hc-tog', (el) => commit((s) => {
  const k = el.dataset.v!, h = new Set(s.settings.health || []);
  if (h.has(k)) h.delete(k); else { h.add(k); if (k === 'aura') h.delete('migraine'); if (k === 'migraine') h.delete('aura'); }
  s.settings.health = [...h];
  if (!h.size) delete s.settings.health;
}));
/** Dans le rapport : dit par la personne, pas trouvé par Nacre. */
export const healthLine = (s: State = S.state): string => (conds(s).length ? t('Santé déclarée par la personne : {x}.', { x: conds(s).map(condName).join(', ') }) : '');
/** La question de consultation, quand le diagnostic est déjà connu. */
export const healthQuestion = (...ks: string[]): string => { const k = conds().find((x) => ks.includes(x)); return k ? t('{x} : où en est mon suivi, et que peut-on essayer d\'autre ?', { x: condName(k) }) : ''; };
/** Articles à mettre en avant. */
export const healthArts = (s: State = S.state): string[] => { const y = getAge(s, today()); return [...new Set(conds(s).map((k) => (k === 'diab' && s.profile.mode === 'conception' ? 'preconception' : INFO[k].art)))].filter((k) => k && articleTitle(k) && !(k === 'contraception' && (y === null ? false : y < 15)) && !(k === 'heart' && (y === null || y < 40))); };
setHealthPick(() => (S.state ? healthArts() : []));

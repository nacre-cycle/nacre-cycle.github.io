// Onglet « Explorer » (0.99) : cartes du jour, parcours, outils et bibliothèque, au même endroit.
import { S, on, onRender, openSheet } from './app.ts';
import { esc } from './core.ts';
import { icon } from './icons.ts';
import { t, tn } from './i18n.ts';
import { articleRow, dailyArticle, themes } from './library.ts';
import { storiesStrip } from './stories.ts';
import { pathsRow } from './paths.ts';
import { screen } from './today.ts';

const but = (k: string) => ['standard', 'conception', 'pregnancy', 'postpartum', 'perimenopause', 'hormone'].filter((m) => m !== k);
/** Outils : [fiche, icône, nom, résumé, situations où il n'a pas de sens]. */
const TOOLS = (): [string, string, string, string, string[]?][] => [
  ['pregweek', 'baby', t('Semaine par semaine'), t('Ton bébé, ton corps'), but('pregnancy')],
  ['food', 'leaf', t('Puis-je en manger ?'), t('Aliments et grossesse'), but('pregnancy')],
  ['bag', 'check', t('Ma valise'), t('Pour la maternité'), but('pregnancy')],
  ['birthplan', 'note', t('Mes souhaits'), t('Pour la naissance'), but('pregnancy')],
  ['after', 'heart', t('Après la naissance'), t('Étape par étape'), S.state.profile.birth && !S.state.profile.loss ? but('postpartum') : but('')],
  ['baby', 'baby', t('Carnet du bébé'), t('Repas, couches, sommeil'), but('postpartum')],
  ['breathe', 'leaf', t('Respirer'), t('2 minutes pour relâcher')],
  ['stretch', 'heart', t('Étirements doux'), t('Postures dessinées')],
  ['kegel', 'pulse', t('Mon périnée'), t('Exercices guidés')],
  ['sounds', 'moon', t('Sons apaisants'), t('Pluie, vagues, vent')],
  ['urgent', 'sos', t('Oubli ou rapport à risque ?'), t('Quoi faire maintenant'), ['pregnancy']],
  ['consult', 'info', t('Quand consulter ?'), t('Ce que tes notes signalent')],
  ['cyclelab', 'today', t('Le cycle, jour par jour'), t('Schéma animé'), ['pregnancy', 'postpartum', 'hormone']],
  ['painlog', 'pulse', t('Ma douleur'), t('Où, comment, ce qui soulage')],
  ['ttc', 'heart', t('Mes essais'), t('Ce cycle, en un coup d\'œil'), but('conception')],
  ['treat', 'pill', t('Mes traitements'), t('Fer, hormones… à cocher')],
  ['point', 'note', t('Faire le point'), t('Un résumé pour ta consultation')],
  ['protimer', 'drop', t('Minuteur de protection'), t('Quand la changer'), ['pregnancy']],
  ['prevention', 'shield', t('Mes examens'), t('Dépistages et vaccins')],
  ['report', 'print', t('Rapport'), t('Pour ta consultation')],
  ['quiz', 'spark', t('Vrai ou faux ?'), t('Sept questions')],
  ['words', 'book', t('Lexique'), t('Les mots expliqués')],
];
screen('explore', () => {
  const s = S.state, a = S.a, mode = s.profile.mode, saved = s.settings.saved || [];
  const tile = ([sheet, ic, name, sub]: any[]) => `<button class="tile glass" data-a="open" data-sheet="${sheet}">${icon(ic, 20)}<b>${name}</b><small>${sub}</small></button>`;
  const th = themes();
  return `<header class="top"><h1>${t('Explorer')}</h1></header>
  <button class="setq xq" data-a="x-search">${icon('search', 18)}<span class="field">${t('Chercher : fer, crampes, stérilet…')}</span></button>
  ${storiesStrip(s, a)}
  ${pathsRow()}
  <p class="section-title" role="heading" aria-level="2">${t('Outils')}</p>
  <div class="tiles">${TOOLS().filter((x) => (x[0] === 'baby' ? !s.profile.loss && (mode === 'postpartum' || Object.values(s.days).some((d) => d.baby?.length)) : !x[4]?.includes(mode))).map(tile).join('')}</div>
  <p class="section-title" role="heading" aria-level="2">${t('Bibliothèque')}</p>
  ${dailyArticle(s, a)}
  <div class="thm">${th.map(([name, xs], i) => `<button class="glass th${i % 5}" data-a="x-theme" data-v="${esc(name)}"><b>${esc(name)}</b><small>${tn(xs.length, '{n} article', '{n} articles')}</small></button>`).join('')}</div>
  ${saved.length ? `<p class="section-title" role="heading" aria-level="2">${t('Gardés pour plus tard')}</p><section class="list glass">${saved.map(articleRow).join('')}</section>` : ''}
  <p class="small center" style="margin-top:18px">${t('Des repères sourcés, lisibles sans connexion. Ils ne remplacent pas un avis médical.')}</p>`;
});
onRender(() => { const sh = S.sheets[S.sheets.length - 1]; if (sh?.type === 'library' && sh.focus) sh.focus = false; });
on('x-search', () => openSheet({ type: 'library', q: '', focus: true }));
on('x-theme', (el) => openSheet({ type: 'library', theme: el.dataset.v }));

// Onglet « Explorer » (0.99) : cartes du jour, parcours, outils et bibliothèque, au même endroit.
import { S, on, onRender, openSheet } from './app.ts';
import { esc, today } from './core.ts';
import { getAge } from './cycles.ts';
import { icon } from './icons.ts';
import { t, tn } from './i18n.ts';
import { articleRow, dailyArticle, themes } from './library.ts';
import { storiesStrip } from './stories.ts';
import { pathsRow } from './paths.ts';
import { hasLoss, young } from './steps.ts';
import { screen } from './today.ts';

type Tool = [sheet: string, ic: string, name: string, sub: string, show?: boolean];
/** Outils rangés par usage ; ceux qui n'ont pas de sens dans la situation ne sont pas montrés. */
function groups(): [string, Tool[]][] {
  const s = S.state, p = s.profile, m = p.mode, preg = m === 'pregnancy', post = m === 'postpartum', y = getAge(s, today()), teen = y !== null && y < 15;
  const urgent: Tool = ['urgent', 'sos', t('Oubli ou rapport à risque ?'), t('Quoi faire maintenant'), !preg];
  return [
    [preg ? t('Ma grossesse') : post ? t('Après la naissance') : t('Suivre'), [
      ['pregweek', 'baby', t('Semaine par semaine'), t('Ton bébé, ton corps'), preg], ['food', 'leaf', t('Puis-je en manger ?'), t('Aliments et grossesse'), preg], ['kicks', 'heart', t('Mouvements'), t('Compter les mouvements du bébé'), preg], ['contr', 'pulse', t('Contractions'), t('Durée et écart'), preg],
      ['bag', 'check', t('Ma valise'), t('Pour la maternité'), preg], ['birthplan', 'note', t('Mes souhaits'), t('Pour la naissance'), preg],
      ['baby', 'baby', t('Carnet du bébé'), t('Repas, couches, sommeil'), !p.loss && (post || Object.values(s.days).some((d) => d.baby?.length))], ['after', 'heart', t('Après la naissance'), t('Étape par étape'), post && !!p.birth && !p.loss],
      ['first', 'smile', t('Mes premières règles'), t('Normal, quoi faire, quoi dire'), young()], ['loss', 'leaf', t('Prendre soin de toi'), t('Après la fin d\'une grossesse'), hasLoss()],
      ['ttc', 'heart', t('Mes essais'), t('Ce cycle, en un coup d\'œil'), m === 'conception'], ['perilog', 'temp', t('Ma périménopause'), t('Mois sans règles, bouffées de chaleur, sommeil'), m === 'perimenopause'],
      ['painlog', 'pulse', t('Ma douleur'), t('Où, comment, ce qui soulage')], ['treat', 'pill', t('Mes traitements'), t('Fer, hormones… à cocher')], ['prevention', 'shield', t('Mes examens'), t('Dépistages et vaccins')], ['bp', 'heart', t('Ma tension'), t('Noter mes mesures')], ['health', 'user', t('Ma santé, en clair'), t('Ce qu\'on m\'a déjà dit')],
      ['cyclelab', 'today', t('Le cycle, jour par jour'), t('Schéma animé'), !preg && !post && m !== 'hormone'], ['protimer', 'drop', t('Minuteur de protection'), t('Quand la changer'), !preg],
    ]],
    [t('Ma santé et mes consultations'), [
      ...(teen ? [] : [urgent]), ['consult', 'info', t('Quand consulter ?'), t('Ce que tes notes signalent')], ['point', 'note', t('Faire le point'), t('Des questions, puis un résumé')], ['report', 'print', t('Rapport'), t('Tes notes, prêtes à montrer')], ...(teen ? [urgent] : []),
    ]],
    [t('Souffler et bouger'), [['breathe', 'leaf', t('Un moment pour soi'), t('Respirer 2 minutes')], ['stretch', 'heart', t('Étirements doux'), t('Postures dessinées')], ['kegel', 'pulse', t('Exercices du périnée'), t('Serrer, relâcher, à ton rythme')], ['sounds', 'moon', t('Sons apaisants'), t('Pluie, vagues, vent')]]],
    [t('Apprendre en jouant'), [['quiz', 'spark', t('Vrai ou faux ?'), t('Sept questions')], ['words', 'book', t('Lexique'), t('Les mots expliqués')]]],
  ];
}
screen('explore', () => {
  const s = S.state, a = S.a, saved = s.settings.saved || [];
  const tile = ([sheet, ic, name, sub]: any[]) => `<button class="tile glass" data-a="open" data-sheet="${sheet}">${icon(ic, 20)}<b>${name}</b><small>${sub}</small></button>`;
  const th = themes();
  return `<header class="top"><h1>${t('Explorer')}</h1></header>
  <button class="setq xq" data-a="x-search">${icon('search', 18)}<span class="field">${t('Chercher : fer, crampes, stérilet…')}</span></button>
  ${storiesStrip(s, a)}
  ${pathsRow()}
  ${groups().map(([name, xs]) => `<p class="section-title" role="heading" aria-level="2">${name}</p><div class="tiles">${xs.filter((x) => x[4] !== false).map(tile).join('')}</div>`).join('')}
  <p class="section-title" role="heading" aria-level="2">${t('Bibliothèque')}</p>
  ${dailyArticle(s, a)}
  <div class="thm">${th.map(([name, xs], i) => `<button class="glass th${i % 5}" data-a="x-theme" data-v="${esc(name)}"><b>${esc(name)}</b><small>${tn(xs.length, '{n} article', '{n} articles')}</small></button>`).join('')}</div>
  ${saved.length ? `<p class="section-title" role="heading" aria-level="2">${t('Gardés pour plus tard')}</p><section class="list glass">${saved.map(articleRow).join('')}</section>` : ''}
  <p class="small center" style="margin-top:18px">${t('Des repères sourcés, lisibles sans connexion. Ils ne remplacent pas un avis médical.')}</p>`;
});
onRender(() => { const sh = S.sheets[S.sheets.length - 1]; if (sh?.type === 'library' && sh.focus) sh.focus = false; });
on('x-search', () => openSheet({ type: 'library', q: '', focus: true }));
on('x-theme', (el) => openSheet({ type: 'library', theme: el.dataset.v }));

// Onglet « Explorer » (0.99) : cartes du jour, parcours, outils et bibliothèque, au même endroit.
import { noWomb } from './womb.ts';
import { S, on, onRender, openSheet } from './app.ts';
import { today } from './core.ts';
import { getAge } from './cycles.ts';
import { icon } from './icons.ts';
import { t } from './i18n.ts';
import { articleRow, themeGrid } from './library.ts';
import { tool, tools } from './tiles.ts';
import { storiesStrip } from './stories.ts';
import { pathsRow } from './paths.ts';
import { hasLoss, young } from './steps.ts';
import { screen } from './today.ts';
import { obj } from './obj.ts';
import { parts, topBar } from './top.ts';

/** Ce qu'on fait et ce qu'on lit. Ce que disent les notes est dans l'Historique, les réglages dans Réglages : rien en double (0.107). */
function groups(): [string, string[]][] {
  const s = S.state, p = s.profile, m = p.mode, preg = m === 'pregnancy', post = m === 'postpartum', y = getAge(s, today()), teen = y !== null && y < 15;
  const on = (show: boolean, x: string) => (show ? [x] : []);
  const urgent = on(!preg && !noWomb(p), tool('urgent', 'sos', 'red', t('Oubli ou rapport à risque ?')));
  return [
    [preg ? t('Ma grossesse') : post ? t('Après la naissance') : t('Agir'), [
      ...on(preg, tool('pregweek', 'baby', 'rose', t('Semaine par semaine'))), ...on(preg, tool('food', 'leaf', 'mint', t('Puis-je en manger ?'))), ...on(preg, tool('kicks', 'heart', 'peach', t('Mouvements'))), ...on(preg, tool('contr', 'pulse', 'red', t('Contractions'))),
      ...on(preg, tool('bag', 'check', 'lilac', t('Ma valise'))), ...on(preg, tool('birthplan', 'note', 'gold', t('Mes souhaits'))),
      ...on(!p.loss && (post || Object.values(s.days).some((d) => d.baby?.length)), tool('baby', 'baby', 'peach', t('Carnet du bébé'))), ...on(post && !!p.birth && !p.loss, tool('after', 'heart', 'rose', t('Après la naissance'))),
      ...on(young(), tool('first', 'smile', 'gold', t('Mes premières règles'))), ...on(hasLoss(), tool('loss', 'leaf', 'mint', t('Prendre soin de toi'))),
      ...on(m === 'conception', tool('ttc', 'heart', 'rose', t('Mes essais'))), ...on(m === 'perimenopause', tool('perilog', 'temp', 'red', t('Ma périménopause'))),
      ...(teen ? [] : urgent), tool('treat', 'pill', 'lilac', t('Mes traitements')), tool('prevention', 'shield', 'mint', t('Mes examens')), tool('bp', 'heart', 'red', t('Ma tension')), ...on(!preg, tool('protimer', 'drop', 'peach', t('Minuteur de protection'))),
      tool('point', 'note', 'gold', t('Faire le point')), ...(teen ? urgent : []),
    ]],
    [t('Souffler et bouger'), [tool('breathe', 'leaf', 'blue', t('Un moment pour soi')), tool('stretch', 'heart', 'blue', t('Étirements doux')), tool('kegel', 'pulse', 'blue', t('Exercices du périnée')), tool('sounds', 'moon', 'blue', t('Sons apaisants'))]],
  ];
}
/** L'aide, toujours en haut de « Lire » et « Outils ». L'oubli ou le rapport à risque n'y est ni enceinte, ni sans utérus, ni avant 15 ans (il reste alors dans les outils). */
function helpCard(): string {
  const s = S.state, p = s.profile, y = getAge(s, today()), risk = p.mode !== 'pregnancy' && !noWomb(p) && !(y !== null && y < 15);
  return `<section class="card glass help"><b>${t('Besoin d\'aide maintenant ?')}</b><div class="helps${risk ? '' : ' two'}">
    <button data-a="open" data-sheet="info" data-page="emergency">${obj('bouee')}${t('Signes d\'urgence')}</button><button data-a="open" data-sheet="info" data-page="help">${obj('telephone')}${t('Ressources d\'aide')}</button>${risk ? `<button data-a="open" data-sheet="urgent">${obj('horloge')}${t('Oubli ou rapport à risque ?')}</button>` : ''}</div></section>`;
}
screen('explore', () => {
  const s = S.state, a = S.a, saved = s.settings.saved || [], m = s.profile.mode;
  const [act, calm] = groups().map(([n, xs]) => tools(n, xs));
  const learn = tools(t('Apprendre en jouant'), [...(m !== 'pregnancy' && m !== 'postpartum' && m !== 'hormone' ? [tool('cyclelab', 'today', 'gold', t('Le cycle, jour par jour'))] : []), tool('quiz', 'spark', 'gold', t('Vrai ou faux ?')), tool('words', 'book', 'gold', t('Lexique'))]);
  const head = `${topBar(t('Explorer'))}${parts('exp', [['read', t('Lire')], ['calm', t('Souffler')], ['tools', t('Outils')]], t('Explorer'))}`;
  const src = `<p class="small center" style="margin-top:18px">${t('Des repères sourcés, lisibles sans connexion. Ils ne remplacent pas un avis médical.')}</p>`;
  if (S.exp === 'calm') return `${head}<section class="card glass heroc"><span class="pearl obp" data-pearl="white" aria-hidden="true"></span><div><h3>${t('Une minute pour toi')}</h3><p class="muted" style="margin:0 0 10px">${t('Respirer doucement, sans rien noter.')}</p><button class="btn small-btn" data-a="open" data-sheet="breathe">${t('Commencer')}</button></div></section>${calm}${src}`;
  if (S.exp === 'tools') return `${head}${helpCard()}${act}${src}`;
  return `${head}
  <button class="setq xq" data-a="x-search">${icon('search', 18)}<span class="field">${t('Chercher : fer, crampes, stérilet…')}</span></button>
  ${helpCard()}
  ${storiesStrip(s, a)}
  ${pathsRow()}
  <p class="section-title" role="heading" aria-level="2">${t('Bibliothèque')}</p>
  ${themeGrid()}
  ${saved.length ? `<p class="section-title" role="heading" aria-level="2">${t('Gardés pour plus tard')}</p><section class="list glass">${saved.map(articleRow).join('')}</section>` : ''}
  ${learn}
  ${src}`;
});
onRender(() => { const sh = S.sheets[S.sheets.length - 1]; if (sh?.type === 'library' && sh.focus) sh.focus = false; });
on('x-search', () => openSheet({ type: 'library', q: '', focus: true }));
on('x-theme', (el) => openSheet({ type: 'library', theme: el.dataset.v }));

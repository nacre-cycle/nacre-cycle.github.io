// Les objets 3D (0.157) : modélisés pour Nacre dans Blender, gardés avec l'app pour s'afficher sans connexion. Décor seulement : le mot est toujours écrit à côté.
import { icon } from './icons.ts';
export type Obj = 'ampoule' | 'anneau' | 'avocat' | 'biberon' | 'bouclier' | 'bouee' | 'bougie' | 'bouillotte' | 'boussole' | 'bulle' | 'cadenas' | 'calendrier' | 'cartes' | 'casque' | 'cle' | 'cloche' | 'coeur' | 'coffre' | 'collier' | 'coquillage' | 'coupe' | 'courbes' | 'etoile' | 'eventail' | 'feuille' | 'fleur' | 'gourde' | 'goutte' | 'haltere' | 'horloge' | 'lettre' | 'livre' | 'lotus' | 'loupe' | 'lune' | 'nuage' | 'nuancier' | 'oreiller' | 'os' | 'parapluie' | 'perle' | 'pilules' | 'pomme' | 'rapport' | 'ruban' | 'sablier' | 'savon' | 'serviette' | 'soleil' | 'sterilet' | 'stetho' | 'tampon' | 'tapis' | 'tasse' | 'telephone' | 'tension' | 'test' | 'thermometre' | 'uterus' | 'valise';
const src = (n: string) => new URL(`../img/o/${n}.webp`, import.meta.url).href;
export const obj = (n: Obj, size = 0, cls = '') => `<img class="o3${cls ? ' ' + cls : ''}" src="${src(n)}" alt="" aria-hidden="true" decoding="sync" draggable="false"${size ? ` width="${size}" height="${size}" style="width:${size}px;height:${size}px"` : ''}>`;
/** L'objet de chaque fiche : le même partout où elle est proposée. */
const OF: Record<string, Obj> = {
  painlog: 'bouillotte', pain: 'bouillotte', pms: 'nuage', symstats: 'loupe', trends: 'courbes', compare: 'cartes', review: 'collier', links: 'etoile', consult: 'stetho', report: 'rapport', visits: 'calendrier', beforeafter: 'nuancier', notes: 'livre', year: 'coquillage', alertlog: 'cloche', temps: 'thermometre',
  perilog: 'eventail', pregweek: 'biberon', food: 'pomme', kicks: 'coeur', contr: 'horloge', bag: 'valise', birthplan: 'lettre', baby: 'biberon', after: 'feuille', first: 'etoile', loss: 'bougie', ttc: 'fleur', urgent: 'horloge', treat: 'pilules', prevention: 'bouclier', bp: 'tension', protimer: 'sablier', point: 'boussole',
  breathe: 'lotus', stretch: 'tapis', kegel: 'haltere', sounds: 'casque', cyclelab: 'collier', quiz: 'ampoule', words: 'livre', health: 'coeur', contra: 'pilules', pin: 'cadenas', export: 'coffre', import: 'cle', reminders: 'cloche', myrem: 'horloge', alerts: 'stetho', moments: 'valise', partner: 'lettre', ics: 'calendrier',
  pastp: 'goutte', kit: 'serviette', categories: 'cartes', previsions: 'goutte', plus: 'coquillage', durations: 'collier', home: 'nuancier', mode: 'boussole',
};
export const objOf = (sheet: string): Obj | undefined => OF[sheet];
/** L'objet d'une fiche, sinon l'icône au trait. */
export const objOr = (sheet: string, ic: string, size = 36) => { const o = OF[sheet]; return o ? obj(o, size) : icon(ic); };
/** Pose l'objet en haut à droite d'une carte déjà écrite. */
export const withObj = (n: Obj, card: string) => card.replace(/^\s*(<section[^>]*>)/, (_, s: string) => s + obj(n, 58, 'o3-r'));
/** L'objet de chaque situation, le même au premier lancement et dans « Ma situation ». */
const MODE_OBJ: Record<string, Obj> = { standard: 'collier', conception: 'fleur', pregnancy: 'coeur', postpartum: 'oreiller', perimenopause: 'eventail', hormone: 'etoile', nowomb: 'ruban' };
export const modeObj = (m: string) => (MODE_OBJ[m] ? obj(MODE_OBJ[m], 42) : '');
/** Les objets du haut des autres onglets, lus d'avance quand l'app est au repos : ils sont là dès le premier appui, au lieu d'apparaître après (0.191). Sans réseau : ils viennent du cache de l'app. */
const SOON: Obj[] = ['bouee', 'telephone', 'horloge', 'goutte', 'calendrier', 'collier', 'bouillotte', 'tasse', 'lune', 'coeur', 'pilules', 'cartes', 'nuancier', 'cadenas', 'coffre', 'cloche', 'boussole', 'etoile', 'valise', 'lettre', 'stetho', 'rapport', 'nuage', 'loupe', 'courbes', 'livre', 'lotus', 'haltere', 'uterus'];
const kept: HTMLImageElement[] = [];
export function warm(): void {
  if (kept.length || typeof Image === 'undefined') return;
  for (const n of SOON) { const i = new Image(); i.src = src(n); kept.push(i); }
}

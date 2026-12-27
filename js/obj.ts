// Les objets 3D (0.157) : modélisés pour Nacre dans Blender, gardés avec l'app pour s'afficher sans connexion. Décor seulement : le mot est toujours écrit à côté.
import { icon } from './icons.ts';
export type Obj = 'avocat' | 'biberon' | 'bouclier' | 'bouee' | 'bouillotte' | 'bulle' | 'cadenas' | 'calendrier' | 'cartes' | 'cloche' | 'coeur' | 'coffre' | 'collier' | 'coquillage' | 'courbes' | 'eventail' | 'goutte' | 'lettre' | 'livre' | 'lotus' | 'loupe' | 'lune' | 'nuancier' | 'perle' | 'pilules' | 'rapport' | 'sablier' | 'stetho' | 'tapis' | 'tension' | 'test' | 'thermometre' | 'valise';
const src = (n: string) => new URL(`../img/o/${n}.webp`, import.meta.url).href;
export const obj = (n: Obj, size = 0, cls = '') => `<img class="o3${cls ? ' ' + cls : ''}" src="${src(n)}" alt="" aria-hidden="true" decoding="sync" draggable="false"${size ? ` width="${size}" height="${size}" style="width:${size}px;height:${size}px"` : ''}>`;
/** L'objet de chaque fiche : le même partout où elle est proposée. */
const OF: Record<string, Obj> = {
  painlog: 'bouillotte', pain: 'bouillotte', pms: 'lune', symstats: 'loupe', trends: 'courbes', compare: 'courbes', review: 'loupe', links: 'coeur', consult: 'stetho', report: 'rapport', visits: 'livre', beforeafter: 'courbes', notes: 'livre', year: 'coquillage', alertlog: 'cloche', temps: 'thermometre',
  perilog: 'eventail', pregweek: 'biberon', food: 'loupe', kicks: 'coeur', contr: 'sablier', bag: 'valise', birthplan: 'lettre', baby: 'biberon', after: 'coeur', first: 'livre', loss: 'lotus', ttc: 'coeur', urgent: 'bouee', treat: 'pilules', prevention: 'bouclier', bp: 'tension', protimer: 'sablier', point: 'cartes',
  breathe: 'lotus', stretch: 'tapis', kegel: 'sablier', sounds: 'coquillage', cyclelab: 'collier', quiz: 'cartes', words: 'livre', health: 'coeur', contra: 'pilules', pin: 'cadenas', export: 'coffre', import: 'coffre', reminders: 'cloche', myrem: 'cloche', alerts: 'stetho', moments: 'valise', partner: 'lettre', ics: 'calendrier',
  pastp: 'goutte', kit: 'valise', categories: 'goutte', previsions: 'goutte', plus: 'coquillage', durations: 'collier', home: 'nuancier', mode: 'coeur',
};
export const objOf = (sheet: string): Obj | undefined => OF[sheet];
/** L'objet d'une fiche, sinon l'icône au trait. */
export const objOr = (sheet: string, ic: string, size = 36) => { const o = OF[sheet]; return o ? obj(o, size) : icon(ic); };
/** Pose l'objet en haut à droite d'une carte déjà écrite. */
export const withObj = (n: Obj, card: string) => card.replace(/^\s*(<section[^>]*>)/, (_, s: string) => s + obj(n, 58, 'o3-r'));

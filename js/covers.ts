// Couvertures (0.107, objets 3D depuis la 0.157) : un objet par famille d'articles, sur un fond aux couleurs de la palette choisie.
import { t } from './i18n.ts';
import { obj, type Obj } from './obj.ts';

export type Fam = 'cycle' | 'pain' | 'daily' | 'hard' | 'sex' | 'contra' | 'baby' | 'stages' | 'help';
const TINT: Record<Fam, string> = { cycle: '--b2', pain: '--b1', daily: '--b3', hard: '--b4', sex: '--b2', contra: '--b2', baby: '--b1', stages: '--b3', help: '--b1' };
export const famOf = (theme: string): Fam => (({ [t('Comprendre son cycle')]: 'cycle', [t('Douleurs et santé')]: 'pain', [t('Au quotidien')]: 'daily', [t('Moments difficiles')]: 'hard', [t('Sexualité et prévention')]: 'sex', [t('Contraception')]: 'contra', [t('Bébé, grossesse, après')]: 'baby', [t('Autres étapes de la vie')]: 'stages', [t('Besoin d\'aide')]: 'help' }) as Record<string, Fam>)[theme] ?? 'cycle';
/** Le dessin seul, à poser dans une boîte qui a la classe « cv ». */
export const cover = (f: Fam) => obj(COVER[f]);
const COVER: Record<Fam, Obj> = { cycle: 'collier', pain: 'bouillotte', daily: 'lotus', hard: 'lune', sex: 'coeur', contra: 'pilules', baby: 'biberon', stages: 'eventail', help: 'bouee' };
export const tint = (f: Fam) => `--tint:var(${TINT[f]})`;

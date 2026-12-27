// Couvertures (0.107, objets 3D depuis la 0.157) : un objet par famille d'articles, sur un fond aux couleurs de la palette choisie.
import { t } from './i18n.ts';
import { obj, type Obj } from './obj.ts';

export type Fam = 'cycle' | 'pain' | 'daily' | 'hard' | 'sex' | 'contra' | 'baby' | 'stages' | 'help';
const TINT: Record<Fam, string> = { cycle: '--b2', pain: '--b1', daily: '--b3', hard: '--b4', sex: '--b2', contra: '--b2', baby: '--b1', stages: '--b3', help: '--b1' };
export const famOf = (theme: string): Fam => (({ [t('Comprendre son cycle')]: 'cycle', [t('Douleurs et santé')]: 'pain', [t('Au quotidien')]: 'daily', [t('Moments difficiles')]: 'hard', [t('Sexualité et prévention')]: 'sex', [t('Contraception')]: 'contra', [t('Bébé, grossesse, après')]: 'baby', [t('Autres étapes de la vie')]: 'stages', [t('Besoin d\'aide')]: 'help' }) as Record<string, Fam>)[theme] ?? 'cycle';
/** Le dessin seul, à poser dans une boîte qui a la classe « cv ». */
export const cover = (f: Fam, art = '') => obj(artObj(f, art));
export const artObj = (f: Fam, art = ''): Obj => ART[art] || COVER[f];
/** Autres objets d'une famille, quand deux cartes voisines montreraient le même. */
const ALSO: Record<Fam, Obj[]> = { cycle: ['calendrier', 'goutte'], pain: ['nuage', 'uterus'], daily: ['tasse', 'feuille'], hard: ['coeur', 'bulle'], sex: ['fleur', 'cle'], contra: ['parapluie', 'anneau'], baby: ['feuille', 'coeur'], stages: ['soleil', 'boussole'], help: ['telephone', 'bulle'] };
/** Des couvertures toutes différentes pour des cartes côte à côte. */
export function coversOf(xs: { f: Fam; art: string }[]): string[] {
  const used = new Set<Obj>();
  return xs.map(({ f, art }) => { const o = [artObj(f, art), ...ALSO[f], COVER[f]].find((x) => !used.has(x)) || artObj(f, art); used.add(o); return obj(o); });
}
const COVER: Record<Fam, Obj> = { cycle: 'collier', pain: 'bouillotte', daily: 'tasse', hard: 'lune', sex: 'coeur', contra: 'pilules', baby: 'biberon', stages: 'eventail', help: 'bouee' };
export const tint = (f: Fam) => `--tint:var(${TINT[f]})`;
/** L'objet d'un article, choisi pour son sujet (0.158) ; sans lui, celui de la famille. */
const ART: Record<string, Obj> = {
  phases: 'collier', discharge: 'goutte', late: 'horloge', firstperiod: 'etoile', restart: 'feuille', hormone: 'nuancier', puberty: 'fleur', amenorrhea: 'calendrier', poi: 'sablier', heat: 'soleil',
  pain: 'bouillotte', heavy: 'goutte', pms: 'nuage', pcos: 'loupe', infections: 'savon', emergency: 'bouee', endometriosis: 'uterus', spotting: 'goutte', iron: 'pomme', migraine: 'nuage', painrelief: 'pilules', pmdd: 'nuage', fibroids: 'uterus', adenomyosis: 'uterus', cysts: 'loupe', thyroid: 'stetho', breastpain: 'stetho', acne: 'savon', hairs: 'cartes', cystitis: 'gourde', vulva: 'fleur', leaks: 'parapluie', prolapse: 'haltere', endolife: 'feuille', pcoslife: 'pomme', endotalk: 'bulle', fatigue: 'oreiller', recurvag: 'savon', lichen: 'fleur', breastlump: 'loupe', gynocancer: 'ruban', hyster: 'feuille',
  protections: 'serviette', sport: 'haltere', food: 'pomme', sleep: 'oreiller', mood: 'nuage', tampon: 'tampon', cup: 'coupe', pantypads: 'serviette', hygiene: 'savon', swim: 'bouee', travel: 'valise', work: 'rapport', nightwork: 'lune', stress: 'lotus', alcohol: 'tasse', weight: 'pomme', talkteen: 'bulle', firstperioddad: 'bulle', partner: 'lettre', reds: 'haltere', bodychange: 'fleur', disability: 'boussole', neuro: 'ampoule', transperiod: 'nuancier',
  firstgyn: 'stetho', pelvicexam: 'stetho', smear: 'loupe', hpv: 'bouclier', sti: 'bouclier', consent: 'bulle', firsttime: 'etoile', pleasure: 'fleur', libido: 'coeur', lube: 'goutte', painsex: 'bouillotte', periodsex: 'coeur', vulvalook: 'fleur', desirediff: 'bulle',
  contraception: 'cle', missedpill: 'horloge', strings: 'sterilet', ec: 'pilules', c_pill: 'pilules', c_patchring: 'anneau', c_implant: 'bouclier', c_hiud: 'sterilet', c_copper: 'sterilet', c_injection: 'calendrier', c_condoms: 'bouclier', c_barrier: 'parapluie', c_natural: 'thermometre', c_sterile: 'cadenas', c_stop: 'feuille', c_effects: 'loupe', postpill: 'feuille', pillmeds: 'pilules', noperiodchoice: 'calendrier',
  conceive: 'fleur', earlypreg: 'test', postpartum: 'feuille', afterbirth: 'telephone', ivg: 'stetho', miscarriage: 'bougie', preconception: 'feuille', ovtests: 'test', bbt: 'thermometre', fertilitycheck: 'loupe', malefertility: 'courbes', ivf: 'boussole', ectopic: 'bouee', nausea: 'tasse', pregfood: 'avocat', pregmove: 'tapis', preghealth: 'tension', birthsigns: 'valise', csection: 'coeur', breastfeeding: 'biberon', postbody: 'fleur', postsex: 'coeur', partnerpp: 'lettre',
  peri: 'eventail', menopause: 'soleil', breast: 'calendrier', hotflashes: 'eventail', mht: 'pilules', nohormones: 'feuille', vagdry: 'goutte', bones: 'os', heart: 'coeur', menosleep: 'oreiller', menomind: 'ampoule', pericontra: 'parapluie', earlymeno: 'sablier',
  afterloss: 'bougie', babyloss: 'bougie', afterabort: 'feuille', infertmind: 'nuage', relation: 'bulle', sexting: 'cadenas', eating: 'coeur', help: 'telephone',
};

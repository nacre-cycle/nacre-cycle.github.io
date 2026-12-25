// Libellés traduits des valeurs enregistrées (les données gardent des codes neutres, l'affichage traduit).
import { S } from './app.ts';
import { t } from './i18n.ts';
import type { Contra, Flow, Mode } from './model.ts';

export const flowLabel = (f: Flow) => ({ spotting: t('Traces de sang'), light: t('Léger'), medium: t('Moyen|flux'), heavy: t('Abondant'), xheavy: t('Très abondant') })[f];
export const painLabel = (n: number) => [t('Aucune|douleur'), t('Légère'), t('Moyenne|douleur'), t('Forte')][n] ?? '';
export const symLabel = (k: string) => ({
  cramps: t('Crampes'), headache: t('Maux de tête'), bloating: t('Ballonnements'), breasts: S.state?.profile.mode === 'hormone' && !S.state.profile.noWomb ? t('Poitrine sensible') : t('Seins sensibles'), acne: t('Acné'),
  fatigue: t('Fatigue'), digestive: t('Troubles digestifs'), cravings: t('Envies'), backache: t('Mal de dos'), nausea: t('Nausées'),
  fever: t('Fièvre'), hotflash: t('Bouffées de chaleur'), constipation: t('Constipation'), diarrhea: t('Diarrhée'), dizziness: t('Vertiges'), oilyskin: t('Peau grasse'), hairloss: t('Chute de cheveux'), appetite: t('Plus d\'appétit'), migraine: t('Migraine'), spotting_pain: t('Douleur à l\'ovulation'), insomnia: t('Insomnie'), hair: t('Pilosité'), dryness: t('Sécheresse intime'), joints: t('Douleurs articulaires'),
  pelvic: t('Pesanteur dans le bas-ventre'), neck: t('Nuque raide'), muscles: t('Courbatures'), legs: t('Jambes lourdes'), vomit: t('Vomissements'), gas: t('Gaz'), heartburn: t('Brûlures d\'estomac'), noappetite: t('Moins d\'appétit'),
  sleepy: t('Somnolence'), dreams: t('Rêves intenses'), brainfog: t('Esprit embrumé'), palpit: t('Palpitations'), clumsy: t('Maladresse'), dryskin: t('Peau sèche'), itchskin: t('Peau qui gratte'),
  vitch: t('Démangeaisons intimes'), vburn: t('Brûlures intimes'), vodor: t('Odeur inhabituelle'), peeoften: t('Envie fréquente d\'uriner'), peeburn: t('Brûlure en urinant'), leaks: t('Fuites urinaires'),
  chills: t('Frissons'), swelling: t('Mains ou pieds gonflés'), cold: t('Rhume ou grippe'),
} as Record<string, string>)[k] ?? k;
export const moodLabel = (k: string) => ({
  calm: t('Calme'), happy: t('Joie'), irritable: t('Irritable'), anxious: t('Anxiété'), sad: t('Triste'), sensitive: t('Sensible'), low: t('Sans énergie'),
  energetic: t('Énergie|humeur'), confident: t('Confiance en moi'), motivated: t('Motivation'), loving: t('Tendresse'), social: t('Envie de voir du monde'), angry: t('Colère'), swings: t('Humeur changeante'),
  overwhelmed: t('Tout me dépasse'), restless: t('Agitation'), lonely: t('Solitude'), guilty: t('Culpabilité'), unmotivated: t('Aucune envie'), dark: t('Idées noires'),
} as Record<string, string>)[k] ?? k;
export const areaLabel = (k: string) => ({ belly: t('Ventre'), back: t('Dos'), head: t('Tête'), breasts: t('Poitrine'), legs: t('Jambes'), lowbelly: t('Bas du ventre'), sideR: t('Côté droit'), sideL: t('Côté gauche'), pelvis: t('Vulve, vagin'), lowback: t('Bas du dos'), buttocks: t('Fesses, sacrum'), shoulders: t('Épaules') } as Record<string, string>)[k] ?? k;
export const disLabel = (k: string) => ({ dry: t('Sèches'), sticky: t('Collantes'), creamy: t('Crémeuses'), eggwhite: t('Filantes (blanc d\'œuf)'), unusual: t('Inhabituelles') } as Record<string, string>)[k] ?? k;
export const medLabel = (k: string) => ({ painkiller: t('Antidouleur'), antiinflam: t('Anti-inflammatoire'), iron: t('Fer'), other: t('Autre médicament') } as Record<string, string>)[k] ?? k;
export const mucusLabel = (k: string) => ({ dry: t('Sèche'), sticky: t('Collante'), creamy: t('Crémeuse'), watery: t('Aqueuse'), eggwhite: t('Blanc d\'œuf') } as Record<string, string>)[k] ?? k;
export const contraLabel = (c: Contra) => ({
  none: t('Aucune'), condom: t('Préservatif'), copper: t('Stérilet au cuivre'), pill: t('Pilule'), hiud: t('Stérilet hormonal'), implant: t('Implant'),
  injection: t('Injection'), ring: t('Anneau vaginal'), patch: t('Patch'), other_h: t('Autre, hormonale'), other_nh: t('Autre, non hormonale'),
})[c];
export const regimenLabel = (r?: string) => (r === '24_4' ? t('24 jours + 4 jours de pause') : r === 'cont' ? t('En continu, sans pause') : t('21 jours + 7 jours de pause'));
export const modeLabel = (m: Mode | 'nowomb') => ({
  nowomb: t('Je n\'ai plus d\'utérus'),
  standard: t('Suivre mon cycle'), conception: t('Je souhaite une grossesse'), pregnancy: t('Je suis enceinte'),
  postpartum: t('J\'ai accouché récemment'), perimenopause: t('Périménopause'), hormone: t('Testostérone ou transition'),
})[m];
export const confLabel = (c: string) => ({ high: t('Prévision fiable'), mid: t('Prévision indicative'), low: t('Estimation large') } as Record<string, string>)[c];
/** Précisions sur les rapports (0.99). */
export const SEXY = ['solo', 'orgasm', 'noorgasm', 'lube', 'sexpain', 'sexbleed'];
export const sexyLabel = (k: string) => ({ solo: t('En solo'), orgasm: t('Orgasme'), noorgasm: t('Sans orgasme'), lube: t('Lubrifiant'), sexpain: t('Douleur'), sexbleed: t('Saignement après') } as Record<string, string>)[k] ?? k;

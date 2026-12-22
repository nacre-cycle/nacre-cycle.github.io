// Sources de chaque contenu, communes à toutes les langues : [titre, adresse][].
import bebe from './bebe.ts';
import contra from './contra.ts';
import menopause from './menopause.ts';
import quotidien from './quotidien.ts';
import sante from './sante.ts';
import sexe from './sexe.ts';
import grossesse from './grossesse.ts';
import prevention from './prevention.ts';
import point from './point.ts';
import jour from './jour.ts';
import parcours from './parcours.ts';
import apres from './apres.ts';
import outils from './outils.ts';
import perte from './perte.ts';
import corps from './corps.ts';
import vie from './vie.ts';
const s: Record<string, [string, string][]> = { ...sante, ...quotidien, ...sexe, ...contra, ...bebe, ...menopause, ...grossesse, ...prevention, ...point, ...jour, ...parcours, ...apres, ...outils, ...perte, ...corps, ...vie } as unknown as Record<string, [string, string][]>;
export default s;

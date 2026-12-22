// Contenu long, en français. Chaque langue a le même fichier et la même structure (tests/content.js le vérifie).
import type { Content } from '../../content.ts';
import bebe from './bebe.ts';
import contra from './contra.ts';
import menopause from './menopause.ts';
import quotidien from './quotidien.ts';
import sante from './sante.ts';
import sexe from './sexe.ts';
import daily from './jour.ts';
import paths from './parcours.ts';
import preg from './grossesse.ts';
import prev from './prevention.ts';
import quiz from './quiz.ts';
import words from './lexique.ts';
import point from './point.ts';
import after from './apres.ts';
import local from './pays.ts';
const c: Content = { arts: { ...sante, ...quotidien, ...sexe, ...contra, ...bebe, ...menopause }, daily, paths, preg, after, local, quiz, words, point, prevention: prev };
export default c;

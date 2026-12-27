// Bloc 2 de la 0.13 (2026-12-19) : bibliothèque d'articles hors ligne, avec recherche, et « À lire aujourd'hui ».
// Contenus généraux, sans diagnostic. À faire relire par un ou une professionnelle de santé avant la sortie publique.
import { modeKey } from './womb.ts';
import { LIB2, libPages2 } from './library2.ts';
import { content, md } from './content.ts';
import { featRow, findFeatures, useful } from './features.ts';
import { S, on, onInput, sheetView, commit, openSheet, render, onRender } from './app.ts';
import { esc, today, parse } from './core.ts';
import { icon } from './icons.ts';
import { cover, famOf, tint, type Fam } from './covers.ts';
import { soft } from './glyphs.ts';
import { t, tn } from './i18n.ts';
import { isTeen, type Analysis } from './cycles.ts';
import type { State } from './model.ts';
import { phaseOf } from './more.ts';

/** Anti-inflammatoires et grossesse (ANSM) : rappelé partout où l'on parle d'antidouleurs. */
export const NOAINS = () => t('Enceinte, ne prends pas d\'anti-inflammatoire (ibuprofène, par exemple) sans avis médical : c\'est interdit à partir du 6ᵉ mois, même une seule prise.');
const P = (s: string) => `<p>${s}</p>`;
const UL = (xs: string[]) => `<ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const H = (s: string) => `<h3>${s}</h3>`;
const page = (title: string, body: string) => `<h2>${title}</h2><div class="prose">${body}</div>`;

/** Nouveaux articles (les autres pages existent déjà dans info, extras, more, tools). */
export const libPages: Record<string, () => string> = {
  discharge: () => page(t('Les pertes vaginales'),
    P(t('Les pertes sont normales : elles nettoient et protègent le vagin. Leur aspect change au fil du cycle.')) +
    UL([t('Après les règles : peu de pertes, plutôt sèches ou collantes.'), t('Avant l\'ovulation : plus abondantes, crémeuses puis claires et filantes, comme du blanc d\'œuf cru.'), t('Après l\'ovulation : plus épaisses et moins abondantes.')]) +
    H(t('Quand en parler à un ou une professionnelle de santé')) +
    UL([t('une odeur forte et inhabituelle (par exemple de poisson) ;'), t('des pertes grises, vertes ou jaunes, ou qui ressemblent à du lait caillé ;'), t('des démangeaisons, des brûlures ou une douleur en urinant ;'), t('des saignements en dehors des règles ou après les rapports.')])),
  infections: () => page(t('Mycose, vaginose, infections'),
    P(t('Ces infections sont très fréquentes et se soignent bien. Elles ne sont pas un signe de manque d\'hygiène.')) +
    H(t('Mycose')) + P(t('Démangeaisons, brûlures, pertes blanches et épaisses. Elle est favorisée par les antibiotiques, la grossesse ou l\'humidité. Des traitements existent en pharmacie ; si c\'est la première fois, si ça revient souvent, si tu es enceinte, si tu allaites ou si tu as moins de 16 ans, consulte.')) +
    H(t('Vaginose bactérienne')) + P(t('Pertes grisâtres avec une odeur de poisson, souvent plus forte après les rapports. Elle se traite avec un médicament sur ordonnance.')) +
    H(t('Infections sexuellement transmissibles')) + P(t('Beaucoup ne donnent aucun symptôme. Un dépistage est conseillé après un rapport sans préservatif ou avec un nouveau ou une nouvelle partenaire ; en France, il est gratuit dans les CeGIDD (centres de dépistage), et possible sans ordonnance en laboratoire (gratuit avant 26 ans ; ensuite, le test du VIH est gratuit et les autres sont remboursés en partie).')) +
    P(t('Évite les douches vaginales et les savons parfumés : ils déséquilibrent la flore et favorisent les infections.'))),
  contraception: () => page(t('Choisir sa contraception'),
    P(t('Il n\'y a pas de contraception idéale pour tout le monde. La meilleure est celle qui te convient, et que tu peux utiliser sans difficulté.')) +
    UL([t('<b>Préservatif</b> : la seule méthode qui protège aussi des infections sexuellement transmissibles.'), t('<b>Pilule</b> : à prendre chaque jour ; efficace si on l\'oublie rarement.'), t('<b>Stérilet (DIU) hormonal ou au cuivre</b> : posé pour plusieurs années, très efficace, on n\'y pense plus.'), t('<b>Implant</b> : un petit bâtonnet sous la peau du bras, pour 3 ans au maximum.'), t('<b>Anneau, patch, injection</b> : des hormones, avec un rythme mensuel, hebdomadaire ou trimestriel.')]) +
    P(t('Les méthodes avec œstrogènes (pilule combinée, anneau, patch) ne conviennent pas à tout le monde : signale si tu fumes, si tu as des migraines (surtout avec aura, ou après 35 ans), de la tension, si tu as accouché récemment ou si tu allaites, ou en cas d\'antécédent de phlébite, d\'embolie ou d\'AVC, chez toi ou dans ta famille.')) +
    P(t('Les méthodes basées sur le calendrier ou les applications sont beaucoup moins fiables. La fenêtre fertile de Nacre est une estimation : elle ne doit pas servir de contraception.')) +
    P(t('Un ou une médecin, une sage-femme ou un centre de santé sexuelle peut t\'aider à choisir. En France, les contraceptions remboursées sont gratuites avant 26 ans (pas le patch ni l\'anneau).'))),
  conceive: () => page(t('Essayer d\'avoir un bébé'),
    P(t('Pour une personne en bonne santé de moins de 40 ans, environ 8 couples sur 10 obtiennent une grossesse en un an.')) +
    UL([t('Les rapports tous les 2 à 3 jours tout au long du cycle suffisent : pas besoin de viser un jour précis.'), t('Les jours les plus favorables sont les 2 à 3 jours avant l\'ovulation.'), t('Commence l\'acide folique (vitamine B9) au moins un mois avant d\'essayer : il protège le développement du bébé.'), t('Arrêter le tabac et l\'alcool aide, pour les deux partenaires.')]) +
    P(t('Les tests d\'ovulation, la glaire et la température (situation « Je souhaite une grossesse ») aident à repérer la période fertile.')) +
    P(t('Consulte après un an d\'essais, ou après 6 mois à partir de 35 ans, ou plus tôt si tes cycles sont très irréguliers ou douloureux.'))),
  earlypreg: () => page(t('Premiers signes de grossesse'),
    P(t('Le signe le plus fréquent est un retard de règles. D\'autres signes peuvent apparaître : seins tendus, nausées, fatigue, envies fréquentes d\'uriner. Ils ressemblent souvent à ceux d\'avant les règles.')) +
    P(t('Un test urinaire est fiable à partir du jour où les règles étaient attendues. S\'il est négatif mais que les règles n\'arrivent pas, refais-en un quelques jours plus tard.')) +
    P(t('Un saignement ou une douleur forte en début de grossesse n\'est pas toujours grave, mais demande un avis médical le jour même. Va aux urgences si tu saignes et que tu as mal au ventre, même d\'un seul côté, ou de la fièvre. Saignement abondant, douleur très forte, douleur à l\'épaule ou malaise : appelle le 15 ou le 112.')) +
    P(t('Si la grossesse est confirmée, tu peux passer Nacre en mode grossesse dans Réglages, « Ma situation ».'))),
  postpartum: () => page(t('Le retour des règles après l\'accouchement'),
    P(t('Les saignements des premières semaines (lochies) ne sont pas des règles. Ils diminuent peu à peu et s\'arrêtent souvent vers 6 semaines, parfois un peu plus tard.')) +
    P(t('Sans allaitement, les règles reviennent souvent 6 à 8 semaines après la naissance. Avec un allaitement, elles peuvent revenir bien plus tard, parfois après le sevrage.')) +
    P(t('<b>L\'ovulation a lieu avant le retour des règles</b> : une grossesse est possible avant les premières règles. C\'est possible dès 3 semaines après la naissance, même en allaitant : parle de contraception avant de quitter la maternité.')) +
    P(t('Les premiers cycles sont souvent irréguliers. Note-les quand ils reviennent : Nacre réapprendra ton rythme.')) +
    H(t('Baby blues ou dépression du post-partum ?')) + P(t('Dans les jours qui suivent la naissance, beaucoup de personnes traversent un « baby blues » : pleurs, émotions à fleur de peau, anxiété, fatigue. Il passe en général dans les deux semaines.')) + P(t('Si la tristesse, l\'anxiété ou le sentiment de ne pas y arriver durent plus longtemps, s\'aggravent, ou apparaissent plus tard (jusqu\'à un an après la naissance), il peut s\'agir d\'une dépression du post-partum. Elle est fréquente, elle n\'est la faute de personne, et elle se soigne : parles-en à ta sage-femme, à ton médecin ou à la PMI.')) + P(t('<b>En cas d\'idées noires ou de pensées de te faire du mal</b>, appelle le 3114 (France, gratuit, 24 h sur 24) ou le numéro d\'urgence de ton pays.'))),
  firstperiod: () => page(t('Les premières règles'),
    P(t('Les premières règles arrivent le plus souvent entre 10 et 15 ans, parfois dès 8 ou 9 ans, environ deux ans après le début du développement des seins.')) +
    P(t('Les premières années, les cycles sont souvent irréguliers : de 21 à 45 jours, le temps que le corps trouve son rythme. Si tu passes 3 mois sans règles, parles-en à un ou une médecin.')) +
    P(t('Garde une protection dans ton sac. Serviettes, culottes menstruelles, tampons ou coupe : choisis ce avec quoi tu es à l\'aise.')) +
    P(t('Parles-en à un adulte de confiance ou à un ou une médecin si tu n\'as pas eu tes règles à 15 ans, si elles durent plus de 7 jours, ou si elles sont très douloureuses.'))),
  protections: () => page(t('Bien choisir ses protections'),
    UL([t('<b>Serviettes et protège-slips</b> : simples, à changer toutes les 4 à 6 heures.'), t('<b>Culottes menstruelles</b> : lavables, jusqu\'à 12 heures selon le flux.'), t('<b>Tampons</b> : à changer toutes les 4 à 6 heures, pas plus ; prends l\'absorption la plus faible qui suffit.'), t('<b>Coupe et disque menstruels</b> : réutilisables, à vider au bout de 6 heures au plus, à stériliser entre deux règles.')]) +
    P(t('La nuit, préfère une serviette ou une culotte menstruelle.')) +
    H(t('Le syndrome du choc toxique')) +
    P(t('Rare mais grave, il est lié aux protections internes portées trop longtemps. Forte fièvre brutale, éruption comme un coup de soleil, vomissements, diarrhée ou malaise pendant tes règles : retire ta protection et appelle le 15 ou le 112.'))),
  sport: () => page(t('Sport et cycle'),
    P(t('Bouger pendant les règles est possible et peut même soulager les crampes. Écoute ton corps : marche, yoga ou étirements si tu manques d\'énergie, plus intense si tu en as envie.')) +
    P(t('Certaines personnes se sentent plus fortes en première partie de cycle, d\'autres ne voient aucune différence. Les études ne permettent pas de dire qu\'il faut adapter son entraînement à sa phase.')) +
    P(t('Des règles qui s\'arrêtent avec beaucoup d\'entraînement et peu d\'alimentation sont un signal d\'alerte (déficit énergétique) : parles-en à un ou une professionnelle de santé.'))),
  food: () => page(t('Alimentation, fer et cycle'),
    P(t('Des règles abondantes font perdre du fer. Un manque de fer donne fatigue, essoufflement, ongles cassants ou vertiges.')) +
    UL([t('Le fer se trouve dans la viande, le poisson, les œufs, les légumineuses (lentilles, pois chiches), le tofu et les légumes verts.'), t('La vitamine C (agrumes, kiwi, poivron) aide à absorber le fer végétal ; le thé et le café au moment du repas le freinent.'), t('Les envies de sucré avant les règles sont fréquentes : des repas réguliers aident à les apaiser.')]) +
    P(t('En cas de grande fatigue avec des règles abondantes, une simple prise de sang peut vérifier ton taux de fer.'))),
  sleep: () => page(t('Sommeil et cycle'),
    P(t('Juste avant et pendant les règles, le sommeil est souvent moins bon : la baisse des hormones, la température du corps et les douleurs y jouent.')) +
    UL([t('Une chambre fraîche aide, surtout en fin de cycle quand la température du corps est plus haute.'), t('Une bouillotte ou un antidouleur avant de dormir peut éviter que la douleur te réveille.'), t('Des horaires réguliers et moins d\'écrans le soir aident tout au long du cycle.')]) + P(NOAINS()) +
    P(t('En périménopause, les sueurs nocturnes gênent souvent le sommeil : il existe des solutions, parles-en.'))),
  mood: () => page(t('Humeur et cycle'),
    P(t('Les variations d\'humeur au fil du cycle sont fréquentes : irritabilité, tristesse ou anxiété en fin de cycle, plus d\'élan après les règles.')) +
    P(t('Quand ces changements sont très forts, au point de gêner les relations, le travail ou les études, et qu\'ils disparaissent quelques jours après le début des règles, on parle de trouble dysphorique prémenstruel. Il se soigne.')) +
    P(t('Noter ton humeur dans Nacre pendant 2 ou 3 cycles aide à voir si elle suit ton cycle. L\'« Analyse par symptôme » le montre.')) +
    P(t('<b>Si tu as des idées noires, n\'attends pas</b> : en France, le 3114 répond jour et nuit, gratuitement.'))),
  menopause: () => page(t('La ménopause'),
    P(t('On parle de ménopause après 12 mois consécutifs sans règles, en moyenne vers 51 ans. Dans les années qui précèdent (la périménopause), les cycles deviennent irréguliers.')) +
    UL([t('bouffées de chaleur et sueurs nocturnes ;'), t('troubles du sommeil, de l\'humeur, de la concentration ;'), t('sécheresse vaginale, douleurs pendant les rapports ;'), t('douleurs articulaires.')]) +
    P(t('Ces symptômes ne sont pas une fatalité : traitement hormonal, solutions non hormonales, hydratants vaginaux. Parles-en à un ou une médecin.')) +
    P(t('Un saignement qui survient après la ménopause doit toujours être montré à un ou une médecin.'))),
};

/** Le sommaire : thèmes → [page, titre, résumé]. */
const LIB = () => [
  [t('Comprendre son cycle'), [
    ['phases', t('Le cycle expliqué'), t('Les quatre phases et ce qu\'elles changent')],
    ['discharge', t('Les pertes vaginales'), t('Ce qui est normal, ce qui doit alerter')],
    ['late', t('Un retard de règles'), t('Les causes les plus fréquentes')],
    ['firstperiod', t('Les premières règles'), t('À quoi s\'attendre les premières années')],
  ]],
  [t('Douleurs et santé'), [
    ['pain', t('Règles douloureuses et endométriose'), t('Quand la douleur n\'est pas normale')],
    ['heavy', t('Règles abondantes'), t('Comment savoir, que faire')],
    ['pms', t('Syndrome prémenstruel'), t('Les jours avant les règles')],
    ['pcos', t('Syndrome des ovaires polykystiques (SOPK)'), t('Cycles longs, acné, pilosité')],
    ['infections', t('Mycose, vaginose, infections'), t('Fréquentes, et elles se soignent')],
    ['emergency', t('Signes d\'urgence'), t('Quand consulter sans attendre')],
  ]],
  [t('Au quotidien'), [
    ['protections', t('Bien choisir ses protections'), t('Et le syndrome du choc toxique')],
    ['sport', t('Sport et cycle'), t('Bouger pendant les règles')],
    ['food', t('Alimentation, fer et cycle'), t('Fatigue, envies de sucré')],
    ['sleep', t('Sommeil et cycle'), t('Mieux dormir avant les règles')],
    ['mood', t('Humeur et cycle'), t('Variations normales, et quand en parler')],
  ]],
  [t('Contraception'), [
    ['contraception', t('Choisir sa contraception'), t('Les méthodes, en bref')],
    ['missedpill', t('Oubli de pilule : que faire ?'), t('Les bons réflexes')],
    ['strings', t('Vérifier les fils du stérilet'), t('Un geste une fois par mois')],
  ]],
  [t('Bébé, grossesse, après'), [
    ['conceive', t('Essayer d\'avoir un bébé'), t('Ce qui aide vraiment')],
    ['earlypreg', t('Premiers signes de grossesse'), t('Quand faire un test')],
    ['postpartum', t('Le retour des règles après l\'accouchement'), t('Et l\'ovulation avant les règles')],
    ['afterbirth', t('Après l\'accouchement : quand appeler'), t('Les signes à connaître après un accouchement')],
  ]],
  [t('Autres étapes de la vie'), [
    ['peri', t('Périménopause'), t('Les années avant la ménopause')],
    ['menopause', t('La ménopause'), t('Symptômes et solutions')],
    ['breast', t('Autopalpation des seins'), t('Comment faire, une fois par mois')],
  ]],
] as [string, [string, string, string][]][];
/** Deuil, violence, trouble alimentaire : jamais proposés au hasard, toujours trouvables. */
const HARD = ['afterloss', 'babyloss', 'afterabort', 'infertmind', 'relation', 'sexting', 'eating'];
const TENDER = [...HARD, 'ivg', 'miscarriage', 'ectopic', 'gynocancer'];
/** Articles du dossier content/ (0.99), rangés par thème ; un article absent de la langue affichée n'apparaît pas. */
const MORE = (): [string, string[]][] => [
  [t('Comprendre son cycle'), ['puberty', 'amenorrhea', 'poi', 'heat']],
  [t('Douleurs et santé'), ['painrelief', 'pmdd', 'fibroids', 'adenomyosis', 'cysts', 'thyroid', 'breastpain', 'acne', 'hairs', 'cystitis', 'vulva', 'leaks', 'prolapse', 'endolife', 'pcoslife', 'endotalk', 'fatigue', 'recurvag', 'lichen', 'breastlump', 'gynocancer', 'hyster']],
  [t('Au quotidien'), ['tampon', 'cup', 'pantypads', 'hygiene', 'swim', 'travel', 'work', 'nightwork', 'stress', 'alcohol', 'weight', 'talkteen', 'firstperioddad', 'partner', 'reds', 'bodychange', 'disability', 'neuro', 'transperiod']],
  [t('Sexualité et prévention'), ['firstgyn', 'pelvicexam', 'smear', 'hpv', 'sti', 'consent', 'firsttime', 'pleasure', 'libido', 'lube', 'painsex', 'periodsex', 'vulvalook', 'desirediff']],
  [t('Contraception'), ['c_pill', 'c_patchring', 'c_implant', 'c_hiud', 'c_copper', 'c_injection', 'c_condoms', 'c_barrier', 'c_natural', 'c_sterile', 'c_stop', 'c_effects', 'postpill', 'pillmeds', 'noperiodchoice']],
  [t('Bébé, grossesse, après'), ['preconception', 'ovtests', 'bbt', 'fertilitycheck', 'malefertility', 'ivf', 'ectopic', 'nausea', 'pregfood', 'pregmove', 'preghealth', 'birthsigns', 'csection', 'breastfeeding', 'postbody', 'postsex', 'partnerpp']],
  [t('Autres étapes de la vie'), ['hotflashes', 'mht', 'nohormones', 'vagdry', 'bones', 'heart', 'menosleep', 'menomind', 'pericontra', 'earlymeno']],
  [t('Moments difficiles'), HARD],
];
/** Page d'un article de content/, ou rien. */
export const contentPage = (k: string): string => { const x = content()?.arts[k]; return x ? page(esc(x.t), md(x.b)) : ''; };
/** Sommaire complet : les trois lots, fusionnés par thème. */
const LIBALL = () => {
  const out = LIB().map(([th, xs]) => [th, [...xs]] as [string, [string, string, string][]]);
  const arts = content()?.arts || {};
  for (const [th, ids] of MORE()) { const xs = ids.filter((k) => arts[k]).map((k) => [k, arts[k].t, arts[k].s] as [string, string, string]), f = out.find(([x]) => x === th); if (f) f[1].push(...xs); else if (xs.length) out.splice(3, 0, [th, xs]); }
  for (const [th, xs] of LIB2()) { const f = out.find(([x]) => x === th); if (f) f[1].push(...xs); else out.push([th, [...xs]]); }
  return out;
};
const allArticles = () => LIBALL().flatMap(([, xs]) => xs);

/** Toutes les pages lisibles (rempli par info.ts) : la recherche lit aussi les fiches santé et les signes d'urgence. */
export const ALL_PAGES: Record<string, () => string> = {};
const textOf = (k: string): string => contentPage(k) || (ALL_PAGES[k] || (libPages as any)[k] || (libPages2 as any)[k] || (() => ''))();

/** Articles qui parlent de ces mots (débuts de mots, sans accents), les plus proches d'abord : titre, puis résumé, puis texte. */
/** Les mots des gens, quand le titre en emploie d'autres (6 langues, sans accents). */
const SYN: Record<string, string> = {
  miscarriage: 'fausse couche miscarriage aborto espontaneo fehlgeburt', ectopic: 'extra uterine geu ectopic ectopico extrauterin',
  eating: 'anorexie boulimie tca anorexia bulimia essstorung magersucht binge atracon', afterloss: 'fausse couche deuil miscarriage aborto espontaneo fehlgeburt', babyloss: 'bebe mort ne deces stillbirth sternenkind', relation: 'violence conjugale controle toxique abuse gewalt violencia violenza', sexting: 'nudes photo nue chantage', transperiod: 'trans non binaire testosterone nonbinary no binario', neuro: 'autisme tdah adhd tea autism adhs', disability: 'handicap fauteuil disability discapacidad deficiencia behinderung disabilita', breastlump: 'boule sein cancer du sein lump knoten nodulo bulto', reds: 'sport intensif amenorrhee athlete', postpill: 'arret pilule', pillmeds: 'interaction medicament antibiotique epilepsie millepertuis', heat: 'canicule chaleur hitze calor caldo', hyster: 'ablation uterus hysterectomy', recurvag: 'mycose a repetition', gynocancer: 'cancer ovaire uterus col vulve krebs',
  painrelief: 'mal au ventre douleur regles crampes soulager cramps period pain dolor de regla colicas colica regelschmerzen krampfe dolori mestruali crampi', pain: 'regles douloureuses mal ventre',
  mht: 'thm traitement hormonal menopause hrt hormone therapy terapia hormonal hormonersatz terapia ormonale', fertilitycheck: 'infertilite sterilite infertility infertilidad infertilidade unfruchtbar infertilita', ivf: 'fiv pma ivf insemination hyperstimulation ohss embryon embryo hiperestimulacion iperstimolazione fivet',
  heavy: 'saigne beaucoup hemorragie abondant heavy bleeding sangro mucho sangro muito stark blute sanguino molto', spotting: 'taches sang marron metrorragie', postpartum: 'baby blues depression pleure', pms: 'spm pms tpm sindrome premestrual', pmdd: 'tdpm pmdd', cystitis: 'pipi brule infection urinaire uti',
  menopause: 'menopose wechseljahre menopausa', iron: 'anemie anemia blutarmut carence', ivg: 'avortement abortion aborto abtreibung schwangerschaftsabbruch interruzione', consent: 'consentement einwilligung consenso consentimiento', contraception: 'contraseption birth control anticonceptivos verhutung contraccettivi anticoncepcional', endometriosis: 'endo', pcos: 'sopk pcos sop pco ovaires polykystiques',
  vulva: 'demangeaisons demange gratte itching itchy picor pica coceira coca juckreiz juckt prurito prude',  tampon: 'mettre un tampon', cup: 'cup coupe menstruelle mooncup', pregfood: 'manger enceinte aliments', ec: 'pilule du lendemain morning after plan b', c_copper: 'diu cuivre iud coil diu spirale', c_hiud: 'mirena diu hormonal', sti: 'mst ist sti std', smear: 'frottis pap test', late: 'pas de regles retard', firstperiod: 'premieres regles ado',
};
/** Thèmes qui ne se proposent pas à tout le monde : seulement si le titre dit le mot, ou si la situation s'y prête. */
function fits(k: string): boolean {
  if (HARD.includes(k) || k === 'gynocancer') return false;
  const p = S.state?.profile, y = p?.birthYear ? Number(today().slice(0, 4)) - p.birthYear : null, th = LIBALL().find(([, xs]) => xs.some((x) => x[0] === k))?.[0];
  if (th === t('Bébé, grossesse, après')) return ['pregnancy', 'postpartum', 'conception'].includes(p?.mode || '');
  if (th === t('Autres étapes de la vie')) return p?.mode === 'perimenopause' || y === null || y >= 38;
  return !(y !== null && y < 15 && ['painsex', 'pericontra', 'postsex', 'c_sterile', 'poi', 'prolapse', 'libido', 'pleasure', 'periodsex', 'desirediff', 'hyster', 'lichen', 'recurvag', 'noperiodchoice'].includes(k));
}
export function searchArticles(words: string[]): string[][] {
  const flat = (x: string) => ' ' + x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ') + ' ';
  const need = Math.max(1, Math.ceil(words.length / 2));
  return allArticles().map((x) => {
    const [k, title, sub] = x, a = flat(title), b = flat(sub), c = flat(textOf(k).replace(/<[^>]+>/g, ' ')), s = flat(SYN[k] || '');
    let hit = 0, score = 0, named = false;
    for (const w of words) { const p = ' ' + w + (w.length <= 3 ? ' ' : ''), n = c.split(p).length - 1; if (a.includes(p) || b.includes(p) || s.includes(p) || n) hit++; if (a.includes(p) || s.includes(p)) named = true; score += (a.includes(p) ? 12 : 0) + (s.includes(p) ? 10 : 0) + (b.includes(p) ? 5 : 0) + Math.min(4, n); }
    if (!named && !fits(k)) hit = 0;
    return { x, hit, score };
  }).filter((o) => o.hit >= need && o.score >= 3).sort((p, q) => q.score - p.score).map((o) => o.x);
}

/** Pour « Dis-le » : un article seulement si son titre ou ses mots le disent, ou si le mot est rare (« spermogramme »). Un deuil, une violence, une IVG ne viennent jamais d'un mot banal. */
export function closeArticles(words: string[]): string[][] {
  const flat = (x: string) => ' ' + x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ') + ' ';
  const all = allArticles().map((x) => ({ x, key: flat(SYN[x[0]] || ''), head: flat(x[1] + ' ' + x[2]) })), ws = words.filter((w) => w.length > 3);
  if (!ws.length) return searchArticles(words).filter((x) => !TENDER.includes(x[0]));
  const has = (h: string, w: string) => h.includes(' ' + w);
  const head = searchArticles(words).filter((x) => { const o = all.find((y) => y.x[0] === x[0])!; return TENDER.includes(x[0]) ? ws.some((w) => has(o.key, w)) : ws.some((w) => has(o.key, w) || (has(o.head, w) && !DULL.includes(w))); });
  const near = (x: string[]) => { const o = all.find((y) => y.x[0] === x[0])!; return ws.filter((w) => has(o.key, w) || has(o.head, w)).length >= Math.ceil(ws.length / 2); };
  if (head.length) return head.filter(near);
  // Aucun titre ne le dit : un mot rare, lu dans le texte de peu d'articles. Seulement pour un mot ou deux cherchés, jamais pour une phrase qui raconte sa journée.
  if (ws.length > 2) return [];
  const text = all.map((o) => ({ x: o.x, t: flat(textOf(o.x[0]).replace(/<[^>]+>/g, ' ')) })), rare = ws.filter((w) => { const n = w.length >= 5 ? text.filter((o) => has(o.t, w)).length : 0; return n > 0 && n <= 7; });
  return text.filter((o) => !TENDER.includes(o.x[0]) && (fits(o.x[0]) || words.length <= 2) && rare.some((w) => has(o.t, w))).map((o) => ({ x: o.x, n: rare.reduce((n, w) => n + o.t.split(' ' + w).length - 1, 0) })).sort((p, q) => q.n - p.n).slice(0, 3).map((o) => o.x);
}
const DULL = ['regle', 'regles', 'corps', 'jours', 'pendant', 'apres', 'avant', 'faire', 'manger', 'signes', 'period', 'periods', 'body', 'regla', 'cuerpo', 'menst', 'menstrua', 'korper', 'periode', 'corpo', 'ciclo', 'mestrua', 'cycle', 'zyklus', 'perdu', 'perdre', 'cherche'];
export const articleTitle = (k: string): string => allArticles().find((x) => x[0] === k)?.[1] || '';
export const themes = () => { const all = LIBALL(), h = t('Besoin d\'aide'); return [...all.filter(([x]) => x !== h), ...all.filter(([x]) => x === h)]; };
export const articleRow = (k: string): string => { const x = allArticles().find((y) => y[0] === k); return x ? row(x, S.state.settings.read || []) : ''; };
/** Trois autres articles du même thème, non lus d'abord. */
const REL: Record<string, string[]> = {
  firstperiod: ['protections', 'tampon', 'painrelief'], phases: ['discharge', 'late', 'stress'], late: ['stress', 'earlypreg', 'amenorrhea'], discharge: ['infections', 'vulva', 'phases'], protections: ['tampon', 'cup', 'pantypads'],
  tampon: ['cup', 'swim', 'protections'], pain: ['painrelief', 'endometriosis', 'adenomyosis'], painrelief: ['pain', 'endometriosis', 'sport'], pms: ['pmdd', 'mood', 'sleep'], mood: ['pmdd', 'stress', 'help'], ivg: ['afterabort', 'help', 'contraception'], miscarriage: ['afterloss', 'help', 'ectopic'],
  afterloss: ['miscarriage', 'help'], babyloss: ['afterbirth', 'help'], afterabort: ['ivg', 'help', 'contraception'], infertmind: ['fertilitycheck', 'ivf', 'help'], relation: ['consent', 'help'], sexting: ['consent', 'relation', 'help'], eating: ['bodychange', 'reds', 'help'],
  endometriosis: ['endolife', 'endotalk', 'painrelief'], endolife: ['endotalk', 'work', 'painsex'], pcos: ['pcoslife', 'acne', 'hairs'], pcoslife: ['pcos', 'weight', 'amenorrhea'], c_pill: ['pillmeds', 'c_effects', 'postpill'], c_stop: ['postpill', 'conceive', 'contraception'], infections: ['recurvag', 'vulva', 'sti'], puberty: ['firstperiod', 'vulvalook', 'bodychange'], breastpain: ['breastlump', 'breast'], amenorrhea: ['reds', 'pcos', 'late'],
  firsttime: ['consent', 'c_condoms', 'sti'], firstgyn: ['pelvicexam', 'smear', 'contraception'], conceive: ['preconception', 'ovtests', 'fertilitycheck'], earlypreg: ['nausea', 'pregfood', 'ectopic'], postpartum: ['afterbirth', 'postbody', 'breastfeeding'], peri: ['hotflashes', 'pericontra', 'mht'],
};
export function related(k: string): string {
  const pick = (REL[k] || []).map((id) => allArticles().find((x) => x[0] === id)).filter(Boolean) as string[][];
  if (pick.length >= 2) return `<p class="section-title" role="heading" aria-level="3">${t('À lire aussi')}</p><section class="list glass">${pick.map((x) => row(x, S.state?.settings.read || [])).join('')}</section>`;
  const th = LIBALL().find(([, xs]) => xs.some((x) => x[0] === k));
  if (!th) return '';
  const read = S.state?.settings.read || [], xs = th[1].filter((x) => x[0] === k || fits(x[0])), i = xs.findIndex((x) => x[0] === k), rest = [...xs.slice(i + 1), ...xs.slice(0, i)];
  const three = [...rest.filter((x) => !read.includes(x[0])), ...rest.filter((x) => read.includes(x[0]))].slice(0, 3);
  return three.length ? `<p class="section-title" role="heading" aria-level="3">${t('À lire aussi')}</p><section class="list glass">${three.map((x) => row(x, read)).join('')}</section>` : '';
}
/** La famille d'un article, pour son dessin et sa couleur. */
let famMemo: Record<string, Fam> = {}, famFor: unknown = null;
export const famKey = (k: string): Fam => { const all = content() || t; if (famFor !== all) { famFor = all; famMemo = {}; for (const [th, xs] of LIBALL()) for (const x of xs) famMemo[x[0]] ??= famOf(th); } return famMemo[k] ?? 'cycle'; };
export const themeName = (k: string): string => LIBALL().find(([, xs]) => xs.some((x) => x[0] === k))?.[0] || '';
/** Les familles d'articles, avec leur couverture. */
export const themeGrid = () => `<div class="cvg">${themes().map(([name, xs]) => { const f = famOf(name); return `<button class="cv cv-m glass" style="${tint(f)}" data-a="x-theme" data-v="${esc(name)}">${cover(f)}<span class="cv-t"><b>${soft(esc(name))}</b><small>${tn(xs.length, '{n} article', '{n} articles')}</small></span></button>`; }).join('')}</div>`;
export const isArticle = (k: string) => allArticles().some((x) => x[0] === k);
const row = ([k, title, sub]: string[], read: string[]) =>
  `<button class="li" data-a="art-open" data-page="${k}"><span class="cv cv-s" style="${tint(famKey(k))}">${cover(famKey(k), k)}</span><span class="lt"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${read.includes(k) ? `<span class="readmark" aria-label="${t('Lu')}">${icon('check', 16)}</span>` : icon('chev', 18, 'chev')}</button>`;

sheetView('library', (sh) => {
  const q = String(sh.q || '').trim().toLowerCase();
  const read = S.state.settings.read || [];
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let body: string;
  if (q) {
    const nq = norm(q);
    const hits = allArticles().filter(([k, title, sub]) => {
      const txt = norm(title + ' ' + sub + ' ' + (textOf(k).replace(/<[^>]+>/g, ' ')));
      return new RegExp('(^|[^a-z0-9])' + nq.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(txt);
    });
    // Les outils et les parcours d'abord, puis les articles, les plus proches en premier.
    const ws = useful(nq.replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((w) => w.length > 2)), feats = findFeatures(ws, 4);
    const best = ws.length ? searchArticles(ws.map((w) => (w.length > 5 ? w.slice(0, Math.max(5, w.length - 2)) : w))) : [], all = [...best, ...hits.filter((x) => !best.some((y) => y[0] === x[0]))].slice(0, 20);
    body = all.length || feats.length ? `<p class="sr" data-say>${tn(all.length + feats.length, '{n} résultat', '{n} résultats')}</p>${feats.length ? `<p class="section-title" role="heading" aria-level="3">${t('Dans Nacre')}</p><section class="list glass">${feats.map(featRow).join('')}</section>` : ''}${all.length ? `<p class="section-title" role="heading" aria-level="3">${t('À lire')}</p><section class="list glass">${all.map((x) => row(x, read)).join('')}</section>` : ''}` : `<p class="muted" data-say style="margin-top:12px">${t('Aucun article ne correspond.')}</p>`;
  } else {
    // Filtre par thème (puces), « Tout » par défaut ; « Besoin d'aide » toujours en premier.
    const all = LIBALL();
    const help = all.filter(([th]) => th === t('Besoin d\'aide'));
    const rest = all.filter(([th]) => th !== t('Besoin d\'aide'));
    const ordered = [...help, ...rest];
    const th = sh.theme as string | undefined;
    const chips = `<div class="libchips"><button class="chip sm" data-a="lib-theme" data-v="" aria-pressed="${!th}">${t('Toutes les familles')}</button>${ordered.map(([x, xs]) => `<button class="chip sm" data-a="lib-theme" data-v="${esc(x)}" aria-pressed="${th === x}">${esc(x)} <span class="count">${xs.length}</span></button>`).join('')}</div>`;
    if (th) { const f = famOf(th), xs = ordered.find(([x]) => x === th)?.[1] || []; return `<div class="cv cv-h" style="${tint(f)}">${cover(f)}<span class="cv-t"><h2>${esc(th)}</h2><small>${tn(xs.length, '{n} article', '{n} articles')}</small></span></div>${chips}<section class="list glass" style="margin-top:12px">${xs.map((x) => row(x, read)).join('')}</section><p class="small center" style="margin-top:14px">${t('Des repères simples, lisibles sans connexion. Ils ne remplacent pas un avis médical.')}</p>`; }
    const saved = S.state.settings.saved || [];
    body = `${dailyArticle(S.state, S.a)}${saved.length ? `<p class="section-title" role="heading" aria-level="3">${t('Gardés pour plus tard')}</p><section class="list glass">${saved.map(articleRow).join('')}</section>` : ''}<p class="section-title" role="heading" aria-level="3">${t('Toutes les familles')}</p>${themeGrid()}`;
  }
  return `<h2>${t('Bibliothèque')}</h2>
  <p class="muted">${t('Des repères simples, lisibles sans connexion. Ils ne remplacent pas un avis médical.')}</p>
  <input class="field" type="search" id="lib-q" aria-label="${t('Rechercher dans la bibliothèque')}" placeholder="${t('Rechercher : fer, pertes, sport…')}" value="${esc(sh.q || '')}" data-in="lib-q" autocomplete="off"${sh.focus && !q ? ' data-autofocus' : ''}>
  ${body}
  `;
});
onInput('lib-q', (el) => { const sh = S.sheets[S.sheets.length - 1]; sh.q = (el as HTMLInputElement).value; commit(); });
on('art-open', (el) => {
  const k = el.dataset.page!;
  if (!(S.state.settings.read || []).includes(k)) commit((s) => { s.settings.read = [...(s.settings.read || []), k]; });
  openSheet({ type: 'info', page: k });
});
on('lib-theme', (el) => { const sh = S.sheets[S.sheets.length - 1]; sh.theme = el.dataset.v || undefined; sh.seen = false; render(); });
// La puce du thème ouvert depuis Explorer peut être hors de l'écran : on l'amène au milieu.
onRender(() => { const sh = S.sheets[S.sheets.length - 1]; if (sh?.type === 'library' && sh.theme && !sh.seen) { sh.seen = true; const c = document.querySelector<HTMLElement>('.sheet .libchips [aria-pressed="true"]'); if (c?.parentElement) c.parentElement.scrollLeft = c.offsetLeft - 60; } });

/* ---------- À lire aujourd'hui : un article choisi selon la phase ou la situation ---------- */
const PICKS: Record<string, string[]> = {
  period: ['pain', 'heavy', 'protections', 'food', 'sport'],
  follicular: ['phases', 'sport', 'discharge', 'contraception'],
  fertile: ['discharge', 'phases', 'contraception', 'sport'], // 0.70.16 : pas d'article « avoir un bébé » sans l'avoir choisi (mode conception)
  luteal: ['pms', 'mood', 'sleep', 'food'],
  pregnancy: ['pregfood', 'preghealth', 'pregmove', 'birthsigns', 'cystitis', 'emergency'], // 0.70.23 : « Sommeil et cycle » (avant les règles) n'a pas sa place ici
  postpartum: ['afterbirth', 'postpartum', 'contraception', 'food', 'help'], // 0.70.24 : plus d'articles « avant les règles » ; l'humeur est dans l'article post-partum
  perimenopause: ['peri', 'menopause', 'sleep', 'mood'],
  conception: ['conceive', 'discharge', 'phases', 'food'],
  other: ['phases', 'discharge', 'protections', 'mood', 'infections'],
  nowomb: ['hyster', 'sleep', 'mood', 'food'], hormone: ['hormone', 'spotting', 'infections', 'contraception'], // 0.70.25
};
let pickCache = { key: '', k: '' };
/** Rempli par js/health.ts (évite une boucle d'imports). */
let healthPick: () => string[] = () => [];
export const setHealthPick = (f: () => string[]) => { healthPick = f; };
export function dailyArticle(s: State, a: Analysis): string {
  const mode = modeKey(s.profile);
  const key = mode === 'pregnancy' || mode === 'postpartum' || mode === 'perimenopause' || mode === 'hormone' || mode === 'nowomb' ? mode
    : mode === 'conception' && phaseOf(a) !== 'period' ? 'conception' : phaseOf(a) || 'other';
  const list = [...(key === 'postpartum' && s.profile.loss ? ['afterbirth', 'babyloss', 'help'] : isTeen(s, today()) && !['pregnancy', 'postpartum'].includes(key) ? ['firstperiod', ...PICKS[key]] : PICKS[key])];
  const read = s.settings.read || [];
  // Une santé déclarée passe devant : ses articles d'abord, tant qu'ils ne sont pas lus.
  const mine = healthPick().filter((k) => allArticles().some((x) => x[0] === k));
  if (mine.length && !['pregnancy', 'postpartum'].includes(key)) list.unshift(...mine.filter((k) => !list.includes(k)));
  const unread = list.filter((k) => !read.includes(k));
  // Tout lu pour ce moment du cycle : un autre article pas encore lu, plutôt que le même encore une fois.
  const more = unread.length > 3 || !['period', 'follicular', 'fertile', 'luteal', 'other'].includes(key) ? [] : [...new Set(['period', 'follicular', 'fertile', 'luteal', 'other'].flatMap((x) => PICKS[x] || []))].filter((k) => !read.includes(k) && !unread.includes(k));
  const pool = unread.length + more.length ? [...unread, ...more] : list;
  const doy = Math.floor((parse(today()).getTime() - parse(today().slice(0, 4) + '-01-01').getTime()) / 864e5);
  // Le même article toute la journée, même une fois lu.
  const ck = today() + key;
  if (pickCache.key !== ck || !list.includes(pickCache.k)) pickCache = { key: ck, k: pool[doy % pool.length] };
  const k = pickCache.k;
  const art = allArticles().find((x) => x[0] === k);
  if (!art) return '';
  const f = famKey(k);
  return `<button class="cv cv-d glass" style="${tint(f)}" data-a="art-open" data-page="${k}">${cover(f, k)}<span class="cv-t"><small>${t('À lire aujourd\'hui')}</small><b>${esc(art[1])}</b><small>${esc(art[2])}</small></span></button>`;
}

// Bibliothèque, deuxième lot (2026-12-21) : nouveaux articles santé, sources de chaque article et date de rédaction.
// Contenus généraux, sourcés, sans diagnostic. À faire relire par un ou une professionnelle de santé avant la sortie publique.
// Fichier autonome : à brancher dans library.ts (libPages, LIB) et dans la page d'article (sources + date).
import { icon } from './icons.ts';
import { tels } from './care.ts';
import { content, mdLine } from './content.ts';
import { esc } from './core.ts';
import { telBtns } from './tel.ts';
import { getLang, t } from './i18n.ts';

const P = (s: string) => `<p>${s}</p>`;
const UL = (xs: string[]) => `<ul>${xs.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const H = (s: string) => `<h3>${s}</h3>`;
const page = (title: string, body: string) => `<h2>${title}</h2><div class="prose">${body}</div>`;
const TEL = (n: string, shown: string) => `<a class="tel" href="tel:${n}">${shown}</a>`; // 0.70.31 : vraie zone à toucher (était 16×19 px)

/** Date de rédaction ou de dernière relecture des contenus de la bibliothèque. */
export const REVIEWED = '2026-12';

/** Nouveaux articles, même format que libPages (clé → fonction qui renvoie le HTML de la page). */
export const libPages2: Record<string, () => string> = {
  spotting: () => page(t('Saignements entre les règles'),
    P(t('Quelques traces de sang en dehors des règles (on parle de « spotting ») sont fréquentes et souvent sans gravité. Elles méritent quand même qu\'on y prête attention, surtout si elles reviennent.')) +
    H(t('Causes fréquentes, souvent bénignes')) +
    UL([
      t('les premiers mois d\'une contraception hormonale (pilule, implant, stérilet hormonal, anneau, patch), ou un oubli de pilule ;'),
      t('un petit saignement au moment de l\'ovulation, chez certaines personnes ;'),
      t('le début d\'une grossesse (saignement d\'implantation), ou une fausse couche ;'),
      t('la périménopause, quand les cycles deviennent irréguliers ;'),
      t('un rapport sexuel, une irritation, une infection (chlamydia par exemple) ;'),
      t('un polype ou un fibrome (des grosseurs non cancéreuses de l\'utérus).'),
    ]) +
    H(t('Quand consulter ?')) +
    UL([
      t('si ces saignements reviennent ou durent, sans explication évidente ;'),
      t('s\'ils surviennent après un rapport sexuel ;'),
      t('après la ménopause (plus de 12 mois sans règles) : tout saignement doit être vu par un ou une médecin ;'),
      t('s\'il est possible que tu sois enceinte : fais un test de grossesse.'),
    ]) +
    P(t('Plus rarement, ces saignements peuvent être le signe d\'un cancer : c\'est pour cela qu\'il faut les faire vérifier.')) +
    P(t('<b>Sans attendre</b> : appelle le 15 ou le 112 si tu as une douleur forte et soudaine au ventre, un malaise, des vertiges, une douleur au bout de l\'épaule ou un saignement très abondant. Si une grossesse est possible et que tu as mal au ventre, consulte le jour même, même si tu saignes peu.')) +
    P(t('Dans Nacre, note ces jours en « Traces de sang ». Ils ne comptent pas comme des règles dans les prévisions, et tu pourras les montrer en consultation.'))),

  iron: () => page(t('Fer et règles abondantes'),
    P(t('Les règles font perdre du fer. Quand elles sont abondantes, les réserves peuvent baisser petit à petit jusqu\'à une carence, voire une anémie (manque de globules rouges). C\'est l\'une des causes les plus fréquentes d\'anémie dans le monde, et elle passe souvent inaperçue.')) +
    H(t('Les signes possibles')) +
    UL([
      t('une fatigue qui dure, un essoufflement à l\'effort ;'),
      t('une peau pâle, des maux de tête, des palpitations ;'),
      t('des cheveux qui tombent, des ongles cassants ;'),
      t('parfois l\'envie de manger de la glace ou des choses qui ne se mangent pas.'),
    ]) +
    H(t('Ce qu\'on peut faire')) +
    UL([
      t('en parler à un ou une médecin : une prise de sang (hémoglobine, ferritine) dit où en sont tes réserves ;'),
      t('ne pas prendre de fer « au hasard » sans avis : trop de fer n\'est pas anodin, et une carence a parfois une autre cause ;'),
      t('si un traitement est prescrit, il se prend souvent plusieurs mois ;'),
      t('les règles abondantes elles-mêmes se soignent : il existe des traitements, hormonaux ou non ;'),
      t('enceinte, évite le foie et le soja, même s\'ils contiennent du fer.'),
    ]) +
    H(t('Si tu prends du fer')) +
    UL([
      t('selles foncées, constipation ou diarrhée, nausées, mal de ventre : c\'est fréquent ;'),
      t('le prendre avec ou juste après un repas aide souvent, mais à un autre moment que le thé, le café, le lait ou les œufs ;'),
      t('ne l\'arrête pas sans demander à la personne qui te l\'a prescrit, ou en pharmacie : la dose ou le rythme peut changer ;'),
      t('selles noires, collantes et qui sentent très mauvais, ou du sang : va aux urgences, ou appelle le 15 ou le 112.'),
    ]) +
    P(t('Aliments riches en fer : viande rouge, boudin, abats, poisson, lentilles, pois chiches, haricots, tofu, légumes verts. Le fer des végétaux s\'absorbe mieux avec un aliment riche en vitamine C (agrumes, kiwi, poivron), et moins bien avec du thé ou du café pendant le repas.')) +
    P(t('Dans Nacre, le score de flux (protections comptées) et les jours abondants donnent des éléments concrets à montrer en consultation.'))),

  migraine: () => page(t('Migraines et règles'),
    P(t('Chez beaucoup de personnes qui ont des migraines, les crises sont plus fréquentes autour des règles : des 2 jours avant jusqu\'au 3e jour des règles. On parle de migraine menstruelle. Elle serait liée à la baisse des œstrogènes à ce moment du cycle.')) +
    H(t('La reconnaître')) +
    P(t('Une migraine n\'est pas un simple mal de tête : douleur souvent d\'un côté, qui bat, aggravée par l\'effort, avec parfois nausées, gêne à la lumière ou au bruit. Les crises autour des règles sont souvent plus longues.')) +
    H(t('Ce qui peut aider')) +
    UL([
      t('noter tes crises dans Nacre (symptôme « maux de tête ») : au bout de 2 ou 3 cycles, tu verras si elles reviennent au même moment ;'),
      t('en parler à un ou une médecin : des traitements de crise existent, et parfois un traitement court pris juste avant les règles ;'),
      t('dormir et manger à heures régulières, boire assez, surtout les jours à risque.'),
    ]) +
    P(t('<b>Contraception</b> : si tu as des migraines avec aura (troubles de la vue ou des sensations avant la douleur), les contraceptions avec œstrogènes (certaines pilules, le patch, l\'anneau) sont contre-indiquées, à cause du risque d\'AVC. Si tu en utilises une, parles-en vite à un ou une professionnelle de santé : d\'autres contraceptions sont possibles.')) +
    P(t('Évite de prendre des antidouleurs plus de 8 jours par mois : en prendre trop souvent peut entretenir les maux de tête.')) +
    P(t('<b>Sans attendre</b> : mal de tête brutal et très intense, ou avec faiblesse d\'un côté du corps, difficulté à parler, perte de la vue ou vision double, confusion, convulsions, fièvre et raideur de la nuque, ou après un choc à la tête. Appelle le 15 ou le 112.'))),

  ivg: () => page(t('L\'IVG en France'),
    P(t('En France, toute personne enceinte peut demander une interruption volontaire de grossesse (IVG), quel que soit son âge. C\'est sa décision, et elle n\'a pas à se justifier. Depuis 2024, cette liberté est inscrite dans la Constitution.')) +
    H(t('Les délais')) +
    UL([
      t('<b>Jusqu\'à 14 semaines de grossesse</b>, soit 16 semaines après le premier jour des dernières règles (16 SA).'),
      t('<b>IVG médicamenteuse</b> : jusqu\'à 7 semaines de grossesse (9 SA). Elle se fait à l\'hôpital, ou en ville avec un ou une médecin, une sage-femme ou un centre de santé sexuelle.'),
      t('<b>IVG instrumentale</b> (par aspiration) : jusqu\'à 14 semaines de grossesse (16 SA), dans un établissement de santé ou certains centres de santé autorisés, sous anesthésie locale ou générale.'),
    ]) +
    P(t('Si tu penses à une IVG, prends rendez-vous vite : cela laisse le choix de la méthode. Pour les personnes majeures, il n\'y a plus de délai de réflexion obligatoire.')) +
    H(t('Gratuité et confidentialité')) +
    P(t('L\'IVG et tout ce qui l\'entoure (consultations, examens, médicaments) sont pris en charge à 100 %, sans avance de frais.')) +
    P(t('<b>Si tu as moins de 18 ans</b>, tu peux garder le secret vis-à-vis de ta famille. Une personne majeure de ton choix doit alors venir avec toi (un adulte de confiance, une personne d\'un centre de santé sexuelle…). Un entretien avec une personne formée au conseil est obligatoire avant l\'IVG.')) +
    H(t('Les étapes')) +
    UL([
      t('une consultation d\'information avec un ou une médecin ou une sage-femme, qui vérifie l\'âge de la grossesse ;'),
      t('un entretien psychosocial : proposé aux personnes majeures, obligatoire pour les mineures ;'),
      t('le recueil de ton consentement écrit, puis l\'IVG ;'),
      t('une consultation de contrôle, 2 à 3 semaines après.'),
    ]) +
    P(t('<b>Après l\'IVG, appelle vite l\'équipe qui te suit</b> si tu as plus de 38 °C de fièvre ou des pertes qui sentent mauvais. Appelle le 15 ou le 112 si tu remplis une grande serviette toutes les 30 minutes pendant plus de 2 heures, si la douleur est très forte malgré les antidouleurs, ou en cas de malaise.')) +
    P(t('Une contraception peut commencer dès le jour de l\'IVG si tu le souhaites.')) +
    H(t('S\'informer au bon endroit')) +
    (getLang() !== 'fr' ? P(t('Certains sites ou numéros se présentent comme neutres mais cherchent à dissuader. Fie-toi aux services de santé publics et aux professionnels de santé.')) : P(t('Certains sites ou numéros se présentent comme neutres mais cherchent à dissuader. Les sources officielles sont le site <b>ivg.gouv.fr</b> et le numéro national « Sexualités, contraception, IVG » : ') + TEL('0800081111', '0800 08 11 11') + t(', gratuit et anonyme.'))) +
    P(t('Après une IVG, les émotions sont très variables : soulagement, tristesse, les deux à la fois. Toutes sont légitimes. Tu peux en parler à la personne qui te suit ou à un centre de santé sexuelle.'))),

  miscarriage: () => page(t('La fausse couche'),
    P(t('Une fausse couche est l\'arrêt spontané d\'une grossesse, le plus souvent dans les 12 premières semaines. C\'est fréquent : environ 15 % des grossesses connues se terminent ainsi. Le risque augmente avec l\'âge.')) +
    P(t('<b>Ce n\'est pas de ta faute.</b> La plupart des fausses couches précoces sont dues à une anomalie de l\'embryon, présente dès le départ. Le stress, le travail habituel, le sport modéré ou les rapports sexuels ne provoquent pas de fausse couche.')) +
    H(t('Les signes')) +
    UL([
      t('des saignements, légers ou abondants, parfois avec des caillots ou des débris ;'),
      t('des crampes ou une douleur dans le bas du ventre ;'),
      t('parfois, la disparition des signes de grossesse.'),
    ]) +
    P(t('Des saignements au début de la grossesse sont aussi fréquents sans fausse couche. Dans tous les cas, parles-en rapidement à un ou une médecin ou à une sage-femme : une échographie permet de savoir.')) +
    H(t('Appelle le 15 sans attendre si')) +
    UL([
      t('le saignement est très abondant (une serviette remplie en moins d\'une heure) ;'),
      t('la douleur au ventre est forte, surtout d\'un côté, ou tu as mal au bout de l\'épaule ;'),
      t('tu te sens faible, tu as des vertiges ou tu as perdu connaissance ;'),
      t('tu as de la fièvre ou des pertes qui sentent mauvais.'),
    ]) +
    P(t('Ces signes peuvent indiquer une grossesse extra-utérine ou une complication, qui doivent être prises en charge en urgence.')) +
    H(t('Ensuite')) +
    P(t('Selon la situation, on peut attendre que la grossesse s\'évacue seule, prendre un médicament ou faire une aspiration. Si ton groupe sanguin est rhésus négatif, signale-le : selon l\'âge de la grossesse, une injection est parfois proposée.')) +
    P(t('Les règles reviennent en général 4 à 6 semaines après. Une nouvelle grossesse est possible très vite, parfois avant même le retour des règles.')) +
    P(t('Après deux ou trois fausses couches, un bilan peut être proposé pour en chercher la cause.')) +
    H(t('Prendre soin de toi')) +
    P(t('La tristesse, la colère ou le sentiment de vide sont des réactions normales, même très tôt dans la grossesse. Ton ou ta partenaire peut aussi en souffrir. En France, depuis 2024, l\'arrêt de travail après une fausse couche est indemnisé sans jour de carence, avec un formulaire prévu pour cela : demande-le. Un soutien psychologique peut t\'être proposé : n\'hésite pas à le demander.'))),

  ec: () => page(t('La contraception d\'urgence'),
    `<button class="btn soft" data-a="open" data-sheet="urgent" data-what="sex">${t('Répondre à quelques questions')}</button>` +
    P(t('Après un rapport sans contraception, ou si ta contraception a pu échouer (oubli de pilule, préservatif qui a craqué), une contraception d\'urgence peut éviter une grossesse. <b>Plus elle est prise tôt, plus elle est efficace.</b>')) +
    H(t('Les trois possibilités')) +
    UL([
      t('<b>Pilule au lévonorgestrel</b> : à prendre au plus tard 72 heures (3 jours) après le rapport.'),
      t('<b>Pilule à l\'ulipristal</b> : jusqu\'à 120 heures (5 jours) après le rapport. Elle reste plus efficace que le lévonorgestrel quand le délai s\'allonge.'),
      t('<b>Stérilet (DIU) au cuivre</b> : posé par un ou une médecin ou une sage-femme jusqu\'à 5 jours après le rapport. C\'est la méthode la plus efficace, et il peut ensuite rester en place comme contraception.'),
    ]) +
    H(t('En France')) +
    P(t('En France, depuis le 1er janvier 2023, la pilule d\'urgence est <b>gratuite en pharmacie, sans ordonnance</b>, quel que soit ton âge. Si tu as moins de 18 ans, tu peux demander que ce soit confidentiel. Elle est aussi gratuite dans les centres de santé sexuelle, les CeGIDD et auprès des infirmiers et infirmières scolaires.')) +
    H(t('Bon à savoir')) +
    UL([
      t('Elle n\'interrompt pas une grossesse déjà installée : ce n\'est pas une IVG.'),
      t('Elle ne protège pas pour les rapports suivants. Utilise des préservatifs jusqu\'aux prochaines règles, et demande en pharmacie quand et comment reprendre ta contraception habituelle : l\'ulipristal peut rendre une pilule, un patch ou un anneau moins efficace pendant un temps.'),
      t('Si tu vomis dans les 3 heures après la prise, il faut reprendre un comprimé.'),
      t('Certains médicaments (contre l\'épilepsie, certains traitements du VIH, le millepertuis) peuvent la rendre moins efficace : signale-les.'),
      t('Signale aussi si tu allaites, si tu as un asthme sévère ou une maladie grave du foie. Ne prends pas les deux pilules d\'urgence ensemble.'),
      t('Elle pourrait être moins efficace chez les personnes de poids élevé ; les données sont discutées. Le stérilet au cuivre n\'est pas concerné : demande conseil.'),
      t('Elle ne protège pas des infections sexuellement transmissibles : un dépistage peut être utile.'),
    ]) +
    H(t('Après')) +
    P(t('Les effets sont en général légers et passent vite : nausées, maux de tête, petits saignements. Les règles suivantes peuvent arriver un peu en avance ou en retard.')) +
    P(t('<b>Fais un test de grossesse</b> si tes règles ont plus de 7 jours de retard, si elles sont inhabituelles, ou 3 semaines après le rapport.')) +
    (getLang() !== 'fr' ? P(t('Si tu en as souvent besoin, ce n\'est pas un reproche : c\'est peut-être le signe qu\'une autre contraception t\'irait mieux. Parles-en en pharmacie ou à un ou une professionnelle de santé.')) : P(t('Si tu en as souvent besoin, ce n\'est pas un reproche : c\'est peut-être le signe qu\'une autre contraception t\'irait mieux. Le numéro ') + TEL('0800081111', '0800 08 11 11') + t(' (gratuit, anonyme) peut t\'orienter.')))),

  endometriosis: () => page(t('L\'endométriose'),
    P(t('L\'endométriose est une maladie chronique : un tissu qui ressemble à celui de l\'intérieur de l\'utérus se développe ailleurs, le plus souvent dans le bas du ventre. Elle concernerait environ 1 personne menstruée sur 10.')) +
    H(t('Les signes possibles')) +
    UL([
      t('des règles très douloureuses, qui empêchent d\'aller en cours ou au travail, ou que les antidouleurs habituels ne calment pas ;'),
      t('des douleurs pendant ou après les rapports, surtout en profondeur ;'),
      t('des douleurs pour aller à la selle ou uriner, surtout pendant les règles ;'),
      t('des douleurs du bas du ventre en dehors des règles, une grande fatigue ;'),
      t('parfois, des difficultés à obtenir une grossesse.'),
    ]) +
    P(t('Les symptômes varient beaucoup d\'une personne à l\'autre. L\'intensité de la douleur ne dit pas l\'étendue de la maladie, et certaines personnes n\'ont aucune douleur.')) +
    H(t('Pourquoi le diagnostic prend du temps')) +
    P(t('Il faut souvent plusieurs années, en moyenne autour de 7 ans selon les estimations, pour poser le diagnostic. Une des raisons : on a longtemps considéré que la douleur des règles était normale. <b>Une douleur qui t\'empêche de vivre normalement n\'est pas normale</b> : elle mérite d\'être prise au sérieux.')) +
    H(t('Quand en parler, et comment')) +
    P(t('Parles-en à un ou une médecin, un ou une gynécologue ou une sage-femme si tes règles sont très douloureuses, ou si tu as plusieurs des signes ci-dessus. Noter tes douleurs dans Nacre pendant quelques cycles (intensité, jours, ce qui soulage) aide à les décrire précisément.')) +
    H(t('Les examens')) +
    P(t('Le bilan commence par un échange et un examen clinique, puis une échographie pelvienne, souvent par voie vaginale. Une IRM peut être demandée ensuite. Ces examens peuvent être normaux alors que la maladie est présente : en cas de doute, un avis spécialisé est utile.')) +
    H(t('Les traitements')) +
    UL([
      t('<b>Calmer la douleur</b> : anti-inflammatoires, et ce qui soulage au quotidien (chaleur, activité physique adaptée, kinésithérapie).'),
      t('<b>Traitements hormonaux</b> : en premier lieu une pilule ou un stérilet hormonal, souvent en continu pour supprimer les règles. D\'autres traitements existent si cela ne suffit pas.'),
      t('<b>Chirurgie</b> : dans certains cas, pour retirer les lésions, notamment si les traitements ne suffisent pas ou si un organe est touché.'),
    ]) +
    P(t('Il n\'existe pas encore de traitement qui guérit définitivement, mais une prise en charge adaptée améliore souvent beaucoup la vie quotidienne. Si tu as un projet de grossesse, parles-en : cela compte dans le choix du traitement.')) +
    H(t('Trouver du soutien')) +
    P(t('En France, des filières régionales spécialisées existent. Les associations EndoFrance et ENDOmind informent et accompagnent les personnes concernées et leurs proches.'))),

  help: () => {
    // 0.70.33 : hors français, les repères valables partout d'abord, puis les numéros français bien étiquetés.
    const abroad = H(t('Si tu n\'es pas en France')) +
    P(t('Le 112 fonctionne dans tous les pays de l\'Union européenne et dans beaucoup d\'autres pays. Ailleurs, utilise le numéro d\'urgence local (par exemple le 911 au Canada et aux États-Unis, le 144 pour une ambulance en Suisse). Il vaut mieux le chercher avant de partir en voyage.'));
    const fr = H(t('Urgences')) +
    UL([
      TEL('15', '15') + t(' — <b>SAMU</b> : une urgence médicale, une douleur très forte, un malaise, un saignement abondant. Jour et nuit.'),
      TEL('112', '112') + t(' — <b>Numéro d\'urgence européen</b> : fonctionne depuis n\'importe quel téléphone portable, partout dans l\'Union européenne.'),
      t('<b>114</b> — <b>Par SMS</b> : pour les personnes sourdes ou malentendantes, ou si tu ne peux pas parler sans danger. Jour et nuit.').replace('<b>114</b>', '<a class="tel" href="sms:114">114</a>'),
      TEL('17', '17') + t(' — <b>Police</b>, et ') + TEL('18', '18') + t(' — <b>pompiers</b>.'),
    ]) +
    H(t('Violences et protection')) +
    UL([
      TEL('3919', '3919') + t(' — <b>Violences Femmes Info</b> : pour les victimes de violences conjugales, sexuelles ou autres, et leur entourage. Anonyme, jour et nuit. Ce n\'est pas un numéro d\'urgence : en danger immédiat, appelle le 17 ou envoie un SMS au 114.'),
      TEL('0800059595', '0800 05 95 95') + t(' — <b>Viols Femmes Informations</b> : écoute et conseils après des violences sexuelles. Anonyme. Du lundi au vendredi, de 10 h à 19 h.'),
      TEL('119', '119') + t(' — <b>Allô Enfance en danger</b> : si tu as moins de 18 ans et que tu es en danger, ou si tu t\'inquiètes pour un enfant. Jour et nuit.'),
      TEL('3018', '3018') + t(' — <b>Violences en ligne</b> : images intimes, chantage, harcèlement. Gratuit et confidentiel, tous les jours de 9 h à 23 h.'),
    ]) +
    H(t('Sexualité, contraception, IVG')) +
    UL([
      TEL('0800081111', '0800 08 11 11') + t(' — <b>Sexualités, contraception, IVG</b> : des réponses à tes questions, sans jugement. Anonyme. Du lundi au samedi, de 9 h à 20 h (métropole).') + ' ' + t('Antilles : du lundi au vendredi, de 5 h à 17 h. Océan Indien : du lundi au vendredi, de 8 h à 18 h.'),
      TEL('0800235236', '0 800 235 236') + t(' — <b>Fil Santé Jeunes</b> : pour les 12 à 25 ans, sur la santé, le corps, le moral, les relations. Anonyme. Tous les jours, de 9 h à 23 h.'),
    ]) +
    H(t('Le moral')) +
    UL([
      TEL('3114', '3114') + t(' — <b>Prévention du suicide</b> : si tu as des idées noires, ou si tu t\'inquiètes pour quelqu\'un. Des professionnels et professionnelles répondent, jour et nuit.'),
    ]) +
    P(t('<b>En danger immédiat, appelle le 15, le 17 ou le 112, ou envoie un SMS au 114.</b>'));
    // Lignes du pays (js/content/<langue>/pays.ts) : [titre, [[numéro à composer, numéro écrit, ce que c'est], …]][].
    const local = (content()?.local?.help || []) as [string, [string, string, string][]][];
    if (getLang() !== 'fr' && local.length) return page(t('Ressources d\'aide'), `<div class="telrow two">${telBtns()}</div>` + local.map(([h, xs]) => H(esc(h)) + UL(xs.map(([n, shown, what]) => n === '-' ? `<b>${esc(shown)}</b> · ${mdLine(what)}` : `<a class="tel" href="${n.includes(':') ? esc(n) : 'tel:' + esc(n)}">${esc(shown)}</a> · ${mdLine(what)}`))).join('') + abroad);
    const big = ([['tel:3114', '3114', t('Le moral')], ['tel:3919', '3919', t('Violences')], ['tel:15', '15', t('Urgence')], ['tel:112', '112', t('Urgence')], ['sms:114', '114', t('Par SMS')]] as [string, string, string][]).map(([h, n, l]) => `<a class="btn soft tel-btn" href="${h}">${icon(h[0] === 's' ? 'note' : 'phone', 18)} <span><b>${n}</b> · ${l}</span></a>`).join('');
    return page(t('Ressources d\'aide'),
    (getLang() === 'fr' ? `<div class="telrow two">${big}</div>` : '') + P(t('Ces numéros sont gratuits. Garde-les en tête : on en a parfois besoin pour soi, parfois pour quelqu\'un d\'autre.')) +
      (getLang() === 'fr' ? fr + abroad : H(t('Le moral')) + tels('d') + H(t('Violences et protection')) + tels('v') + abroad + `<div class="telrow"><a class="btn soft tel-btn" href="tel:112">${t('Appeler le {n}', { n: '112' })}</a></div>` + H(t('Numéros en France')) + fr));
  },

  restart: () => page(t('Nouveau départ'),
    P(t('Après une grossesse, l\'arrêt d\'une contraception ou simplement de longs mois sans rien noter, tu peux reprendre ton suivi à tout moment. Il n\'y a rien à rattraper : note tes prochaines règles, Nacre fera le reste.')) +
    H(t('Après l\'arrêt d\'une contraception hormonale')) +
    UL([
      t('Pilule, patch, anneau, implant, stérilet hormonal : la fertilité revient en général vite, souvent dès le premier cycle. Une grossesse est donc possible tout de suite.'),
      t('Le saignement qui suit l\'arrêt de la pilule est un saignement de privation, pas de vraies règles. Le premier cycle naturel commence aux règles suivantes.'),
      t('Les premiers cycles peuvent être plus longs ou irréguliers pendant quelques mois.'),
      t('Après une injection contraceptive, le retour des règles et de la fertilité peut prendre plusieurs mois, parfois plus d\'un an.'),
    ]) +
    P(t('Si tes règles ne sont pas revenues 3 mois après l\'arrêt (hors injection), ou si tu as besoin d\'une autre contraception, parles-en à un ou une professionnelle de santé.')) +
    H(t('Après une grossesse')) +
    P(t('Les premiers mois sont souvent irréguliers, surtout pendant l\'allaitement. L\'ovulation peut revenir avant les premières règles. L\'article « Le retour des règles après l\'accouchement » donne les repères.')) +
    H(t('Après une longue période sans noter')) +
    P(t('Pas besoin de remplir les mois manquants. Si tu te souviens de quelques dates, tu peux les ajouter ; sinon, recommence simplement à partir d\'aujourd\'hui.')) +
    H(t('Comment Nacre s\'adapte')) +
    UL([
      t('Les prévisions s\'appuient sur tes 12 derniers cycles, et les 3 plus récents comptent davantage : ton nouveau rythme prend vite le dessus.'),
      t('Un cycle très différent des autres (beaucoup plus court ou plus long, par exemple après une longue pause) est mis de côté tant que tu ne confirmes pas qu\'il est juste.'),
      t('Au début, avec peu de cycles, les prévisions sont moins précises. Elles s\'affinent à chaque cycle noté.'),
      t('Si ta situation a changé (grossesse, après l\'accouchement, contraception, périménopause), mets-la à jour dans Réglages, « Ma situation » : Nacre en tient compte.'),
    ]) +
    P(t('Des cycles irréguliers pendant quelques mois après un changement sont fréquents. S\'ils restent très irréguliers, très douloureux ou très abondants, parles-en à un ou une professionnelle de santé.'))),

  hormone: () => page(t('Règles et traitement hormonal'),
    P(t('Cette page s\'adresse aux personnes qui prennent de la testostérone, par exemple dans un parcours de transition, ou un autre traitement hormonal qui agit sur les règles.')) +
    H(t('Ce qui se passe en général')) +
    UL([
      t('Avec la testostérone, les règles s\'espacent puis s\'arrêtent chez la plupart des personnes, le plus souvent dans les 6 premiers mois.'),
      t('Des saignements ou des petites pertes de sang peuvent revenir, par exemple après un oubli, un changement de dose ou un changement de forme (gel, injection).'),
      t('Des crampes ou des sensations qui ressemblent au syndrome prémenstruel peuvent continuer, même sans saignement.'),
    ]) +
    H(t('La contraception')) +
    P(t('<b>La testostérone n\'est pas une contraception.</b> L\'ovulation peut continuer, même sans règles, et une grossesse reste possible en cas de rapport pénis-vagin. De plus, la testostérone peut nuire au développement du fœtus : si une grossesse est possible, fais un test et contacte vite la personne qui te suit. Si une grossesse n\'est pas souhaitée, parles-en avec la personne qui suit ton traitement : plusieurs contraceptions sont compatibles.')) +
    H(t('Quand en parler à un ou une professionnelle')) +
    UL([
      t('Des saignements qui reviennent après plusieurs mois sans règles, sans changement de traitement.'),
      t('Des saignements abondants, des douleurs fortes ou qui augmentent.'),
      t('Un test de grossesse positif, ou un doute.'),
    ]) +
    H(t('Comment Nacre s\'adapte')) +
    UL([
      t('Dans Réglages, « Ma situation », choisis « Testostérone ou transition ». Dans « Mes traitements », ajoute ton injection : Nacre te rappellera la date.'),
      t('Sans saignement depuis 3 mois, Nacre arrête les prévisions et n\'affiche aucune alerte de retard.'),
      t('Si des saignements reviennent, note-les : les prévisions repartent, avec des fourchettes larges. La fenêtre fertile n\'est jamais affichée.'),
      t('Tu peux noter tes symptômes, ton humeur et tes étiquettes comme d\'habitude, et les retrouver dans le rapport à montrer.'),
    ])),
};

type Src = { label: string; url: string };
const S = (label: string, url: string): Src => ({ label, url });

// Sources réutilisées (toutes vérifiées le 2026-12-21).
const AMELI_REGLES = S('Ameli — Règles et protections intimes', 'https://www.ameli.fr/assure/sante/themes/regles-et-protections-intimes');
const AMELI_RETARD = S('Ameli — Retard, absence de règles', 'https://www.ameli.fr/assure/sante/themes/retard-absence-de-regles-ou-amenorrhee');
const AMELI_DOUL = S('Ameli — Règles douloureuses', 'https://www.ameli.fr/assure/sante/themes/regles-douloureuses');
const AMELI_ENDO = S('Ameli — Endométriose', 'https://www.ameli.fr/assure/sante/themes/endometriose');
const AMELI_CONTRA = S('Ameli — Contraception', 'https://www.ameli.fr/assure/sante/themes/contraception');
const AMELI_CU = S('Ameli — Contraception d\'urgence', 'https://www.ameli.fr/assure/sante/themes/contraception-urgence');
const AMELI_IVG = S('Ameli — IVG', 'https://www.ameli.fr/assure/sante/devenir-parent/grossesse/ivg');
const AMELI_MENO = S('Ameli — Ménopause', 'https://www.ameli.fr/assure/sante/themes/menopause');
const AMELI_FER = S('Ameli — Anémie par carence en fer', 'https://www.ameli.fr/assure/sante/themes/anemie-par-carence-en-fer');
const NHS_PERIODS = S('NHS — Periods', 'https://www.nhs.uk/conditions/periods/');
const NHS_LATE = S('NHS — Missed or late periods', 'https://www.nhs.uk/symptoms/missed-or-late-periods/');
const NHS_CONTRA = S('NHS — Contraception', 'https://www.nhs.uk/contraception/');
const NHS_ECTOPIC = S('NHS — Ectopic pregnancy', 'https://www.nhs.uk/conditions/ectopic-pregnancy/');
const NHS_MENO = S('NHS — Menopause and perimenopause', 'https://www.nhs.uk/conditions/menopause-and-perimenopause/');
const NICE_MENO = S('NICE — Menopause (NG23)', 'https://www.nice.org.uk/guidance/ng23');
const WHO_MENO = S('OMS — Menopause', 'https://www.who.int/news-room/fact-sheets/detail/menopause');
const IVG_GOUV = S('IVG.gouv.fr — site officiel', 'https://ivg.gouv.fr/');
const QSEX = S('Santé publique France — QuestionSexualité', 'https://www.questionsexualite.fr/');
const SP_URGENCES = S('Service-Public — Numéros d\'urgence et d\'écoute', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F33954');
const N3114 = S('3114 — Prévention du suicide', 'https://3114.fr/');

/** Sources par article (clés de libPages, des autres pages de la bibliothèque et de libPages2). */
export const SOURCES2: Record<string, Src[]> = {
  // Articles de library.ts (libPages)
  discharge: [
    S('NHS — Vaginal discharge', 'https://www.nhs.uk/symptoms/vaginal-discharge/'),
    S('Ameli — Vaginite', 'https://www.ameli.fr/assure/sante/themes/vaginite'),
    S('ACOG — Vaginitis', 'https://www.acog.org/womens-health/faqs/vaginitis'),
  ],
  infections: [
    S('Ameli — Vaginite', 'https://www.ameli.fr/assure/sante/themes/vaginite'),
    S('NHS — Thrush', 'https://www.nhs.uk/conditions/thrush-in-men-and-women/'),
    S('NHS — Bacterial vaginosis', 'https://www.nhs.uk/conditions/bacterial-vaginosis/'),
    S('Ameli — Chlamydia', 'https://www.ameli.fr/assure/sante/themes/infection-chlamydia'),
  ],
  contraception: [
    AMELI_CONTRA,
    QSEX,
    S('OMS — Family planning / contraception', 'https://www.who.int/news-room/fact-sheets/detail/family-planning-contraception'),
    NHS_CONTRA,
  ],
  conceive: [
    S('NHS — Trying to get pregnant', 'https://www.nhs.uk/pregnancy/trying-for-a-baby/trying-to-get-pregnant/'),
    S('NICE — Fertility problems (CG156)', 'https://www.nice.org.uk/guidance/cg156'),
    S('Santé publique France — 1000 premiers jours', 'https://www.1000-premiers-jours.fr/fr'),
    S('OMS — Infertility', 'https://www.who.int/news-room/fact-sheets/detail/infertility'),
  ],
  earlypreg: [
    S('NHS — Signs and symptoms of pregnancy', 'https://www.nhs.uk/pregnancy/trying-for-a-baby/signs-and-symptoms-that-might-mean-youre-pregnant/'),
    S('Ameli — Grossesse', 'https://www.ameli.fr/assure/sante/devenir-parent/grossesse/grossesse-en-bonne-sante/grossesse'),
    NHS_ECTOPIC,
  ],
  postpartum: [
    S('NHS — Your post-pregnancy body', 'https://www.nhs.uk/baby/support-and-services/your-post-pregnancy-body/'),
    S('HAS — Contraception : prescriptions et conseils', 'https://www.has-sante.fr/jcms/c_1752432/fr/contraception-chez-la-femme-apres-une-grossesse'),
    S('Santé publique France — 1000 premiers jours', 'https://www.1000-premiers-jours.fr/fr'),
    S('NHS — Postnatal depression', 'https://www.nhs.uk/mental-health/conditions/post-natal-depression/overview/'),
    N3114,
  ],
  firstperiod: [
    S('NHS — Starting periods', 'https://www.nhs.uk/conditions/periods/starting-periods/'),
    S('Ameli — Puberté et adolescence', 'https://www.ameli.fr/assure/sante/themes/puberte'),
    S('ACOG — Your first period', 'https://www.acog.org/womens-health/faqs/your-first-period'),
  ],
  protections: [
    AMELI_REGLES,
    S('NHS — Toxic shock syndrome', 'https://www.nhs.uk/conditions/toxic-shock-syndrome/'),
  ],
  sport: [
    S('McNulty et al., Sports Medicine 2020 — cycle et performance (méta-analyse)', 'https://doi.org/10.1007/s40279-020-01319-3'),
    S('CIO, BJSM 2023 — Consensus sur le déficit énergétique (REDs)', 'https://doi.org/10.1136/bjsports-2023-106994'),
    AMELI_DOUL,
  ],
  food: [
    AMELI_FER,
    S('NHS — Iron', 'https://www.nhs.uk/conditions/vitamins-and-minerals/iron/'),
    S('OMS — Anaemia', 'https://www.who.int/news-room/fact-sheets/detail/anaemia'),
  ],
  sleep: [
    S('Baker et Lee, Sleep Medicine Clinics 2018 — cycle et sommeil', 'https://doi.org/10.1016/j.jsmc.2018.04.002'),
    S('Ameli — Insomnie chez l\'adulte', 'https://www.ameli.fr/assure/sante/themes/insomnie-adulte'),
    NHS_MENO,
  ],
  mood: [
    S('NHS — Premenstrual syndrome (et TDPM)', 'https://www.nhs.uk/conditions/pre-menstrual-syndrome/'),
    S('ACOG — Premenstrual syndrome', 'https://www.acog.org/womens-health/faqs/premenstrual-syndrome'),
    S('Ameli — Dépression', 'https://www.ameli.fr/assure/sante/themes/depression-troubles-depressifs'),
    N3114,
  ],
  menopause: [AMELI_MENO, NICE_MENO, WHO_MENO, NHS_MENO],

  // Autres pages présentes dans le sommaire (info, extras, more, tools)
  phases: [NHS_PERIODS, AMELI_REGLES],
  late: [AMELI_RETARD, NHS_LATE],
  pain: [AMELI_DOUL, AMELI_ENDO, S('NHS — Period pain', 'https://www.nhs.uk/symptoms/period-pain/')],
  heavy: [
    S('NHS — Heavy periods', 'https://www.nhs.uk/conditions/heavy-periods/'),
    S('NICE — Heavy menstrual bleeding (NG88)', 'https://www.nice.org.uk/guidance/ng88'),
    S('ACOG — Heavy menstrual bleeding', 'https://www.acog.org/womens-health/faqs/heavy-menstrual-bleeding'),
  ],
  pms: [
    S('NHS — Premenstrual syndrome', 'https://www.nhs.uk/conditions/pre-menstrual-syndrome/'),
    S('ACOG — Premenstrual syndrome', 'https://www.acog.org/womens-health/faqs/premenstrual-syndrome'),
  ],
  pcos: [
    S('Ameli — Syndrome des ovaires polykystiques', 'https://www.ameli.fr/assure/sante/themes/syndrome-ovaires-polykystiques'),
    S('WHO — Polycystic ovary syndrome', 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome'),
    S('NHS — PCOS (PMOS)', 'https://www.nhs.uk/conditions/polyendocrine-metabolic-ovarian-syndrome-pmos/'),
  ],
  emergency: [SP_URGENCES, NHS_ECTOPIC, S('NHS — Toxic shock syndrome', 'https://www.nhs.uk/conditions/toxic-shock-syndrome/')],
  afterbirth: [
    S('HAS — Sortie de maternité : quand consulter', 'https://www.has-sante.fr/upload/docs/application/pdf/2014-02/document_dinformation.pdf'),
    S('Ameli — Difficultés après la naissance', 'https://www.ameli.fr/assure/sante/devenir-parent/accouchement-nouveau-ne-et-retour-la-maison/difficultes-accouchement-naissance'),
    S('NHS — Early days', 'https://www.nhs.uk/pregnancy/labour-and-birth/after-the-birth/early-days/'),
    S('NHS — Pre-eclampsia', 'https://www.nhs.uk/conditions/pre-eclampsia/'),
    S('NHS — Postpartum psychosis', 'https://www.nhs.uk/mental-health/conditions/post-partum-psychosis/'),
    S('CDC — Urgent maternal warning signs', 'https://www.cdc.gov/hearher/maternal-warning-signs/index.html'),
  ],
  missedpill: [
    AMELI_CONTRA,
    S('NHS — Combined pill', 'https://www.nhs.uk/contraception/methods-of-contraception/combined-pill/'),
    AMELI_CU,
  ],
  strings: [
    S('NHS — IUD (copper coil)', 'https://www.nhs.uk/contraception/methods-of-contraception/iud-coil/'),
    AMELI_CONTRA,
  ],
  peri: [NHS_MENO, NICE_MENO, AMELI_MENO],
  breast: [
    S('NHS — How to check your breasts or chest', 'https://www.nhs.uk/tests-and-treatments/how-to-check-your-breasts-or-chest/'),
    S('Ameli — Cancer du sein', 'https://www.ameli.fr/assure/sante/themes/cancer-sein'),
    S('OMS — Breast cancer', 'https://www.who.int/news-room/fact-sheets/detail/breast-cancer'),
  ],

  // Nouveaux articles (libPages2)
  ivg: [
    IVG_GOUV,
    AMELI_IVG,
    S('Service-Public — IVG', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1551'),
    S('OMS — Abortion', 'https://www.who.int/news-room/fact-sheets/detail/abortion'),
  ],
  miscarriage: [
    S('NHS — Miscarriage', 'https://www.nhs.uk/conditions/miscarriage/'),
    S('NICE — Ectopic pregnancy and miscarriage (NG126)', 'https://www.nice.org.uk/guidance/ng126'),
    S('Quenby et al., The Lancet 2021 — Miscarriage matters', 'https://doi.org/10.1016/S0140-6736(21)00682-6'),
    S('ACOG — Early pregnancy loss', 'https://www.acog.org/womens-health/faqs/early-pregnancy-loss'),
  ],
  ec: [
    AMELI_CU,
    S('NHS — Emergency contraception', 'https://www.nhs.uk/contraception/emergency-contraception/'),
    S('OMS — Emergency contraception', 'https://www.who.int/news-room/fact-sheets/detail/emergency-contraception'),
    QSEX,
  ],
  spotting: [
    S('NHS — Vaginal bleeding between periods or after sex', 'https://www.nhs.uk/symptoms/vaginal-bleeding-between-periods-or-after-sex/'),
    S('NHS — Heavy periods', 'https://www.nhs.uk/conditions/heavy-periods/'),
  ],
  iron: [
    S('NHS — Side effects of ferrous sulfate', 'https://www.nhs.uk/medicines/ferrous-sulfate/side-effects-of-ferrous-sulfate/'),
    S('NHS — How and when to take ferrous sulfate', 'https://www.nhs.uk/medicines/ferrous-sulfate/how-and-when-to-take-ferrous-sulfate/'),
    S('NHS — Iron deficiency anaemia', 'https://www.nhs.uk/conditions/iron-deficiency-anaemia/'),
    S('NHS — Heavy periods', 'https://www.nhs.uk/conditions/heavy-periods/'),
    S('OMS — Anaemia', 'https://www.who.int/news-room/fact-sheets/detail/anaemia'),
  ],
  migraine: [
    S('Ameli — Migraine', 'https://www.ameli.fr/assure/sante/themes/migraine'),
    S('NHS — Migraine', 'https://www.nhs.uk/conditions/migraine/'),
    S('The Migraine Trust — Menstrual migraine', 'https://migrainetrust.org/understand-migraine/types-of-migraine/menstrual-migraine/'),
  ],
  endometriosis: [
    S('HAS — Prise en charge de l\'endométriose', 'https://www.has-sante.fr/jcms/c_2819733/fr/prise-en-charge-de-l-endometriose'),
    AMELI_ENDO,
    S('OMS — Endometriosis', 'https://www.who.int/news-room/fact-sheets/detail/endometriosis'),
    S('NICE — Endometriosis (NG73)', 'https://www.nice.org.uk/guidance/ng73'),
  ],
  help: [
    SP_URGENCES,
    S('Arrêtons les violences — 3919', 'https://arretonslesviolences.gouv.fr/'),
    S('CFCV — Viols Femmes Informations', 'https://cfcv.asso.fr/'),
    S('Fil Santé Jeunes', 'https://www.filsantejeunes.com/'),
    S('ivg.gouv.fr — Numéro national', 'https://ivg.gouv.fr/'),
    S('Allô 119 — Enfance en danger', 'https://www.allo119.gouv.fr/'),
    N3114,
  ],
  hormone: [
    S('WPATH — Standards of Care, version 8 (Coleman et coll., 2022)', 'https://doi.org/10.1080/26895269.2022.2100644'),
    S('Ahmad et Leinung, 2017 — règles après le début de la testostérone', 'https://doi.org/10.1089/trgh.2017.0023'),
    S('Light et coll., 2014 — grossesses après une transition', 'https://doi.org/10.1097/AOG.0000000000000540'),
  ],
  restart: [
    S('Girum et Wasie, 2018 — retour de la fertilité après contraception (méta-analyse)', 'https://doi.org/10.1186/s40834-018-0064-y'),
    NHS_LATE,
    AMELI_RETARD,
    S('NHS — Your post-pregnancy body', 'https://www.nhs.uk/baby/support-and-services/your-post-pregnancy-body/'),
  ],
};

/**
 * Entrées à ajouter au sommaire, même format que LIB() : [thème, [page, titre, résumé][]][].
 * Les thèmes reprennent exactement ceux de LIB() pour pouvoir fusionner ; « Besoin d'aide » est un thème nouveau.
 */
export const LIB2 = () => [
  [t('Comprendre son cycle'), [
    ['restart', t('Nouveau départ'), t('Reprendre le suivi après une pause')],
    ['hormone', t('Règles et traitement hormonal'), t('Testostérone : saignements, contraception')],
  ]],
  [t('Douleurs et santé'), [
    ['endometriosis', t('L\'endométriose'), t('Les signes, le diagnostic, les traitements')],
    ['spotting', t('Saignements entre les règles'), t('Causes fréquentes, quand consulter')],
    ['iron', t('Fer et règles abondantes'), t('Fatigue, carence, ce qu\'on peut faire')],
    ['migraine', t('Migraines et règles'), t('La migraine menstruelle, ce qui aide')],
  ]],
  [t('Contraception'), [
    ['ec', t('La contraception d\'urgence'), t('Pilule du lendemain, stérilet au cuivre')],
  ]],
  [t('Bébé, grossesse, après'), [
    ['ivg', t('L\'IVG en France'), t('Délais, méthodes, gratuité')],
    ['miscarriage', t('La fausse couche'), t('Les signes, quand consulter, ce n\'est pas de ta faute')],
  ]],
  [t('Besoin d\'aide'), [
    ['help', t('Ressources d\'aide'), t('Les numéros utiles, gratuits')],
  ]],
] as [string, [string, string, string][]][];

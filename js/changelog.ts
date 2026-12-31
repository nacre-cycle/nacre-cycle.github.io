// Journal des changements lisible (0.48.0) : chaque version en une ou deux lignes, pour que rien ne change en silence.
import { S, on, sheetView, commit, openSheet } from './app.ts';
import { APP_VERSION } from './core.ts';
import { icon } from './icons.ts';
import { t, tn } from './i18n.ts';

const LOG = (): [string, string[]][] => [
  ['0.192', [
    t('En très grand texte, les jours de la semaine et les nombres des graphiques ne sont plus coupés en deux.'),
  ]],
  ['0.191', [
    t('Les images d\'Explorer et de Moi sont là dès le premier appui, au lieu d\'apparaître juste après.'),
  ]],
  ['0.190', [
    t('Dans une fiche, le texte s\'efface doucement sous la poignée quand on le fait défiler. La page de garde du mode discret prend le même fond que l\'app.'),
  ]],
  ['0.189', [
    t('Dans la vue Année, les règles prévues sont en anneau et les règles notées en plein : on les distingue d\'un coup d\'œil. Les prévisions lointaines se déplient.'),
  ]],
  ['0.188', [
    t('En thème clair, les fiches prennent elles aussi une teinte lilas, et les blocs à déplier sont moins hauts.'),
  ]],
  ['0.187', [
    t('Une fiche glisse vers la suivante au lieu de redescendre puis remonter, une fiche validée descend en douceur, et les onglets changent plus vite.'),
  ]],
  ['0.186', [
    t('En thème sombre, les fiches ne sont plus grises : elles prennent les couleurs de l\'app, et tout s\'accorde d\'un écran à l\'autre.'),
  ]],
  ['0.185', [
    t('L\'app s\'ouvre directement sur le bon fond, sans éclair blanc en thème sombre, et le fond est le même partout : des nuages roses et lilas qui bougent très lentement.'),
    t('Ce qui s\'ouvre ou change de place glisse en douceur, et les écrans qui défilaient de quelques pixels pour rien tiennent en entier.'),
  ]],
  ['0.184', [
    t('Après une naissance ou avec un traitement hormonal, les cartes du jour se répètent moins. « Chances de conception » cite seulement ce que tu as noté.'),
  ]],
  ['0.183', [
    t('« Dis-le » reconnaît plus de mots blessants, comme « il m\'appelle », suivi d\'une insulte.'),
  ]],
  ['0.182', [
    t('« Dis-le » : si tu écris qu\'un proche te rabaisse avec des mots très durs, Nacre ajoute les numéros d\'écoute contre les violences à sa réponse.'),
  ]],
  ['0.181', [
    t('Les boutons dont le texte tient sur deux lignes sont moins serrés, et une température ne se coupe plus en fin de ligne.'),
  ]],
  ['0.180', [
    t('« Comparer mes cycles » : chaque date tient sur une ligne. L\'eau que tu dis à Nacre s\'affiche en verres.'),
  ]],
  ['0.179', [
    t('« Dis-le à Nacre » note mieux les phrases de tous les jours : l\'eau en litres, une course avec sa distance, des traces marron, un rendez-vous avec sa date.'),
  ]],
  ['0.178', [
    t('« Dis-le à Nacre » reconnaît mieux des signes d\'urgence (visage qui tombe d\'un côté, malaise, douleur qui va vers le bras) et des phrases sur l\'emprise.'),
  ]],
  ['0.177', [
    t('Le rapport pour ta consultation est plus court : les jours de douleur forte tiennent sur quelques lignes, et les dates ne sont plus coupées.'),
  ]],
  ['0.176', [
    t('Avec un texte très grand, « Mes examens », les aliments pendant la grossesse et les bilans se lisent sans mots coupés. En sombre, les petits textes sont plus lisibles.'),
  ]],
  ['0.175', [
    t('« Dis-le » comprend « premier jour du cycle » et « mes règles sont finies ». Les horaires du 0800 08 11 11 sont donnés aussi pour les Antilles et l\'océan Indien.'),
  ]],
  ['0.174', [
    t('« Dis-le » comprend mieux une injection en retard suivie d\'un rapport, deux boîtes de médicaments prises, et les questions de grossesse après le retrait de l\'utérus.'),
  ]],
  ['0.173', [
    t('En retard, la carte dit « Tes règles étaient attendues » au lieu de « Prochaines règles ».'),
    t('Réglages : chaque ligne a son objet. Le flux du jour se range deux par deux, et les boutons restent sur une ligne sur les petits écrans.'),
  ]],
  ['0.172', [
    t('« Dis-le » ouvre la carte d\'urgence pour une insuline faite deux fois.'),
  ]],
  ['0.171', [
    t('« Dis-le » comprend un oubli d\'insuline, d\'héparine ou d\'Ozempic, sans le confondre avec les règles.'),
  ]],
  ['0.170', [
    t('Quelques détails plus nets : la flèche de la légende, le cadenas en thème sombre, un rapport presque vide sans tirets.'),
  ]],
  ['0.169', [
    t('« Dis-le » propose plus souvent de l\'aide quand beaucoup de médicaments ont été pris.'),
    t('Dès 41 semaines de grossesse, l\'appel à la maternité passe en haut de l\'accueil.'),
  ]],
  ['0.168', [
    t('L\'écran de verrouillage a sa perle en 3D. Sans toucher l\'écran, les perles s\'endorment après une minute pour ménager la batterie.'),
  ]],
  ['0.167', [
    t('La recherche des réglages trouve mieux ce que tu cherches.'),
    t('Mode discret : la notification a maintenant une icône neutre.'),
    t('En très grand texte, les listes gardent des mots entiers, et les courbes des chiffres lisibles.'),
  ]],
  ['0.166', [
    t('En retard, l\'onglet « À venir » ne montre plus de dates déjà passées.'),
    t('Enceinte : les cartes et les outils suivent la semaine.'),
    t('Le collier prend les couleurs choisies dans Affichage.'),
  ]],
  ['0.165', [
    t('Quand un nouveau cycle commence, le collier fait un demi-tour et se pose sur le premier jour.'),
  ]],
  ['0.164', [
    t('En grand texte, les titres et les boutons ne se coupent plus. Téléphone couché, la barre du bas prend moins de place.'),
  ]],
  ['0.163', [
    t('Sans jour à montrer (première ouverture, stérilet, traitement, après une naissance), l\'accueil a aussi son collier de perles.'),
    t('« Dis-le » comprend « ma piqûre a 5 jours de retard » : la réponse parle de l\'injection, plus des règles.'),
  ]],
  ['0.162', [
    t('« Mes humeurs », « Mes symptômes », « Faire le point », « Mes examens » et le carnet du bébé ont leurs perles et leurs objets.'),
  ]],
  ['0.161', [
    t('Le bilan du cycle montre ton cycle en perles. Enceinte, touche le centre du collier pour lire ta semaine.'),
    t('Les mots sous les perles tiennent en entier dans toutes les langues, et chaque situation a son objet.'),
  ]],
  ['0.160', [
    t('Le collier vit doucement au repos, prend moins de place, et compte aussi les semaines de grossesse et les jours de plaquette.'),
    t('Respiration et périnée : une vraie perle en 3D, à faire rouler avec le doigt.'),
  ]],
  ['0.159', [
    t('Un collier de perles en 3D sur l\'accueil : une perle par jour. Fais-le tourner avec le doigt, la perle de devant est le jour choisi.'),
    t('Tu préfères l\'ancien cercle ? Moi, puis Affichage : « Collier de perles en 3D ».'),
  ]],
  ['0.158.2', [
    t('Le cercle de l\'accueil retrouve son dessin d\'avant. Toucher son centre ouvre toujours le détail du jour.'),
  ]],
  ['0.158.1', [
    t('Le calendrier dit la même chose que l\'accueil : « ovulation » seulement quand l\'estimation est assez serrée, et « saignement » quand ce ne sont pas des règles.'),
  ]],
  ['0.158', [
    t('Les tailles suivent ton écran : plus de place pour l\'essentiel sur un petit téléphone.'),
    t('Le cercle montre chaque jour, le moment du cycle et les règles suivantes. Touche son centre pour en savoir plus.'),
    t('Une fiche se ferme en la tirant vers le bas. La perle porte maintenant son nom : « Moi ».'),
    t('De nouveaux objets, plus mats, et une image pour chaque sujet à lire.'),
  ]],
  ['0.157', [
    t('Nouvelle présentation : quatre onglets, et tout ce qui te concerne derrière la perle, en haut à droite.'),
    t('L\'accueil va à l\'essentiel : le cercle, une ligne de prévision, la saisie, et une seule chose à savoir à la fois. Les alertes santé restent en premier.'),
    t('Noter un jour : une rubrique à la fois. Calendrier, Suivi et Explorer se partagent en trois parties courtes.'),
    t('Humeurs et symptômes ont de nouveaux boutons en relief, et chaque outil son objet.'),
  ]],
  ['0.156.1', [
    t('« Dis-le » propose plus souvent la bonne ligne d\'aide, et comprend mieux un souffle court après une ponction.'),
    t('Au verrouillage, « Dis-le » efface davantage de phrases personnelles.'),
  ]],
  ['0.156', [
    t('« Dis-le » comprend mieux quelques phrases : arrêter d\'allaiter son enfant, un flux clair ou transparent, du fer avalé par un enfant.'),
    t('Un traitement qui arrête tes règles n\'est plus noté depuis longtemps ? Nacre te demande si tu le prends toujours.'),
    t('Les jours sans saignement sont les mêmes sur l\'accueil et dans « Dis-le », et l\'alerte du score de flux reste quand tu complètes tes règles.'),
    t('Enceinte, « Dis-le » reconnaît mieux un signe à dire tout de suite : douleurs comme des règles, mal de dos inhabituel, ne plus rien garder.'),
    t('Injection en retard, jambe gonflée après un accouchement : des conseils plus précis.'),
    t('Anneau : des réponses plus complètes s\'il est sorti depuis une durée inconnue, gardé trop longtemps ou remis en retard.'),
    t('« Je n\'arrive plus à uriner », une vue qui change, un sein douloureux, le fer à jeun ou en mangeant : des réponses plus précises sur quoi faire, et quand.'),
    t('« Je n\'ai plus d\'utérus » se choisit dans « Ma situation » : plus de retard, de test de grossesse ni de fenêtre fertile, et ton historique reste.'),
    t('Changer de téléphone : « Fusionner » complète ce téléphone avec la sauvegarde, sans rien effacer de ce que tu as déjà noté. Ta situation et ta contraception restent celles de ce téléphone.'),
    t('Si le téléphone ne confirme pas ton empreinte, Nacre le dit et te rappelle ta sauvegarde.'),
    t('Une phrase en cours dans « Dis-le » n\'est plus perdue quand l\'app se verrouille, et les tableaux importés sont mieux contrôlés.'),
    t('En PMA, « Dis-le » dit quand appeler ton centre après une ponction ou un transfert, et l\'accueil rappelle la date de test donnée par le centre.'),
    t('Le souffle court, dit avec tes mots, ouvre la carte d\'urgence dans les 6 langues.'),
    t('Pas encore de premières règles ? Tu peux le dire à la première ouverture, et Nacre t\'attend.'),
    t('Avec un traitement hormonal, Nacre parle de saignement, pas de règles, du bouton jusqu\'à la carte du jour.'),
    t('Texte agrandi : les tuiles et les boutons ne débordent plus. Rapport imprimé : pages mieux coupées, et tes questions y sont quand tu l\'ouvres depuis ton rendez-vous.'),
  ]],
  ['0.155', [
    t('Des traductions relues : plus de 130 phrases plus justes en anglais, espagnol, portugais, allemand et italien.'),
  ]],
  ['0.154', [
    t('Après une naissance : une fièvre notée te dit d\'appeler le jour même, et « Dis-le » comprend un sein rouge ou douloureux, l\'absence de règles et l\'arrêt de l\'allaitement.'),
    t('Le rapport de la visite des 6 à 8 semaines parle enfin de l\'après-naissance : fièvre, moral, symptômes et questions à poser.'),
  ]],
  ['0.153', [
    t('« Dis-le » comprend mieux les phrases de tous les jours : la date des prochaines règles, un test positif, une erreur de jour, un texte plus gros.'),
    t('Dire son âge ne déclenche plus une alerte de fièvre.'),
  ]],
  ['0.152', [
    t('Un traitement qui arrête les règles (Zoladex, Décapeptyl, diénogest…) se dit dans sa fiche : les prévisions se mettent en pause, sans faux retard.'),
    t('Règles abondantes : le score prévient, une journée perdue à cause du sang se note, et « Dis-le » répond sur le fer et les fibromes.'),
  ]],
  ['0.151', [
    t('Anneau et patch : les dates du retrait et de la pose sur l\'accueil, et des réponses précises si l\'anneau est sorti ou gardé trop longtemps.'),
    t('Sous anneau, patch ou pilule, un saignement entre les règles n\'est plus compté comme des règles : le rapport le dit à part.'),
  ]],
  ['0.150', [
    t('Avec un lecteur d\'écran : le nombre de chiffres du code se dit, le calendrier et la recherche annoncent ce qui change, et une réponse de « Dis-le » se lit aussitôt, même juste après « Noter ».'),
  ]],
  ['0.149', [
    t('Le moral avant les règles : la colère compte aussi, « Dis-le » répond mieux, et Nacre peut te prévenir avant tes jours difficiles.'),
    t('Idées noires : le numéro d\'écoute est plus vite sous tes yeux, et ton rapport n\'en parle que si tu le choisis.'),
  ]],
  ['0.148', [
    t('Température au réveil : elle se note depuis l\'accueil quand tu la suis, et une mesure d\'un jour de fièvre notée ne compte plus (tu peux la remettre).'),
    t('Ovulation : pas de date annoncée quand trop de mesures manquent, et c\'est dit quand la température et le test d\'ovulation ne concordent pas.'),
  ]],
  ['0.147', [
    t('« Dis-le » comprend plus de mots du quotidien, et des phrases banales n\'ouvrent plus une carte d\'aide à tort.'),
  ]],
  ['0.146', [
    t('Stérilet : enlever le sien, un retard, une grossesse possible, un rapport sans préservatif, chaque question a sa réponse.'),
    t('Injection arrêtée : Nacre ne compte plus dessus une fois son intervalle passé.'),
  ]],
  ['0.145', [
    t('« Dis-le » : une journée de travail ou de cours manquée se note, et « mon médecin ne me croit pas » reçoit une réponse.'),
    t('Endométriose déclarée : Nacre ne réexplique plus les signes, il aide à préparer la suite.'),
  ]],
  ['0.144', [
    t('Rapport de consultation : la douleur mois par mois sur un an, et les saignements notés sous une contraception arrêtée.'),
  ]],
  ['0.143', [
    t('Contraception arrêtée : la date d\'arrêt se corrige, dans « Contraception ».'),
    t('« Dis-le » : un saignement sous pilule, une pilule arrêtée ou un nouveau traitement reçoivent une réponse utile.'),
  ]],
  ['0.142', [
    t('Traitements : un autre nom ou une autre dose ne réécrit plus le passé, Nacre demande si c\'est une correction ou un nouveau traitement.'),
    t('« Dis-le » : une jambe gonflée ou un mollet douloureux reçoit le bon conseil.'),
  ]],
  ['0.141', [
    t('Testostérone ou transition : plus d\'alerte quand les règles s\'arrêtent, mais une alerte si un saignement revient après trois mois.'),
    t('Testostérone : des mots plus justes, un mode discret qui ne dit rien du traitement, et « Dis-le » connaît la date de ton injection.'),
  ]],
  ['0.140', [
    t('Cycles déclarés variables ou SOPK : un long cycle compte comme un vrai cycle, sans faux retard ni fenêtre fertile affirmée trop tôt.'),
    t('Test négatif avec des cycles variables : Nacre dit ce qui compte, le temps depuis le dernier rapport.'),
  ]],
  ['0.139', [
    t('Code oublié alors que Nacre est ouverte : le verrou du téléphone permet d\'en choisir un nouveau ; sinon, Nacre dit comment garder tes notes.'),
    t('Après une sauvegarde, Nacre dit où est le fichier. Et un cycle faux se corrige depuis sa ligne, dans l\'historique.'),
  ]],
  ['0.138', [
    t('Après une grossesse arrêtée : Nacre le comprend même sans le mode grossesse, garde cette date pour la suite, et ne compte plus ces saignements comme des règles.'),
    t('Un test de contrôle encore positif, une écho prévue, une peur à la grossesse suivante : des messages plus justes.'),
  ]],
  ['0.137', [
    t('« Dis-le » : plus de réponses (rapport à noter, règles oubliées, mot de passe, premiers mouvements du bébé, acide folique…) et moins de cartes vides.'),
  ]],
  ['0.136', [
    t('Texte agrandi : les mots de la barre du bas grandissent aussi, et la date tient sur une ligne.'),
  ]],
  ['0.135', [
    t('Rapport de consultation : la contraception d\'avant reste écrite, et les saignements sont rangés par méthode.'),
    t('Un saignement long sous implant, stérilet hormonal ou injection a maintenant ses propres mots, sans parler de règles.'),
  ]],
  ['0.134', [
    t('Import : Nacre ouvre directement les ZIP protégés par un mot de passe, comme ceux de Clue, et l\'export d\'Apple Santé en français.'),
    t('Import : Nacre dit ce qu\'elle reprend, ce qu\'elle laisse de côté et ce qu\'elle a dû supposer.'),
  ]],
  ['0.133', [
    t('« Dis-le » répond à des phrases de tous les jours : changer de contraception, dépistage, injection, une fuite, un médicament, en parler à un parent ou à deux, mettre un code.'),
    t('Plus de règles sous contraception : « Dis-le » explique, au lieu d\'inquiéter.'),
  ]],
  ['0.132', [
    t('Injection : l\'accueil demande la date si elle manque, « Faite aujourd\'hui » se note en un appui, et un retard est pris au sérieux.'),
    t('Rapport à risque avec un implant ou un stérilet en place : l\'app le dit, et le dépistage passe devant.'),
  ]],
  ['0.131', [
    t('Périménopause : des règles abondantes restent signalées même quand elles s\'espacent, et les bouffées de chaleur comptées sont retrouvées partout.'),
    t('Périménopause : plus de dates passées ni de « sans doute vers le… » quand la prévision est large. « Dis-le » répond sur la grossesse, le sommeil et le traitement.'),
  ]],
  ['0.130', [
    t('Les premières années : un cycle long compte comme un vrai cycle, la fourchette et la moyenne en tiennent compte.'),
    t('« Dis-le » : « des boutons avant mes règles » ne note plus de règles, et un retard à l\'adolescence reçoit une réponse calme.'),
  ]],
  ['0.129', [
    t('Projet bébé : les jours où les chances sont les plus élevées sont mieux placés, juste avant l\'ovulation estimée.'),
    t('Test négatif : l\'app dit ce qu\'il vaut selon le jour où il est fait, et quand en parler.'),
  ]],
  ['0.128', [
    t('Grossesse : le minuteur de contractions ne repart plus de zéro à minuit, et les mouvements des jours d\'avant restent visibles.'),
    t('Grossesse : le terme donné par ton suivi est gardé à part de tes dernières règles, et il est dans le calendrier.'),
    t('« Dis-le » pendant la grossesse : ventre qui durcit, démangeaisons, vomissements, « je peux prendre l\'avion ? », « bébé est né ».'),
  ]],
  ['0.127', [t('Première ouverture : la contraception se demande avant les règles. Moins de questions, et l\'écran final dit où tu en es dans ta plaquette.'),
    t('Anneau ou patch choisi après une pilule 24/4 : le jour du retrait est juste.')]],
  ['0.126', [
    t('« Dis-le » après une naissance : retour des règles, reprise des rapports et visite de contrôle ont leur réponse.'),
    t('« J\'ai pris ma pilule avec 5 h de retard » : l\'app aide à savoir si ça compte.'),
  ]],
  ['0.125', [
    t('Après une naissance : « Oubli ou rapport à risque ? » tient compte de l\'allaitement et d\'une pilule sans pause.'),
    t('Après une naissance : la carte « Pilule du jour » reste, l\'historique se remplit au retour des saignements, et le rapport sépare les pertes des premières semaines.'),
  ]],
  ['0.124', [t('Première ouverture : la date de pose d\'un stérilet ou d\'un implant se donne tout de suite, et Nacre prévient avant la date de changement.')]],
  ['0.123', [
    t('Stérilet hormonal, implant, injection : l\'historique montre tes jours de saignement mois par mois, sans « cycle » inventé. Le rapport aussi.'),
    t('« J\'ai un saignement » demande lequel, traces comprises.'),
  ]],
  ['0.122', [
    t('Stérilet : fièvre et mal de ventre donnent une alerte, sur l\'accueil et dans « Dis-le ».'),
    t('« Dis-le » répond juste avec un stérilet ou un implant : fils, date de changement, ovulation, pas de saignement depuis un mois.'),
  ]],
  ['0.121', [
    t('Sous pilule, anneau ou patch : le calendrier montre ta plaquette et tes oublis, et l\'historique ne parle plus de « cycle » à tort.'),
    t('Les conseils du jour correspondent à ta contraception.'),
  ]],
  ['0.120', [
    t('Sous pilule, « Dis-le » répond juste : arrêter, reprendre après la pause, plaquette commencée en retard, ordonnance expirée, gastro.'),
    t('Un oubli de pilule noté reste sur l\'accueil une semaine, avec quoi faire. Migraine et troubles de la vue sous pilule : l\'app dit d\'appeler.'),
  ]],
  ['0.119', [
    t('Pilule : l\'accueil dit quand commencer la nouvelle plaquette, et « Je la commence aujourd\'hui » suit une plaquette enchaînée ou avancée.'),
    t('La date de fin de ton stock de plaquettes est juste, même sans pause. Un oubli d\'hier est jugé d\'après le comprimé d\'hier.'),
  ]],
  ['0.118', [
    t('« Rien à signaler » : un jour calme se note en un appui, et les jours oubliés se rattrapent depuis l\'accueil.'),
    t('Rapport non protégé noté : l\'accueil dit quoi faire, puis quand un test est fiable. « Suis-je enceinte ? » en tient compte.'),
    t('« Dis-le » comprend « RAS », « on a fait l\'amour hier », « un résumé pour ma gynéco », tes vacances du 19 au 26 et la date de ton rendez-vous.'),
    t('Au quotidien : le bouton du soir reste à sa place, le rappel des règles arrive au bon moment, l\'accueil et le calendrier donnent les mêmes dates.'),
  ]],
  ['0.117', [
    t('Traitements toutes les 2, 3, 4 ou 12 semaines : la prochaine date suit ta dernière prise, et un retard se dit.'),
    t('Périménopause : le rapport propose les questions à poser sur ton traitement et tes migraines.'),
  ]],
  ['0.116', [
    t('Texte agrandi : l\'accueil et les réglages tiennent à l\'écran, même à 175 %. Au lecteur d\'écran, « Dis-le » lit ses réponses et le retour se fait au bon endroit.'),
    t('L\'import d\'un tableau comprend plus de mots et de dates, et montre ce qu\'il n\'a pas compris avant d\'importer.'),
  ]],
  ['0.115', [
    t('Cycles irréguliers, SOPK, périménopause, testostérone : des prévisions à ton rythme, et bien moins de « retards » annoncés à tort.'),
    t('« Dis-le » connaît tes traitements, ton anneau et ton stérilet, et ne note plus des règles que tu viens de nier.'),
  ]],
  ['0.114', [
    t('« Dis-le » a 23 réponses de plus : avion ou teinture enceinte, pilule et alcool, frottis, taille de cup, aide du ou de la partenaire…'),
    t('Une phrase qui raconte ta journée peut simplement rejoindre tes notes, et les lectures proposées parlent vraiment de ton sujet.'),
  ]],
  ['0.113', [
    t('« Dis-le » répond aux questions que tu poses, sans numéros d\'urgence quand rien ne presse. Il comprend « crise », « ça n\'a rien fait », « rappelle-moi ».'),
    t('Ma douleur liste tes jours forts, le score de flux dit ce qu\'il veut dire, et sous pilule continue on parle de saignements, plus de cycles.'),
  ]],
  ['0.112', [
    t('« Dis-le » répond aux questions de la puberté : poils, seins qui poussent, taille, odeur, tache au collège, piscine.'),
    t('Mode discret : une page de garde « Carnet » s\'ouvre d\'abord. Un appui montre la suite.'),
  ]],
  ['0.111', [
    t('Quand une grossesse s\'arrête : à dire en un appui, avec des mots justes et un accompagnement qui suit ton rythme.'),
    t('Après une naissance, à l\'adolescence ou en projet bébé : des conseils de ton moment, et plus de « retard » qui inquiète pour rien.'),
  ]],
  ['0.110', [
    t('Enceinte, Nacre répond aussi sur ton terme et ton bébé. Tes rendez-vous se prévoient depuis le calendrier.'),
    t('Dans l\'Historique : tes cycles qui varient plus qu\'avant, les dates de chaque signe, et la couleur de chaque humeur.'),
  ]],
  ['0.109', [
    t('Dans la fiche du jour, l\'énergie et le sommeil se notent en perles, et le menu du haut mène à toutes les rubriques.'),
    t('Grossesse : la taille de ton bébé est dessinée à l\'échelle. Tes moments prévus sont marqués d\'un losange sur le calendrier.'),
  ]],
  ['0.108', [
    t('Sur iPhone, Nacre t\'aide à la poser sur l\'écran d\'accueil pour ne rien perdre. Les premières questions donnent la même date que l\'accueil.'),
    t('Nacre s\'ouvre plus vite et défile mieux sur les petits téléphones. La loupe retrouve aussi ce que tu as écrit dans tes notes.'),
  ]],
  ['0.107', [
    t('L\'accueil dit ce que Nacre a remarqué, et l\'Historique ce qui a changé depuis tes cycles d\'avant, en phrases.'),
    t('Ton cycle en perles, des articles illustrés et plus agréables à lire, et un onglet Explorer plus court.'),
  ]],
  ['0.106', [
    t('« Dis-le » entend mieux les appels à l\'aide : violences, détresse, urgence, même dites à demi-mot. Tout se passe sur ton téléphone.'),
    t('Des calculs plus justes : règles notées avec un jour oublié, cycles longs après la pilule ou une naissance, alertes seulement sur tes cycles récents.'),
  ]],
  ['0.105', [
    t('Des perles à toucher : un visage pour chaque humeur, un dessin pour chaque symptôme. Elles s\'allument quand c\'est noté.'),
    t('Dans le calendrier, « Mes humeurs » : le mois et l\'année en perles, avec ce qui revient le plus.'),
  ]],
  ['0.104', [
    t('Un rapport de consultation plus utile selon ta situation : tests d\'ovulation par cycle, signes de la périménopause mois par mois, tension en premier.'),
    t('Mes traitements : certains jours du mois. Ma tension : une mesure prise plus tôt se note à la bonne heure.'),
  ]],
  ['0.103', [
    t('Tous les textes de santé relus ensemble : mêmes repères partout, et l\'urgence annoncée au même moment sur chaque écran.'),
    t('Nacre se lit mieux avec un lecteur d\'écran, et ses boutons sont plus faciles à voir et à toucher.'),
    t('« Dis-le à Nacre » comprend mieux les mots de tous les jours, et ne confond plus une douleur de règles avec un saignement.'),
  ]],
  ['0.102', [
    t('Ma santé, en clair : dis ce que tu sais déjà (endométriose, migraine, tension…), et Nacre adapte tes lectures, tes questions de consultation et ses mises en garde.'),
    t('Mes premières règles : ce qui est normal, quand en parler, comment faire et quoi dire.'),
    t('Après la fin d\'une grossesse, un accompagnement étape par étape, avec des messages tout prêts.'),
    t('Sur l\'accueil, un seul appui pour noter un rapport ou un test d\'ovulation quand tu essaies d\'avoir un bébé, ou tes bouffées de chaleur.'),
  ]],
  ['0.101', [
    t('30 nouveaux articles : puberté, vivre avec une endométriose ou un SOPK, fatigue, handicap, images intimes, deuil, relation qui fait mal…'),
    t('Six nouveaux parcours, dont « Mieux vivre avec l\'endométriose », « Mon corps change » et « Rebouger après une naissance », et 140 cartes du jour de plus.'),
    t('Ma tension : note tes mesures, vois ta moyenne et sache quand appeler.'),
    t('« Dis-le à Nacre » reconnaît bien mieux les situations graves, et montre les numéros d\'aide quand il ne comprend pas.'),
  ]],
  ['0.100', [
    t('« Dis-le à Nacre » répond à 130 questions courantes (tampon, retard, pilule, grossesse, pertes…), toujours sans connexion ni intelligence artificielle.'),
    t('Moments difficiles, grossesse et suites de naissance : l\'aide et les signes d\'alerte passent en premier.'),
    t('Explorer rangé par usage, et une recherche qui trouve aussi les outils et les parcours.'),
    t('Accueil plus court enceinte, carnet du bébé en un geste après une naissance, date du terme acceptée, et de nouvelles rubriques à noter depuis la fiche du jour.'),
  ]],
  ['0.99', [
    t('Nouvel onglet Explorer : cartes du jour, parcours guidés, outils et bibliothèque au même endroit.'),
    t('78 nouveaux articles sourcés : contraception, sexualité, prévention, vie quotidienne, grossesse, ménopause. Tu peux en garder pour plus tard.'),
    t('Bien plus à noter : 48 symptômes, 20 humeurs et des précisions sur les rapports, avec une recherche.'),
    t('Exercices guidés : périnée, étirements dessinés, sons apaisants.'),
    t('Mes examens, Mes traitements, Minuteur de protection et Faire le point, pour ta santé de tous les jours.'),
    t('Grossesse et bébé : semaine par semaine, aliments, valise, souhaits pour la naissance, après la naissance, carnet du bébé.'),
    t('Mes essais, pour suivre un cycle quand tu souhaites une grossesse. Et pour le plaisir : un quiz et un lexique.'),
  ]],
  ['0.98', [t('Corrections : la fin des règles se corrige et s\'annule, et « mes règles sont arrivées » est toujours proposé à noter.'), t('« Dis-le à Nacre » montre toujours un accès aux numéros d\'aide et comprend la fièvre. L\'accueil se répète moins, et la fin des règles se corrige plus facilement.')]],
  ['0.97', [t('« Dis-le à Nacre » reconnaît les moments difficiles et propose tout de suite de l\'aide. Un début de règles noté par erreur s\'annule d\'un geste, et la recherche des réglages comprend les mots de tous les jours.')]],
  ['0.96', [t('Rapport de consultation plus complet : test ou grossesse, dates de contraception, règles en cours, autres saignements, douleur et médicaments. « Quand consulter » reprend tout ce que l\'accueil signale.')]],
  ['0.95', [t('Sur l\'accueil, le bouton principal suit ton cycle : « Noter ma journée » la plupart du temps, « Mes règles ont commencé » quand elles approchent.')]],
  ['0.94', [t('Les rappels d\'anneau, de patch, d\'injection et de rendez-vous arrivent aussi en notification, et le mode discret ne laisse plus le nom de l\'app dans les fichiers. Une valeur mal tapée n\'efface plus l\'ancienne.')]],
  ['0.93', [t('Import de Flo, Clue et drip bien plus complet : intensité du flux jour par jour, symptômes, humeurs, tests, glaire, température et notes. Mensinator et Peri sont aussi acceptés.')]],
  ['0.92', [t('Nouveau : une phrase de passe à la place du code, bien plus difficile à deviner (Réglages, Code de verrouillage).')]],
  ['0.91', [t('Plus lisible et plus facile à utiliser : textes plus contrastés sur les boutons choisis, texte jusqu\'à 175 %, messages et erreurs mieux lus par un lecteur d\'écran, « Annuler » affiché plus longtemps.'), t('Jour de douleur forte : appeler le 15 ou le 112 en un geste.')]],
  ['0.90', [t('Les analyses n\'affirment plus rien que le hasard pourrait expliquer : « Ce qui va avec quoi », « Courbes » et « Analyse par symptôme » montrent moins de choses, mais des choses vraies. Un jour non noté n\'est plus pris pour un jour sans douleur.'), t('Imports plus sûrs : dates américaines, tableur français, fichiers en plusieurs parties, règles en cours et saignements longs.')]],
  ['0.89', [t('Un saignement qui dure est signalé sans attendre qu\'il s\'arrête, et n\'est plus pris pour un nouveau cycle.'), t('Prévisions en pause après une fausse couche, une IVG ou l\'arrêt d\'une contraception, au lieu d\'un faux « retard ». Changer de contraception ne réutilise plus les anciennes dates.')]],
  ['0.88', [t('Première ouverture plus courte : ta situation d\'abord, puis seulement les questions qui te concernent.'), t('« Quand consulter ? » reprend maintenant les alertes urgentes, et l\'historique ne prend plus une longue pause pour un cycle.')]],
  ['0.87', [t('Un test de grossesse positif est maintenant pris en compte : plus de « retard », des repères clairs, et une alerte en cas de saignement ou de douleur forte. Le mode grossesse alerte aussi.'), t('Corrections : date du jour dans la bande sous le cercle après 90 jours, très longs retards, patch et anneau, et 7 messages restés en français dans les autres langues.')]],
  ['0.86', [t('Après un accouchement : les saignements des premières semaines ne sont plus comptés comme des règles (ils faussaient l\'historique et les prévisions).'), t('Nouvelle page « Après l\'accouchement : quand appeler », et un accueil qui s\'adapte au temps passé depuis la naissance.')]],
  ['0.85', [t('Tes données mieux protégées : Nacre ouverte deux fois (onglet et app) ne peut plus rien écraser, et le contenu est masqué dès que tu quittes l\'app.'), t('Faux code renforcé : il est maintenant bien plus difficile à distinguer du vrai.')]],
  ['0.84', [t('Textes de santé vérifiés et complétés avec des sources publiques : signes d\'urgence, grossesse, contraception d\'urgence, migraines, durée de port des protections, horaires des numéros d\'aide.')]],
  ['0.83', [t('Grossesse : l\'accueil va à l\'essentiel, avec l\'étape en cours et la suivante. Toute la frise reste à un toucher.')]],
  ['0.82', [t('Accueil plus court : tes prochaines règles en premier, le reste ensuite.')]],
  ['0.81', [t('Oubli de pilule et contraception d\'urgence : consignes vérifiées avec des sources publiques et complétées (préservatifs jusqu\'aux prochaines règles après une pilule d\'urgence, comprimés inactifs, stérilet).'), t('Calendrier : plus un jour prévu est rose, plus tes règles sont probables ce jour-là. Et tu peux isoler la douleur ou un symptôme pour voir quand il revient.')]],
  ['0.80', [t('Périménopause : un compteur des mois sans règles à la place du « retard », et tes signes mois par mois (bouffées de chaleur, sueurs, sommeil, humeur).')]],
  ['0.79', [t('Oubli ou rapport à risque ? Quelques questions, puis quoi faire maintenant : pilule oubliée, contraception d\'urgence, délais.')]],
  ['0.78', [t('Avant mes règles : compare la semaine avant et la semaine après tes règles, pour savoir si tes jours difficiles viennent du cycle.')]],
  ['0.77', [t('Ta semaine à venir : les symptômes probables pour chacun des 7 prochains jours, d\'après tes propres cycles.')]],
  ['0.76', [t('Le rapport pour un ou une professionnelle de santé se partage maintenant en PDF, en un geste, avec les dessins et les tableaux.')]],
  ['0.75', [t('Le cycle, jour par jour : un schéma animé montre ce qui se passe dans l\'utérus et les ovaires, avec les hormones, calé sur ta durée de cycle.')]],
  ['0.74', [t('Mon accueil : range les cartes dans l\'ordre que tu veux et masque celles qui ne te servent pas.')]],
  ['0.73', [t('Ma douleur : touche la silhouette là où tu as mal, dis comment, quand, et ce que ça change dans ta journée. Une synthèse claire à montrer en consultation, aussi dans le rapport.'), t('Correction : le flux « Très abondant » était perdu en réimportant un tableau CSV.')]],
  ['0.72', [t('Écris une phrase (« grosses crampes et mal de tête hier ») : Nacre comprend et te propose de la noter. Sans intelligence artificielle, sans connexion.'), t('Pose une question (« est-ce que j\'aurai mes règles à Noël ? », « combien de migraines ? ») : la réponse vient de tes propres notes.')]],
  ['0.71', [t('Nouveau moteur de prévision : les chances que tes règles commencent, jour par jour, recalculées chaque matin.'), t('Ta température et tes tests d\'ovulation affinent maintenant la date de tes prochaines règles : une ovulation tardive n\'est plus prise pour un retard.')]],
  ['0.70', [t("Effacer un jour, un rendez-vous ou un moment se fait d'un geste, sans fenêtre de confirmation : un bouton « Annuler » reste affiché quelques secondes en cas d'erreur."), t("Nacre s'adapte mieux à ta situation : cycles très variables, retard, pilule, grossesse, post-partum, périménopause ou traitement hormonal. Plus de phase ni de fenêtre affirmée quand elle ne peut pas être estimée.")]],
  ['0.69', [t('Import depuis Apple Santé : choisis le fichier export.zip (règles, température, tests, glaire, symptômes). Même un très gros export est lu sur ton téléphone, sans rien envoyer.')]],
  ['0.68', [t('« Tes prévisions passées » : une petite frise par cycle montre la fourchette prévue et le jour où tes règles sont arrivées.')]],
  ['0.67', [t('Symptômes : un appui long marque une intensité forte (++), visible dans le calendrier et dans l\'export CSV.'), t('Les jours d\'intensité forte apparaissent dans l\'analyse par symptôme et dans le rapport pour un ou une professionnelle.')]],
  ['0.66', [t("Taille du texte : Normale, Grande ou Très grande, dans Réglages > Apparence. Toute l'app s'agrandit, rien ne déborde.")]],
  ['0.65', [t('Pilule (avec pause ou en continu) : indique combien de plaquettes il te reste, Nacre te prévient quand tu entames la dernière.')]],
  ['0.64', [t('« Pourquoi ces dates ? » montre où en est Nacre avec ton rythme : découverte, apprentissage ou rythme bien connu.'), t('Première ouverture : on voit tout de suite qu\'on peut reprendre son historique depuis Flo, Clue ou drip.')]],
  ['0.63', [t('Bibliothèque : 3 nouveaux articles sourcés — saignements entre les règles, fer et règles abondantes, migraines et règles.')]],
  ['0.62', [t('« Pourquoi ces dates ? » montre tes prévisions passées : combien de fois tes règles sont arrivées dans la fourchette prévue.')]],
  ['0.61', [t('Partage avec un ou une partenaire : une image de tes 3 prochains mois (règles possibles, et fenêtre fertile seulement si tu la partages).')]],
  ['0.60', [t('Un tableau CSV exporté par Nacre se réimporte entièrement, même modifié dans un tableur.')]],
  ['0.59', [t('Après une mise à jour, l\'accueil montre ce qui est nouveau, jusqu\'à ce que tu le fermes.')]],
  ['0.58', [t('Export en tableau : choix de la période, notes incluses seulement si tu le veux, et toutes les catégories récentes (stress, sommeil, protections…).')]],
  ['0.57', [t('Nacre+ : avant / après — compare tes cycles avant et après un traitement ou une nouvelle contraception.')]],
  ['0.56', [t('La barre « Nouvelle version prête » ne cache plus le bouton principal à la première ouverture, et s\'affiche dans ta langue.'), t('Ajouter des règles passées : une date et une durée, mois après mois, pour retrouver ton historique en quelques gestes.')]],
  ['0.55', [t('Recherche dans les notes : sans tenir compte des accents, avec l\'extrait trouvé surligné et le jour du cycle.')]],
  ['0.54', [t('Mon kit des règles : une petite liste à préparer, à cocher dans le rappel quelques jours avant tes règles.')]],
  ['0.53', [t('Nacre+ : la courbe de température apparaît dans le rapport santé à imprimer.')]],
  ['0.52', [t('Nacre+ : courbe de température détaillée (ligne de base, mesures exclues, glaire, export en image).')]],
  ['0.51', [t('Journée difficile : quand tu notes une douleur forte, l\'accueil se simplifie et l\'aide arrive en premier.')]],
  ['0.50', [t('Nacre+ : carnet de consultation, pour préparer tes questions et garder ce qu\'on t\'a dit.')]],
  ['0.49', [t('Résumé de fin de règles : durée, intensité et comparaison avec les précédentes.')]],
  ['0.48', [t('Ce journal des changements.')]],
  ['0.47', [t('Nacre+ : « Mes moments », pour savoir si un événement risque de tomber pendant tes règles.')]],
  ['0.46', [t('Calendrier : touche un jour pour voir où il se situe dans ton cycle et ce que tu as noté.')]],
  ['0.45', [t('Mes rappels : rendez-vous, médicament ou test, une fois, chaque semaine, chaque mois ou un jour du cycle.')]],
  ['0.44', [t('Écran de verrouillage plus clair, et adapté aux petits écrans.')]],
  ['0.42', [t('Message partenaire : rien ne laisse deviner ta fenêtre fertile si tu ne la partages pas.')]],
  ['0.40', [t('Bibliothèque : filtres par thème.')]],
  ['0.36', [t('Grossesse : la frise des grandes étapes du suivi, avec leurs dates.')]],
  ['0.33', [t('Démarrage plus rapide : chaque langue se charge seulement si tu en as besoin.')]],
  ['0.30', [t('Calendrier : « Modifier mes règles » pour ajouter ou enlever des jours d\'un toucher.')]],
  ['0.27', [t('Historique refait : ton rythme en un coup d\'œil, et des raccourcis vers les analyses.')]],
  ['0.26', [t('Nouvelle situation « Traitement hormonal », avec des prévisions et des alertes adaptées.')]],
  ['0.25', [t('Saisie du jour plus rapide : suggestions, raccourcis et bouton « Terminé » toujours visible.')]],
  ['0.23', [t('Score de flux : compter tes protections pour mesurer des règles abondantes.')]],
  ['0.18', [t('Faux code, sortie rapide et effacement automatique des vieilles données.')]],
  ['0.17', [t('Nacre+ : des fonctions nouvelles en option. Ce qui est gratuit le reste.')]],
];

sheetView('changelog', () => `<h2>${t('Nouveautés')}</h2>
  <p class="muted">${t('Ce qui a changé dans Nacre, version par version. Version actuelle : {v}.', { v: APP_VERSION })}</p>
  <ol class="clog">${LOG().map(([v, xs]) => `<li><b>${v}</b><span>${xs.join(' ')}</span></li>`).join('')}</ol>
  <p class="small">${t('Une fonction ne disparaît jamais sans être annoncée ici.')}</p>
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`);

/* ---------- Carte « Nouveautés » de l'accueil (0.59) ---------- */
// Après une mise à jour, l'accueil montre ce qui a changé depuis la dernière version vue, jusqu'à ce qu'on la ferme.
// Une première installation ne voit rien (la version est notée à la fin de l'accueil de première ouverture).
const mm = (v: string) => v.split('.').slice(0, 2).map(Number);
const newer = (a: string, b: string) => { const [x, y] = mm(a), [p, q] = mm(b); return x > p || (x === p && y > q); };
export const currentMinor = () => mm(APP_VERSION).join('.');
export function whatsNewCard(): string {
  const st = S.state.settings;
  // Ancienne installation sans repère : on montre les nouveautés depuis la 0.38 (début du suivi détaillé).
  const seen = st.seenLog ?? '0.38';
  if (!newer(currentMinor(), seen)) return '';
  const fresh = LOG().filter(([v]) => newer(v, seen));
  if (!fresh.length) return '';
  const items = fresh.filter(([v]) => v !== '0.59').flatMap(([, xs]) => xs); // la 0.59 annonce cette carte elle-même
  if (!items.length) return '';
  // Une ligne : le détail est à un toucher, et l'accueil reste court (0.82).
  return `<section class="card glass wnew"><button class="wnew-b" data-a="wnew-open">${icon('spark', 20)}<span class="lt"><b>${t('Nouveau dans Nacre')}</b><small>${tn(items.length, '{n} nouveauté à découvrir', '{n} nouveautés à découvrir')}</small></span>${icon('chev', 18, 'chev')}</button><button class="iconbtn" data-a="wnew-ok" aria-label="${t('J\'ai vu')}">${icon('close', 18)}</button></section>`;
}
on('wnew-open', () => { S.state.settings.seenLog = currentMinor(); commit(); openSheet({ type: 'changelog' }); });
on('wnew-ok', () => commit((s) => { s.settings.seenLog = currentMinor(); }));

// Histoires du jour (0.99) : cartes courtes choisies selon le moment du cycle ou la situation.
// Une carte : [titre, texte, article lié (facultatif)]. Chaque texte reprend un article déjà sourcé.
export default {
  body: {
    period: [
      ['Pourquoi le ventre se serre', `L'utérus se contracte pour évacuer sa muqueuse. Ce sont des substances naturelles, les prostaglandines, qui déclenchent ces contractions : plus il y en a, plus ça serre.`, 'painrelief'],
      ['Un flux qui change chaque jour', `Le flux est souvent plus fort les deux premiers jours, puis il diminue. Un sang brun ou plus foncé est simplement resté plus longtemps à l'intérieur.`, 'heavy'],
      ['Les hormones repartent de bas', `Au début des règles, œstrogènes et progestérone sont au plus bas. Dans l'ovaire, de nouveaux follicules commencent déjà à grandir.`, 'phases'],
      ['Le transit s\'en mêle', `Les mêmes substances qui font se contracter l'utérus agissent aussi sur l'intestin. Des selles plus molles pendant les règles, c'est fréquent. Du sang dans les selles, ou une forte douleur pour y aller, demande un avis médical.`, 'pain'],
    ],
    follicular: [
      ['Un follicule prend la tête', `Plusieurs follicules grandissent, puis un seul prend de l'avance. C'est lui qui libérera l'ovule.`, 'phases'],
      ['La muqueuse se reconstruit', `Sous l'effet des œstrogènes, la paroi de l'utérus s'épaissit de nouveau après les règles.`, 'phases'],
      ['Des pertes qui évoluent', `Après les règles, les pertes sont souvent rares. Elles deviennent peu à peu plus abondantes et plus glissantes à l'approche de l'ovulation.`, 'discharge'],
      ['Cette phase fait varier ton cycle', `Quand un cycle est plus long ou plus court, c'est surtout cette première partie qui change de durée. La partie après l'ovulation varie moins.`, 'late'],
    ],
    fertile: [
      ['Autour de l\'ovulation', `L'ovule vit environ une journée, les spermatozoïdes jusqu'à cinq jours. Voilà pourquoi la fenêtre fertile compte environ six jours.`, 'phases'],
      ['Des pertes plus filantes', `Près de l'ovulation, les pertes peuvent ressembler à du blanc d'œuf : claires, glissantes, elles s'étirent.`, 'discharge'],
      ['Une douleur d\'un seul côté', `Certaines personnes sentent l'ovulation : une gêne d'un côté du bas-ventre, pendant quelques heures à deux jours. Une douleur forte ou qui dure mérite un avis médical.`, 'cysts'],
    ],
    luteal: [
      ['La progestérone prend le relais', `Après l'ovulation, le follicule vide fabrique de la progestérone. La température du corps monte légèrement jusqu'aux prochaines règles.`, 'bbt'],
      ['Des seins plus sensibles', `En deuxième partie de cycle, les seins peuvent gonfler et devenir sensibles, souvent des deux côtés. Ça passe en général avec les règles.`, 'breastpain'],
      ['Avant les règles, le corps parle', `Ballonnements, fatigue, irritabilité : ces signes sont fréquents dans les jours qui précèdent les règles, et s'arrêtent peu après leur début.`, 'pms'],
      ['La peau change aussi', `Beaucoup de personnes voient plus de boutons juste avant ou pendant les règles.`, 'acne'],
    ],
    other: [
      ['Un cycle, c\'est quoi ?', `Il commence le premier jour des règles et finit la veille des suivantes. Chez l'adulte, il dure le plus souvent entre 21 et 35 jours. Les premières années, il varie davantage.`, 'phases'],
      ['Ton rythme à toi', `Un cycle de 28 jours est une moyenne, pas une règle. Beaucoup de personnes ont des cycles plus courts ou plus longs.`, 'phases'],
    ],
    late: [
      ['Un retard a beaucoup de causes', `Grossesse, stress, maladie, voyage, changement de poids, ou une ovulation plus tardive. Un test de grossesse est fiable à partir du premier jour de retard. S'il est négatif et que rien ne vient, refais-le quelques jours plus tard.`, 'late'],
      ['Quand faire le point', `Si tes règles ne viennent pas pendant trois mois, ou plus tôt si quelque chose t'inquiète, parles-en à un ou une médecin. Si une grossesse est possible et que tu as mal au ventre ou que tu saignes, consulte le jour même.`, 'amenorrhea'],
    ],
    hormonal: [
      ['Le saignement de la pause', `Avec une pilule, un patch ou un anneau, le saignement pendant la pause vient de la baisse des hormones. Ce ne sont pas des règles au sens strict.`, 'contraception'],
      ['Des taches au début', `Les premiers mois d'une contraception hormonale, de petits saignements imprévus sont fréquents. S'ils durent, parles-en.`, 'spotting'],
      ['Moins de règles, est-ce un problème ?', `Avec certaines contraceptions hormonales, les règles diminuent ou disparaissent. Le sang ne s'accumule pas : la muqueuse reste simplement fine. Après un oubli, ou en cas de doute, fais un test de grossesse.`, 'c_hiud'],
    ],
    pregnancy: [
      ['Le corps travaille beaucoup', `Pendant la grossesse, le cœur bat plus vite et le volume de sang augmente. La fatigue a une vraie raison.`, 'preghealth'],
      ['Des envies d\'uriner fréquentes', `C'est courant au début et à la fin de la grossesse. Une brûlure en urinant, elle, demande un avis médical rapide.`, 'cystitis'],
    ],
    postpartum: [
      ['Le corps prend son temps', `L'utérus met plusieurs semaines à retrouver sa taille. Rien ne presse pour le reste. Fièvre, saignements qui augmentent ou jambe gonflée : appelle le jour même.`, 'postbody'],
      ['L\'ovulation avant les règles', `Une nouvelle grossesse est possible dès trois semaines après l'accouchement, même sans règles.`, 'postpartum'],
    ],
    perimenopause: [
      ['Des cycles qui se décalent', `À la périménopause, l'ovulation devient irrégulière. Les cycles raccourcissent, s'allongent, puis s'espacent.`, 'peri'],
      ['D\'où viennent les bouffées de chaleur', `La baisse des œstrogènes dérègle le thermostat du corps : il se croit trop chaud et réagit.`, 'hotflashes'],
    ],
    hormone: [
      ['Des saignements qui s\'espacent', `Avec la testostérone, les règles s'arrêtent souvent au bout de quelques mois. Un saignement qui revient après un long arrêt mérite un avis médical.`, 'hormone'],
      ['Ce n\'est pas une contraception', `Même sans règles, la testostérone n'empêche pas toujours l'ovulation. Une grossesse reste possible.`, 'hormone'],
    ],
  },
  tips: {
    period: [
      ['La chaleur', `Une bouillotte sur le bas du ventre ou du dos soulage beaucoup de personnes. Garde un tissu entre la peau et la source de chaleur.`, 'painrelief'],
      ['Bouger un peu', `Marcher, s'étirer, danser dans le salon : bouger pendant les règles est possible et peut réduire les crampes.`, 'sport'],
      ['Changer à temps', `Change de tampon toutes les 4 à 6 heures au maximum. La nuit, préfère une serviette ou une culotte menstruelle.`, 'tampon'],
      ['Ne serre pas les dents', `Une douleur qui t'empêche de vivre ta journée n'est pas un passage obligé. Il existe des solutions, parles-en.`, 'pain'],
    ],
    follicular: [
      ['Un bon moment pour faire le point', `Regarde ton dernier cycle : qu'est-ce qui est revenu ? Deux minutes suffisent, dans l'historique.`, ''],
      ['Refais ton stock', `Protections, antidouleur habituel, culotte de rechange : prépare maintenant ce qui te manquait la dernière fois.`, 'protections'],
      ['Apprendre à connaître ses seins', `Quelques jours après les règles, les seins sont moins sensibles. À l'âge adulte, c'est le bon moment pour les observer. Un changement qui reste se montre à un ou une médecin.`, 'breast'],
    ],
    fertile: [
      ['Une estimation, pas une certitude', `La fenêtre fertile de Nacre est calculée. Elle ne remplace pas une contraception.`, 'c_natural'],
      ['Bois quand tu as soif', `Pas besoin de quantité magique : une urine claire est un bon repère.`, ''],
    ],
    luteal: [
      ['Une chambre fraîche', `La température du corps est un peu plus haute en fin de cycle. Aérer la chambre peut aider à mieux dormir.`, 'sleep'],
      ['Alléger l\'agenda', `Si tu connais tes jours difficiles, garde-toi un peu de place cette semaine-là.`, 'pms'],
      ['Manger régulièrement', `Les envies de sucré sont fréquentes avant les règles. Des repas réguliers aident à éviter les gros creux.`, 'food'],
      ['Prépare ton sac', `Une protection et un change dans le sac : si les règles arrivent plus tôt, tu as ce qu'il faut.`, 'protections'],
    ],
    other: [
      ['Noter peu, mais noter', `Le premier jour des règles est l'information la plus utile. Le reste est un bonus.`, ''],
      ['Un petit moment calme', `Inspire quatre secondes, expire six. Trois minutes suffisent pour relâcher un peu la tension.`, 'stress'],
    ],
    late: [
      ['Souffle un peu', `Un cycle décalé de quelques jours est très courant. Si une grossesse est possible, un test répond vite à la question.`, 'late'],
    ],
    hormonal: [
      ['Toujours à la même heure', `Si tu prends une pilule, associe-la à un geste quotidien, comme te brosser les dents. Les oublis deviennent plus rares.`, 'missedpill'],
      ['Un effet te gêne ?', `Note-le quelques semaines. Avec des dates, il est plus facile de discuter d'un changement.`, 'c_effects'],
    ],
    pregnancy: [
      ['Fractionner les repas', `De petites quantités plus souvent : ça aide pour les nausées du début comme pour les brûlures d'estomac de la fin.`, 'nausea'],
      ['Avant tout médicament', `Demande conseil avant de prendre quoi que ce soit, même sans ordonnance, même une plante. Et n'arrête pas un traitement habituel sans avis.`, 'earlypreg'],
    ],
    postpartum: [
      ['Demander de l\'aide', `Un repas, une course, une heure de sommeil : accepte ce qu'on te propose, et demande ce qui te manque.`, 'postpartum'],
      ['Le périnée d\'abord', `Attends l'avis de la personne qui te suit avant de reprendre un sport qui secoue.`, 'postbody'],
    ],
    perimenopause: [
      ['Des couches faciles à enlever', `Plusieurs vêtements fins plutôt qu'un gros pull : plus simple quand une bouffée de chaleur arrive.`, 'hotflashes'],
      ['Bouger pour les os', `La marche, la danse ou les escaliers font travailler les os, qui en ont besoin à partir de cet âge.`, 'bones'],
    ],
    hormone: [
      ['Note même les petites taches', `Une date et une durée suffisent. Ça aide l'équipe qui te suit à adapter le traitement.`, 'hormone'],
    ],
  },
  facts: [
    ['Le sang des règles n\'est pas que du sang', `Il contient aussi des morceaux de la muqueuse de l'utérus et des sécrétions du vagin.`, 'heavy'],
    ['Quelques cuillères à soupe', `Pendant toute la durée des règles, on perd en général l'équivalent d'une à cinq cuillères à soupe de sang.`, 'heavy'],
    ['Le vagin se nettoie seul', `Les pertes font ce travail. L'eau suffit pour l'extérieur, et rien n'est nécessaire à l'intérieur.`, 'hygiene'],
    ['Les cycles bougent avec l\'âge', `Ils sont plus variables les premières années, plus réguliers ensuite, puis de nouveau variables avant la ménopause.`, 'phases'],
    ['Le sport reste possible pendant les règles', `Marcher, nager, courir : tu peux bouger si tu en as envie. Cela peut même soulager les crampes.`, 'sport'],
    ['On peut se baigner', `Avec un tampon, une coupe ou un maillot menstruel, la piscine et la mer restent possibles pendant les règles.`, 'swim'],
    ['Les règles ne se synchronisent pas vraiment', `L'idée est très répandue, mais la plupart des études ne la confirment pas : des cycles de durées différentes finissent simplement par se croiser.`, 'phases'],
    ['La lune et les règles', `Un cycle dure à peu près aussi longtemps qu'une lunaison. De petites études ont vu un lien passager chez certaines personnes, mais rien ne prouve que la lune déclenche les règles.`, 'phases'],
    ['Avoir mal n\'est pas une preuve de courage', `L'endométriose touche environ une personne réglée sur dix, et il faut encore souvent des années pour la reconnaître. Une douleur qui t'arrête mérite un avis.`, 'endometriosis'],
    ['Pas d\'âge exact pour la ménopause', `Elle arrive en moyenne autour de 51 ans, avec de grandes différences d'une personne à l'autre.`, 'menopause'],
    ['Un seul côté à la fois', `En général, un seul ovaire libère un ovule à chaque cycle. L'alternance n'est pas toujours régulière.`, 'phases'],
    ['Le vaccin contre le HPV protège vraiment', `Il protège contre les virus responsables de la plupart des cancers du col de l'utérus. Le dépistage reste utile ensuite, à partir de 25 ans en France.`, 'hpv'],
  ],
  ask: {
    period: ['Comment est ton flux aujourd\'hui ?', 'As-tu mal quelque part ?'],
    follicular: ['Comment est ton énergie aujourd\'hui ?', 'As-tu bien dormi ?'],
    fertile: ['Ressens-tu un changement aujourd\'hui ?', 'Comment est ton humeur ?'],
    luteal: ['Comment te sens-tu aujourd\'hui ?', 'Des signes avant tes règles ?'],
    other: ['Comment te sens-tu aujourd\'hui ?'],
  },
};

// Examens de prévention et vaccins officiels, par pays (règles lues en décembre 2026 ; sources dans ../src/prevention.ts).
// Clé = langue de l'app, donc pays : fr France, en Angleterre (Royaume-Uni), es Espagne, pt Brésil, de Allemagne, it Italie.
// from / to : âges en années révolues ; to = 99 quand il n'y a pas de limite d'âge officielle.
// months : intervalle en mois entre deux examens ; null = une seule fois, ou pas de rythme fixe (« every » le dit).
export default {
  fr: [
    {
      id: `cervix25`, t: `Dépistage du col de l'utérus (frottis)`, who: `Les personnes de 25 à 29 ans qui ont un col de l'utérus, avec ou sans vaccin HPV`,
      every: `Deux tests à un an d'intervalle, puis tous les 3 ans si les résultats sont normaux`,
      why: `Le frottis repère des cellules anormales avant qu'elles ne deviennent un cancer.`, from: 25, to: 29, months: 36,
    },
    {
      id: `cervix30`, t: `Dépistage du col de l'utérus (test HPV)`, who: `Les personnes de 30 à 65 ans qui ont un col de l'utérus, avec ou sans vaccin HPV`,
      every: `Tous les 5 ans si le test est négatif`,
      why: `Le test cherche les virus HPV, à l'origine de presque tous les cancers du col.`, from: 30, to: 65, months: 60,
    },
    {
      id: `mammo`, t: `Mammographie de dépistage`, who: `Les femmes de 50 à 74 ans, sans symptôme ni risque particulier`,
      every: `Tous les 2 ans, sur invitation`,
      why: `Elle peut trouver un cancer du sein tôt, quand il se soigne mieux ; elle a aussi des limites, à discuter avec un ou une médecin.`, from: 50, to: 74, months: 24,
    },
    {
      id: `colon`, t: `Dépistage du cancer colorectal`, who: `Tout le monde de 50 à 74 ans, sans symptôme ni risque particulier`,
      every: `Tous les 2 ans`,
      why: `Un test à faire chez soi cherche du sang invisible dans les selles, signe possible d'un polype ou d'un cancer.`, from: 50, to: 74, months: 24,
    },
    {
      id: `chlam`, t: `Dépistage de la chlamydia`, who: `Les femmes de 15 à 25 ans qui ont déjà eu des rapports sexuels`,
      every: `Au moins une fois, puis chaque année après un rapport non protégé avec un nouveau ou une nouvelle partenaire`,
      why: `Cette infection passe souvent inaperçue ; le test est possible en laboratoire sans ordonnance, pris en charge à 100 % avant 26 ans.`, from: 15, to: 25, months: 12,
    },
    {
      id: `hiv`, t: `Test du VIH`, who: `Tout le monde de 15 à 70 ans`,
      every: `Au moins une fois dans la vie, et après chaque situation à risque`,
      why: `Un traitement pris tôt protège la santé et les partenaires ; le test est gratuit en laboratoire, sans ordonnance.`, from: 15, to: 70, months: null,
    },
    {
      id: `hpv`, t: `Vaccin contre les papillomavirus (HPV)`, who: `Tous les enfants de 11 à 14 ans ; rattrapage jusqu'à 26 ans inclus`,
      every: `Une seule fois : 2 doses de 11 à 14 ans, 3 doses à partir de 15 ans`,
      why: `Il protège contre les virus responsables de la plupart des cancers du col et d'autres cancers.`, from: 11, to: 26, months: null,
    },
    {
      id: `dt`, t: `Rappel diphtérie, tétanos, polio et coqueluche`, who: `Tous les adultes`,
      every: `À 25 ans, à 45 ans, puis à 65 ans`,
      why: `La protection de ces vaccins baisse avec le temps.`, from: 25, to: 64, months: 240,
    },
    {
      id: `dt65`, t: `Rappel diphtérie, tétanos, polio et coqueluche après 65 ans`, who: `Tout le monde à partir de 65 ans`,
      every: `Tous les 10 ans : 65 ans, 75 ans, 85 ans`,
      why: `Avec l'âge, la protection dure moins longtemps.`, from: 65, to: 99, months: 120,
    },
    {
      id: `pert`, t: `Vaccin contre la coqueluche pendant la grossesse`, who: `Les personnes enceintes`,
      every: `À chaque grossesse, de préférence entre 20 et 36 semaines d'aménorrhée`,
      why: `Les anticorps passent au bébé et le protègent pendant ses premiers mois. Selon la saison, les vaccins contre la grippe, le Covid-19 et la bronchiolite sont aussi proposés.`, from: 15, to: 50, months: null,
    },
    {
      id: `bp`, t: `Mesure de la tension`, who: `Tous les adultes, surtout à partir de 40 ans`,
      every: `Au moins une fois par an à partir de 40 ans (conseil de la Fédération française de cardiologie)`,
      why: `Une tension trop haute ne se sent souvent pas, mais elle abîme le cœur et les vaisseaux.`, from: 40, to: 99, months: 12,
    },
    {
      id: `dental`, t: `Rendez-vous dentaire M'T dents`, who: `Tous les jeunes de 3 à 24 ans`,
      every: `Chaque année`,
      why: `L'examen est gratuit et repère les caries tôt ; les soins qui suivent sont aussi pris en charge.`, from: 3, to: 24, months: 12,
    },
    {
      id: `dentalpreg`, t: `Examen dentaire de la grossesse`, who: `Les personnes enceintes ou qui viennent d'accoucher`,
      every: `Une fois par grossesse, du 4e mois jusqu'à 6 mois après l'accouchement`,
      why: `Les hormones de la grossesse fragilisent les gencives ; l'examen est pris en charge.`, from: 15, to: 50, months: null,
    },
    {
      id: `checkup`, t: `Mon bilan prévention`, who: `Les personnes de 18 à 25 ans, 45 à 50 ans, 60 à 65 ans et 70 à 75 ans`,
      every: `Une fois par tranche d'âge`,
      why: `Un rendez-vous gratuit pour parler de ta santé, de tes vaccins et de tes dépistages avec un ou une professionnelle.`, from: 18, to: 75, months: null,
    },
  ],
  en: [
    {
      id: `cervix`, t: `Dépistage du col de l'utérus (test HPV)`, who: `Les personnes de 25 à 64 ans qui ont un col de l'utérus`,
      every: `Tous les 5 ans (plus tôt si le test trouve un HPV)`,
      why: `Le test cherche les virus HPV, qui peuvent modifier les cellules du col.`, from: 25, to: 64, months: 60,
    },
    {
      id: `mammo`, t: `Mammographie de dépistage`, who: `Les femmes de 50 ans jusqu'à leur 71e anniversaire`,
      every: `Tous les 3 ans ; la première invitation arrive entre 50 et 53 ans`,
      why: `Elle peut trouver un cancer du sein trop petit pour être senti.`, from: 50, to: 70, months: 36,
    },
    {
      id: `colon`, t: `Dépistage du cancer colorectal`, who: `Tout le monde de 50 à 74 ans ; sur demande à partir de 75 ans`,
      every: `Tous les 2 ans, avec un kit reçu par la poste`,
      why: `Le test cherche des traces de sang dans les selles, avant tout symptôme.`, from: 50, to: 74, months: 24,
    },
    {
      id: `chlam`, t: `Dépistage de la chlamydia`, who: `Les personnes de moins de 25 ans qui ont des rapports sexuels`,
      every: `Une fois par an, et à chaque nouveau ou nouvelle partenaire`,
      why: `Cette infection donne souvent peu de signes ; des kits gratuits existent pour les moins de 25 ans.`, from: 16, to: 24, months: 12,
    },
    {
      id: `hiv`, t: `Test du VIH`, who: `Toute personne qui a pu être exposée au virus, et les personnes enceintes`,
      every: `Pas de rythme fixe : après une situation à risque et à chaque grossesse`,
      why: `Un traitement pris tôt protège la santé et les partenaires ; le test existe dans les centres de santé sexuelle et à domicile.`, from: 16, to: 99, months: null,
    },
    {
      id: `hpv`, t: `Vaccin contre les papillomavirus (HPV)`, who: `Tous les enfants de 12 à 13 ans ; rattrapage gratuit jusqu'au 25e anniversaire (pour les garçons : nés après le 1er septembre 2006)`,
      every: `Une seule fois, proposé à l'école`,
      why: `Il réduit le risque de cancer du col et d'autres cancers liés aux HPV.`, from: 12, to: 24, months: null,
    },
    {
      id: `dt`, t: `Rappel tétanos, diphtérie et polio`, who: `Tous les adolescents et adolescentes, vers 14 ans`,
      every: `Une seule fois ; ensuite, seulement en cas de voyage, de blessure ou de métier à risque`,
      why: `Il complète les vaccins de l'enfance pour une protection durable.`, from: 13, to: 18, months: null,
    },
    {
      id: `pert`, t: `Vaccin contre la coqueluche pendant la grossesse`, who: `Les personnes enceintes`,
      every: `À chaque grossesse, en général vers 20 semaines (possible dès 16, idéalement avant 32)`,
      why: `Les anticorps passent au bébé et le protègent jusqu'à ses propres vaccins. Un vaccin contre la bronchiolite (VRS) est aussi proposé dès 28 semaines.`, from: 16, to: 50, months: null,
    },
    {
      id: `checkup`, t: `NHS Health Check, avec mesure de la tension`, who: `Les personnes de 40 à 74 ans sans maladie déjà connue du cœur, des reins ou diabète`,
      every: `Tous les 5 ans`,
      why: `Ce bilan gratuit estime le risque de maladie du cœur, d'AVC, de diabète et de maladie des reins ; beaucoup de pharmacies mesurent aussi la tension gratuitement dès 40 ans.`, from: 40, to: 74, months: 60,
    },
    {
      id: `dental`, t: `Contrôle dentaire`, who: `Tous les adultes`,
      every: `Entre 3 mois et 2 ans selon l'état de tes dents ; au plus tard tous les 2 ans`,
      why: `Un problème repéré tôt se soigne plus simplement.`, from: 18, to: 99, months: 24,
    },
  ],
  es: [
    {
      id: `cervix25`, t: `Dépistage du col de l'utérus (frottis)`, who: `Les personnes de 25 à 29 ans qui ont un col de l'utérus ; si tu as reçu le vaccin HPV, ta région peut commencer à 30 ans`,
      every: `Tous les 3 ans`,
      why: `Le frottis repère des cellules anormales avant qu'elles ne deviennent un cancer.`, from: 25, to: 29, months: 36,
    },
    {
      id: `cervix30`, t: `Dépistage du col de l'utérus (test HPV)`, who: `Les personnes de 30 à 65 ans qui ont un col de l'utérus, avec ou sans vaccin HPV`,
      every: `Tous les 5 ans si le test est négatif ; toutes les régions n'ont pas fini de passer au test HPV`,
      why: `Le test cherche les virus HPV à haut risque, à l'origine de presque tous les cancers du col.`, from: 30, to: 65, months: 60,
    },
    {
      id: `mammo`, t: `Mammographie de dépistage`, who: `Les femmes de 50 à 69 ans ; l'extension de 45 à 74 ans a été approuvée en octobre 2026 et se fera peu à peu selon les régions`,
      every: `Tous les 2 ans`,
      why: `Elle peut trouver un cancer du sein tôt, quand il se soigne mieux.`, from: 50, to: 69, months: 24,
    },
    {
      id: `colon`, t: `Dépistage du cancer colorectal`, who: `Tout le monde de 50 à 74 ans ; après 69 ans, l'invitation arrive peu à peu selon les régions`,
      every: `Tous les 2 ans`,
      why: `Le test cherche du sang invisible dans les selles, avant tout symptôme.`, from: 50, to: 74, months: 24,
    },
    {
      id: `hiv`, t: `Test du VIH`, who: `Toute personne qui le demande, les personnes enceintes ou qui ont un projet de grossesse`,
      every: `Pas de rythme fixe : après une situation à risque ou sur demande`,
      why: `Un traitement pris tôt protège la santé et les partenaires ; le test est gratuit et confidentiel dans le système public.`, from: 16, to: 99, months: null,
    },
    {
      id: `hpv`, t: `Vaccin contre les papillomavirus (HPV)`, who: `Tous les enfants à 12 ans ; rattrapage jusqu'à 18 ans inclus`,
      every: `Une seule dose`,
      why: `Il protège contre les virus responsables de la plupart des cancers du col et d'autres cancers.`, from: 12, to: 18, months: null,
    },
    {
      id: `dt`, t: `Rappel tétanos et diphtérie`, who: `Les personnes qui ont reçu leurs 5 doses dans l'enfance et l'adolescence ; les autres complètent leurs doses à tout âge`,
      every: `Une dose vers 65 ans`,
      why: `Ce rappel remonte la protection, qui baisse avec le temps.`, from: 65, to: 99, months: null,
    },
    {
      id: `pert`, t: `Vaccin contre la coqueluche pendant la grossesse`, who: `Les personnes enceintes`,
      every: `À chaque grossesse, à partir de 27 semaines, de préférence à 27 ou 28`,
      why: `Les anticorps passent au bébé et le protègent pendant ses premiers mois.`, from: 16, to: 50, months: null,
    },
    {
      id: `bp`, t: `Mesure de la tension`, who: `Tous les adultes, lors d'une consultation`,
      every: `Tous les 4 à 5 ans avant 40 ans, tous les 2 ans ensuite (repère du Pays basque ; plus souvent si elle est un peu haute)`,
      why: `Une tension trop haute ne se sent souvent pas, mais elle abîme le cœur et les vaisseaux.`, from: 40, to: 99, months: 24,
    },
  ],
  pt: [
    {
      id: `cervix`, t: `Dépistage du col de l'utérus (test ADN-HPV)`, who: `Les personnes de 25 à 64 ans qui ont un col de l'utérus ; le dépistage s'arrête après un test négatif passé 60 ans`,
      every: `Tous les 5 ans si le test est négatif ; le frottis reste proposé là où le nouveau test n'est pas encore arrivé`,
      why: `Le test cherche les virus HPV à haut risque, avant toute lésion.`, from: 25, to: 64, months: 60,
    },
    {
      id: `mammo40`, t: `Mammographie de 40 à 49 ans, si tu le souhaites`, who: `Les femmes de 40 à 49 ans, même sans symptôme`,
      every: `Pas de rythme fixe : à décider avec un ou une professionnelle de santé`,
      why: `Le SUS y donne accès depuis 2025 ; parle d'abord des avantages et des inconvénients de l'examen à cet âge.`, from: 40, to: 49, months: null,
    },
    {
      id: `mammo`, t: `Mammographie de dépistage`, who: `Les femmes de 50 à 74 ans`,
      every: `Tous les 2 ans`,
      why: `Elle peut trouver un cancer du sein tôt, quand il se soigne mieux.`, from: 50, to: 74, months: 24,
    },
    {
      id: `colon`, t: `Dépistage du cancer colorectal (test FIT)`, who: `Tout le monde de 50 à 75 ans, sans symptôme`,
      every: `Tous les 2 ans ; ce programme du SUS date de 2026 et se met en place`,
      why: `Le test cherche du sang invisible dans les selles, avant tout symptôme.`, from: 50, to: 75, months: 24,
    },
    {
      id: `hiv`, t: `Test du VIH`, who: `Toute personne qui a des rapports sexuels`,
      every: `Pas de rythme fixe : après une situation à risque ou sur demande`,
      why: `Un traitement pris tôt protège la santé et les partenaires ; le test rapide et l'autotest sont gratuits au SUS.`, from: 15, to: 99, months: null,
    },
    {
      id: `hpv`, t: `Vaccin contre les papillomavirus (HPV)`, who: `Tous les enfants de 9 à 14 ans ; pour les 15 à 19 ans, un rattrapage était ouvert jusqu'au 31 décembre 2026 : renseigne-toi dans ton centre de santé`,
      every: `Une seule dose`,
      why: `Il protège contre les virus responsables de la plupart des cancers du col et d'autres cancers.`, from: 9, to: 14, months: null,
    },
    {
      id: `dt`, t: `Rappel tétanos et diphtérie`, who: `Tous les adultes`,
      every: `Tous les 10 ans (par exemple à 34 ans, puis à 44 ans)`,
      why: `La protection de ce vaccin baisse avec le temps.`, from: 25, to: 99, months: 120,
    },
    {
      id: `pert`, t: `Vaccin contre la coqueluche pendant la grossesse`, who: `Les personnes enceintes`,
      every: `À chaque grossesse, à partir de 20 semaines`,
      why: `Les anticorps passent au bébé et le protègent pendant ses premiers mois. Un vaccin contre la bronchiolite (VRS) est aussi proposé dès 28 semaines.`, from: 15, to: 50, months: null,
    },
    {
      id: `bp`, t: `Mesure de la tension`, who: `Tous les adultes à partir de 18 ans`,
      every: `Chaque année`,
      why: `Une tension trop haute ne se sent souvent pas, mais elle abîme le cœur et les vaisseaux.`, from: 18, to: 99, months: 12,
    },
  ],
  de: [
    {
      id: `cervix20`, t: `Dépistage du col de l'utérus (frottis)`, who: `Les personnes de 20 à 34 ans qui ont un col de l'utérus`,
      every: `Chaque année`,
      why: `Le frottis repère des cellules anormales avant qu'elles ne deviennent un cancer.`, from: 20, to: 34, months: 12,
    },
    {
      id: `cervix35`, t: `Dépistage du col de l'utérus (frottis et test HPV)`, who: `Les personnes à partir de 35 ans qui ont un col de l'utérus`,
      every: `Tous les 3 ans`,
      why: `Les deux tests ensemble cherchent les cellules anormales et les virus HPV.`, from: 35, to: 99, months: 36,
    },
    {
      id: `breastexam`, t: `Examen des seins par un ou une médecin`, who: `Les femmes à partir de 30 ans`,
      every: `Chaque année`,
      why: `La palpation des seins et des aisselles fait partie du dépistage pris en charge.`, from: 30, to: 99, months: 12,
    },
    {
      id: `mammo`, t: `Mammographie de dépistage`, who: `Les femmes de 50 à 75 ans ; dès 45 ans à partir d'août 2027 (date prévue)`,
      every: `Tous les 2 ans, sur invitation`,
      why: `Elle peut trouver un cancer du sein tôt, quand il se soigne mieux ; elle a aussi des limites, à discuter avec un ou une médecin.`, from: 50, to: 75, months: 24,
    },
    {
      id: `colon`, t: `Dépistage du cancer colorectal`, who: `Tout le monde à partir de 50 ans`,
      every: `Un test des selles tous les 2 ans, ou bien deux coloscopies à 10 ans d'écart`,
      why: `Le dépistage peut trouver des polypes, à retirer avant qu'ils ne deviennent un cancer.`, from: 50, to: 99, months: 24,
    },
    {
      id: `chlam`, t: `Dépistage de la chlamydia`, who: `Les femmes jusqu'à leur 25e anniversaire qui ont déjà eu des rapports sexuels`,
      every: `Une fois par an`,
      why: `Cette infection passe souvent inaperçue et peut nuire à la fertilité ; le test est pris en charge.`, from: 14, to: 24, months: 12,
    },
    {
      id: `hiv`, t: `Test du VIH`, who: `Toute personne qui a pu être exposée au virus`,
      every: `Pas de rythme fixe : après une situation à risque ou sur demande`,
      why: `Un traitement pris tôt protège la santé et les partenaires ; le test est anonyme dans les services de santé publique (Gesundheitsamt).`, from: 14, to: 99, months: null,
    },
    {
      id: `hpv`, t: `Vaccin contre les papillomavirus (HPV)`, who: `Tous les enfants de 9 à 14 ans ; rattrapage jusqu'au 18e anniversaire`,
      every: `Une seule fois : 2 doses de 9 à 14 ans, 3 doses à partir de 15 ans`,
      why: `Il protège contre les virus responsables de la plupart des cancers du col, surtout s'il est fait tôt.`, from: 9, to: 17, months: null,
    },
    {
      id: `dt`, t: `Rappel tétanos et diphtérie`, who: `Tous les adultes`,
      every: `Tous les 10 ans, une fois avec la coqueluche`,
      why: `La protection de ces vaccins baisse avec le temps.`, from: 18, to: 99, months: 120,
    },
    {
      id: `pert`, t: `Vaccin contre la coqueluche pendant la grossesse`, who: `Les personnes enceintes`,
      every: `À chaque grossesse, au début du 3e trimestre (dès 28 semaines), plus tôt en cas de risque de naissance prématurée`,
      why: `Les anticorps passent au bébé et le protègent pendant ses premiers mois.`, from: 16, to: 50, months: null,
    },
    {
      id: `checkup18`, t: `Check-up de santé, avec mesure de la tension`, who: `Les personnes de 18 à 34 ans`,
      every: `Une seule fois`,
      why: `Il cherche les risques de maladies du cœur, des reins et de diabète, et vérifie les vaccins.`, from: 18, to: 34, months: null,
    },
    {
      id: `checkup35`, t: `Check-up de santé, avec mesure de la tension`, who: `Tout le monde à partir de 35 ans`,
      every: `Tous les 3 ans`,
      why: `Il cherche les risques de maladies du cœur, des reins et de diabète, avec prise de sang et analyse d'urine.`, from: 35, to: 99, months: 36,
    },
    {
      id: `skin`, t: `Dépistage du cancer de la peau`, who: `Tout le monde à partir de 35 ans`,
      every: `Tous les 2 ans (programme en cours de réévaluation)`,
      why: `Un examen de toute la peau peut repérer une tache suspecte tôt.`, from: 35, to: 99, months: 24,
    },
  ],
  it: [
    {
      id: `cervix25`, t: `Dépistage du col de l'utérus (frottis)`, who: `Les personnes de 25 à 29 ans qui ont un col de l'utérus`,
      every: `Tous les 3 ans`,
      why: `Le frottis repère des cellules anormales avant qu'elles ne deviennent un cancer.`, from: 25, to: 29, months: 36,
    },
    {
      id: `cervix30`, t: `Dépistage du col de l'utérus (test HPV)`, who: `Les personnes de 30 à 64 ans qui ont un col de l'utérus`,
      every: `Tous les 5 ans si le test est négatif`,
      why: `Le test cherche les virus HPV, à l'origine de presque tous les cancers du col.`, from: 30, to: 64, months: 60,
    },
    {
      id: `mammo`, t: `Mammographie de dépistage`, who: `Les femmes de 50 à 69 ans ; certaines régions invitent aussi de 45 à 49 ans et de 70 à 74 ans`,
      every: `Tous les 2 ans`,
      why: `Elle peut trouver un cancer du sein tôt, quand il se soigne mieux.`, from: 50, to: 69, months: 24,
    },
    {
      id: `colon`, t: `Dépistage du cancer colorectal`, who: `Tout le monde de 50 à 69 ans ; jusqu'à 74 ans dans certaines régions`,
      every: `Tous les 2 ans`,
      why: `Le test cherche du sang invisible dans les selles, avant tout symptôme.`, from: 50, to: 69, months: 24,
    },
    {
      id: `chlam`, t: `Dépistage de la chlamydia pendant la grossesse`, who: `Les personnes enceintes qui ont un facteur de risque`,
      every: `Au premier rendez-vous de grossesse ; il n'y a pas de dépistage prévu pour tout le monde`,
      why: `Cette infection donne souvent peu de signes et peut se transmettre au bébé à la naissance.`, from: 15, to: 50, months: null,
    },
    {
      id: `hiv`, t: `Test du VIH`, who: `Toute personne qui a pu être exposée au virus`,
      every: `Pas de rythme fixe : après une situation à risque ou sur demande`,
      why: `Un traitement pris tôt protège la santé et les partenaires ; le test est gratuit et anonyme, sans ordonnance, dans la plupart des services publics.`, from: 15, to: 99, months: null,
    },
    {
      id: `hpv`, t: `Vaccin contre les papillomavirus (HPV)`, who: `Tous les enfants à 11 ans ; rattrapage au moins jusqu'à 26 ans pour les femmes et 18 ans pour les hommes`,
      every: `Une seule fois : 2 doses jusqu'à 14 ans, 3 doses à partir de 15 ans`,
      why: `Il protège contre les virus responsables de la plupart des cancers du col et d'autres cancers.`, from: 11, to: 26, months: null,
    },
    {
      id: `dt`, t: `Rappel diphtérie, tétanos et coqueluche`, who: `Tous les adultes`,
      every: `Tous les 10 ans`,
      why: `La protection de ces vaccins baisse avec le temps.`, from: 18, to: 99, months: 120,
    },
    {
      id: `pert`, t: `Vaccin contre la coqueluche pendant la grossesse`, who: `Les personnes enceintes`,
      every: `À chaque grossesse, idéalement à 28 semaines (entre 27 et 36)`,
      why: `Les anticorps passent au bébé et le protègent pendant ses premiers mois.`, from: 15, to: 50, months: null,
    },
    {
      id: `bp`, t: `Mesure de la tension`, who: `Tous les adultes`,
      every: `Tous les 2 ans si elle est inférieure à 120/80, chaque année si elle est un peu plus haute`,
      why: `Une tension trop haute ne se sent souvent pas, mais elle abîme le cœur et les vaisseaux.`, from: 18, to: 99, months: 24,
    },
  ],
};

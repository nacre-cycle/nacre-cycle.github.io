const s: Record<string, [string, string][]> = {
  tampon: [
    ['Ameli — Protections intimes : les utiliser en sécurité', 'https://www.ameli.fr/assure/sante/themes/regles-et-protections-intimes/protections-intimes-periodiques-comment-les-utiliser-en-toute-securite'],
    ['Ameli — Protections périodiques et choc toxique', 'https://www.ameli.fr/assure/sante/themes/regles-et-protections-intimes/protections-periodiques-et-risque-de-choc-toxique-lors-des-regles'],
    ['AboutKidsHealth (SickKids) — Using your first tampon', 'https://teens.aboutkidshealth.ca/using-your-first-tampon'],
    ['NHS — Starting your periods', 'https://www.nhs.uk/conditions/periods/starting-periods/'],
  ],
  cup: [
    ['Ameli — Protections intimes : les utiliser en sécurité', 'https://www.ameli.fr/assure/sante/themes/regles-et-protections-intimes/protections-intimes-periodiques-comment-les-utiliser-en-toute-securite'],
    ['van Eijk et coll., The Lancet Public Health 2019 — coupes menstruelles (méta-analyse)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6669309/'],
    ['Cleveland Clinic — Menstrual cups', 'https://health.clevelandclinic.org/menstrual-cup'],
    ['NHS — Toxic shock syndrome', 'https://www.nhs.uk/conditions/toxic-shock-syndrome/'],
  ],
  pantypads: [
    ['Ameli — Protections intimes : les utiliser en sécurité', 'https://www.ameli.fr/assure/sante/themes/regles-et-protections-intimes/protections-intimes-periodiques-comment-les-utiliser-en-toute-securite'],
    ['ACOG — Your first period', 'https://www.acog.org/womens-health/faqs/your-first-period'],
    ['NHS — Periods', 'https://www.nhs.uk/conditions/periods/'],
  ],
  hygiene: [
    ['NHS — Pelvic inflammatory disease', 'https://www.nhs.uk/conditions/pelvic-inflammatory-disease-pid/'],
    ['Ameli — Réaliser sa toilette intime', 'https://www.ameli.fr/assure/sante/bons-gestes/quotidien/faire-toilette-intime'],
    ['ACOG — Vulvovaginal health', 'https://www.acog.org/womens-health/faqs/vulvovaginal-health'],
  ],
  swim: [
    ['NHS Wirral — Periods (dont la baignade)', 'https://www.wchc.nhs.uk/services/lets-talk/young-people/relationships-and-sex-education-rse/periods/'],
    ['Ameli — Protections intimes : les utiliser en sécurité', 'https://www.ameli.fr/assure/sante/themes/regles-et-protections-intimes/protections-intimes-periodiques-comment-les-utiliser-en-toute-securite'],
    ['Ameli — Réaliser sa toilette intime', 'https://www.ameli.fr/assure/sante/bons-gestes/quotidien/faire-toilette-intime'],
    ['NHS — Period pain', 'https://www.nhs.uk/symptoms/period-pain/'],
  ],
  travel: [
    ['NHS — Progestogen-only pill : how to take it', 'https://www.nhs.uk/contraception/methods-of-contraception/progestogen-only-pill/how-to-take-it/'],
    ['Bedsider — Pilule et décalage horaire', 'https://www.bedsider.org/questions/1884-i-m-traveling-to-a-different-time-zone-how-can-i-figure-out-when-to-take-my-pill'],
    ['NHS — Deep vein thrombosis', 'https://www.nhs.uk/conditions/deep-vein-thrombosis-dvt/'],
    ['NHS — Periods', 'https://www.nhs.uk/conditions/periods/'],
  ],
  work: [
    ['Service-Public — Médecine du travail', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2211'],
    ['Service-Public — Arrêt maladie', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F303'],
    ['Assemblée nationale — Question écrite 20040 (décembre 2026)', 'https://questions.assemblee-nationale.fr/q17/17-20040QE.htm'],
    ['Ameli — Règles douloureuses : que faire, quand consulter', 'https://www.ameli.fr/assure/sante/themes/regles-douloureuses/que-faire-quand-consulter'],
  ],
  nightwork: [
    ['INRS — Horaires atypiques : effets sur la santé', 'https://www.inrs.fr/risques/travail-horaires-atypiques/effets-sur-la-sante-et-accidents.html'],
    ['Frontiers in Sleep 2025 — travail de nuit, fertilité et grossesse (revue)', 'https://www.frontiersin.org/journals/sleep/articles/10.3389/frsle.2025.1545258/full'],
    ['Code du travail numérique — Travail de nuit et grossesse', 'https://code.travail.gouv.fr/fiche-service-public/travail-de-nuit-dune-salariee-enceinte'],
    ['NHS — Missed or late periods', 'https://www.nhs.uk/symptoms/missed-or-late-periods/'],
  ],
  stress: [
    ['Ameli — Arrêt des règles de plus de 3 mois : les causes', 'https://www.ameli.fr/assure/sante/themes/retard-absence-de-regles-ou-amenorrhee/amenorrhee-regles-retard-absence-0'],
    ['NHS — Missed or late periods', 'https://www.nhs.uk/symptoms/missed-or-late-periods/'],
    ['NHS — Stress', 'https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/stress/'],
    ['3114 — Prévention du suicide', 'https://3114.fr/'],
  ],
  alcohol: [
    ['Ameli — Baisse de la fertilité : pourquoi ?', 'https://www.ameli.fr/assure/sante/devenir-parent/concevoir-un-enfant/fertilite-infertilite-sterilite/baisse-de-la-fertilite-et-de-la-fecondite-pourquoi'],
    ['BMJ Open 2018 — Alcool et syndrome prémenstruel (méta-analyse)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5905748/'],
    ['Frontiers in Psychiatry 2020 — Tabac et syndrome prémenstruel (méta-analyse)', 'https://www.frontiersin.org/journals/psychiatry/articles/10.3389/fpsyt.2020.575526/full'],
    ['Ameli — Caféine et boissons énergisantes', 'https://www.ameli.fr/assure/sante/themes/alimentation/boissons-energisantes/boissons-energisantes-et-cafeine-quelle-consommation-se-tenir'],
  ],
  weight: [
    ['Ameli — Arrêt des règles de plus de 3 mois : les causes', 'https://www.ameli.fr/assure/sante/themes/retard-absence-de-regles-ou-amenorrhee/amenorrhee-regles-retard-absence-0'],
    ['ACOG — Amenorrhea', 'https://www.acog.org/womens-health/faqs/amenorrhea-absence-of-periods'],
    ['NHS — Missed or late periods', 'https://www.nhs.uk/symptoms/missed-or-late-periods/'],
  ],
  painrelief: [
    ['NHS — Who can and cannot take ibuprofen', 'https://www.nhs.uk/medicines/ibuprofen-for-adults/who-can-and-cannot-take-ibuprofen/'],
    ['ANSM — Notice de l\'aspirine 500 mg', 'https://agence-prd.ansm.sante.fr/php/ecodex/notice/N0446160.htm'],
    ['Cochrane — Anti-inflammatoires et règles douloureuses', 'https://www.cochrane.org/evidence/CD001751_nonsteroidal-anti-inflammatory-drugs-dysmenorrhoea'],
    ['Cochrane — Activité physique et règles douloureuses', 'https://www.cochrane.org/evidence/CD004142_exercise-dysmenorrhoea'],
    ['Cochrane — TENS et règles douloureuses', 'https://www.cochrane.org/evidence/CD013331_tens-electrical-nerve-stimulation-through-skin-effective-treatment-period-pain-and-does-it-cause'],
    ['Ameli — Règles douloureuses : que faire, quand consulter', 'https://www.ameli.fr/assure/sante/themes/regles-douloureuses/que-faire-quand-consulter'],
  ],
  talkteen: [
    ['UNICEF — Parler des menstruations à la maison', 'https://www.unicef.org/parenting/fr/sante/parler-des-menstruations-a-la-maison'],
    ['NHS — Starting your periods', 'https://www.nhs.uk/conditions/periods/starting-periods/'],
    ['Ameli — Informations et conseils sur les règles', 'https://www.ameli.fr/assure/sante/themes/puberte/informations-conseils-regles'],
  ],
  partner: [
    ['OMS — Menstrual health', 'https://www.who.int/news-room/fact-sheets/detail/menstrual-health'],
    ['NHS — Periods', 'https://www.nhs.uk/conditions/periods/'],
    ['NHS — Premenstrual syndrome', 'https://www.nhs.uk/conditions/pre-menstrual-syndrome/'],
    ['3114 — Prévention du suicide', 'https://3114.fr/'],
  ],
};
export default s;

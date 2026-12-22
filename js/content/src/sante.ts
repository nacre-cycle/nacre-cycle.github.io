const s: Record<string, [string, string][]> = {
  fibroids: [
    ['Ameli — Comprendre les fibromes de l\'utérus', 'https://www.ameli.fr/assure/sante/themes/fibrome-uterin/definition-apparition'],
    ['Ameli — Fibromes utérins : symptômes, diagnostic, évolution', 'https://www.ameli.fr/assure/sante/themes/fibrome-uterin/symptomes-diagnostic-evolution'],
    ['Ameli — Fibrome utérin : quel traitement ?', 'https://www.ameli.fr/assure/sante/themes/fibrome-uterin/traitements-methodes-therapeutiques'],
    ['NHS — Fibroids', 'https://www.nhs.uk/conditions/fibroids/'],
  ],
  adenomyosis: [
    ['NHS — Adenomyosis', 'https://www.nhs.uk/conditions/adenomyosis/'],
    ['Ameli — Saignement gynécologique anormal : les traitements', 'https://www.ameli.fr/assure/sante/themes/saignements-gynecologiques-anormaux/saignement-gynecologique-anormal-les-traitements'],
  ],
  cysts: [
    ['NHS — Ovarian cyst', 'https://www.nhs.uk/conditions/ovarian-cyst/'],
    ['NHS — Ovarian cyst: treatment', 'https://www.nhs.uk/conditions/ovarian-cyst/treatment/'],
    ['ACOG — Ovarian Cysts', 'https://www.acog.org/womens-health/faqs/ovarian-cysts'],
    ['Inserm — Syndrome des ovaires polykystiques', 'https://www.inserm.fr/dossier/syndrome-ovaires-polykystiques-sopk/'],
  ],
  amenorrhea: [
    ['Ameli — Arrêt des règles de plus de 3 mois : quelles causes ?', 'https://www.ameli.fr/assure/sante/themes/retard-absence-de-regles-ou-amenorrhee/amenorrhee-regles-retard-absence-0'],
    ['ACOG — Amenorrhea: Absence of Periods', 'https://www.acog.org/womens-health/faqs/amenorrhea-absence-of-periods'],
    ['NHS — Missed or late periods', 'https://www.nhs.uk/symptoms/missed-or-late-periods/'],
    ['NHS — Starting your periods', 'https://www.nhs.uk/conditions/periods/starting-periods/'],
    ['Inserm — Syndrome des ovaires polykystiques', 'https://www.inserm.fr/dossier/syndrome-ovaires-polykystiques-sopk/'],
  ],
  thyroid: [
    ['Ameli — Hypothyroïdie : diagnostic et évolution', 'https://www.ameli.fr/assure/sante/themes/hypothyroidie/symptomes-diagnostic-evolution'],
    ['Ameli — Hyperthyroïdie : symptômes, diagnostic et évolution', 'https://www.ameli.fr/assure/sante/themes/hyperthyroidie/symptomes-diagnostic-evolution'],
    ['NHS — Underactive thyroid', 'https://www.nhs.uk/conditions/underactive-thyroid-hypothyroidism/'],
    ['NHS — Overactive thyroid', 'https://www.nhs.uk/conditions/overactive-thyroid-hyperthyroidism/'],
  ],
  pmdd: [
    ['Office on Women\'s Health — Premenstrual dysphoric disorder', 'https://womenshealth.gov/menstrual-cycle/premenstrual-syndrome/premenstrual-dysphoric-disorder-pmdd'],
    ['MedlinePlus — Premenstrual dysphoric disorder', 'https://medlineplus.gov/ency/article/007193.htm'],
    ['NHS — PMS (premenstrual syndrome)', 'https://www.nhs.uk/conditions/pre-menstrual-syndrome/'],
    ['3114 — Numéro national de prévention du suicide', 'https://3114.fr/'],
  ],
  breastpain: [
    ['NHS — Breast pain', 'https://www.nhs.uk/symptoms/breast-pain/'],
    ['ACOG — Benign Breast Conditions', 'https://www.acog.org/womens-health/faqs/benign-breast-problems-and-conditions'],
    ['MedlinePlus — Breast pain', 'https://medlineplus.gov/ency/article/003152.htm'],
  ],
  acne: [
    ['Ameli — Acné : que faire et quand consulter ?', 'https://www.ameli.fr/assure/sante/themes/acne/bons-reflexes-bons-gestes'],
    ['Ameli — Acné : consultation et traitement', 'https://www.ameli.fr/assure/sante/themes/acne/traitement'],
    ['Ameli — Définition, symptômes et évolution de l\'acné', 'https://www.ameli.fr/assure/sante/themes/acne/definition-symptomes-evolution'],
    ['NHS — Acne', 'https://www.nhs.uk/conditions/acne/'],
  ],
  hairs: [
    ['NHS — Excessive hair growth (hirsutism)', 'https://www.nhs.uk/symptoms/hirsutism/'],
    ['Inserm — Syndrome des ovaires polykystiques', 'https://www.inserm.fr/dossier/syndrome-ovaires-polykystiques-sopk/'],
  ],
  poi: [
    ['HAS — Insuffisance ovarienne prématurée, synthèse du PNDS (PDF)', 'https://www.has-sante.fr/upload/docs/application/pdf/2021-05/synthese_mg_insuffisance_ovarienne_prematuree.pdf'],
    ['ACOG — Premature Ovarian Insufficiency (2026)', 'https://www.acog.org/clinical/guidance/practice-advisory/2026/10/premature-ovarian-insufficiency/'],
    ['NICE — Menopause (NG23), recommandations', 'https://www.nice.org.uk/guidance/ng23/chapter/Recommendations'],
    ['NICHD — What are the treatments for POI?', 'https://www.nichd.nih.gov/health/topics/poi/conditioninfo/treatments'],
  ],
  cystitis: [
    ['Ameli — Cystite : que faire et quand consulter ?', 'https://www.ameli.fr/assure/sante/themes/cystite/que-faire-cystite'],
    ['Ameli — Dépister une cystite en pharmacie', 'https://www.ameli.fr/assure/sante/themes/cystite/cystite-pharmacie-depistage-antibiotique'],
    ['Ameli — Prévenir les récidives de cystite', 'https://www.ameli.fr/assure/sante/themes/cystite/prevention-recidives'],
    ['NHS — Urinary tract infections (UTIs)', 'https://www.nhs.uk/conditions/urinary-tract-infections-utis/'],
  ],
  vulva: [
    ['Ameli — Reconnaître une vulvovaginite', 'https://www.ameli.fr/assure/sante/themes/vaginite/definition-symptomes-facteurs-favorisants'],
    ['Ameli — Mycose vaginale et autres vaginites : que faire ?', 'https://www.ameli.fr/assure/sante/themes/vaginite/que-faire-quand-consulter'],
    ['NHS — Lichen sclerosus', 'https://www.nhs.uk/conditions/lichen-sclerosus/'],
    ['NHS — Vulvodynia', 'https://www.nhs.uk/conditions/vulvodynia/'],
  ],
  leaks: [
    ['Ameli — Incontinence urinaire : mécanisme, fréquence et causes', 'https://www.ameli.fr/assure/sante/themes/incontinence-urinaire/mecanismes-frequence-causes'],
    ['Ameli — Traitement de l\'incontinence urinaire', 'https://www.ameli.fr/assure/sante/themes/incontinence-urinaire/traitement'],
    ['Ameli — Prévenir l\'incontinence urinaire', 'https://www.ameli.fr/assure/sante/themes/incontinence-urinaire/prevention'],
    ['NHS — 10 ways to stop leaks', 'https://www.nhs.uk/conditions/urinary-incontinence/10-ways-to-stop-leaks/'],
    ['NHS — Back pain (signes d\'urgence)', 'https://www.nhs.uk/conditions/back-pain/'],
  ],
  prolapse: [
    ['HAS — Prolapsus génital : des solutions pour le traiter', 'https://www.has-sante.fr/jcms/p_3337359/fr/prolapsus-genital-de-la-femme-des-solutions-pour-le-traiter'],
    ['HAS — Le pessaire gynécologique', 'https://www.has-sante.fr/jcms/p_3337374/fr/prolapsus-genital-de-la-femme-le-pessaire-gynecologique-a-quoi-ca-sert-comment-l-utiliser'],
    ['NHS — Pelvic organ prolapse', 'https://www.nhs.uk/conditions/pelvic-organ-prolapse/'],
  ],
};
export default s;

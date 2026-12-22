const AC = 'https://www.acog.org/womens-health/faqs/';
const s: Record<string, [string, string][]> = {
  puberty: [
    ['ACOG — Your Changing Body: Puberty in Girls', AC + 'your-changing-body-puberty-in-girls'],
    ['NHS — Early or delayed puberty', 'https://www.nhs.uk/conditions/early-or-delayed-puberty/'],
    ['ACOG — Your First Period', AC + 'your-first-period'],
    ['ACOG — Amenorrhea: Absence of Periods', AC + 'amenorrhea-absence-of-periods'],
  ],
  bodychange: [
    ['NHS — Raising low self-esteem', 'https://www.nhs.uk/mental-health/self-help/tips-and-support/raise-low-self-esteem/'],
    ['NHS — Body dysmorphic disorder', 'https://www.nhs.uk/mental-health/conditions/body-dysmorphia/'],
    ['ACOG — Your Changing Body: Puberty in Girls', AC + 'your-changing-body-puberty-in-girls'],
  ],
  vulvalook: [
    ['ACOG — Vulvovaginal Health', AC + 'vulvovaginal-health'],
    ['NHS — Labiaplasty', 'https://www.nhs.uk/tests-and-treatments/cosmetic-procedures/cosmetic-surgery/labiaplasty/'],
  ],
  eating: [
    ['NHS — Eating disorders', 'https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/behaviours/eating-disorders/overview/'],
    ['Ameli — Anorexie mentale : symptômes, diagnostic et évolution', 'https://www.ameli.fr/assure/sante/themes/anorexie-mentale/symptomes-diagnostic-evolution'],
    ['ACOG — Amenorrhea: Absence of Periods', AC + 'amenorrhea-absence-of-periods'],
  ],
  reds: [
    ['British Journal of General Practice — Relative energy deficiency in sport', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9172228'],
    ['Cleveland Clinic — RED-S', 'https://my.clevelandclinic.org/health/diseases/relative-energy-deficiency-in-sport-red-s'],
    ['ACOG — Amenorrhea: Absence of Periods', AC + 'amenorrhea-absence-of-periods'],
  ],
  endolife: [
    ['OMS — Endometriosis', 'https://www.who.int/news-room/fact-sheets/detail/endometriosis'],
    ['Ameli — Traitement de l\'endométriose', 'https://www.ameli.fr/assure/sante/themes/endometriose/traitement'],
    ['NHS — Endometriosis', 'https://www.nhs.uk/conditions/endometriosis/'],
    ['NHS — 10 ways to reduce pain', 'https://www.nhs.uk/live-well/pain/10-ways-to-ease-pain/'],
  ],
  pcoslife: [
    ['Inserm — SOPK, ou syndrome ovarien métabolique polyendocrinien', 'https://www.inserm.fr/dossier/syndrome-ovaires-polykystiques-sopk/'],
    ['OMS — Polycystic ovary syndrome', 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome'],
    ['NHS — Polyendocrine metabolic ovarian syndrome (PMOS)', 'https://www.nhs.uk/conditions/polyendocrine-metabolic-ovarian-syndrome-pmos/'],
    ['NHS — Type 1 diabetes: symptoms', 'https://www.nhs.uk/conditions/type-1-diabetes/symptoms/'],
  ],
  gynocancer: [
    ['CDC — Symptoms of Gynecologic Cancers', 'https://www.cdc.gov/gynecologic-cancer/symptoms/index.html'],
    ['NHS — Postmenopausal bleeding', 'https://www.nhs.uk/symptoms/post-menopausal-bleeding/'],
    ['NHS — Womb cancer: symptoms', 'https://www.nhs.uk/conditions/womb-cancer/symptoms/'],
    ['NHS — Ovarian cancer: symptoms', 'https://www.nhs.uk/conditions/ovarian-cancer/symptoms/'],
    ['NHS — Cervical cancer: symptoms', 'https://www.nhs.uk/conditions/cervical-cancer/symptoms/'],
  ],
  breastlump: [
    ['NHS — Breast lumps', 'https://www.nhs.uk/symptoms/breast-lump/'],
    ['NHS — Symptoms of breast cancer in women', 'https://www.nhs.uk/conditions/breast-cancer-in-women/symptoms-of-breast-cancer-in-women/'],
    ['ACOG — Benign Breast Conditions', AC + 'benign-breast-problems-and-conditions'],
    ['Seattle Children\'s — Breast symptoms (child)', 'https://www.seattlechildrens.org/conditions/a-z/breast-symptoms-child/'],
  ],
  hyster: [
    ['ACOG — Hysterectomy', AC + 'hysterectomy'],
    ['NHS — Hysterectomy', 'https://www.nhs.uk/tests-and-treatments/hysterectomy/'],
    ['NHS — Hysterectomy: recovery', 'https://www.nhs.uk/tests-and-treatments/hysterectomy/recovery/'],
  ],
  recurvag: [
    ['NHS — Bacterial vaginosis', 'https://www.nhs.uk/conditions/bacterial-vaginosis/'],
    ['NHS — Thrush in men and women', 'https://www.nhs.uk/conditions/thrush-in-men-and-women/'],
    ['ACOG — Vulvovaginal Health', AC + 'vulvovaginal-health'],
    ['CDC — Vulvovaginal Candidiasis', 'https://www.cdc.gov/std/treatment-guidelines/candidiasis.htm'],
  ],
  lichen: [
    ['NHS — Lichen sclerosus', 'https://www.nhs.uk/conditions/lichen-sclerosus/'],
    ['RCOG — Skin conditions of the vulva', 'https://www.rcog.org.uk/for-the-public/browse-our-patient-information/skin-conditions-of-the-vulva/'],
  ],
  fatigue: [
    ['NHS — Tiredness and fatigue', 'https://www.nhs.uk/symptoms/tiredness-and-fatigue/'],
    ['NHS — Iron deficiency anaemia', 'https://www.nhs.uk/conditions/iron-deficiency-anaemia/'],
    ['NHS — Endometriosis', 'https://www.nhs.uk/conditions/endometriosis/'],
    ['NHS — Type 1 diabetes: symptoms', 'https://www.nhs.uk/conditions/type-1-diabetes/symptoms/'],
  ],
  heat: [
    ['Temperature — Température du corps et cycle menstruel (revue de 2020)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7575238'],
    ['NHS — Heatwave: how to cope in hot weather', 'https://www.nhs.uk/live-well/seasonal-health/heatwave-how-to-cope-in-hot-weather/'],
    ['NHS — Heat exhaustion and heatstroke', 'https://www.nhs.uk/conditions/heat-exhaustion-heatstroke/'],
    ['CDC — Heat and Pregnancy', 'https://www.cdc.gov/heat-health/risk-factors/heat-and-pregnancy.html'],
  ],
  postpill: [
    ['NHS — What is the combined pill', 'https://www.nhs.uk/contraception/methods-of-contraception/combined-pill/what-is-it/'],
    ['NHS — Side effects and risks of the combined pill', 'https://www.nhs.uk/contraception/methods-of-contraception/combined-pill/side-effects/'],
    ['ACOG — Combined Hormonal Birth Control', AC + 'combined-hormonal-birth-control-pill-patch-ring'],
    ['NHS — Missed or late periods', 'https://www.nhs.uk/symptoms/missed-or-late-periods/'],
  ],
  pillmeds: [
    ['NHS — How to take the combined pill', 'https://www.nhs.uk/contraception/methods-of-contraception/combined-pill/how-to-take-it/'],
    ['NHS — Sickness or diarrhoea with the combined pill', 'https://www.nhs.uk/contraception/methods-of-contraception/combined-pill/sickness-or-diarrhoea/'],
    ['NHS — Lamotrigine', 'https://www.nhs.uk/medicines/lamotrigine/'],
    ['MHRA — Contraception d\'urgence et médicaments qui accélèrent l\'élimination des hormones', 'https://www.gov.uk/drug-safety-update/levonorgestrel-containing-emergency-hormonal-contraception-advice-on-interactions-with-hepatic-enzyme-inducers-and-contraceptive-efficacy'],
    ['NHS — Antibiotics: interactions', 'https://www.nhs.uk/medicines/antibiotics/interactions/'],
    ['MHRA — GLP-1 medicines: what you need to know', 'https://www.gov.uk/government/publications/glp-1-medicines-for-weight-loss-and-diabetes-what-you-need-to-know/glp-1-medicines-for-weight-loss-and-diabetes-what-you-need-to-know'],
  ],
};
export default s;

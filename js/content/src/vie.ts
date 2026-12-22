const s: Record<string, [string, string][]> = {
  transperiod: [
    ['TransHub (Australie) — Menstruation', 'https://www.transhub.org.au/our-health/menstruation/'],
    ['ACOG — Health Care for Transgender and Nonbinary Teens', 'https://www.acog.org/womens-health/faqs/health-care-for-transgender-and-nonbinary-teens'],
    ['ACOG — Health Care for Transgender and Gender Diverse Individuals', 'https://www.acog.org/clinical/guidance/committee-opinion/2021/03/health-care-for-transgender-and-gender-diverse-individuals/'],
  ],
  disability: [
    ['Alberta Health — Spinal Cord Injury: Autonomic Dysreflexia', 'https://myhealth.alberta.ca/Health/pages/conditions.aspx?hwid=ug2980'],
    ['American Family Physician — Menstrual Concerns in an Adolescent with Disabilities', 'https://www.aafp.org/pubs/afp/issues/2015/1101/p823.html'],
    ['UNICEF — Menstrual Health and Hygiene for Girls and Women with Disabilities', 'https://www.unicef.org/documents/menstrual-health-hygiene-girls-and-women-disabilities'],
    ['University Health Network (Toronto) — Les menstruations après une lésion médullaire', 'https://www.uhn.ca/TorontoRehab/Spinal-Cord-Rehab/Spinal-Cord-Essentials/Documents/General-Health/SCE2-Se1-Menstruation-after-SCI-FR.pdf'],
    ['OMS — Disability', 'https://www.who.int/news-room/fact-sheets/detail/disability-and-health'],
  ],
  neuro: [
    ['National Autistic Society — Menstruation', 'https://www.autism.org.uk/advice-and-guidance/physical-health/menstruation'],
    ['Journal of Clinical Medicine — TDAH et cycle menstruel (revue de 2025)', 'https://www.mdpi.com/2077-0383/15/1/121'],
    ['NHS — ADHD in adults', 'https://www.nhs.uk/conditions/adhd-adults/'],
  ],
  endotalk: [
    ['NHS — What to ask your doctor', 'https://www.nhs.uk/nhs-services/gps/what-to-ask-your-doctor/'],
    ['OMS — Endometriosis', 'https://www.who.int/news-room/fact-sheets/detail/endometriosis'],
    ['NICE — Endometriosis: recommendations', 'https://www.nice.org.uk/guidance/ng73/chapter/Recommendations'],
  ],
  relation: [
    ['NHS — Domestic violence and abuse', 'https://www.nhs.uk/live-well/getting-help-for-domestic-violence/'],
    ['ACOG — Healthy Relationships', 'https://www.acog.org/womens-health/faqs/healthy-relationships'],
    ['HAS — Traitement préventif post-exposition au VIH', 'https://www.has-sante.fr/jcms/p_3536535/fr/traitement-preventif-post-exposition-au-vih'],
  ],
  sexting: [
    ['Service Public — 3018, violences numériques', 'https://lannuaire.service-public.gouv.fr/centres-contact/R2948'],
    ['Cybermalveillance.gouv.fr — Que faire en cas de sextorsion ?', 'https://www.cybermalveillance.gouv.fr/tous-nos-contenus/fiches-reflexes/sextorsion'],
    ['Take It Down — Moins de 18 ans', 'https://takeitdown.ncmec.org/'],
    ['StopNCII — 18 ans et plus', 'https://stopncii.org/'],
  ],
  desirediff: [
    ['Jean Hailes (Australie) — What can affect your sex life?', 'https://www.jeanhailes.org.au/health-topics/sex-and-sexual-health/what-can-affect-your-sex-life/'],
    ['NHS — Low sex drive', 'https://www.nhs.uk/symptoms/loss-of-libido/'],
    ['ACOG — Your Sexual Health', 'https://www.acog.org/womens-health/faqs/your-sexual-health'],
  ],
  afterabort: [
    ['NHS — Recovery after an abortion', 'https://www.nhs.uk/tests-and-treatments/abortion/recovery/'],
    ['ACOG — Induced Abortion', 'https://www.acog.org/womens-health/faqs/induced-abortion'],
    ['ivg.gouv.fr — Après l\'IVG', 'https://ivg.gouv.fr/apres-ivg'],
    ['ARS Bretagne — IVG médicamenteuse, mémo pratique', 'https://www.bretagne.ars.sante.fr/system/files/2024-08/Memo-pratique%20IVG%20medicamenteuse_PRINT.pdf'],
  ],
  afterloss: [
    ['Ameli — Fausse couche', 'https://www.ameli.fr/assure/sante/devenir-parent/grossesse/difficultes-et-maladies-pendant-la-grossesse/fausse-couche'],
    ['NHS — Miscarriage', 'https://www.nhs.uk/conditions/miscarriage/'],
    ['ACOG — Early Pregnancy Loss', 'https://www.acog.org/womens-health/faqs/early-pregnancy-loss'],
    ['OMS — Why we need to talk about losing a baby', 'https://www.who.int/news-room/spotlight/why-we-need-to-talk-about-losing-a-baby'],
  ],
  babyloss: [
    ['RCOG — When your baby dies before birth', 'https://www.rcog.org.uk/for-the-public/browse-our-patient-information/when-your-baby-dies-before-birth/'],
    ['NHS — What happens if your unborn baby dies', 'https://www.nhs.uk/conditions/stillbirth/what-happens/'],
    ['OMS — Why we need to talk about losing a baby', 'https://www.who.int/news-room/spotlight/why-we-need-to-talk-about-losing-a-baby'],
    ['NHS — Grief after bereavement or loss', 'https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/grief-bereavement-loss/'],
  ],
  infertmind: [
    ['HFEA — Getting emotional support', 'https://www.hfea.gov.uk/treatments/explore-all-treatments/getting-emotional-support/'],
    ['NHS — Infertility', 'https://www.nhs.uk/conditions/infertility/'],
    ['ACOG — Evaluating Infertility', 'https://www.acog.org/womens-health/faqs/evaluating-infertility'],
  ],
  partnerpp: [
    ['NHS (Dartford and Gravesham) — How to support your partner', 'https://www.dgt.nhs.uk/services/a-z-services/maternity-services/antenatal-care/mental-health-support/how-support-your-partner'],
    ['NHS — Postnatal depression', 'https://www.nhs.uk/mental-health/conditions/postnatal-depression/'],
    ['NHS — Advice for partners', 'https://www.nhs.uk/best-start-in-life/pregnancy/advice-for-partners/'],
    ['NHS — Soothing a crying baby', 'https://www.nhs.uk/baby/caring-for-a-newborn/soothing-a-crying-baby/'],
    ['NHS — Sudden infant death syndrome', 'https://www.nhs.uk/baby/caring-for-a-newborn/sudden-infant-death-syndrome-sids/'],
  ],
  noperiodchoice: [
    ['Royal Children\'s Hospital (Melbourne) — Skipping periods with the pill', 'https://www.rch.org.au/kidsinfo/fact_sheets/Skipping_periods_with_the_oral_contraceptive_pill/'],
    ['ACOG — Medical Management of Menstrual Suppression', 'https://www.acog.org/clinical/guidance/clinical-consensus/2022/09/general-approaches-to-medical-management-of-menstrual-suppression/'],
    ['American Family Physician — Options pour réduire ou arrêter les règles', 'https://www.aafp.org/pubs/afp/issues/2015/1101/p823.html'],
    ['NHS — Who can take the combined pill', 'https://www.nhs.uk/contraception/methods-of-contraception/combined-pill/who-can-take-it/'],
  ],
  firstperioddad: [
    ['NHS — Starting your periods', 'https://www.nhs.uk/conditions/periods/starting-periods/'],
    ['ACOG — Your First Period', 'https://www.acog.org/womens-health/faqs/your-first-period'],
    ['NHS — Toxic shock syndrome', 'https://www.nhs.uk/conditions/toxic-shock-syndrome/'],
  ],
};
export default s;

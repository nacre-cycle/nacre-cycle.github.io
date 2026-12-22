// Sources britanniques des textes anglais : seulement des pages officielles ouvertes et lues (décembre 2026).
const PEP: [string, string] = ['Newcastle Hospitals NHS: PEP after sexual exposure to HIV', 'https://www.newcastle-hospitals.nhs.uk/services/sexual-health/hiv-services/pepse/'];
const HIV: [string, string] = ['NHS: HIV and AIDS, diagnosis', 'https://www.nhs.uk/conditions/hiv-and-aids/diagnosis/'];
const SAM: [string, string] = ['Samaritans: Talk to us on the phone', 'https://www.samaritans.org/how-we-can-help/contact-samaritan/talk-us-phone/'];
const VAC: [string, string] = ['NHS: Vaccinations and when to have them', 'https://www.nhs.uk/vaccinations/nhs-vaccinations-and-when-to-have-them/'];
const CHECK: [string, string] = ['NHS: Your 6-week postnatal check', 'https://www.nhs.uk/baby/support-and-services/your-6-week-postnatal-check/'];
const HC: [string, string] = ['NHS: NHS Health Check', 'https://www.nhs.uk/tests-and-treatments/nhs-health-check/'];
const s: Record<string, [string, string][]> = {
  smear: [
    ["NHS: When you'll be invited for cervical screening", 'https://www.nhs.uk/tests-and-treatments/cervical-screening/when-youll-be-invited/'],
    ['Public Health Wales: Cervical Screening Wales', 'https://phw.nhs.wales/services-and-teams/screening/cervical-screening-wales/'],
    ['nidirect: Cervical screening (Northern Ireland)', 'https://www.nidirect.gov.uk/articles/cervical-screening'],
  ],
  hpv: [['NHS: HPV vaccine', 'https://www.nhs.uk/vaccinations/hpv-vaccine/']],
  sti: [HIV, PEP, ['NHS: Chlamydia', 'https://www.nhs.uk/conditions/chlamydia/']],
  consent: [['Sexual Offences Act 2003, section 22A (positions of trust)', 'https://www.legislation.gov.uk/ukpga/2003/42/section/22A'], HIV, PEP],
  c_condoms: [HIV, PEP],
  c_effects: [SAM],
  cystitis: [['NHS: Urinary tract infections (UTIs)', 'https://www.nhs.uk/conditions/urinary-tract-infections-utis/']],
  pmdd: [SAM],
  stress: [SAM],
  partner: [SAM],
  menomind: [SAM],
  heart: [HC],
  work: [['GOV.UK: Flexible working', 'https://www.gov.uk/flexible-working']],
  ivf: [['NHS: IVF, availability', 'https://www.nhs.uk/conditions/ivf/availability/']],
  ectopic: [['NHS: Ectopic pregnancy', 'https://www.nhs.uk/conditions/ectopic-pregnancy/']],
  postbody: [CHECK],
  pt_mood: [SAM],
  pt_peri: [HC],
  paths: [['NHS: Find your local Stop Smoking Service', 'https://www.nhs.uk/better-health/quit-smoking/ready-to-quit-smoking/find-your-local-stop-smoking-service/'], SAM],
  ivg: [["NHS: What an abortion is", 'https://www.nhs.uk/tests-and-treatments/abortion/what-is/'], ["NHS: Preparing for an abortion", 'https://www.nhs.uk/tests-and-treatments/abortion/preparing/'], ["NHS: Abortion, what happens", 'https://www.nhs.uk/tests-and-treatments/abortion/what-happens/'], ["NHS: Abortion, recovery", 'https://www.nhs.uk/tests-and-treatments/abortion/recovery/'], ["NHS: Help and support with an abortion", 'https://www.nhs.uk/tests-and-treatments/abortion/support/'], ["Abortion Act 1967, section 1", 'https://www.legislation.gov.uk/ukpga/1967/87/section/1'], ["nidirect: Abortion services (Northern Ireland)", 'https://www.nidirect.gov.uk/articles/abortion-services'], ["Scottish Government: Early medical abortion at home, evaluation", 'https://gov.scot/publications/evaluation-telemedicine-early-medical-abortion-home-scotland/pages/5']],
  ec: [["NHS: Emergency contraception", 'https://www.nhs.uk/contraception/emergency-contraception/'], ["NHS: Where to get the emergency contraceptive pill", 'https://www.nhs.uk/contraception/methods-of-contraception/emergency-contraceptive-pill-morning-after-pill/where-to-get-it/']],
  contraception: [["NHS: Where to get contraception", 'https://www.nhs.uk/contraception/where-to-get-contraception/'], ["NHS: What is the contraceptive implant?", 'https://www.nhs.uk/contraception/methods-of-contraception/contraceptive-implant/what-is-it/']],
  c_implant: [["NHS: What is the contraceptive implant?", 'https://www.nhs.uk/contraception/methods-of-contraception/contraceptive-implant/what-is-it/']],
  c_patchring: [["NHS: Where to get contraception", 'https://www.nhs.uk/contraception/where-to-get-contraception/']],
  firsttime: [["NHS: Where to get contraception", 'https://www.nhs.uk/contraception/where-to-get-contraception/']],
  firstgyn: [["NHS: Find a sexual health clinic", 'https://www.nhs.uk/nhs-services/sexual-health-services/find-a-sexual-health-clinic/'], ["NHS: Where to get contraception", 'https://www.nhs.uk/contraception/where-to-get-contraception/']],
  infections: [["NHS: Chlamydia", 'https://www.nhs.uk/conditions/chlamydia/'], ["NHS: Find a sexual health clinic", 'https://www.nhs.uk/nhs-services/sexual-health-services/find-a-sexual-health-clinic/']],
  miscarriage: [["NHS: Miscarriage", 'https://www.nhs.uk/conditions/miscarriage/'], ["GOV.UK: Bereavement leave after a pregnancy loss", 'https://www.gov.uk/government/news/no-one-should-have-to-fight-for-time-to-grieve-new-rights-for-family-bereavement-and-pregnancy-loss'], ["GOV.UK: Statutory Sick Pay, fit notes", 'https://www.gov.uk/statutory-sick-pay/eligibility']],
  endometriosis: [["NHS: Endometriosis", 'https://www.nhs.uk/conditions/endometriosis/'], ["Endometriosis UK: Helpline", 'https://www.endometriosis-uk.org/helpline']],
  breast: [["NHS: Who breast screening is for", 'https://www.nhs.uk/tests-and-treatments/breast-screening-mammogram/who-breast-screening-is-for/'], ["NHS: How to check your breasts or chest", 'https://www.nhs.uk/tests-and-treatments/how-to-check-your-breasts-or-chest/']],
  pantypads: [["GOV.UK: VAT on period pants scrapped", 'https://www.gov.uk/government/news/vat-on-period-pants-scrapped'], ["Scottish Government: Free period products", 'https://www.gov.scot/policies/poverty-and-social-justice/access-to-free-period-products/']],
  help: [["NHS: Help for suicidal thoughts", 'https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/behaviours/help-for-suicidal-thoughts/'], ["GOV.UK: Domestic abuse, how to get help", 'https://www.gov.uk/guidance/domestic-abuse-how-to-get-help'], ["National Domestic Abuse Helpline", 'https://www.nationaldahelpline.org.uk/'], ["24/7 Rape and Sexual Abuse Support Line", 'https://247sexualabusesupport.org.uk/'], ["GOV.UK: Report child abuse", 'https://www.gov.uk/report-child-abuse']],
  preg_weeks: [
    ['NHS: Your antenatal care and appointments', 'https://www.nhs.uk/pregnancy/your-pregnancy-care/your-antenatal-care-and-appointments/'],
    ['NHS: Vaccinations in pregnancy', 'https://www.nhs.uk/pregnancy/keeping-well/vaccinations/'],
    ['NHS: Gestational diabetes', 'https://www.nhs.uk/conditions/gestational-diabetes/'],
    ['NHS: Get help with dental costs', 'https://www.nhs.uk/nhs-services/dentists/get-help-with-dental-costs/'],
    ['GOV.UK: Maternity leave', 'https://www.gov.uk/maternity-pay-leave/leave'],
    ['NHS: Ultrasound scans in pregnancy', 'https://www.nhs.uk/pregnancy/your-pregnancy-care/ultrasound-scans/'],
    ['NHS: RSV vaccine', 'https://www.nhs.uk/vaccinations/rsv-vaccine/'],
    VAC,
    ['NHS: Toxoplasmosis', 'https://www.nhs.uk/conditions/toxoplasmosis/'],
    ['NHS: Inducing labour', 'https://www.nhs.uk/pregnancy/labour-and-birth/signs-of-labour/inducing-labour/'],
  ],
  after_weeks: [
    ['National Records of Scotland: Registering a birth', 'https://www.nrscotland.gov.uk/registration/registering-a-birth'],
    ['GOV.UK: Register a birth', 'https://www.gov.uk/register-birth'],
    ['NHS: Services and support for parents', 'https://www.nhs.uk/baby/support-and-services/services-and-support-for-parents/'],
    CHECK,
    VAC,
    ["NHS: Your baby's first solid foods", 'https://www.nhs.uk/baby/weaning-and-feeding/babys-first-solid-foods/'],
    SAM,
  ],
};
export default s;

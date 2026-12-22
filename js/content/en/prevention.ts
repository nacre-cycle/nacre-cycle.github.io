// Examens de prévention et vaccins officiels, par pays (règles lues en décembre 2026 ; sources dans ../src/prevention.ts).
// Clé = langue de l'app, donc pays : fr France, en Angleterre (Royaume-Uni), es Espagne, pt Brésil, de Allemagne, it Italie.
// from / to : âges en années révolues ; to = 99 quand il n'y a pas de limite d'âge officielle.
// months : intervalle en mois entre deux examens ; null = une seule fois, ou pas de rythme fixe (« every » le dit).
export default [
    {
      id: `cervix`, t: `Cervical screening (HPV test)`, who: `People aged 25 to 64 who have a cervix`,
      every: `Every 5 years, sooner if HPV is found (in Northern Ireland, every 3 years from 25 to 49)`,
      why: `The test looks for HPV viruses, which can change the cells of the cervix.`, from: 25, to: 64, months: 60,
    },
    {
      id: `mammo`, t: `Breast screening mammogram`, who: `Women from 50 up to their 71st birthday`,
      every: `Every 3 years; the first invitation arrives between 50 and 53`,
      why: `It can find a breast cancer that is too small to feel.`, from: 50, to: 70, months: 36,
    },
    {
      id: `colon`, t: `Bowel cancer screening`, who: `Everyone aged 50 to 74; on request from 75`,
      every: `Every 2 years, with a kit sent in the post`,
      why: `The test looks for traces of blood in your poo, before any symptom.`, from: 50, to: 74, months: 24,
    },
    {
      id: `chlam`, t: `Chlamydia screening`, who: `People under 25 who have sex`,
      every: `Once a year, and with every new partner`,
      why: `This infection often gives few signs; free kits exist for under-25s.`, from: 16, to: 24, months: 12,
    },
    {
      id: `hiv`, t: `HIV test`, who: `Anyone who may have been exposed to the virus, and pregnant people`,
      every: `No fixed schedule: after a risk and with every pregnancy`,
      why: `Treatment started early protects your health and your partners; testing is available at sexual health clinics and at home.`, from: 16, to: 99, months: null,
    },
    {
      id: `hpv`, t: `Human papillomavirus (HPV) vaccine`, who: `All children aged 12 to 13; free catch-up until the 25th birthday (for boys: born after 1 September 2006)`,
      every: `Just once, offered at school`,
      why: `It lowers the risk of cervical cancer and other HPV-related cancers.`, from: 12, to: 24, months: null,
    },
    {
      id: `dt`, t: `Tetanus, diphtheria and polio booster`, who: `All teenagers, around age 14`,
      every: `Just once; afterwards, only for travel, an injury or a risky job`,
      why: `It completes the childhood vaccines for lasting protection.`, from: 13, to: 18, months: null,
    },
    {
      id: `pert`, t: `Whooping cough vaccine in pregnancy`, who: `Pregnant people`,
      every: `With every pregnancy, usually around 20 weeks (possible from 16, ideally before 32)`,
      why: `The antibodies pass to the baby and protect them until their own vaccines. A vaccine against bronchiolitis (RSV) is also offered from 28 weeks.`, from: 16, to: 50, months: null,
    },
    {
      id: `checkup`, t: `NHS Health Check, with blood pressure measurement`, who: `People aged 40 to 74 with no known heart disease, kidney disease or diabetes`,
      every: `Every 5 years`,
      why: `This free check estimates your risk of heart disease, stroke, diabetes and kidney disease; many pharmacies also measure blood pressure for free from age 40.`, from: 40, to: 74, months: 60,
    },
    {
      id: `dental`, t: `Dental check-up`, who: `All adults`,
      every: `Between 3 months and 2 years depending on the state of your teeth; every 2 years at the latest`,
      why: `A problem spotted early is simpler to treat.`, from: 18, to: 99, months: 24,
    },
];

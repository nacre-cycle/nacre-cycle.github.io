// Histoires du jour (0.99) : cartes courtes choisies selon le moment du cycle ou la situation.
// Une carte : [titre, texte, article lié (facultatif)]. Chaque texte reprend un article déjà sourcé.
export default {
  body: {
    period: [
      ["Why your belly tightens", `The womb contracts to shed its lining. Natural substances, prostaglandins, trigger these contractions: the more there are, the tighter it feels.`, 'painrelief'],
      ["A flow that changes every day", `The flow is often heavier in the first two days, then it eases. Brown or darker blood has simply stayed inside longer.`, 'heavy'],
      ["Hormones start low", `At the start of your period, oestrogen and progesterone are at their lowest. In the ovary, new follicles are already starting to grow.`, 'phases'],
      ["Your bowels join in", `The same substances that make the womb contract also act on the bowel. Looser poos during your period are common. Blood in your poo, or severe pain when you go, needs medical advice.`, 'pain'],
    ],
    follicular: [
      ["A follicle takes the lead", `Several follicles grow, then one pulls ahead. It is the one that will release the egg.`, 'phases'],
      ["The lining rebuilds", `Under the effect of oestrogen, the wall of the womb thickens again after your period.`, 'phases'],
      ["Changing discharge", `After your period, discharge is often scarce. It gradually becomes heavier and more slippery as ovulation approaches.`, 'discharge'],
      ["The part that varies", `When a cycle is longer or shorter, it is mostly this first part that changes in length. The part after ovulation varies less.`, 'late'],
    ],
    fertile: [
      ["Around ovulation", `The egg lives about a day, sperm up to five days. That is why the fertile window is about six days.`, 'phases'],
      ["Stretchier discharge", `Near ovulation, discharge can look like egg white: clear, slippery, and it stretches.`, 'discharge'],
      ["Pain on one side only", `Some people feel ovulation: discomfort on one side of the lower belly, for a few hours to two days. Severe or lasting pain needs medical advice.`, 'cysts'],
    ],
    luteal: [
      ["Progesterone takes over", `After ovulation, the empty follicle makes progesterone. Body temperature rises slightly until the next period.`, 'bbt'],
      ["More sensitive breasts", `In the second half of the cycle, breasts can swell and become tender, often on both sides. It usually goes away with your period.`, 'breastpain'],
      ["Signs before your period", `Bloating, tiredness, irritability: these signs are common in the days before your period, and stop soon after it starts.`, 'pms'],
      ["Skin changes too", `Many people see more spots just before or during their period.`, 'acne'],
    ],
    other: [
      ["What is a cycle?", `It starts on the first day of your period and ends the day before the next one. In adults, it most often lasts between 21 and 35 days. In the first years, it varies more.`, 'phases'],
      ["Your own rhythm", `A 28-day cycle is an average, not a rule. Many people have shorter or longer cycles.`, 'phases'],
    ],
    late: [
      ["A late period has many causes", `Pregnancy, stress, illness, travel, a change in weight, or a later ovulation. A pregnancy test is reliable from the first day of a late period. If it is negative and nothing comes, repeat it a few days later.`, 'late'],
      ["When to take stock", `If your period doesn't come for three months, or sooner if something worries you, talk to a doctor. If a pregnancy is possible and you have belly pain or are bleeding, see a doctor the same day.`, 'amenorrhea'],
    ],
    hormonal: [
      ["The break bleed", `With a pill, patch or ring, bleeding during the break comes from the drop in hormones. It isn't a true period.`, 'contraception'],
      ["Spotting at the start", `In the first months of hormonal contraception, small unexpected bleeds are common. If they last, talk about it.`, 'spotting'],
      ["Fewer periods, is that a problem?", `With some hormonal contraceptives, periods get lighter or stop. Blood doesn't build up: the lining simply stays thin. After a missed pill, or if in doubt, do a pregnancy test.`, 'c_hiud'],
    ],
    pregnancy: [
      ["The body is working hard", `During pregnancy, the heart beats faster and blood volume increases. There is a real reason you feel tired.`, 'preghealth'],
      ["Needing to pee often", `It is common at the start and at the end of pregnancy. Burning when you pee, however, needs quick medical advice.`, 'cystitis'],
    ],
    postpartum: [
      ["The body takes its time", `The womb takes several weeks to get back to its size. No rush for the rest. Fever, increasing bleeding or a swollen leg: call the same day.`, 'postbody'],
      ["Ovulation before periods", `A new pregnancy is possible from three weeks after the birth, even without periods.`, 'postpartum'],
    ],
    perimenopause: [
      ["Cycles that shift", `In the perimenopause, ovulation becomes irregular. Cycles get shorter, get longer, then spread out.`, 'peri'],
      ["Where hot flushes come from", `The drop in oestrogen upsets the body's thermostat: it thinks it is too hot and reacts.`, 'hotflashes'],
    ],
    hormone: [
      ["Bleeding that spreads out", `With testosterone, periods often stop after a few months. Bleeding that returns after a long break needs medical advice.`, 'hormone'],
      ["It is not contraception", `Even without periods, testosterone doesn't always stop ovulation. A pregnancy remains possible.`, 'hormone'],
    ],
  },
  tips: {
    period: [
      ["Heat", `A hot water bottle on your lower belly or back helps many people. Keep a cloth between your skin and the heat source.`, 'painrelief'],
      ["Move a little", `Walking, stretching, dancing in the living room: moving during your period is possible and can reduce cramps.`, 'sport'],
      ["Change it in time", `Change your tampon every 4 to 6 hours at most. At night, prefer a pad or period pants.`, 'tampon'],
      ["Don't grit your teeth", `Pain that stops you living your day is not something you have to go through. Solutions exist, talk about it.`, 'pain'],
    ],
    follicular: [
      ["A good time to take stock", `Look back at your last cycle: what do you notice? Two minutes in the history is enough.`, ''],
      ["Restock", `Products, your usual painkiller, spare underwear: stock up now on what you ran out of last time.`, 'protections'],
      ["Getting to know your breasts", `A few days after your period, breasts are less tender. In adulthood, it is a good moment to check them. A change that stays should be shown to a doctor.`, 'breast'],
    ],
    fertile: [
      ["An estimate, not a certainty", `Nacre's fertile window is calculated. It doesn't replace contraception.`, 'c_natural'],
      ["Drink when you are thirsty", `No magic amount needed: clear urine is a good guide.`, ''],
    ],
    luteal: [
      ["A cool bedroom", `Body temperature is a little higher at the end of the cycle. Airing the bedroom can help you sleep better.`, 'sleep'],
      ["Lighten your diary", `If you know your hard days, keep a little room that week.`, 'pms'],
      ["Eat regularly", `Sugar cravings are common before your period. Regular meals help avoid big dips.`, 'food'],
      ["Pack your bag", `A product and a change in your bag: if your period comes early, you have what you need.`, 'protections'],
    ],
    other: [
      ["Log little, but log", `The first day of your period is the most useful information. The rest is a bonus.`, ''],
      ["A small calm moment", `Breathe in for four seconds, out for six. Three minutes is enough to release a little tension.`, 'stress'],
    ],
    late: [
      ["Take a breath", `A cycle off by a few days is very common. If a pregnancy is possible, a test answers the question quickly.`, 'late'],
    ],
    hormonal: [
      ["Always at the same time", `If you take a pill, link it to a daily habit, like brushing your teeth. Missed pills become rarer.`, 'missedpill'],
      ["An effect bothering you?", `Log it for a few weeks. With dates, it is easier to discuss a change.`, 'c_effects'],
    ],
    pregnancy: [
      ["Eat little and often", `Small amounts more often: it helps with nausea early on, and with heartburn later.`, 'nausea'],
      ["Before any medicine", `Ask for advice before taking anything, even without a prescription, even a herb. And don't stop a usual treatment without advice.`, 'earlypreg'],
    ],
    postpartum: [
      ["Ask for help", `A meal, an errand, an hour of sleep: accept what is offered to you, and ask for what you need.`, 'postpartum'],
      ["Pelvic floor first", `Wait for the advice of the person looking after you before going back to running, jumping or other high-impact sport.`, 'postbody'],
    ],
    perimenopause: [
      ["Layers that are easy to take off", `Several thin garments rather than one big jumper: simpler when a hot flush comes.`, 'hotflashes'],
      ["Move for your bones", `Walking, dancing or stairs make bones work, and they need it from this age.`, 'bones'],
    ],
    hormone: [
      ["Log even small spots", `A date and a length are enough. It helps the team looking after you adjust the treatment.`, 'hormone'],
    ],
  },
  facts: [
    ["Period blood is not just blood", `It also contains pieces of the womb lining and secretions from the vagina.`, 'heavy'],
    ["A few tablespoons", `Over the whole length of a period, you usually lose the equivalent of one to five tablespoons of blood.`, 'heavy'],
    ["The vagina cleans itself", `Discharge does this job. Water is enough for the outside, and nothing is needed on the inside.`, 'hygiene'],
    ["Cycles move with age", `They are more variable in the first years, more regular afterwards, then variable again before the menopause.`, 'phases'],
    ["Sport remains possible during your period", `Walking, swimming, running: you can move if you feel like it. It can even ease cramps.`, 'sport'],
    ["You can go swimming", `With a tampon, a cup or period swimwear, the pool and the sea remain possible during your period.`, 'swim'],
    ["Periods don't really sync up", `The idea is very widespread, but most studies don't confirm it: cycles of different lengths simply overlap at times.`, 'phases'],
    ["The moon and periods", `A cycle lasts roughly as long as a lunar month. Small studies saw a passing link in some people, but nothing proves that the moon triggers periods.`, 'phases'],
    ["You don't have to be brave about pain", `Endometriosis affects about one in ten people who menstruate, and it still often takes years to be recognised. If pain stops you doing things, talk to a doctor.`, 'endometriosis'],
    ["There is no exact age for the menopause", `It comes on average around 51, with big differences from one person to another.`, 'menopause'],
    ["One side at a time", `In general, just one ovary releases an egg each cycle. They don't always take turns.`, 'phases'],
    ["The HPV vaccine really protects", `It protects against the viruses responsible for most cancers of the cervix. Screening remains useful afterwards, from age 25 in the UK.`, 'hpv'],
  ],
  ask: {
    period: ["How is your flow today?", "Do you have pain anywhere?"],
    follicular: ["How is your energy today?", "Did you sleep well?"],
    fertile: ["Do you feel a change today?", "How is your mood?"],
    luteal: ["How are you feeling today?", "Any signs before your period?"],
    other: ["How are you feeling today?"],
  },
};

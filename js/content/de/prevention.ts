// Offizielle Vorsorgeuntersuchungen und Impfungen für Deutschland (Regeln gelesen im Dezember 2026).
// from / to: Alter in vollendeten Jahren; to = 99, wenn es keine offizielle Altersgrenze gibt.
// months: Abstand in Monaten zwischen zwei Untersuchungen; null = einmalig oder ohne festen Rhythmus.
export default [
  {
    id: `cervix20`, t: `Früherkennung am Gebärmutterhals (Abstrich)`, who: `Personen von 20 bis 34 Jahren, die einen Gebärmutterhals haben`,
    every: `Jedes Jahr`,
    why: `Der Abstrich erkennt auffällige Zellen, bevor sie zu Krebs werden.`, from: 20, to: 34, months: 12,
  },
  {
    id: `cervix35`, t: `Früherkennung am Gebärmutterhals (Abstrich und HPV-Test)`, who: `Personen ab 35 Jahren, die einen Gebärmutterhals haben`,
    every: `Alle 3 Jahre`,
    why: `Beide Tests zusammen suchen nach auffälligen Zellen und HPV-Viren.`, from: 35, to: 99, months: 36,
  },
  {
    id: `breastexam`, t: `Brustuntersuchung durch eine Ärztin oder einen Arzt`, who: `Frauen ab 30 Jahren`,
    every: `Jedes Jahr`,
    why: `Das Abtasten von Brüsten und Achseln gehört zur übernommenen Früherkennung.`, from: 30, to: 99, months: 12,
  },
  {
    id: `mammo`, t: `Mammographie zur Früherkennung`, who: `Frauen von 50 bis 75 Jahren; ab 45 Jahren ab August 2027 (geplantes Datum)`,
    every: `Alle 2 Jahre, auf Einladung`,
    why: `Sie kann einen Brustkrebs früh finden, wenn er besser behandelbar ist; sie hat auch Grenzen, die man mit einer Ärztin oder einem Arzt besprechen sollte.`, from: 50, to: 75, months: 24,
  },
  {
    id: `colon`, t: `Früherkennung von Darmkrebs`, who: `Alle ab 50 Jahren`,
    every: `Ein Stuhltest alle 2 Jahre, oder zwei Darmspiegelungen im Abstand von 10 Jahren`,
    why: `Die Früherkennung kann Polypen finden, die man entfernt, bevor sie zu Krebs werden.`, from: 50, to: 99, months: 24,
  },
  {
    id: `chlam`, t: `Test auf Chlamydien`, who: `Frauen bis zu ihrem 25. Geburtstag, die schon Sex hatten`,
    every: `Einmal pro Jahr`,
    why: `Diese Infektion bleibt oft unbemerkt und kann die Fruchtbarkeit schädigen; der Test wird übernommen.`, from: 14, to: 24, months: 12,
  },
  {
    id: `hiv`, t: `HIV-Test`, who: `Alle, die dem Virus ausgesetzt gewesen sein könnten`,
    every: `Kein fester Rhythmus: nach einer Risikosituation oder auf Wunsch`,
    why: `Eine früh begonnene Behandlung schützt die Gesundheit und die Partner; der Test ist in den Gesundheitsämtern anonym.`, from: 14, to: 99, months: null,
  },
  {
    id: `hpv`, t: `Impfung gegen Papillomviren (HPV)`, who: `Alle Kinder von 9 bis 14 Jahren; Nachholen bis zum 18. Geburtstag`,
    every: `Nur einmal: 2 Dosen von 9 bis 14 Jahren, 3 Dosen ab 15 Jahren`,
    why: `Sie schützt vor den Viren, die für die meisten Gebärmutterhalskrebse verantwortlich sind, vor allem, wenn sie früh erfolgt.`, from: 9, to: 17, months: null,
  },
  {
    id: `dt`, t: `Auffrischung gegen Tetanus und Diphtherie`, who: `Alle Erwachsenen`,
    every: `Alle 10 Jahre, einmal zusammen mit Keuchhusten`,
    why: `Der Schutz dieser Impfungen lässt mit der Zeit nach.`, from: 18, to: 99, months: 120,
  },
  {
    id: `pert`, t: `Impfung gegen Keuchhusten in der Schwangerschaft`, who: `Schwangere`,
    every: `Bei jeder Schwangerschaft, zu Beginn des 3. Trimesters (ab 28 Wochen), früher bei Risiko einer Frühgeburt`,
    why: `Die Antikörper gehen auf das Baby über und schützen es in seinen ersten Monaten.`, from: 16, to: 50, months: null,
  },
  {
    id: `checkup18`, t: `Gesundheits-Check-up, mit Blutdruckmessung`, who: `Personen von 18 bis 34 Jahren`,
    every: `Nur einmal`,
    why: `Er sucht nach Risiken für Herz-, Nierenerkrankungen und Diabetes und prüft die Impfungen.`, from: 18, to: 34, months: null,
  },
  {
    id: `checkup35`, t: `Gesundheits-Check-up, mit Blutdruckmessung`, who: `Alle ab 35 Jahren`,
    every: `Alle 3 Jahre`,
    why: `Er sucht nach Risiken für Herz-, Nierenerkrankungen und Diabetes, mit Blutuntersuchung und Urinanalyse.`, from: 35, to: 99, months: 36,
  },
  {
    id: `skin`, t: `Früherkennung von Hautkrebs`, who: `Alle ab 35 Jahren`,
    every: `Alle 2 Jahre (Programm wird derzeit neu bewertet)`,
    why: `Eine Untersuchung der gesamten Haut kann einen verdächtigen Fleck früh erkennen.`, from: 35, to: 99, months: 24,
  },
];

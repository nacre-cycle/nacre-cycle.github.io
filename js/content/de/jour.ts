// Geschichten des Tages (0.99): kurze Karten, gewählt nach Zyklusphase oder Situation.
// Eine Karte: [Titel, Text, verknüpfter Artikel (optional)]. Jeder Text greift einen bereits belegten Artikel auf.
export default {
  body: {
    period: [
      ['Warum sich der Bauch zusammenzieht', `Die Gebärmutter zieht sich zusammen, um ihre Schleimhaut abzustoßen. Natürliche Stoffe, die Prostaglandine, lösen diese Kontraktionen aus: Je mehr es davon gibt, desto stärker zieht es.`, 'painrelief'],
      ['Eine Blutung, die sich täglich ändert', `Die Blutung ist oft an den ersten zwei Tagen stärker und lässt dann nach. Braunes oder dunkleres Blut war einfach länger im Inneren.`, 'heavy'],
      ['Die Hormone starten ganz unten', `Zu Beginn der Periode sind Östrogen und Progesteron am niedrigsten. Im Eierstock beginnen schon neue Follikel zu wachsen.`, 'phases'],
      ['Auch die Verdauung macht mit', `Dieselben Stoffe, die die Gebärmutter zusammenziehen, wirken auch auf den Darm. Weicherer Stuhl während der Periode ist häufig. Blut im Stuhl oder starke Schmerzen beim Stuhlgang verlangen ärztlichen Rat.`, 'pain'],
    ],
    follicular: [
      ['Ein Follikel übernimmt die Führung', `Mehrere Follikel wachsen, dann gewinnt einer einen Vorsprung. Er wird die Eizelle freigeben.`, 'phases'],
      ['Die Schleimhaut baut sich neu auf', `Unter dem Einfluss der Östrogene wird die Gebärmutterwand nach der Periode wieder dicker.`, 'phases'],
      ['Ein sich wandelnder Ausfluss', `Nach der Periode ist der Ausfluss oft spärlich. Kurz vor dem Eisprung wird er nach und nach reichlicher und glitschiger.`, 'discharge'],
      ['Diese Phase lässt deinen Zyklus schwanken', `Wenn ein Zyklus länger oder kürzer ist, ändert sich vor allem dieser erste Teil in der Dauer. Der Teil nach dem Eisprung schwankt weniger.`, 'late'],
    ],
    fertile: [
      ['Rund um den Eisprung', `Die Eizelle lebt etwa einen Tag, Spermien bis zu fünf Tage. Deshalb umfasst das fruchtbare Fenster etwa sechs Tage.`, 'phases'],
      ['Dehnbarerer Ausfluss', `Nahe am Eisprung kann der Ausfluss wie rohes Eiweiß aussehen: klar, glitschig, er lässt sich ziehen.`, 'discharge'],
      ['Ein Schmerz auf nur einer Seite', `Manche spüren den Eisprung: ein Unbehagen auf einer Seite des Unterbauchs, für einige Stunden bis zwei Tage. Ein starker oder anhaltender Schmerz verdient ärztlichen Rat.`, 'cysts'],
    ],
    luteal: [
      ['Das Progesteron übernimmt', `Nach dem Eisprung bildet der leere Follikel Progesteron. Die Körpertemperatur steigt leicht bis zur nächsten Periode.`, 'bbt'],
      ['Empfindlichere Brüste', `In der zweiten Zyklushälfte können die Brüste anschwellen und empfindlich werden, oft auf beiden Seiten. Das vergeht in der Regel mit der Periode.`, 'breastpain'],
      ['Vor der Periode meldet sich der Körper', `Blähungen, Müdigkeit, Reizbarkeit: Diese Anzeichen sind in den Tagen vor der Periode häufig und hören kurz nach ihrem Beginn auf.`, 'pms'],
      ['Auch die Haut verändert sich', `Viele bekommen kurz vor oder während der Periode mehr Pickel.`, 'acne'],
    ],
    other: [
      ['Was ist ein Zyklus?', `Er beginnt am ersten Tag der Periode und endet am Tag vor der nächsten. Bei Erwachsenen dauert er meist zwischen 21 und 35 Tagen. In den ersten Jahren schwankt er stärker.`, 'phases'],
      ['Dein eigener Rhythmus', `Ein 28-Tage-Zyklus ist ein Durchschnitt, keine Regel. Viele haben kürzere oder längere Zyklen.`, 'phases'],
    ],
    late: [
      ['Eine Verspätung hat viele Ursachen', `Schwangerschaft, Stress, Krankheit, Reise, Gewichtsveränderung oder ein späterer Eisprung. Ein Schwangerschaftstest ist ab dem ersten Tag der Verspätung zuverlässig. Ist er negativ und es kommt nichts, wiederhole ihn ein paar Tage später.`, 'late'],
      ['Wann du nachfragen solltest', `Wenn deine Periode drei Monate lang ausbleibt, oder früher, wenn dich etwas beunruhigt, sprich mit einer Ärztin oder einem Arzt. Wenn eine Schwangerschaft möglich ist und du Bauchschmerzen hast oder blutest, geh noch am selben Tag zur Ärztin oder zum Arzt.`, 'amenorrhea'],
    ],
    hormonal: [
      ['Die Blutung in der Pause', `Bei einer Pille, einem Pflaster oder einem Ring kommt die Blutung in der Pause vom Absinken der Hormone. Es ist keine Periode im strengen Sinn.`, 'contraception'],
      ['Schmierblutungen am Anfang', `In den ersten Monaten einer hormonellen Verhütung sind kleine unerwartete Blutungen häufig. Wenn sie anhalten, sprich darüber.`, 'spotting'],
      ['Weniger Periode, ist das ein Problem?', `Bei manchen hormonellen Verhütungen wird die Periode schwächer oder bleibt aus. Das Blut staut sich nicht an: Die Schleimhaut bleibt einfach dünn. Nach einer vergessenen Pille oder bei Zweifel mach einen Schwangerschaftstest.`, 'c_hiud'],
    ],
    pregnancy: [
      ['Der Körper leistet viel', `In der Schwangerschaft schlägt das Herz schneller und die Blutmenge nimmt zu. Die Müdigkeit hat einen echten Grund.`, 'preghealth'],
      ['Häufiger Harndrang', `Das ist am Anfang und am Ende der Schwangerschaft häufig. Brennen beim Wasserlassen verlangt dagegen schnell ärztlichen Rat.`, 'cystitis'],
    ],
    postpartum: [
      ['Der Körper nimmt sich Zeit', `Die Gebärmutter braucht mehrere Wochen, um ihre Größe wiederzufinden. Beim Rest eilt nichts. Fieber, zunehmende Blutungen oder ein geschwollenes Bein: Ruf noch am selben Tag an.`, 'postbody'],
      ['Der Eisprung vor der Periode', `Eine neue Schwangerschaft ist schon drei Wochen nach der Geburt möglich, auch ohne Periode.`, 'postpartum'],
    ],
    perimenopause: [
      ['Zyklen, die sich verschieben', `In der Perimenopause wird der Eisprung unregelmäßig. Die Zyklen werden kürzer, länger und dann seltener.`, 'peri'],
      ['Woher die Hitzewallungen kommen', `Das Absinken der Östrogene bringt den Thermostat des Körpers durcheinander: Er hält sich für zu warm und reagiert.`, 'hotflashes'],
    ],
    hormone: [
      ['Blutungen, die seltener werden', `Mit Testosteron bleibt die Periode oft nach einigen Monaten aus. Eine Blutung, die nach langer Pause wiederkommt, verdient ärztlichen Rat.`, 'hormone'],
      ['Das ist keine Verhütung', `Auch ohne Periode verhindert Testosteron nicht immer den Eisprung. Eine Schwangerschaft bleibt möglich.`, 'hormone'],
    ],
  },
  tips: {
    period: [
      ['Wärme', `Eine Wärmflasche auf Unterbauch oder Rücken lindert bei vielen die Beschwerden. Lass ein Tuch zwischen Haut und Wärmequelle.`, 'painrelief'],
      ['Ein wenig bewegen', `Gehen, dehnen, im Wohnzimmer tanzen: Bewegung während der Periode ist möglich und kann Krämpfe verringern.`, 'sport'],
      ['Rechtzeitig wechseln', `Wechsle den Tampon spätestens alle 4 bis 6 Stunden. Nachts nimm lieber eine Binde oder eine Periodenunterhose.`, 'tampon'],
      ['Beiß nicht die Zähne zusammen', `Ein Schmerz, der dir den Tag verdirbt, gehört nicht einfach dazu. Es gibt Lösungen, sprich darüber.`, 'pain'],
    ],
    follicular: [
      ['Ein guter Moment für einen Rückblick', `Sieh dir deinen letzten Zyklus an: Was ist wiedergekommen? Zwei Minuten genügen, im Verlauf.`, ''],
      ['Füll deinen Vorrat auf', `Periodenprodukte, gewohntes Schmerzmittel, Wechselunterhose: Bereite jetzt vor, was dir letztes Mal gefehlt hat.`, 'protections'],
      ['Lern deine Brüste kennen', `Einige Tage nach der Periode sind die Brüste weniger empfindlich. Im Erwachsenenalter ist das der richtige Moment, sie zu beobachten. Eine Veränderung, die bleibt, zeigst du einer Ärztin oder einem Arzt.`, 'breast'],
    ],
    fertile: [
      ['Eine Schätzung, keine Gewissheit', `Das fruchtbare Fenster von Nacre ist berechnet. Es ersetzt keine Verhütung.`, 'c_natural'],
      ['Trink, wenn du Durst hast', `Eine magische Menge brauchst du nicht: Klarer Urin ist ein guter Anhaltspunkt.`, ''],
    ],
    luteal: [
      ['Ein kühles Schlafzimmer', `Die Körpertemperatur ist am Zyklusende etwas höher. Das Schlafzimmer zu lüften kann helfen, besser zu schlafen.`, 'sleep'],
      ['Den Terminkalender entlasten', `Wenn du deine schweren Tage kennst, lass dir in dieser Woche etwas Platz.`, 'pms'],
      ['Regelmäßig essen', `Heißhunger auf Süßes ist vor der Periode häufig. Regelmäßige Mahlzeiten helfen, große Löcher zu vermeiden.`, 'food'],
      ['Pack deine Tasche', `Ein Periodenprodukt und etwas zum Wechseln in der Tasche: Falls die Periode früher kommt, hast du, was du brauchst.`, 'protections'],
    ],
    other: [
      ['Wenig notieren, aber notieren', `Der erste Tag der Periode ist die nützlichste Information. Der Rest ist ein Bonus.`, ''],
      ['Ein kleiner ruhiger Moment', `Atme vier Sekunden ein, sechs Sekunden aus. Drei Minuten genügen, um die Anspannung etwas zu lösen.`, 'stress'],
    ],
    late: [
      ['Atme durch', `Ein um einige Tage verschobener Zyklus ist sehr häufig. Wenn eine Schwangerschaft möglich ist, beantwortet ein Test die Frage schnell.`, 'late'],
    ],
    hormonal: [
      ['Immer zur gleichen Uhrzeit', `Wenn du eine Pille nimmst, verbinde sie mit einer täglichen Handlung, etwa dem Zähneputzen. Vergessen wird so seltener.`, 'missedpill'],
      ['Stört dich eine Wirkung?', `Notiere sie einige Wochen lang. Mit Daten lässt sich eine Änderung leichter besprechen.`, 'c_effects'],
    ],
    pregnancy: [
      ['Mahlzeiten aufteilen', `Kleine Mengen, dafür öfter: Das hilft bei der Übelkeit am Anfang wie beim Sodbrennen am Ende.`, 'nausea'],
      ['Vor jedem Medikament', `Frag um Rat, bevor du irgendetwas nimmst, auch ohne Rezept, auch eine Pflanze. Und setz eine gewohnte Behandlung nicht ohne Rat ab.`, 'earlypreg'],
    ],
    postpartum: [
      ['Um Hilfe bitten', `Eine Mahlzeit, ein Einkauf, eine Stunde Schlaf: Nimm an, was man dir anbietet, und sag, was dir fehlt.`, 'postpartum'],
      ['Zuerst der Beckenboden', `Warte auf den Rat der Person, die dich betreut, bevor du wieder einen Sport mit Erschütterungen machst.`, 'postbody'],
    ],
    perimenopause: [
      ['Leicht auszuziehende Schichten', `Mehrere dünne Kleidungsstücke statt eines dicken Pullovers: einfacher, wenn eine Hitzewallung kommt.`, 'hotflashes'],
      ['Bewegen für die Knochen', `Gehen, Tanzen oder Treppensteigen fordern die Knochen, die das ab diesem Alter brauchen.`, 'bones'],
    ],
    hormone: [
      ['Notiere auch kleine Schmierblutungen', `Ein Datum und eine Dauer genügen. Das hilft dem Team, das dich betreut, die Behandlung anzupassen.`, 'hormone'],
    ],
  },
  facts: [
    ['Periodenblut ist nicht nur Blut', `Es enthält auch Stücke der Gebärmutterschleimhaut und Sekrete der Scheide.`, 'heavy'],
    ['Ein paar Esslöffel', `Während der ganzen Periode verliert man in der Regel ein bis fünf Esslöffel Blut.`, 'heavy'],
    ['Die Scheide reinigt sich selbst', `Der Ausfluss übernimmt diese Arbeit. Wasser genügt für außen, und innen ist nichts nötig.`, 'hygiene'],
    ['Zyklen verändern sich mit dem Alter', `Sie schwanken in den ersten Jahren stärker, sind danach regelmäßiger und schwanken vor der Menopause wieder.`, 'phases'],
    ['Sport bleibt während der Periode möglich', `Gehen, Schwimmen, Laufen: Du kannst dich bewegen, wenn du Lust hast. Das kann sogar Krämpfe lindern.`, 'sport'],
    ['Man kann baden', `Mit einem Tampon, einer Tasse oder einem Perioden-Badeanzug sind Schwimmbad und Meer während der Periode weiter möglich.`, 'swim'],
    ['Perioden synchronisieren sich nicht wirklich', `Die Vorstellung ist sehr verbreitet, aber die meisten Studien bestätigen sie nicht: Zyklen unterschiedlicher Länge überschneiden sich einfach irgendwann.`, 'phases'],
    ['Der Mond und die Periode', `Ein Zyklus dauert etwa so lang wie ein Mondmonat. Kleine Studien sahen bei manchen einen vorübergehenden Zusammenhang, aber nichts beweist, dass der Mond die Periode auslöst.`, 'phases'],
    ['Schmerzen muss man nicht tapfer aushalten', `Endometriose betrifft etwa eine von zehn menstruierenden Personen, und es dauert oft noch Jahre, sie zu erkennen. Ein Schmerz, der dich stoppt, verdient ärztlichen Rat.`, 'endometriosis'],
    ['Kein genaues Alter für die Menopause', `Sie kommt im Schnitt mit etwa 51, mit großen Unterschieden von Person zu Person.`, 'menopause'],
    ['Immer nur eine Seite', `In der Regel gibt nur ein Eierstock pro Zyklus eine Eizelle frei. Der Wechsel ist nicht immer regelmäßig.`, 'phases'],
    ['Die HPV-Impfung schützt wirklich', `Sie schützt vor den Viren, die für die meisten Gebärmutterhalskrebse verantwortlich sind. Die Früherkennung bleibt danach nützlich, in Deutschland ab 20.`, 'hpv'],
  ],
  ask: {
    period: ['Wie ist deine Blutung heute?', 'Tut dir irgendwo etwas weh?'],
    follicular: ['Wie ist deine Energie heute?', 'Hast du gut geschlafen?'],
    fertile: ['Spürst du heute eine Veränderung?', 'Wie ist deine Stimmung?'],
    luteal: ['Wie fühlst du dich heute?', 'Anzeichen vor deiner Periode?'],
    other: ['Wie fühlst du dich heute?'],
  },
};

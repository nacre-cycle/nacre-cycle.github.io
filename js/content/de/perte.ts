// Nach dem Ende einer Schwangerschaft (Fehlgeburt, nicht intakte Schwangerschaft, Abbruch), Schritt für Schritt, und fertige Nachrichten.
// Quellen in ../src/perte.ts und ../src/x_de.ts. from / to: Tage seit dem Ende der Schwangerschaft, Grenzen eingeschlossen, ohne Lücke; der letzte Schritt hat kein Ende (9999).
// Keine Reaktion wird vorausgesetzt: weder Traurigkeit noch Erleichterung noch der Wunsch nach einer neuen Schwangerschaft.
export default {
  steps: [
    {
      from: 0, to: 6, t: `Die ersten Tage`,
      body: `Blutungen, zuerst wie bei einer starken Periode, dann leichter, und einige Tage lang Krämpfe: Damit ist zu rechnen. Nimm am Anfang lieber Binden als Tampon oder Tasse: So siehst du, wie viel du blutest. Nach etwa 16 Schwangerschaftswochen können die Brüste anschwellen und es kann Milch kommen, oft zwischen dem 2. und dem 5. Tag.`,
      mood: `Traurigkeit, Erleichterung, Leere, Wut oder nichts Bestimmtes: Alle Reaktionen kommen vor, und sie können sich im Lauf des Tages ändern. Eine Fehlgeburt ist nicht deine Schuld. Wenn du dich entschieden hast, diese Schwangerschaft zu beenden, musst du dich nicht rechtfertigen. Wenn du daran denkst zu sterben, warte nicht: Ruf die TelefonSeelsorge an, 0800 111 0 111, Tag und Nacht.`,
      do: `Frag bald, welches Schmerzmittel für dich passt und ob du wegen deines Rhesusfaktors eine Spritze brauchst. Wenn Milch kommt, helfen Kühlen und ein BH, der gut hält; es gibt auch ein Medikament. Du kannst dich krankschreiben lassen. In Deutschland hast du nach einer Fehlgeburt ab der 13. Schwangerschaftswoche Anspruch auf Mutterschutz: 2 Wochen, ab der 17. Woche 6, ab der 20. Woche 8. Ob du ihn nutzt, entscheidest du. Frag in der Praxis nach der Bescheinigung.`,
      watch: `Eine Binde, die in weniger als einer Stunde voll ist, starke Bauchschmerzen, ein Schmerz an der Schulterspitze oder in der Brust, Atemnot, ein Schwächeanfall, Fieber oder übel riechender Ausfluss: Ruf die 112 an. Bei einem geschwollenen, schmerzenden Bein oder wenn dir etwas anderes Sorgen macht, ruf noch am selben Tag das Team an, das dich betreut. Nach einem Abbruch gilt zuerst, was in deinen schriftlichen Hinweisen steht.`,
    },
    {
      from: 7, to: 13, t: `Die zweite Woche`,
      body: `Die Blutung wird schwächer und oft bräunlich. Nach einer Fehlgeburt dauert sie meist ein bis zwei Wochen, manchmal drei; nach einem Abbruch einige Tage bis zwei Wochen, leichte Blutungen auch bis zu vier Wochen. Übelkeit und empfindliche Brüste verschwinden nach und nach. Ein Schwangerschaftstest kann noch positiv sein: Das Hormon braucht Zeit, bis es abgebaut ist.`,
      mood: `Die Stimmung kann gerade jetzt sinken, wenn die Termine aufhören und die anderen zur Tagesordnung übergehen. Es kann dir auch gut gehen, und das nimmt dem, was du erlebt hast, nichts weg. Deine Partnerin oder dein Partner erlebt das vielleicht anders oder zu einem anderen Zeitpunkt. Wenn du daran denkst zu sterben, warte nicht: Ruf die TelefonSeelsorge an, 0800 111 0 111, Tag und Nacht.`,
      do: `Wann wieder Sex mit Eindringen? Nach einer frühen Fehlgeburt ist Warten laut deutscher Leitlinie nicht nötig. Manche Praxen raten trotzdem zu etwa zwei Wochen und bis die Blutung aufgehört hat. Frag, was für dich gilt, auch nach einem Abbruch. Eine Schwangerschaft ist sehr schnell möglich, noch vor der nächsten Periode. Wenn du keine möchtest, frag, mit welcher Verhütung du sofort anfangen kannst. Nach einem Abbruch mit Medikamenten ist die Kontrolle meist nach 1 bis 2 Wochen.`,
      watch: `Wenn du dich nach einer Woche noch schwanger fühlst, wenn Schmerzen oder Blutungen nicht schwächer werden oder ein Bein geschwollen ist und wehtut, ruf noch am selben Tag das Team an, das dich betreut. Eine Binde, die in weniger als einer Stunde voll ist, starke Schmerzen, ein Schmerz an der Schulterspitze oder in der Brust, Atemnot, ein Schwächeanfall, Fieber oder übel riechender Ausfluss: Ruf die 112 an.`,
    },
    {
      from: 14, to: 27, t: `Um die dritte Woche`,
      body: `Die Blutung hört oft in dieser Zeit auf. Die Müdigkeit kann bleiben, vor allem wenn du viel Blut verloren hast oder schlecht schläfst. Nach einer weiter fortgeschrittenen Schwangerschaft kann es mehrere Wochen dauern, bis keine Milch mehr kommt. Außer du möchtest abpumpen, leere die Brüste möglichst nicht: Das regt die Milchbildung wieder an. Wenn sie zu sehr spannen, frag eine Hebamme. Auch nach einer Fehlgeburt hast du in Deutschland Anspruch auf ihre Hilfe.`,
      mood: `Es gibt keine Frist, bis es dir besser gehen muss. Ein Babybauch oder ein Kinderwagen auf der Straße kann ganz plötzlich wehtun. Wenn die Stimmung seit mehr als zwei Wochen im Keller ist oder du nicht mehr schläfst, sprich mit einer Ärztin oder einem Arzt. Wenn du daran denkst zu sterben, warte nicht: Ruf die TelefonSeelsorge an, 0800 111 0 111, Tag und Nacht.`,
      do: `Geh zur vorgesehenen Kontrolle: Nach einem operativen Abbruch ist sie meist nach 2 bis 3 Wochen. Wenn du die Kontrolle nach einem Abbruch mit Medikamenten verpasst hast, hol sie jetzt nach. Wenn man dir zu einem Schwangerschaftstest geraten hat, mach ihn an dem Tag, den man dir genannt hat. Sex ist wieder möglich, wenn die Blutung aufgehört hat und du Lust darauf hast. Nichts drängt, und du kannst deine Meinung ändern.`,
      watch: `Ein Test, der nach drei Wochen noch positiv ist, Blutungen, die anhalten, eine rote, schmerzende Brust oder ein geschwollenes, schmerzendes Bein: Ruf noch am selben Tag das Team an, das dich betreut. Eine Binde, die in weniger als einer Stunde voll ist, starke Schmerzen, ein Schmerz an der Schulterspitze oder in der Brust, Atemnot, ein Schwächeanfall, Fieber oder übel riechender Ausfluss: Ruf die 112 an.`,
    },
    {
      from: 28, to: 41, t: `Die Periode kommt bald zurück`,
      body: `Die Periode kommt meist nach 4 bis 6 Wochen zurück, manchmal erst nach 8. Mit einer hormonellen Verhütung kann sie anders sein oder ausbleiben. Wenn sie wieder da ist, kannst du Tampon oder Tasse wie gewohnt benutzen, außer das Team, das dich betreut, rät dir davon ab.`,
      mood: `Wieder Blut zu sehen kann Erinnerungen wecken oder beruhigen oder beides. In einer Beziehung möchte vielleicht eine Person darüber reden und die andere nicht. Ihr könnt euch einen kurzen Moment dafür aussuchen, ohne euch einig werden zu müssen. Wenn du daran denkst zu sterben, warte nicht: Ruf die TelefonSeelsorge an, 0800 111 0 111, Tag und Nacht.`,
      do: `Trag den ersten Tag der Periode in Nacre ein: Ab da zählen deine Zyklen neu. Wenn dich die Arbeit belastet, frag, was man anpassen kann, oder hol dir noch einmal ärztlichen Rat, wenn du keine Kraft hast hinzugehen. Du musst im Kollegium niemandem den Grund sagen.`,
      watch: `Ein Schwangerschaftstest, der noch positiv ist, muss abgeklärt werden: Ruf noch am selben Tag das Team an, das dich betreut. Das gilt auch für ein geschwollenes, schmerzendes Bein. Eine Binde, die in weniger als einer Stunde voll ist, starke Bauchschmerzen, ein Schmerz an der Schulterspitze oder in der Brust, Atemnot, ein Schwächeanfall, Fieber oder übel riechender Ausfluss: Ruf die 112 an, auch wenn du denkst, dass es deine Periode ist.`,
    },
    {
      from: 42, to: 83, t: `Wieder einen Rhythmus finden`,
      body: `Manchmal dauert es ein paar Monate, bis die Zyklen wieder so sind wie vorher. Wenn eine Schwangerschaft möglich ist und die Periode auf sich warten lässt, schafft ein Test Klarheit. Schmerzen beim Sex musst du nicht still ertragen: Man kann sie behandeln, also sprich darüber.`,
      mood: `Die Menschen um dich herum denken vielleicht, es sei „vorbei“. Bei dir geht es vielleicht einen Tag vorwärts und am nächsten zurück. Eine Selbsthilfegruppe, ein Verein oder psychologische Unterstützung kann helfen, dir und auch deiner Partnerin oder deinem Partner. Wenn du daran denkst zu sterben, warte nicht: Ruf die TelefonSeelsorge an, 0800 111 0 111, Tag und Nacht.`,
      do: `Eine neue Schwangerschaft, später oder nie: Alle drei Antworten sind gleich viel wert. Nach einer Fehlgeburt kannst du es versuchen, wenn du möchtest und deine Beschwerden weg sind. Nach einer Eileiterschwangerschaft frag zuerst, wie lange du warten sollst: Das hängt von der Behandlung ab.`,
      watch: `Nach 8 Wochen noch keine Periode, ohne dass eine Verhütung das erklärt: Mach einen Termin bei einer Ärztin, einem Arzt oder einer Hebamme. Eine Binde, die in weniger als einer Stunde voll ist, starke Bauchschmerzen, ein Schmerz an der Schulterspitze, ein Schwächeanfall, Fieber oder übel riechender Ausfluss: Ruf die 112 an.`,
    },
    {
      from: 84, to: 9999, t: `Die Monate danach`,
      body: `Der Körper hat sich meistens erholt. Die meisten Menschen, die eine Fehlgeburt erleben, haben danach eine Schwangerschaft, die gut verläuft, wenn sie das möchten. Ein Abbruch unter guten medizinischen Bedingungen macht nicht unfruchtbar. Nach zwei oder drei Fehlgeburten kannst du um eine Abklärung bitten.`,
      mood: `Der errechnete Termin, der Tag des Verlusts, die Nachricht von einer Schwangerschaft: An manchen Tagen kann vieles wieder hochkommen, auch lange danach. Du kannst sie auf deine Weise begehen, mit einer Kerze oder einem Brief, oder sie vorbeiziehen lassen.`,
      do: `Merk dir die Tage, die dir etwas bedeuten, und plan etwas Schönes ein oder jemanden, den du anrufen kannst. Sag deiner Partnerin oder deinem Partner, was dieser Tag für dich bedeutet: Oft denkt eine Person daran und die andere vergisst ihn, ohne dass es ihr egal wäre.`,
      watch: `Traurigkeit oder Angst, die anhält: Sprich mit einer Ärztin oder einem Arzt, auch Monate später. Wenn du daran denkst zu sterben, ruf die TelefonSeelsorge an, 0800 111 0 111, Tag und Nacht. Unmittelbare Gefahr, eine Binde, die in weniger als einer Stunde voll ist, starke Bauchschmerzen, ein Schmerz an der Schulterspitze oder ein Schwächeanfall: Ruf die 112 an.`,
    },
  ],
  say: [
    { to: `An jemanden, der dir nahesteht`, m: `Ich habe eine Schwangerschaft verloren. Ich brauche keine Ratschläge, ich möchte nur wissen, dass du da bist. Ich sage dir, wenn ich darüber reden möchte.` },
    { to: `An jemanden, der dir nahesteht, nach einem Abbruch`, m: `Ich hatte einen Schwangerschaftsabbruch. Das war meine Entscheidung, und ich möchte nicht darüber diskutieren. Wenn du mir helfen willst, verbring etwas Zeit mit mir, und wir reden über etwas anderes.` },
    { to: `An die Arbeit`, m: `Guten Tag, ich bin bis zum [Datum] krankgeschrieben. Mehr möchte ich dazu nicht sagen. Ich melde mich vor meiner Rückkehr, um den Wiedereinstieg zu besprechen.` },
    { to: `An die Freundin oder den Freund, die oder der nachfragt`, m: `Danke, dass du an mich denkst. Es gibt gute und schlechte Tage. Ich habe nicht immer die Kraft zu antworten, aber deine Nachrichten tun mir gut.` },
    { to: `Um einen Besuch abzulehnen`, m: `Lieb, dass du vorbeikommen möchtest. Im Moment brauche ich Ruhe und möchte keinen Besuch. Ich melde mich, sobald mir danach ist.` },
    { to: `An meine Partnerin oder meinen Partner`, m: `Wir erleben das vielleicht nicht gleich, und das ist für mich in Ordnung. Ich würde gern heute Abend zehn Minuten darüber reden, ohne nach einer Lösung zu suchen. Und du, wie geht es dir?` },
  ],
};

// Storie del giorno (0.99): schede brevi scelte secondo il momento del ciclo o la situazione.
// Una scheda: [titolo, testo, articolo collegato (facoltativo)]. Ogni testo riprende un articolo già con fonti.
export default {
  body: {
    period: [
      [`Perché la pancia si stringe`, `L'utero si contrae per eliminare la sua mucosa. Sono sostanze naturali, le prostaglandine, a scatenare queste contrazioni: più ce ne sono, più stringe.`, 'painrelief'],
      [`Un flusso che cambia ogni giorno`, `Il flusso è spesso più forte nei primi due giorni, poi diminuisce. Un sangue marrone o più scuro è semplicemente rimasto più a lungo all'interno.`, 'heavy'],
      [`Gli ormoni ripartono dal basso`, `All'inizio delle mestruazioni, estrogeni e progesterone sono al minimo. Nell'ovaio, nuovi follicoli cominciano già a crescere.`, 'phases'],
      [`Anche l'intestino c'entra`, `Le stesse sostanze che fanno contrarre l'utero agiscono anche sull'intestino. Feci più molli durante le mestruazioni sono frequenti. Sangue nelle feci, o un forte dolore nell'andare in bagno, richiede un parere medico.`, 'pain'],
    ],
    follicular: [
      [`Un follicolo prende la testa`, `Più follicoli crescono, poi uno solo prende vantaggio. È lui che libererà l'ovulo.`, 'phases'],
      [`La mucosa si ricostruisce`, `Sotto l'effetto degli estrogeni, la parete dell'utero si ispessisce di nuovo dopo le mestruazioni.`, 'phases'],
      [`Perdite che cambiano`, `Dopo le mestruazioni, le perdite sono spesso scarse. Diventano a poco a poco più abbondanti e più scivolose avvicinandosi all'ovulazione.`, 'discharge'],
      [`Questa fase fa variare il tuo ciclo`, `Quando un ciclo è più lungo o più corto, è soprattutto questa prima parte a cambiare di durata. La parte dopo l'ovulazione varia meno.`, 'late'],
    ],
    fertile: [
      [`Attorno all'ovulazione`, `L'ovulo vive circa un giorno, gli spermatozoi fino a cinque giorni. Ecco perché la finestra fertile conta circa sei giorni.`, 'phases'],
      [`Perdite più filanti`, `Vicino all'ovulazione, le perdite possono assomigliare a un albume: chiare, scivolose, si allungano.`, 'discharge'],
      [`Un dolore da un solo lato`, `Alcune persone sentono l'ovulazione: un fastidio da un lato del basso ventre, da qualche ora a due giorni. Un dolore forte o che dura merita un parere medico.`, 'cysts'],
    ],
    luteal: [
      [`Il progesterone prende il testimone`, `Dopo l'ovulazione, il follicolo svuotato produce progesterone. La temperatura del corpo sale leggermente fino alle prossime mestruazioni.`, 'bbt'],
      [`Un seno più sensibile`, `Nella seconda parte del ciclo, il seno può gonfiarsi e diventare sensibile, spesso da entrambi i lati. Passa in genere con le mestruazioni.`, 'breastpain'],
      [`Prima delle mestruazioni, il corpo parla`, `Gonfiore, stanchezza, irritabilità: questi segni sono frequenti nei giorni che precedono le mestruazioni, e si fermano poco dopo il loro inizio.`, 'pms'],
      [`Cambia anche la pelle`, `Molte persone vedono più brufoli poco prima o durante le mestruazioni.`, 'acne'],
    ],
    other: [
      [`Un ciclo, cos'è?`, `Comincia il primo giorno delle mestruazioni e finisce il giorno prima delle successive. Negli adulti dura più spesso tra 21 e 35 giorni. Nei primi anni varia di più.`, 'phases'],
      [`Il tuo ritmo`, `Un ciclo di 28 giorni è una media, non una regola. Molte persone hanno cicli più corti o più lunghi.`, 'phases'],
    ],
    late: [
      [`Un ritardo ha molte cause`, `Gravidanza, stress, malattia, viaggio, cambio di peso, o un'ovulazione più tardiva. Un test di gravidanza è affidabile dal primo giorno di ritardo. Se è negativo e non arriva nulla, rifallo qualche giorno dopo.`, 'late'],
      [`Quando fare il punto`, `Se le mestruazioni non arrivano per tre mesi, o prima se qualcosa ti preoccupa, parlane con un medico o una medica. Se una gravidanza è possibile e hai mal di pancia o perdi sangue, vai dal medico lo stesso giorno.`, 'amenorrhea'],
    ],
    hormonal: [
      [`Il sanguinamento della pausa`, `Con una pillola, un cerotto o un anello, il sanguinamento durante la pausa viene dal calo degli ormoni. Non sono mestruazioni in senso stretto.`, 'contraception'],
      [`Macchie all'inizio`, `Nei primi mesi di una contraccezione ormonale, piccole perdite di sangue impreviste sono frequenti. Se durano, parlane.`, 'spotting'],
      [`Meno mestruazioni, è un problema?`, `Con alcune contraccezioni ormonali, le mestruazioni diminuiscono o spariscono. Il sangue non si accumula: la mucosa resta semplicemente sottile. Dopo una dimenticanza, o in caso di dubbio, fai un test di gravidanza.`, 'c_hiud'],
    ],
    pregnancy: [
      [`Il corpo lavora molto`, `In gravidanza, il cuore batte più in fretta e il volume di sangue aumenta. La stanchezza ha una vera ragione.`, 'preghealth'],
      [`Stimolo frequente di urinare`, `È comune all'inizio e alla fine della gravidanza. Un bruciore quando urini, invece, richiede un parere medico rapido.`, 'cystitis'],
    ],
    postpartum: [
      [`Il corpo si prende il suo tempo`, `L'utero impiega diverse settimane a ritrovare le sue dimensioni. Per il resto nulla ha fretta. Febbre, perdite di sangue che aumentano o gamba gonfia: chiama lo stesso giorno.`, 'postbody'],
      [`L'ovulazione prima delle mestruazioni`, `Una nuova gravidanza è possibile già tre settimane dopo il parto, anche senza mestruazioni.`, 'postpartum'],
    ],
    perimenopause: [
      [`Cicli che si spostano`, `In perimenopausa, l'ovulazione diventa irregolare. I cicli si accorciano, si allungano, poi si diradano.`, 'peri'],
      [`Da dove vengono le vampate di calore`, `Il calo degli estrogeni sregola il termostato del corpo: si crede troppo caldo e reagisce.`, 'hotflashes'],
    ],
    hormone: [
      [`Sanguinamenti che si diradano`, `Con il testosterone, le mestruazioni spesso si fermano dopo qualche mese. Un sanguinamento che torna dopo una lunga pausa merita un parere medico.`, 'hormone'],
      [`Non è una contraccezione`, `Anche senza mestruazioni, il testosterone non sempre impedisce l'ovulazione. Una gravidanza resta possibile.`, 'hormone'],
    ],
  },
  tips: {
    period: [
      [`Il calore`, `Una borsa dell'acqua calda sul basso ventre o sulla schiena dà sollievo a molte persone. Tieni un panno tra la pelle e la fonte di calore.`, 'painrelief'],
      [`Muoversi un po'`, `Camminare, stirarsi, ballare in salotto: muoversi durante le mestruazioni è possibile e può ridurre i crampi.`, 'sport'],
      [`Cambiare in tempo`, `Cambia l'assorbente interno ogni 4-6 ore al massimo. Di notte, preferisci un assorbente esterno o uno slip mestruale.`, 'tampon'],
      [`Non stringere i denti`, `Un dolore che ti impedisce di vivere la giornata non è un passaggio obbligato. Esistono soluzioni, parlane.`, 'pain'],
    ],
    follicular: [
      [`Un buon momento per fare il punto`, `Guarda il tuo ultimo ciclo: cosa è tornato? Bastano due minuti, nello storico.`, ''],
      [`Rifai la scorta`, `Protezioni, antidolorifico abituale, slip di ricambio: prepara adesso ciò che ti era mancato l'ultima volta.`, 'protections'],
      [`Imparare a conoscere il proprio seno`, `Qualche giorno dopo le mestruazioni, il seno è meno sensibile. In età adulta, è il momento giusto per osservarlo. Un cambiamento che resta va mostrato a un medico o una medica.`, 'breast'],
    ],
    fertile: [
      [`Una stima, non una certezza`, `La finestra fertile di Nacre è calcolata. Non sostituisce una contraccezione.`, 'c_natural'],
      [`Bevi quando hai sete`, `Non serve una quantità magica: un'urina chiara è un buon riferimento.`, ''],
    ],
    luteal: [
      [`Una camera fresca`, `La temperatura del corpo è un po' più alta a fine ciclo. Arieggiare la camera può aiutare a dormire meglio.`, 'sleep'],
      [`Alleggerire l'agenda`, `Se conosci i tuoi giorni difficili, lasciati un po' di spazio quella settimana.`, 'pms'],
      [`Mangiare con regolarità`, `Le voglie di dolce sono frequenti prima delle mestruazioni. Pasti regolari aiutano a evitare i grandi cali.`, 'food'],
      [`Prepara la borsa`, `Un assorbente e un cambio nella borsa: se le mestruazioni arrivano prima, hai ciò che serve.`, 'protections'],
    ],
    other: [
      [`Annotare poco, ma annotare`, `Il primo giorno delle mestruazioni è l'informazione più utile. Il resto è un bonus.`, ''],
      [`Un piccolo momento di calma`, `Inspira quattro secondi, espira sei. Bastano tre minuti per sciogliere un po' la tensione.`, 'stress'],
    ],
    late: [
      [`Respira un attimo`, `Un ciclo spostato di qualche giorno è molto comune. Se una gravidanza è possibile, un test risponde in fretta alla domanda.`, 'late'],
    ],
    hormonal: [
      [`Sempre alla stessa ora`, `Se prendi una pillola, associala a un gesto quotidiano, come lavarti i denti. Le dimenticanze diventano più rare.`, 'missedpill'],
      [`Un effetto ti dà fastidio?`, `Annotalo per qualche settimana. Con le date, è più facile discutere di un cambiamento.`, 'c_effects'],
    ],
    pregnancy: [
      [`Frazionare i pasti`, `Piccole quantità più spesso: aiuta per la nausea dell'inizio come per il bruciore di stomaco della fine.`, 'nausea'],
      [`Prima di qualsiasi farmaco`, `Chiedi consiglio prima di prendere qualsiasi cosa, anche senza ricetta, anche un'erba. E non interrompere una terapia abituale senza parere.`, 'earlypreg'],
    ],
    postpartum: [
      [`Chiedere aiuto`, `Un pasto, una commissione, un'ora di sonno: accetta ciò che ti viene offerto, e chiedi ciò che ti manca.`, 'postpartum'],
      [`Prima il perineo`, `Aspetta il parere della persona che ti segue prima di riprendere uno sport che scuote.`, 'postbody'],
    ],
    perimenopause: [
      [`Strati facili da togliere`, `Più indumenti sottili piuttosto che un maglione pesante: più semplice quando arriva una vampata di calore.`, 'hotflashes'],
      [`Muoversi per le ossa`, `Camminata, danza o scale fanno lavorare le ossa, che ne hanno bisogno da questa età.`, 'bones'],
    ],
    hormone: [
      [`Annota anche le piccole macchie`, `Una data e una durata bastano. Aiuta l'équipe che ti segue ad adattare la terapia.`, 'hormone'],
    ],
  },
  facts: [
    [`Il sangue delle mestruazioni non è solo sangue`, `Contiene anche pezzetti della mucosa dell'utero e secrezioni della vagina.`, 'heavy'],
    [`Qualche cucchiaio`, `Durante tutte le mestruazioni, si perde in genere l'equivalente di uno-cinque cucchiai di sangue.`, 'heavy'],
    [`La vagina si pulisce da sola`, `Le perdite fanno questo lavoro. L'acqua basta per l'esterno, e nulla serve all'interno.`, 'hygiene'],
    [`I cicli cambiano con l'età`, `Sono più variabili nei primi anni, più regolari poi, poi di nuovo variabili prima della menopausa.`, 'phases'],
    [`Lo sport resta possibile durante le mestruazioni`, `Camminare, nuotare, correre: puoi muoverti se ne hai voglia. Può anche alleviare i crampi.`, 'sport'],
    [`Si può fare il bagno`, `Con un assorbente interno, una coppetta o un costume mestruale, piscina e mare restano possibili durante le mestruazioni.`, 'swim'],
    [`Le mestruazioni non si sincronizzano davvero`, `L'idea è molto diffusa, ma la maggior parte degli studi non la conferma: cicli di durata diversa finiscono semplicemente per incrociarsi.`, 'phases'],
    [`La luna e le mestruazioni`, `Un ciclo dura più o meno quanto una lunazione. Piccoli studi hanno visto un legame passeggero in alcune persone, ma nulla prova che la luna scateni le mestruazioni.`, 'phases'],
    [`Avere dolore non è una prova di coraggio`, `L'endometriosi riguarda circa una persona mestruata su dieci, e spesso servono ancora anni per riconoscerla. Un dolore che ti ferma merita un parere.`, 'endometriosis'],
    [`Nessuna età esatta per la menopausa`, `Arriva in media attorno ai 51 anni, con grandi differenze da persona a persona.`, 'menopause'],
    [`Un solo lato alla volta`, `In genere, una sola ovaia libera un ovulo a ogni ciclo. L'alternanza non è sempre regolare.`, 'phases'],
    [`Il vaccino contro l'HPV protegge davvero`, `Protegge contro i virus responsabili della maggior parte dei tumori del collo dell'utero. Lo screening resta utile dopo, dai 25 anni in Italia.`, 'hpv'],
  ],
  ask: {
    period: [`Com'è il tuo flusso oggi?`, `Hai dolore da qualche parte?`],
    follicular: [`Com'è la tua energia oggi?`, `Hai dormito bene?`],
    fertile: [`Senti un cambiamento oggi?`, `Com'è il tuo umore?`],
    luteal: [`Come ti senti oggi?`, `Segni prima delle mestruazioni?`],
    other: [`Come ti senti oggi?`],
  },
};

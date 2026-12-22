// Dopo la fine di una gravidanza (aborto spontaneo, gravidanza interrotta, IVG), passo dopo passo, e frasi pronte da inviare.
// Fonti in ../src/perte.ts e ../src/x_it.ts. from / to : giorni dalla fine della gravidanza, estremi compresi, senza buchi; l'ultima tappa non ha fine (9999).
// Nessuna reazione è data per scontata: né la tristezza, né il sollievo, né la voglia di un'altra gravidanza.
export default {
  steps: [
    {
      from: 0, to: 6, t: `I primi giorni`,
      body: `All'inizio perdite di sangue come mestruazioni abbondanti, poi più leggere, e crampi per qualche giorno: è previsto. Usa assorbenti esterni, non interni né coppetta. Dopo circa 16 settimane di gravidanza, il seno può gonfiarsi e può arrivare il latte, spesso tra il 2º e il 5º giorno.`,
      mood: `Tristezza, sollievo, vuoto, rabbia, o nulla di preciso: tutte le reazioni esistono, e possono cambiare nel corso della giornata. Un aborto spontaneo non è colpa tua. Se hai scelto di interrompere questa gravidanza, non devi giustificarti. Se pensi di morire, non aspettare: in Italia, chiama Telefono Amico allo 02 2327 2327, giorno e notte. In pericolo immediato, chiama il 112.`,
      do: `Chiedi presto quale antidolorifico va bene per te e se il tuo gruppo Rh richiede un'iniezione. Se arriva il latte, il freddo e un reggiseno che sostiene danno sollievo; esiste anche un farmaco. Se lavori, puoi chiedere un certificato di malattia. In Italia, per chi ha un lavoro dipendente, un aborto spontaneo o un'IVG vale come malattia; oltre i 180 giorni di gravidanza, spetta il congedo di maternità.`,
      watch: `Un assorbente pieno in meno di un'ora, un forte dolore alla pancia, un dolore alla punta della spalla o al petto, difficoltà a respirare, un malore, febbre o perdite che hanno cattivo odore: chiama il 112. Per una gamba gonfia e dolorante, o qualsiasi altra preoccupazione, chiama il giorno stesso l'équipe che ti segue. Dopo un'IVG, segui prima di tutto le istruzioni scritte che ti hanno dato.`,
    },
    {
      from: 7, to: 13, t: `La seconda settimana`,
      body: `Le perdite di sangue diminuiscono e spesso diventano brune. Dopo un aborto spontaneo durano in genere una o due settimane; dopo un'IVG, da qualche giorno a due settimane, raramente fino a un mese. La nausea e il seno sensibile se ne vanno a poco a poco. Un test di gravidanza può restare positivo: l'ormone ci mette un po' a sparire.`,
      mood: `L'umore può calare adesso, quando le visite finiscono e gli altri passano ad altro. Può anche andare bene, e questo non toglie nulla a ciò che hai vissuto. Il o la partner può viverlo in modo diverso, o in un altro momento. Se pensi di morire, non aspettare: in Italia, chiama Telefono Amico allo 02 2327 2327, giorno e notte. In pericolo immediato, chiama il 112.`,
      do: `Dopo un aborto spontaneo, aspetta circa due settimane, e la fine delle perdite di sangue, prima di un rapporto con penetrazione. Dopo un'IVG, secondo l'Istituto Superiore di Sanità, puoi riprendere quando lo ritieni opportuno. Una gravidanza è possibile molto presto, anche prima delle mestruazioni. Se non la vuoi, chiedi quale contraccezione iniziare già adesso.`,
      watch: `Se dopo una settimana senti ancora i segni della gravidanza, se il dolore o le perdite di sangue non diminuiscono, o se una gamba è gonfia e dolorante, chiama il giorno stesso l'équipe che ti segue. Assorbente pieno in meno di un'ora, forte dolore, dolore alla punta della spalla o al petto, difficoltà a respirare, malore, febbre o perdite che hanno cattivo odore: chiama il 112.`,
    },
    {
      from: 14, to: 27, t: `Verso la terza settimana`,
      body: `Le perdite di sangue spesso finiscono in questo periodo. La stanchezza può durare, soprattutto se hai perso molto sangue o se dormi male. Dopo una gravidanza più avanzata, il latte può metterci diverse settimane ad andare via. A meno che tu non scelga di tirarti il latte, evita di svuotare il seno: fa ripartire la produzione. Se è troppo teso, chiedi consiglio.`,
      mood: `Non c'è un termine per stare meglio. Incrociare una gravidanza o un passeggino può fare male all'improvviso. Se l'umore resta basso da più di due settimane, o se non dormi più, parlane con un medico o una medica. Se pensi di morire, non aspettare: in Italia, chiama Telefono Amico allo 02 2327 2327, giorno e notte. In pericolo immediato, chiama il 112.`,
      do: `Vai al controllo previsto: dopo un'IVG, in Italia si fa in genere dopo 2-4 settimane, o dopo 2 se l'espulsione è avvenuta a casa. Se ti hanno consigliato un test di gravidanza, chiedi quale e quando: dopo un'IVG, un test comune può restare positivo fino a 5 settimane. I rapporti possono riprendere quando le perdite di sangue sono finite e ne hai voglia. Non c'è fretta, e puoi cambiare idea.`,
      watch: `Test ancora positivo dopo tre settimane, perdite di sangue che durano, seno rosso e dolorante, o gamba gonfia e dolorante: chiama il giorno stesso l'équipe che ti segue. Assorbente pieno in meno di un'ora, forte dolore, dolore alla punta della spalla o al petto, difficoltà a respirare, malore, febbre o perdite che hanno cattivo odore: chiama il 112.`,
    },
    {
      from: 28, to: 41, t: `Le mestruazioni stanno per tornare`,
      body: `Le mestruazioni tornano in genere 4-6 settimane dopo, a volte 8. Con una contraccezione ormonale possono essere diverse, o non arrivare. Quando tornano, puoi rimettere un assorbente interno o una coppetta, salvo parere contrario dell'équipe che ti segue.`,
      mood: `Rivedere del sangue può risvegliare ricordi, o rassicurare, o tutte e due le cose. In una coppia, una persona può volerne parlare e l'altra no. Potete scegliere un momento breve, senza cercare di essere d'accordo. Se pensi di morire, non aspettare: in Italia, chiama Telefono Amico allo 02 2327 2327, giorno e notte. In pericolo immediato, chiama il 112.`,
      do: `Annota in Nacre il primo giorno delle mestruazioni: i tuoi cicli ripartono da lì. Se il lavoro ti pesa, chiedi un adattamento, o un nuovo parere medico se non hai la forza di andarci. Nulla ti obbliga a dire il motivo ai colleghi.`,
      watch: `Un test di gravidanza ancora positivo va controllato: chiama il giorno stesso l'équipe che ti segue. Lo stesso per una gamba gonfia e dolorante. Assorbente pieno in meno di un'ora, forte dolore alla pancia, dolore alla punta della spalla o al petto, difficoltà a respirare, malore, febbre o perdite che hanno cattivo odore: chiama il 112, anche se pensi che siano le mestruazioni.`,
    },
    {
      from: 42, to: 83, t: `Ritrovare un ritmo`,
      body: `A volte serve qualche mese perché i cicli tornino come prima. Se una gravidanza è possibile e le mestruazioni tardano, un test aiuta a saperlo. I rapporti dolorosi non vanno sopportati in silenzio: si curano, quindi parlane.`,
      mood: `Intorno a te, qualcuno può pensare che «ormai è passata». Tu puoi andare avanti un giorno e tornare indietro il giorno dopo. Un gruppo di parola, un'associazione o un sostegno psicologico può aiutare, te come il o la partner. Se pensi di morire, non aspettare: in Italia, chiama Telefono Amico allo 02 2327 2327, giorno e notte. In pericolo immediato, chiama il 112.`,
      do: `Un'altra gravidanza, più avanti o mai: le tre risposte valgono allo stesso modo. Dopo un aborto spontaneo, puoi provare quando ne hai voglia e i segni sono spariti. Dopo una gravidanza extrauterina, chiedi prima quanto aspettare: dipende dalla cura ricevuta.`,
      watch: `Niente mestruazioni dopo 8 settimane, senza una contraccezione che lo spieghi: prenota una visita con un'ostetrica o con un medico o una medica. Assorbente pieno in meno di un'ora, forte dolore alla pancia, dolore alla punta della spalla, malore, febbre o perdite che hanno cattivo odore: chiama il 112.`,
    },
    {
      from: 84, to: 9999, t: `I mesi dopo`,
      body: `Il corpo di solito si è ripreso. La maggior parte delle persone che vivono un aborto spontaneo ha poi una gravidanza che va bene, se la desidera. Un'IVG fatta in buone condizioni non rende sterili. Dopo due o tre aborti spontanei, puoi chiedere degli esami.`,
      mood: `La data prevista, il giorno della perdita, l'annuncio di una gravidanza: certe date possono far riemergere molte cose, anche molto tempo dopo. Puoi ricordarle a modo tuo, con una candela o una lettera, o lasciarle passare.`,
      do: `Individua le date che contano e prevedi qualcosa di dolce, o qualcuno da chiamare. Di' al o alla partner cosa rappresenta quel giorno: capita spesso che una persona ci pensi e l'altra se ne dimentichi, senza che sia indifferenza.`,
      watch: `Tristezza o angoscia che dura: parlane con un medico o una medica, anche mesi dopo. Se pensi di morire, in Italia, chiama Telefono Amico allo 02 2327 2327, giorno e notte. Pericolo immediato, assorbente pieno in meno di un'ora, forte dolore alla pancia, dolore alla punta della spalla o malore: chiama il 112.`,
    },
  ],
  say: [
    { to: `A una persona cara`, m: `Ho perso una gravidanza. Non ho bisogno di consigli, solo di sapere che ci sei. Ti dirò io quando avrò voglia di parlarne.` },
    { to: `A una persona cara, dopo un'IVG`, m: `Ho fatto un'IVG. È stata una mia decisione e non ho voglia di discuterne. Se vuoi aiutarmi, passa un po' di tempo con me, parleremo d'altro.` },
    { to: `Al lavoro`, m: `Buongiorno, sono in malattia fino al [data]. Preferisco non aggiungere altro. Mi farò sentire prima del rientro per organizzare la ripresa.` },
    { to: `All'amico o all'amica che chiede come va`, m: `Grazie di pensare a me. Ci sono giorni sì e giorni no. Non ho sempre l'energia per rispondere, ma i tuoi messaggi mi fanno bene.` },
    { to: `Per rifiutare una visita`, m: `Sei gentile a proporre di venire. In questo momento ho bisogno di calma e non vedo nessuno. Ti faccio sapere appena ne ho voglia.` },
    { to: `Al o alla partner`, m: `Non per forza viviamo la stessa cosa, e per me va bene. Vorrei che ne parlassimo dieci minuti stasera, senza cercare soluzioni. E tu, come stai?` },
  ],
};

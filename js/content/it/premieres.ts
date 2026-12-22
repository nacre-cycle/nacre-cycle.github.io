// Prime mestruazioni, per una persona tra i 9 e i 15 anni: cosa è normale, di cosa si parla, le parole, dei messaggi, dei gesti.
// Fonti in ../src/perte.ts e ../src/x_it.ts (chiave premieres). Né fertilità né sessualità d'ufficio: questi temi hanno i loro articoli.
export default {
  ok: [
    [`Averle prima o dopo gli altri`, `Le prime mestruazioni arrivano spesso verso i 12 anni, a volte già a 8, a volte verso i 15. Il tuo corpo ha il suo calendario, e non è una gara.`],
    [`Mestruazioni che non vengono ogni mese`, `All'inizio possono saltare un mese o tornare presto. Spesso ci vuole qualche anno prima che si stabilisca un ritmo.`],
    [`Sangue rosso, rosa o marrone`, `Il colore cambia a seconda dei giorni. Il marrone è frequente, soprattutto all'inizio e alla fine.`],
    [`Pochissimo sangue`, `Le prime volte, a volte sono solo alcune macchie per due o tre giorni. E anche quando sembra tanto, in genere sono pochi cucchiai da tavola in tutto.`],
    [`Piccoli grumi nel sangue`, `Sono coaguli: sangue che si è addensato. Se sono piccoli, sono comuni. Se sono grandi, più larghi di una moneta da 2 euro, o molto numerosi, parlane.`],
    [`La pancia che tira`, `Crampi leggeri alla pancia o alla schiena sono comuni, soprattutto i primi giorni. Una borsa dell'acqua tiepida, una doccia calda o una breve camminata possono aiutare. Chiedi a un adulto prima di prendere un farmaco, e niente aspirina prima dei 16 anni senza parere medico.`],
    [`Perdite chiare o bianche`, `Un liquido nello slip può comparire mesi prima delle prime mestruazioni. Se prude, se brucia o se l'odore diventa forte, dillo a un adulto.`],
    [`Una macchia su un vestito`, `Prima o poi capita quasi a tutti. Una felpa legata in vita, e hai il tempo di cambiarti.`],
  ],
  talk: [
    [`La tua protezione è zuppa in 1-2 ore`, `Forse perdi troppo sangue, e questo si cura. Se il sangue attraversa una protezione ogni ora per due ore di fila, o se ti gira la testa, chiama il 112, con un adulto se puoi.`, `Il giorno stesso`],
    [`Il dolore ti impedisce di andare a scuola`, `Avere molto male non è una tappa obbligatoria. Dillo a un adulto: esistono soluzioni, e un medico o una medica può cercare la causa. Se un dolore molto forte arriva all'improvviso, o con un malore, chiama il 112.`, `Già da questa volta`],
    [`Le mestruazioni durano più di 7 giorni`, `Annota il primo e l'ultimo giorno. Un medico o una medica può controllare che vada tutto bene e che non ti manchi il ferro.`, `Questa settimana`],
    [`Più niente da 3 mesi`, `Mestruazioni che saltano un mese sono comuni all'inizio. Tre mesi senza mestruazioni: se ne parla, soprattutto se mangi poco, se fai molto sport o se vivi un periodo difficile.`, `Dopo 3 mesi`],
    [`Ancora niente mestruazioni a 15 anni`, `Di solito non è grave, ma un medico o una medica può controllare. Se nel tuo corpo non è ancora cambiato niente, se ne può parlare già a 13 anni. Lo stesso se il seno ha cominciato a crescere più di 3 anni fa.`, `A 15 anni, o già a 13 senza nessun segno`],
    [`Febbre con un assorbente interno o una coppetta`, `Togli subito la protezione, avvisa un adulto e chiedi un parere medico il giorno stesso. Con febbre alta, macchie sulla pelle, vomito o un malore, chiama il 112, e di' che portavi un assorbente interno o una coppetta. È raro, ma grave.`, `Subito`],
    [`Qualcuno ti tocca senza il tuo consenso`, `Il tuo corpo è tuo, e non è mai colpa tua. Parlane con un adulto di fiducia; se non ti ascolta, vai da qualcun altro. In Italia, il 19696 (Telefono Azzurro) risponde giorno e notte, gratis. Se sei in pericolo adesso, chiama il 112.`, `Appena puoi, anche molto tempo dopo`],
  ],
  words: [
    [`Mestruazioni`, `Sangue che esce dalla vagina per qualche giorno, in genere da 2 a 7. Non è una ferita.`],
    [`Ciclo`, `Il tempo tra il primo giorno delle mestruazioni e il primo giorno di quelle dopo. All'inizio cambia molto da una volta all'altra.`],
    [`Utero`, `Un organo cavo nella parte bassa della pancia. La sua parete si ispessisce, poi se ne va con un po' di sangue: sono le mestruazioni.`],
    [`Vagina`, `Il passaggio che collega l'utero all'esterno del corpo. Si pulisce da sola: l'interno non si lava.`],
    [`Vulva`, `La parte esterna, quella che puoi vedere con uno specchio. Ne esistono di tutte le forme.`],
    [`Perdite`, `Un liquido chiaro, bianco o un po' giallo che viene dalla vagina. Fa parte del funzionamento del corpo.`],
    [`Flusso`, `La quantità di sangue che esce. Sulle confezioni, «flusso leggero» o «flusso abbondante» aiuta a scegliere la protezione giusta.`],
    [`Ormoni`, `Messaggeri prodotti dal corpo. Durante la pubertà sono loro a far partire i cambiamenti, mestruazioni comprese.`],
  ],
  say: [
    { to: `A un genitore`, m: `Oggi mi sono venute le mestruazioni. Va tutto bene. Puoi comprare degli assorbenti? Preferisco che ne parliamo solo noi due.` },
    { to: `A un genitore, quando non va bene`, m: `Ho troppo mal di pancia per le mestruazioni, e non riesco a seguire a scuola. Possiamo prenotare una visita con un medico o una medica?` },
    { to: `A scuola, a un adulto`, m: `Buongiorno, ho le mestruazioni e non ho un assorbente. Posso averne uno, e stare un momento in un posto tranquillo?` },
    { to: `A un amico o un'amica`, m: `Hai un assorbente? Ho le mestruazioni e non ho niente con me. Vieni in bagno con me?` },
    { to: `A un adulto di fiducia`, m: `Devo parlarti di una cosa importante, e non è facile da dire. Possiamo vederci oggi, senza gli altri?` },
  ],
  how: [
    [`Mettere un assorbente`, `- Lavati le mani.
- Togli la carta che copre la colla.
- Incolla l'assorbente al centro dello slip, con la parte morbida verso di te.
- Se ci sono le ali, ripiegale sotto lo slip.
- Cambialo ogni 4-6 ore, prima se è bagnato o pieno.`],
    [`Cambiarsi a scuola`, `- Quando vai in bagno, porta una protezione nuova, in tasca o nell'astuccio.
- Stacca quella vecchia e avvolgila nella carta o nella bustina di quella nuova.
- Buttala nel cestino, mai nel water.
- Metti quella nuova, poi lavati le mani.
- Non hai niente con te? Chiedi a un o una prof, al personale della scuola o a qualcuno della tua classe.`],
    [`Lavare una macchia`, `- Sciacqua con acqua fredda appena puoi, non con acqua calda.
- Lascia in ammollo nell'acqua fredda, tutta la notte se serve.
- Poi metti il vestito a lavare, come al solito.
- Lontano da casa, lega una felpa in vita finché non puoi cambiarti.`],
    [`Affrontare un giorno di piscina`, `- Scegli un costume mestruale: non c'è niente da inserire. Vanno bene anche un assorbente interno o una coppetta, se ne hai voglia.
- Lascia l'assorbente normale nello spogliatoio: si riempie d'acqua.
- Con un assorbente interno, mettine uno pulito subito prima e cambialo dopo.
- Dopo l'acqua, togli presto il costume bagnato e metti una protezione asciutta.
- Non ti senti a tuo agio? Quel giorno puoi non fare il bagno. Parlane con il o la prof, o con un adulto di fiducia.`],
    [`Preparare la bustina`, `- Prendi una bustina che si chiude, che ti piace.
- Mettici due assorbenti e uno slip pulito.
- Aggiungi un sacchetto per la biancheria macchiata, e dei fazzoletti.
- Tienila nello zaino, anche quando non aspetti niente: all'inizio le mestruazioni avvisano di rado.
- Rimetti quello che usi la sera stessa.`],
  ],
};

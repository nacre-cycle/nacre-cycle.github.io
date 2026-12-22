// Esami di prevenzione e vaccini ufficiali per l'Italia (regole lette a dicembre 2026; fonti in ../src/prevention.ts).
// from / to : età in anni compiuti; to = 99 quando non c'è un limite d'età ufficiale.
// months : intervallo in mesi tra due esami; null = una sola volta, o nessun ritmo fisso (« every » lo dice).
export default [
  {
    id: `cervix25`, t: `Screening del collo dell'utero (Pap test)`, who: `Le persone di 25-29 anni che hanno un collo dell'utero`,
    every: `Ogni 3 anni`,
    why: `Il Pap test individua cellule anomale prima che diventino un tumore.`, from: 25, to: 29, months: 36,
  },
  {
    id: `cervix30`, t: `Screening del collo dell'utero (test HPV)`, who: `Le persone di 30-64 anni che hanno un collo dell'utero`,
    every: `Ogni 5 anni se il test è negativo`,
    why: `Il test cerca i virus HPV, all'origine di quasi tutti i tumori del collo dell'utero.`, from: 30, to: 64, months: 60,
  },
  {
    id: `mammo`, t: `Mammografia di screening`, who: `Le donne di 50-69 anni; alcune regioni invitano anche a 45-49 anni e a 70-74 anni`,
    every: `Ogni 2 anni`,
    why: `Può trovare un tumore al seno presto, quando si cura meglio.`, from: 50, to: 69, months: 24,
  },
  {
    id: `colon`, t: `Screening del tumore del colon-retto`, who: `Tutte le persone di 50-69 anni; fino a 74 anni in alcune regioni`,
    every: `Ogni 2 anni`,
    why: `Il test cerca sangue invisibile nelle feci, prima di qualsiasi sintomo.`, from: 50, to: 69, months: 24,
  },
  {
    id: `chlam`, t: `Screening della clamidia in gravidanza`, who: `Le persone incinte che hanno un fattore di rischio`,
    every: `Alla prima visita della gravidanza; non è previsto uno screening per tutti`,
    why: `Questa infezione dà spesso pochi segni e può trasmettersi al bebè alla nascita.`, from: 15, to: 50, months: null,
  },
  {
    id: `hiv`, t: `Test dell'HIV`, who: `Qualsiasi persona che possa essere stata esposta al virus`,
    every: `Nessun ritmo fisso: dopo una situazione a rischio o su richiesta`,
    why: `Una terapia presa presto protegge la salute e i partner; il test è gratuito e anonimo, senza ricetta, nella maggior parte dei servizi pubblici.`, from: 15, to: 99, months: null,
  },
  {
    id: `hpv`, t: `Vaccino contro i papillomavirus (HPV)`, who: `Tutti i bambini e le bambine a 11 anni; recupero almeno fino a 26 anni per le donne e 18 anni per gli uomini`,
    every: `Una sola volta: 2 dosi fino a 14 anni, 3 dosi dai 15 anni`,
    why: `Protegge contro i virus responsabili della maggior parte dei tumori del collo dell'utero e di altri tumori.`, from: 11, to: 26, months: null,
  },
  {
    id: `dt`, t: `Richiamo di difterite, tetano e pertosse`, who: `Tutti gli adulti`,
    every: `Ogni 10 anni`,
    why: `La protezione di questi vaccini cala con il tempo.`, from: 18, to: 99, months: 120,
  },
  {
    id: `pert`, t: `Vaccino contro la pertosse in gravidanza`, who: `Le persone incinte`,
    every: `A ogni gravidanza, idealmente a 28 settimane (tra 27 e 36)`,
    why: `Gli anticorpi passano al bebè e lo proteggono nei suoi primi mesi.`, from: 15, to: 50, months: null,
  },
  {
    id: `bp`, t: `Misura della pressione`, who: `Tutti gli adulti`,
    every: `Ogni 2 anni se è inferiore a 120/80, ogni anno se è un po' più alta`,
    why: `Una pressione troppo alta spesso non si sente, ma danneggia il cuore e i vasi.`, from: 18, to: 99, months: 24,
  },
];

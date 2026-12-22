// Pagine lette per le regole italiane (dicembre 2026). Solo indirizzi aperti davvero; le altre fonti sono nei file comuni.
type L = [string, string];
const contra: L = ['ISS: opuscolo sulla contraccezione', 'https://www.epicentro.iss.it/ivg/pdf/1_Opuscolo%20contraccezione-STAMPA.pdf'];
const amico: L = ['Telefono Amico Italia', 'https://www.telefonoamico.it/'];
const ppe: L = ['Linee guida italiane: profilassi dopo un rischio di HIV (2012)', 'https://www.inmi.it/wp-content/uploads/2018/11/LineeGuidaPPE2012.pdf'];
const vacc: L = ['EpiCentro ISS: calendario vaccinale', 'https://www.epicentro.iss.it/vaccini/calendario'];
const screen: L = ['EpiCentro ISS: screening oncologici', 'https://www.epicentro.iss.it/screening/'];
const giovani: L = ['Regione Toscana: consultori giovani', 'https://www.regione.toscana.it/it/-/consultori-giovani'];
const esami: L = ['ISS e Ministero della Salute: esami gratuiti in gravidanza', 'https://www.epicentro.iss.it/itoss/pdf/Novit%C3%A0%20per%20gli%20esami%20in%20gravidanza_cittadini-SENZA%20LOGO.pdf'];
const ivg: L = ['ISS: opuscolo sull\'interruzione volontaria di gravidanza', 'https://www.epicentro.iss.it/ivg/pdf/2_Opuscolo%20IVG-STAMPA.pdf'];
const dpcm: L = ['Esami gratuiti prima e durante la gravidanza, DPCM 12 gennaio 2017 (sito AOGOI)', 'https://www.aogoi.it/media/1951/esenti-ticket-maternita.pdf'];
const test: L = ['ISS: Telefono Verde AIDS e IST', 'https://www.uniticontrolaids.it/Repository/Struttura/Contenuti/TelefonoVerdeAIDSeIST.html'];
const v1522: L = ['1522: numero antiviolenza e stalking', 'https://www.1522.eu/'];
const garante: L = ['Garante della privacy: revenge porn', 'https://www.garanteprivacy.it/temi/revengeporn'];
const azzurro: L = ['Telefono Azzurro', 'https://azzurro.it/'];
const pma: L = ['ISS: opuscolo sulla PMA (sito Humanitas)', 'https://www.humanitas.it/wp-content/uploads/2023/05/PMA-Procreazione-Medicalmente-Assistita_accesso-ai-servizi_ISS.pdf'];
const s: Record<string, [string, string][]> = {
  smear: [screen],
  hpv: [vacc, screen],
  sti: [['EpiCentro ISS: test HIV', 'https://www.epicentro.iss.it/aids/test'], ppe],
  consent: [
    ['Garante della privacy: revenge porn', 'https://www.garanteprivacy.it/temi/revengeporn'],
    ['Gazzetta Ufficiale: linee guida per il soccorso dopo una violenza', 'https://www.istat.it/it/files//2018/04/DPCM_GU-24nov18.pdf'],
    v1522,
  ],
  firsttime: [giovani, contra],
  firstgyn: [giovani],
  c_patchring: [contra],
  c_implant: [contra],
  c_hiud: [contra],
  c_injection: [contra],
  c_condoms: [contra, ppe],
  c_sterile: [contra],
  c_effects: [amico],
  pmdd: [amico],
  stress: [amico],
  partner: [amico],
  menomind: [amico],
  pt_mood: [amico],
  ivf: [['ISS: opuscolo sulla PMA (sito Humanitas)', 'https://www.humanitas.it/wp-content/uploads/2023/05/PMA-Procreazione-Medicalmente-Assistita_accesso-ai-servizi_ISS.pdf']],
  postbody: [esami],
  preg_weeks: [
    esami,
    dpcm,
    ['EpiCentro ISS: linee guida gravidanza fisiologica, parte 2', 'https://www.epicentro.iss.it/materno/lg-gravidanza-fisiologica-parte-2'],
    ['EpiCentro ISS: linee guida gravidanza fisiologica, parte 3', 'https://www.epicentro.iss.it/materno/lg-gravidanza-fisiologica-parte-3'],
    ['EpiCentro ISS: vaccinazioni in gravidanza', 'https://www.epicentro.iss.it/vaccini/donne-gravidanza'],
  ],
  after_weeks: [vacc, esami, amico],
  paths: [['ISS: Telefono Verde contro il Fumo', 'https://www.iss.it/numeri-verdi/-/asset_publisher/LXvuDqwiaG9G/content/id/3858513'], amico, azzurro, ['114 Emergenza Infanzia', 'https://www.114.it/'], pma],
  ivg: [ivg, ['EpiCentro ISS: interruzione volontaria di gravidanza, informazioni generali', 'https://www.epicentro.iss.it/ivg/informazioni-generali']],
  miscarriage: [dpcm],
  ec: [contra, ['AIFA: contraccezione d\'emergenza senza ricetta anche per le minorenni', 'https://www.aifa.gov.it/-/aifa-abolisce-anche-per-le-minorenni-l-obbligo-di-ricetta-per-la-contraccezione-di-emergenza-fino-a-cinque-giorni-dopo']],
  missedpill: [contra],
  contraception: [contra],
  infections: [test, ['EpiCentro ISS: test HIV', 'https://www.epicentro.iss.it/aids/test']],
  endometriosis: [['Regione Veneto: endometriosi', 'https://www.regione.veneto.it/web/sanita/endometriosi']],
  breast: [screen],
  mood: [amico],
  postpartum: [esami, amico],
  help: [amico, v1522, ['114 Emergenza Infanzia', 'https://www.114.it/'], ['Telefono Azzurro', 'https://azzurro.it/'], test],
  bodychange: [amico],
  eating: [['ISS: piattaforma sui disturbi alimentari, centri di cura', 'https://piattaformadisturbialimentari.iss.it/'], amico],
  pcoslife: [['Società Italiana di Endocrinologia: la PCOS cambia nome', 'https://societaitalianadiendocrinologia.it/wp-content/uploads/2026/05/PCOS-cambia-nome_News_maggio26.pdf'], amico],
  pillmeds: [['AIFA: tirzepatide e contraccettivi orali (dicembre 2026)', 'https://www.aifa.gov.it/-/nota-informativa-importante-sicurezza-niis-mounjaro-tirzepatide']],
  transperiod: [amico],
  neuro: [amico],
  relation: [v1522, ppe, ['Ministero della Giustizia: centri per uomini autori di violenza (CUAV)', 'https://www.giustizia.it/giustizia/page/it/elenco_centri_autori_violenza_cuav']],
  sexting: [garante, azzurro, ['Take It Down, in italiano', 'https://takeitdown.ncmec.org/it/'], ['Polizia Postale: segnala online', 'https://www.commissariatodips.it/segnalazioni/segnala-online/index.html'], amico],
  afterabort: [
    ['ISS: indicazioni operative sull\'IVG farmacologica (2023)', 'https://www.epicentro.iss.it/ivg/pdf/Indicazioni-operative-IVG-farmacologica_ISS-ott-2023.pdf'],
    ['AOGOI: raccomandazioni sul trattamento farmacologico dell\'aborto', 'https://aogoi.it/media/9646/21-raccomandazioni-tfa-min.pdf'],
    ivg, amico,
  ],
  afterloss: [amico],
  babyloss: [['CiaoLapo: sostegno nel lutto perinatale', 'https://www.ciaolapo.it/'], amico],
  infertmind: [pma, amico],
  perte: [
    amico,
    ['ISS: indicazioni operative sull\'IVG farmacologica (2023)', 'https://www.epicentro.iss.it/ivg/pdf/Indicazioni-operative-IVG-farmacologica_ISS-ott-2023.pdf'],
    ['Normattiva: decreto legislativo 151/2001, articolo 19', 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art19'],
    ['INPS: congedo di maternità per lavoratrici dipendenti', 'https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50586.indennit-per-congedo-di-maternit-e-di-paternit-alternativo-per-lavoratrici-e-lavoratori-dipendenti.html'],
    ['ASST Brianza: gestione dell\'aborto spontaneo nel primo trimestre', 'https://www.asst-brianza.it/web/uploads/files/10439.pdf'],
  ],
  premieres: [azzurro, ['Manuale MSD: sindrome di Reye e aspirina', 'https://www.msdmanuals.com/it/professionale/pediatria/malattie-neurologiche-pediatriche/sindrome-di-reye']],
  health: [
    ['AIFA: lista di controllo per la contraccezione ormonale combinata (2021)', 'https://www.aifa.gov.it/documents/20142/1313724/2021.05.17_lista_controllo_per_prescrittori.pdf'],
    ['Regione Piemonte: contraccezione ormonale, controindicazioni e farmaci (2014)', 'https://www.regione.piemonte.it/web/media/30320/download'],
  ],
};
export default s;

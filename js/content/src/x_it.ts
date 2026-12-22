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
  paths: [['ISS: Telefono Verde contro il Fumo', 'https://www.iss.it/numeri-verdi/-/asset_publisher/LXvuDqwiaG9G/content/id/3858513'], amico],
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
};
export default s;

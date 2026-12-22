// Sources allemandes, ajoutées aux sources communes : pages ouvertes et lues en décembre 2026.
const MURL: [string, string] = ['G-BA: Mutterschafts-Richtlinie (Stand August 2026)', 'https://www.g-ba.de/downloads/62-492-4201/Mu-RL_2026-07-16_iK-2026-08-25.pdf'];
const STIKO: [string, string] = ['RKI: Empfehlungen der STIKO 2026', 'https://edoc.rki.de/bitstream/handle/176904/13181/EB-4-2026.pdf?sequence=1'];
const KOST: [string, string] = ['BIÖG (familienplanung.de): Verhütung, Rezeptpflicht und Kosten', 'https://www.familienplanung.de/verhuetung/verhuetungsthemen/rezeptpflicht-und-kostenuebernahme/'];
const ALLEIN: [string, string] = ['gesund.bund.de: Allein zum Arzt', 'https://gesund.bund.de/wege-im-gesundheitswesen/jugend/aerztliche-betreuung/allein-zum-arzt'];
const PEP: [string, string] = ['AWMF: Leitlinie zur HIV-Postexpositionsprophylaxe (2022)', 'https://register.awmf.org/assets/guidelines/055-004l_S2k_Medikamentoese-Postexpositionsprophylaxe-PEP-nach-HIV-Exposition_2022-06.pdf'];
const HIV: [string, string] = ['gesund.bund.de: HIV und Aids', 'https://gesund.bund.de/en/hiv-aids'];
const CERVIX: [string, string] = ['G-BA: Früherkennung von Gebärmutterhalskrebs', 'https://www.g-ba.de/themen/methodenbewertung/erwachsene/krebsfrueherkennung/gebaermutterhalskrebs-screening/'];
const KIND14: [string, string] = ['Strafgesetzbuch, § 176', 'https://www.gesetze-im-internet.de/stgb/__176.html'];
const ESSEN: [string, string] = ['Gesund ins Leben: Essen und Trinken in der Schwangerschaft', 'https://www.gesund-ins-leben.de/fuer-familien/fit-durch-die-schwangerschaft/essen-und-trinken-in-der-schwangerschaft/'];
const LISTERIEN: [string, string] = ['Gesund ins Leben: Listeriose und Toxoplasmose', 'https://www.gesund-ins-leben.de/fuer-fachkreise/familien-vor-und-in-der-schwangerschaft/nachgefragt/listeriose-und-toxoplasmose-wie-sollen-schwangere-ihre-lebensmittel-auswaehlen-und-zubereiten/'];
const CHECKUP: [string, string] = ['G-BA: Gesundheits-Check-up', 'https://www.g-ba.de/themen/methodenbewertung/erwachsene/gesundheitsuntersuchungen/'];
const KURSE: [string, string] = ['gesund.bund.de: Geburtsvorbereitung und Rückbildung', 'https://gesund.bund.de/en/geburtsvorbereitung'];
const NACHT: [string, string] = ['Mutterschutzgesetz, § 5: Nachtarbeit', 'https://www.gesetze-im-internet.de/muschg_2018/__5.html'];
const MELDEN: [string, string] = ['Mutterschutzgesetz, § 15: Mitteilung an den Betrieb', 'https://www.gesetze-im-internet.de/muschg_2018/__15.html'];
const RAUCH: [string, string] = ['DKFZ: 10 Tipps für den Rauchstopp (2026)', 'https://www.dkfz.de/fileadmin/user_upload/Krebspraevention/Download/pdf/Infografiken_und_Faltblaetter/2026_10-hilfreiche-Tipps-damit-der-Rauchstopp-gelingt.pdf'];
const EIZELLE: [string, string] = ['Embryonenschutzgesetz, § 1', 'https://www.gesetze-im-internet.de/eschg/__1.html'];
const NOTFALL: [string, string] = ['gesund.bund.de: Notfallverhütung', 'https://gesund.bund.de/en/notfallverhuetung'];
const SEELSORGE: [string, string] = ['TelefonSeelsorge', 'https://www.telefonseelsorge.de/telefon/'];
const KUMMER: [string, string] = ['Nummer gegen Kummer: Online-Beratung und Telefon', 'https://www.nummergegenkummer.de/kinder-und-jugendberatung/online-beratung/'];
const VERLUST: [string, string] = ['gesund.bund.de: Ein Kind verlieren', 'https://gesund.bund.de/wege-im-gesundheitswesen/schwangerschaft-und-geburt/schwangerschaft/fehlgeburt'];
const s: Record<string, [string, string][]> = {
  smear: [CERVIX],
  hpv: [STIKO],
  sti: [
    ['BIÖG (liebesleben.de): STI-Tests', 'https://www.liebesleben.de/fuer-alle/sexuell-uebertragbare-infektionen/sti-tests/'],
    ['G-BA: Chlamydien-Test für Frauen bis 25 Jahre', 'https://www.g-ba.de/themen/methodenbewertung/erwachsene/chlamydien-test/'],
    HIV, PEP,
  ],
  firsttime: [KIND14, ALLEIN, KOST],
  firstgyn: [ALLEIN, CERVIX, ['Gesetz zur Kooperation und Information im Kinderschutz, § 4', 'https://www.gesetze-im-internet.de/kkg/__4.html']],
  consent: [
    KIND14,
    ['Strafgesetzbuch, § 174', 'https://www.gesetze-im-internet.de/stgb/__174.html'],
    ['Strafgesetzbuch, § 182', 'https://www.gesetze-im-internet.de/stgb/__182.html'],
    ['Strafgesetzbuch, § 201a: Bilder', 'https://www.gesetze-im-internet.de/stgb/__201a.html'],
    ['Nummer gegen Kummer: Kinder- und Jugendtelefon', 'https://www.nummergegenkummer.de/kinder-und-jugendberatung/kinder-und-jugendtelefon/'],
    ['Hilfetelefon: vertrauliche Spurensicherung', 'https://www.hilfetelefon.de/aktuelles/die-anonyme-spurensicherung/'],
    HIV, PEP,
  ],
  pelvicexam: [['Bürgerliches Gesetzbuch, § 630d: Einwilligung', 'https://www.gesetze-im-internet.de/bgb/__630d.html']],
  c_condoms: [HIV, PEP],
  c_patchring: [KOST, ['Sozialgesetzbuch V, § 24a: Verhütung', 'https://www.gesetze-im-internet.de/sgb_5/__24a.html']],
  c_implant: [['BIÖG (familienplanung.de): Das Verhütungsstäbchen', 'https://www.familienplanung.de/verhuetung/verhuetungsmethoden/das-verhuetungsstaebchen/']],
  c_sterile: [
    ['Bürgerliches Gesetzbuch, § 1631c: Sterilisation', 'https://www.gesetze-im-internet.de/bgb/__1631c.html'],
    ['BIÖG (familienplanung.de): Sterilisation der Frau', 'https://www.familienplanung.de/verhuetung/verhuetungsmethoden/sterilisation-der-frau/'],
  ],
  ivf: [
    ['Sozialgesetzbuch V, § 27a: künstliche Befruchtung', 'https://www.gesetze-im-internet.de/sgb_5/__27a.html'],
    ['BIÖG (familienplanung.de): Was ist erlaubt, wer trägt die Kosten?', 'https://www.familienplanung.de/kinderwunsch/kinderwunschbehandlung-ist-das-was-fuer-mich/kinderwunschbehandlung-was-ist-erlaubt-und-wer-traegt-die-kosten/'],
    EIZELLE,
  ],
  poi: [EIZELLE],
  pregfood: [ESSEN, LISTERIEN],
  preghealth: [['BfArM: Packungsbeilage Ibuprofen (Mustertext)', 'https://www.bfarm.de/SharedDocs/Downloads/DE/Arzneimittel/Zulassung/amInformationen/Mustertexte/palde_8000198_ibuprofen_div_otc.pdf?__blob=publicationFile']],
  postbody: [MURL, KURSE],
  nightwork: [NACHT, MELDEN],
  work: [['Verordnung zur arbeitsmedizinischen Vorsorge, § 5a', 'https://www.gesetze-im-internet.de/arbmedvv/__5a.html']],
  fertilitycheck: [['BIÖG (familienplanung.de): Wie lange dauert es, schwanger zu werden?', 'https://www.familienplanung.de/wartezeiten/']],
  bones: [['gesund.bund.de: Osteoporose', 'https://gesund.bund.de/en/osteoporose']],
  heart: [['Statistisches Bundesamt: Gesundheit von Frauen (2026)', 'https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/03/PD26_N015_12_23.html'], CHECKUP],
  menomind: [['116117: Psychotherapie', 'https://www.116117.de/de/psychotherapie.php']],
  preg_weeks: [
    MURL, STIKO, KURSE, NACHT, MELDEN,
    ['Mutterschutzgesetz, § 3: Schutzfristen', 'https://www.gesetze-im-internet.de/muschg_2018/__3.html'],
    ['BIÖG (familienplanung.de): Geburtsvorbereitung', 'https://www.familienplanung.de/schwangerschaft/geburt/geburtsvorbereitung/wie-kann-ich-mich-auf-die-geburt-vorbereiten/'],
    ['IGeL-Monitor: Streptokokken-Test', 'https://igel-monitor.de/igel-a-z/igel/show/streptokokken-test-in-der-schwangerschaft.html'],
    ['IQWiG: Wann die Geburt einleiten?', 'https://www.gesundheitsinformation.de/wenn-das-baby-auf-sich-warten-laesst-wann-die-geburt-einleiten.html'],
  ],
  preg_food: [ESSEN, LISTERIEN, ['Gesund ins Leben: Schutz vor Infektionen durch Lebensmittel', 'https://www.gesund-ins-leben.de/fuer-fachkreise/familien-vor-und-in-der-schwangerschaft/handlungsempfehlungen/schutz-vor-infektionen-durch-lebensmittel-in-der-schwangerschaft/']],
  after_weeks: [
    ['Personenstandsgesetz, § 18: Anzeige der Geburt', 'https://www.gesetze-im-internet.de/pstg/__18.html'],
    ['BIÖG (familienplanung.de): Die Nachsorge-Hebamme', 'https://www.familienplanung.de/schwangerschaft/nach-der-geburt/das-wochenbett/hebammen-nachsorge/'],
    ['BIÖG (kindergesundheit-info.de): Die Untersuchungen U1 bis U9', 'https://www.kindergesundheit-info.de/themen/frueherkennung-u1-u9-und-j1/untersuchungen-u1-bis-u9/die-untersuchungen-u1-bis-u9/'],
    STIKO, MURL, KURSE,
  ],
  paths: [RAUCH, SEELSORGE, KUMMER, KURSE],
  bodychange: [SEELSORGE],
  eating: [['BIÖG: Telefonberatung zu Essstörungen', 'https://essstoerungen.bioeg.de/hilfe-finden/welche-beratung-gibt-es/telefonberatung/'], SEELSORGE],
  pcoslife: [['DDG und DGE: Aus PCOS wird PMOS (2026)', 'https://www.ddg.info/fileadmin/user_upload/09_Presse/Pressemitteilungen/2026/20260626_PM_DDG_DGE_PMOS_F.pdf'], SEELSORGE],
  pillmeds: [
    ['AkdÄ: Tirzepatid und Verhütung (2026)', 'https://www.akdae.de/arzneimittelsicherheit/drug-safety-mail/newsdetail/drug-safety-mail-2026-38'],
    ['BIÖG (familienplanung.de): Die Pille danach', 'https://www.familienplanung.de/verhuetung/verhuetungspannen/pille-danach/'],
  ],
  transperiod: [SEELSORGE],
  neuro: [SEELSORGE],
  infertmind: [SEELSORGE],
  relation: [PEP, ['BAG Täterarbeit Häusliche Gewalt: Beratungsstellen', 'https://www.bag-taeterarbeit.de/beratungsstellen/']],
  sexting: [
    KUMMER,
    ['JUUUPORT: Beratung', 'https://www.juuuport.de/hilfe/beratung'],
    ['Polizeiliche Kriminalprävention: Melden statt teilen', 'https://polizei-beratung.de/fileadmin/Medien/333-FB-Melden-statt-teilen-Erziehungsberechtigte.pdf'],
    ['Internet-Beschwerdestelle (eco und FSM)', 'https://www.internet-beschwerdestelle.de/'],
    ['Strafgesetzbuch, § 184b', 'https://www.gesetze-im-internet.de/stgb/__184b.html'],
    ['Strafgesetzbuch, § 184c', 'https://www.gesetze-im-internet.de/stgb/__184c.html'],
    SEELSORGE,
  ],
  afterabort: [
    ['IQWiG: Nach einem Schwangerschaftsabbruch', 'https://www.gesundheitsinformation.de/nach-einem-schwangerschaftsabbruch.html'],
    ['BIÖG (familienplanung.de): medikamentöser Abbruch', 'https://www.familienplanung.de/schwangerschaftskonflikt/schwangerschaftsabbruch/der-medikamentoese-schwangerschaftsabbruch/'],
    SEELSORGE,
  ],
  afterloss: [VERLUST, SEELSORGE],
  babyloss: [VERLUST, SEELSORGE],
  partnerpp: [['BIÖG (kindergesundheit-info.de): Schlafumgebung', 'https://www.kindergesundheit-info.de/themen/schlafen/0-12-monate/schlafumgebung/']],
  perte: [
    ['Mutterschutzgesetz, § 3: Schutzfristen', 'https://www.gesetze-im-internet.de/muschg_2018/__3.html'],
    ['Familienportal: Regelungen bei Fehl- und Totgeburten', 'https://familienportal.de/familienportal/familienleistungen/mutterschutz/welche-regelungen-gelten-bei-fehl-und-totgeburten--125128'],
    ['AWMF: Leitlinie Früher Schwangerschaftsverlust im 1. Trimenon (2025)', 'https://register.awmf.org/assets/guidelines/015-076l_S2k_Frueher-Schwangerschaftsverlust-im-1-Trimenon_2025-01.pdf'],
    ['IQWiG: Nach einem Schwangerschaftsabbruch', 'https://www.gesundheitsinformation.de/nach-einem-schwangerschaftsabbruch.html'],
    ['BIÖG (familienplanung.de): medikamentöser Abbruch', 'https://www.familienplanung.de/schwangerschaftskonflikt/schwangerschaftsabbruch/der-medikamentoese-schwangerschaftsabbruch/'],
    ['BIÖG (familienplanung.de): operativer Abbruch', 'https://www.familienplanung.de/schwangerschaftskonflikt/schwangerschaftsabbruch/der-operative-instrumentelle-schwangerschaftsabbruch/'],
    VERLUST, SEELSORGE,
  ],
  premieres: [
    ['Loveline (BIÖG): Meine Menstruation', 'https://www.loveline.de/themen/maedchen/meine-menstruation/'],
    ['pro familia: Menstruation (Broschüre für Jugendliche)', 'https://www.profamilia.de/fileadmin/publikationen/Jugendliche/Broschuere_Menstruation.pdf'],
    ['Frauenärzte im Netz: wenn die erste Periode ausbleibt', 'https://www.frauenaerzte-im-netz.de/aktuelles/meldung/ausbleiben-der-ersten-regelblutung-sollte-arzt-abklaeren/'],
    ['gesund.bund.de: Grippe (kein ASS für Kinder und Jugendliche)', 'https://gesund.bund.de/en/grippe-influenza'],
    ['Nummer gegen Kummer: Kinder- und Jugendtelefon', 'https://www.nummergegenkummer.de/kinder-und-jugendberatung/kinder-und-jugendtelefon/'],
    SEELSORGE,
  ],
  health: [
    ['BfArM: Checkliste kombinierte hormonelle Verhütungsmittel (2021)', 'https://www.bfarm.de/SharedDocs/Downloads/DE/Arzneimittel/Pharmakovigilanz/Risikoinformationen/EducationMaterial/Anlagen/g-l/kombinierte-hormonelle-kontrazeptiva-aerzte.pdf?__blob=publicationFile'],
    ['DGfE: Epilepsie bei Frauen im gebärfähigen Alter', 'https://www.dgfe.org/wegweiser-epilepsie/die-leitlinie-zum-nachlesen/detail/epilepsie-bei-frauen-im-gebaerfaehigen-alter'],
    ['Embryotox (Charité): Lamotrigin', 'https://www.embryotox.de/arzneimittel/details/ansicht/medikament/lamotrigin'],
  ],
  daily: [CERVIX],
  peri: [CHECKUP],
  ivg: [
    ['Strafgesetzbuch, § 218a', 'https://www.gesetze-im-internet.de/stgb/__218a.html'],
    ['Strafgesetzbuch, § 219: Beratung', 'https://www.gesetze-im-internet.de/stgb/__219.html'],
    ['BMBFSFJ: Schwangerschaftsabbruch', 'https://www.bmbfsfj.bund.de/bmbfsfj/themen/familie/schwangerschaft-und-kinderwunsch/schwangerschaftsabbruch-abtreibung--81020'],
    ['BIÖG (familienplanung.de): Rechtslage und Fristen', 'https://www.familienplanung.de/schwangerschaftskonflikt/schwangerschaftsabbruch/schwangerschaftsabbruch-rechtslage-indikationen-und-fristen/'],
    ['BIÖG (familienplanung.de): Kosten', 'https://www.familienplanung.de/schwangerschaftskonflikt/schwangerschaftsabbruch/die-kosten-eines-schwangerschaftsabbruchs/'],
    ['BIÖG (familienplanung.de): medikamentöser Abbruch', 'https://www.familienplanung.de/schwangerschaftskonflikt/schwangerschaftsabbruch/der-medikamentoese-schwangerschaftsabbruch/'],
    ['BIÖG (familienplanung.de): operativer Abbruch', 'https://www.familienplanung.de/schwangerschaftskonflikt/schwangerschaftsabbruch/der-operative-instrumentelle-schwangerschaftsabbruch/'],
    ['pro familia: Schwangerschaftsabbruch (2025)', 'https://www.profamilia.de/fileadmin/publikationen/Reihe_Koerper_und_Sexualtitaet/schwangerschaftsabbruch.pdf'],
  ],
  ec: [['BIÖG (familienplanung.de): Die Pille danach', 'https://www.familienplanung.de/verhuetung/verhuetungspannen/pille-danach/'], NOTFALL],
  contraception: [KOST],
  infections: [['BIÖG (liebesleben.de): STI-Tests', 'https://www.liebesleben.de/fuer-alle/sexuell-uebertragbare-infektionen/sti-tests/']],
  breast: [['G-BA: Früherkennung im Überblick', 'https://www.g-ba.de/themen/methodenbewertung/frueherkennungsuntersuchungen/']],
  miscarriage: [['Mutterschutzgesetz, § 3: Schutzfristen', 'https://www.gesetze-im-internet.de/muschg_2018/__3.html']],
  endometriosis: [['Endometriose-Vereinigung Deutschland: Beratung', 'https://www.endometriose-vereinigung.de/beratung/']],
  help: [
    ['TelefonSeelsorge', 'https://www.telefonseelsorge.de/telefon/'],
    ['Nummer gegen Kummer: Kinder- und Jugendtelefon', 'https://www.nummergegenkummer.de/kinder-und-jugendberatung/kinder-und-jugendtelefon/'],
    ['Hilfetelefon Gewalt gegen Frauen', 'https://www.hilfetelefon.de/'],
    ['Hilfe-Telefon Sexueller Missbrauch', 'https://www.hilfe-portal-missbrauch.de/hilfe-telefon'],
    ['Hilfetelefon Gewalt an Männern', 'https://www.maennerhilfetelefon.de/'],
    ['gesund.bund.de: Unterstützung in der Schwangerschaft', 'https://gesund.bund.de/wege-im-gesundheitswesen/schwangerschaft-und-geburt/schwangerschaft/unterstuetzung-und-hilfe'],
  ],
};
export default s;

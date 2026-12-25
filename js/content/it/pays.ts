// Propre au pays : lignes d'aide et étapes du suivi de grossesse (sources dans ../src/x_it.ts).
export default {
  /** Un luogo del paese: [parole, titolo, testo, articolo]. Fonte: https://www.regione.toscana.it/-/i-consultori */
  place: ["consultori[a-z]*", "Il consultorio familiare", "Ti accoglie per la contraccezione, un progetto di gravidanza, la gravidanza, il dopo parto o un colloquio, anche prima dei 18 anni. Di solito è gratuito e senza ricetta; per alcune visite servono la ricetta e il ticket. Cerca quello della tua ASL.", "firstgyn"],
  help: [
 [
  "Il morale",
  [
   [
    "0223272327",
    "02 2327 2327",
    "**Telefono Amico**: ascolto, 24 ore su 24."
   ]
  ]
 ],
 [
  "Violenza e protezione",
  [
   [
    "1522",
    "1522",
    "**Antiviolenza e stalking**: gratuito, anonimo, 24 ore su 24."
   ],
   [
    "114",
    "114",
    "**Emergenza Infanzia**: se tu o un'altra persona minorenne siete in pericolo."
   ]
  ]
 ],
 [
  "Se hai meno di 18 anni",
  [
   [
    "19696",
    "19696",
    "**Telefono Azzurro**: gratuito, 24 ore su 24."
   ]
  ]
 ],
 [
  "Contraccezione, gravidanza, infezioni",
  [
   [
    "-",
    "Consultorio familiare",
    "contraccezione, gravidanza, dopo parto, giovani. Di solito gratuito e senza ricetta. Cerca quello della tua ASL."
   ],
   [
    "800861061",
    "800 861 061",
    "**Telefono Verde AIDS e IST**: gratuito, anonimo, dal lunedì al venerdì, 13-18."
   ]
  ]
 ]
],
  steps: [
 [
  6,
  10,
  "Prima visita",
  "Esami del sangue e delle urine e un'ecografia per datare la gravidanza, gratuiti con l'esenzione. Se non hai avuto la toxoplasmosi, il test si ripete ogni 4-6 settimane."
 ],
 [
  11,
  13,
  "Test combinato",
  "Un'ecografia e un prelievo di sangue, gratuiti, per lo screening della trisomia 21. Puoi accettarlo o rifiutarlo."
 ],
 [
  19,
  21,
  "Ecografia morfologica",
  "Verifica gli organi e la crescita del bebè."
 ],
 [
  20,
  30,
  "Corso di accompagnamento alla nascita",
  "Gratuito nei consultori familiari. Iscriviti presto."
 ],
 [
  24,
  27,
  "Test del diabete gestazionale",
  "Solo se c'è un fattore di rischio, a volte già dalle 14 settimane. Chiedi se è il tuo caso."
 ],
 [
  27,
  36,
  "Vaccino contro la pertosse",
  "Raccomandato a ogni gravidanza, idealmente alla 28ª settimana, per proteggere il bebè fin dalla nascita."
 ],
 [
  28,
  32,
  "Esami del terzo trimestre",
  "Esami del sangue. Un'ecografia si fa solo se c'è un motivo medico."
 ],
 [
  30,
  33,
  "Congedo di maternità",
  "Se lavori: comincia in genere 2 mesi prima della data prevista e dura 5 mesi. Chiedi prima il certificato di gravidanza, inviato online all'INPS."
 ],
 [
  36,
  37,
  "Tampone per lo streptococco B",
  "Un tampone vaginale, gratuito, per proteggere il bebè durante il parto."
 ],
 [
  40,
  41,
  "Termine",
  "La data presunta è a 40 settimane. Dalle 41 si controllano il battito del bebè e la quantità di liquido."
 ]
],
};

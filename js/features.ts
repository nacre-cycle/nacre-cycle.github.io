// Tout ce qu'on peut ouvrir dans Nacre, avec les mots que les gens emploient (0.100). Sert à « Dis-le à Nacre » et à la recherche d'Explorer.
import { noWomb } from './womb.ts';
import { S } from './app.ts';
import { esc } from './core.ts';
import { icon } from './icons.ts';
import { t } from './i18n.ts';
import { content } from './content.ts';

const fold = (x: string) => ' ' + x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
/** Trop courants pour chercher quoi que ce soit : « je pleure tout le temps » ne doit pas proposer « Tout supprimer ». */
const VAGUE = new Set(fold('mode tout tous toute toutes temps fois jour jours chose faire fait avoir suis nacre app appli trop tres beaucoup toujours encore depuis all time day days thing always everything really todo todos toda tiempo tempo dia dias siempre sempre muito muy alles immer zeit tag tage sehr tutto tutti giorno giorni sempre molto').trim().split(' '));
export const useful = (words: string[]) => words.filter((w) => !VAGUE.has(w));

type Feat = [ic: string, title: string, sub: string, attrs: string, words?: string, modes?: string];
const FEATURES = (): Feat[] => [
  ['down', t('Sauvegarder (fichier chiffré)'), t('Changer de téléphone, copie de sécurité'), 'data-sheet="export"', 'backup copie nouveau telephone copia sicherung'],
  ['up', t('Restaurer ou importer'), t('Fichier .nacre, Flo, Clue, drip, Apple Santé'), 'data-sheet="import"', 'recuperer restore flo clue'],
  ['lock', t('Code de verrouillage'), t('Protéger l\'ouverture de l\'app'), 'data-sheet="pin"', 'mot de passe password pin contrasena senha passwort'],
  ['bell', t('Rappels'), t('Dans l\'app et en notification'), 'data-sheet="reminders"', 'notification alarme reminder'],
  ['bell', t('Mes rappels'), t('Rendez-vous, traitement, ce que tu veux'), 'data-sheet="myrem"'],
  ['pill', t('Ma contraception'), t('Pilule, stérilet, implant, anneau, patch'), 'data-sheet="contra"'],
  ['pill', t('Mes traitements'), t('Fer, hormones… à cocher'), 'data-sheet="treat"', 'medicament medicaments fer comprime cachet hormone thm iron medication tablets hierro medicamento ferro remedio medikament eisen tabletten farmaci pastiglie'],
  ['heart', t('Ma tension'), t('Noter mes mesures'), 'data-sheet="bp"', 'tension arterielle hypertension blood pressure presion arterial hipertension pressao blutdruck pressione ipertensione'],
  ['user', t('Ma santé, en clair'), t('Endométriose, migraine, tension…'), 'data-sheet="health"', 'maladie diagnostic endometriose sopk migraine epilepsie diabete thyroide phlebite condition health enfermedad doenca krankheit malattia'],
  ['smile', t('Mes premières règles'), t('Normal, quoi faire, quoi dire'), 'data-sheet="first"', 'premieres regles ado collegue fille first period primera regla primeira menstruacao erste periode prime mestruazioni'],
  ['temp', t('Ma périménopause'), t('Mois sans règles, bouffées de chaleur, sommeil'), 'data-sheet="perilog"', 'mes signes menopause bouffees'],
  ['sos', t('Oubli ou rapport à risque ?'), t('Oubli de pilule, contraception d\'urgence : quoi faire maintenant'), 'data-sheet="urgent"', 'pilule oubliee capote preservatif lendemain'],
  ['user', t('Ma situation'), t('Grossesse, post-partum, périménopause…'), 'data-sheet="mode"'],
  ['eye', t('Mode discret'), t('Nom « Carnet », pas de logo, notifications neutres'), 'data-a2="safe"', 'cacher masquer discret secret parents hide discreet ocultar esconder discreto verstecken diskret nascondere discreta'],
  ['today', t('Mon accueil'), t('Choisir et ranger les cartes'), 'data-sheet="home"'],
  ['note', t('Ce que je note'), t('Catégories, symptômes, humeurs'), 'data-sheet="categories"'],
  ['print', t('Rapport pour ma consultation'), t('Résumé imprimable ou en PDF'), 'data-sheet="report"', 'consultation medecin gyneco gynecologue sage femme docteur rendez vous rdv preparer demander questions pdf exporter export imprimer print appointment prepare cita preparar termin vorbereiten appuntamento doctor report medico imprimir arzt drucken stampare'],
  ['note', t('Faire le point'), t('Un résumé pour ta consultation'), 'data-sheet="point"', 'test endometriose sopk questionnaire consultation bilan symptom checker check'],
  ['file', t('Exporter en tableau (CSV)'), t('Excel, tableur'), 'data-sheet="csv"', 'exporter export tableur excel csv exportar exportieren esportare'],
  ['calendar', t('Ajouter à mon agenda'), t('Prochaines règles dans l\'agenda du téléphone'), 'data-sheet="ics"'],
  ['heart', t('Partager avec un ou une partenaire'), t('Un message que tu envoies toi-même'), 'data-sheet="partner"', 'copain copine mari femme mec conjoint partager share boyfriend girlfriend husband wife compartir novio novia pareja compartilhar namorado parceiro teilen freund partner condividere ragazzo'],
  ['pulse', t('Ma douleur'), t('Où, comment, ce qui soulage'), 'data-sheet="painlog"', 'crampes mal cramps pain dolor dor schmerz dolore'],
  ['today', t('Le cycle, jour par jour'), t('Schéma animé, hormones, ovulation'), 'data-sheet="cyclelab"', 'hormones oestrogene progesterone'],
  ['history', t('Comparer mes cycles'), t('Cycles côte à côte'), 'data-sheet="compare"', 'comparer compare comparar vergleichen confrontare cycles'],
  ['spark', t('Bilan du cycle'), t('Ce qui a changé'), 'data-sheet="review"', 'bilan resume review resumen balanco ruckblick riepilogo'],
  ['moon', t('Avant mes règles'), t('Syndrome prémenstruel ou pas ?'), 'data-sheet="pms"', 'spm tdpm syndrome premenstruel pms pmdd premenstrual tpm premestruale'],
  ['pulse', t('Ce qui va avec quoi'), t('Habitudes et symptômes'), 'data-sheet="links"', 'lien liens cause declencheur correlation trigger relacion ausloser causa'],
  ['file', t('Carnet de consultation'), t('Mes questions, ce qu\'on m\'a dit'), 'data-sheet="visits"', 'rendez vous rdv consultation appointment cita consulta termin appuntamento'],
  ['pill', t('Avant / après'), t('Depuis un traitement'), 'data-sheet="beforeafter"', 'traitement effet before after antes despues vorher nachher prima dopo'],
  ['calendar', t('Mes moments'), t('Un événement pendant mes règles ?'), 'data-sheet="moments"', 'vacances voyage examen mariage evenement holiday trip event viaje viagem urlaub vacanza'],
  ['spark', t('Ton année en résumé'), t('Tes cycles, tes symptômes, ce que tu as noté. Calculé sur ton téléphone.'), 'data-sheet="year"', 'annee bilan year ano jahr anno'],
  ['bell', t('Journal des alertes'), t('Les messages santé affichés par Nacre, avec leur date.'), 'data-sheet="alertlog"', 'alerte alertes messages alerts alertas hinweise avvisi'],
  ['search', t('Analyse par symptôme'), t('Quand ça revient'), 'data-sheet="symstats"'],
  ['sun', t('Courbes'), t('Énergie, sommeil, stress'), 'data-sheet="trends"', 'graphique poids sommeil chart weight'],
  ['info', t('Quand consulter ?'), t('Ce que tes notes signalent'), 'data-sheet="consult"', 'medecin inquiet normal doctor'],
  ['shield', t('Mes examens'), t('Dépistages et vaccins'), 'data-sheet="prevention"', 'frottis mammographie vaccin hpv depistage smear mammogram vaccine citologia mamografia vacuna vacina impfung vorsorge pap test vaccino'],
  ['note', t('Mes notes'), t('Toutes tes notes, avec recherche'), 'data-sheet="notes"', 'journal diary'],
  ['calendar', t('Ajouter des règles passées'), t('Retrouver ton historique'), 'data-sheet="pastp"'],
  ['leaf', t('Un moment pour soi'), t('Respiration guidée, conseils contre les crampes'), 'data-sheet="breathe"', 'respirer stress calme breathe respirar atmen respirare'],
  ['heart', t('Étirements doux'), t('Postures dessinées'), 'data-sheet="stretch"', 'yoga exercice stretching estiramientos alongamento dehnen'],
  ['pulse', t('Exercices du périnée'), t('Serrer, relâcher, à ton rythme'), 'data-sheet="kegel"', 'kegel fuite fuites plancher pelvien pelvic floor suelo pelvico assoalho beckenboden pavimento pelvico'],
  ['moon', t('Sons apaisants'), t('Pluie, vagues, vent'), 'data-sheet="sounds"', 'dormir bruit blanc sleep noise dormire schlafen'],
  ['drop', t('Minuteur de protection'), t('Quand la changer'), 'data-sheet="protimer"', 'tampon cup coupe serviette timer', '!pregnancy'],
  ['spark', t('Vrai ou faux ?'), t('Sept questions'), 'data-sheet="quiz"', 'quiz jeu'],
  ['book', t('Lexique'), t('Les mots expliqués'), 'data-sheet="words"', 'definition mot glossaire glossary'],
  ['heart', t('Mes essais'), t('Ce cycle, en un coup d\'œil'), 'data-sheet="ttc"', 'essai essais bebe concevoir infertilite fertilite trying conceive ttc embarazo engravidar tentar kinderwunsch concepimento', 'conception'],
  ['baby', t('Semaine par semaine'), t('Ton bébé, ton corps'), 'data-sheet="pregweek"', 'grossesse pregnancy embarazo gravidez schwangerschaft gravidanza', 'pregnancy'],
  ['leaf', t('Puis-je en manger ?'), t('Aliments et grossesse'), 'data-sheet="food"', 'manger aliment aliments fromage sushi cafe poisson food cheese comida queso queijo essen kase cibo formaggio', 'pregnancy'],
  ['heart', t('Mouvements'), t('Compter les mouvements du bébé'), 'data-sheet="kicks"', 'bebe bouge coups kicks movimientos bewegungen movimenti', 'pregnancy'],
  ['pulse', t('Contractions'), t('Durée et écart'), 'data-sheet="contr"', 'travail accouchement labour parto wehen travaglio', 'pregnancy'],
  ['check', t('Ma valise'), t('Pour la maternité'), 'data-sheet="bag"', 'maternite hospital bag maleta mala kliniktasche valigia', 'pregnancy'],
  ['note', t('Mes souhaits'), t('Pour la naissance'), 'data-sheet="birthplan"', 'projet de naissance birth plan plan de parto geburtsplan piano parto', 'pregnancy'],
  ['heart', t('Après la naissance'), t('Étape par étape'), 'data-sheet="after"', 'accouchement post partum lochies postpartum puerperio wochenbett', 'postpartum'],
  ['baby', t('Carnet du bébé'), t('Repas, couches, sommeil'), 'data-sheet="baby"', 'tetee allaitement biberon couche breastfeeding bottle nappy lactancia panal mamada fralda stillen windel poppata pannolino', 'postpartum'],
  ['sos', t('Signes d\'urgence'), t('Quand appeler tout de suite'), 'data-sheet="info" data-page="emergency"'],
  ['sos', t('Après l\'accouchement : quand appeler'), t('Les signes à connaître après un accouchement'), 'data-sheet="info" data-page="afterbirth"', '', 'postpartum'],
  ['heart', t('Ressources d\'aide'), t('Numéros utiles, gratuits'), 'data-sheet="info" data-page="help"', 'triste pleure pleurer violence suicide seule seul depression cry sad llorar chorar weinen piangere'],
  ['globe', t('Langue'), t('Réglages'), 'data-a2="look"', 'langue language idioma lingua sprache anglais english espanol deutsch italiano portugues'],
  ['sun', t('Apparence'), t('Réglages'), 'data-a2="look"', 'theme sombre clair couleur dark light mode taille texte tema oscuro escuro dunkel scuro police agrandir caracteres malvoyante size bigger font letra tamano ampliar grande tamanho fonte aumentar schrift textgrosse grosser carattere dimensione ingrandire'],
  ['trash', t('Tout supprimer'), t('Efface tout de ce téléphone'), 'data-sheet="wipe"'],
  ['shield', t('Ce que Nacre voit et ne voit pas'), t('Vie privée, chiffrement'), 'data-sheet="info" data-page="privacy"', 'donnees confidentialite vie privee privacy data datos dados daten dati'],
];
const DELETE = /(?:supprim|effac|delet|eras|borr|elimin|apag|exclu|losch|cancell)/;
/** Outils et parcours qui répondent à ces mots, les plus proches d'abord. */
export function findFeatures(words: string[], max = 3): Feat[] {
  const st = useful(words).map((w) => (w.length > 5 ? w.slice(0, Math.max(5, w.length - 2)) : w)), m = S.state.profile.mode, loss = !!S.state.profile.loss;
  if (!st.length) return [];
  const hits = (x: string) => { const f = fold(x); return st.filter((w) => f.includes(' ' + w + (w.length <= 3 ? ' ' : ''))).length; };
  const asks = words.some((w) => /^(?:enceint|grossess|pregnan|embaraz|gravid|schwang|incint)/.test(w));
  const ok = (x: Feat) => (!x[5] || (asks && x[5] === 'pregnancy') || (x[5][0] === '!' ? m !== x[5].slice(1) : m === x[5] || (x[5] === 'postpartum' && !!S.state.profile.birth))) && !(x[0] === 'sos' && noWomb(S.state.profile)) && !(loss && /"baby"|"after"|"kicks"/.test(x[3])) && (!x[3].includes('"wipe"') || st.some((w) => DELETE.test(w)));
  const ways: Feat[] = ((content()?.paths || []) as { id: string; t: string; s: string; i: string }[]).map((p) => [p.i, p.t, `${t('Parcours')} · ${p.s}`, `data-sheet="path" data-id="${p.id}"`]);
  // Deux mots : les deux ; davantage : la plupart. « Règles abondantes » ne propose pas « Ajouter des règles passées ».
  const need = st.length <= 2 ? st.length : Math.ceil(st.length * 0.6), count = (x: string) => { const f = fold(x); return st.filter((w) => f.includes(' ' + w + (w.length <= 3 ? ' ' : ''))).length; };
  return [...FEATURES().filter(ok), ...ways].map((x) => ({ x, c: count(`${x[1]} ${x[2]} ${x[4] || ''}`), n: Math.max(hits(x[1]) * 2 + hits(x[2]), hits(x[4] || '') * 2) })).filter((o) => o.c >= need && o.n > 0).sort((a, b) => b.n - a.n).slice(0, max).map((o) => o.x);
}
export const featRow = (x: Feat) => `<button class="li" ${x[3].startsWith('data-a2') ? `data-a="me" data-v="${x[3].slice(9, -1)}"` : `data-a="open" ${x[3]}`}>${icon(x[0])}<span class="lt"><b>${esc(x[1])}</b><small>${esc(x[2])}</small></span>${icon('chev', 18, 'chev')}</button>`;

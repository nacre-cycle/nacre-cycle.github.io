// Journal des changements lisible (0.48.0) : chaque version en une ou deux lignes, pour que rien ne change en silence.
import { sheetView } from './app.ts';
import { APP_VERSION } from './core.ts';
import { t } from './i18n.ts';

const LOG = (): [string, string[]][] => [
  ['0.58', [t('Export en tableau : choix de la période, notes incluses seulement si tu le veux, et toutes les catégories récentes (stress, sommeil, protections…).')]],
  ['0.57', [t('Nacre+ : avant / après — compare tes cycles avant et après un traitement ou une nouvelle contraception.')]],
  ['0.56', [t('La barre « Nouvelle version prête » ne cache plus le bouton principal à la première ouverture, et s\'affiche dans ta langue.'), t('Ajouter des règles passées : une date et une durée, mois après mois, pour retrouver ton historique en quelques gestes.')]],
  ['0.55', [t('Recherche dans les notes : sans tenir compte des accents, avec l\'extrait trouvé surligné et le jour du cycle.')]],
  ['0.54', [t('Mon kit des règles : une petite liste à préparer, à cocher dans le rappel quelques jours avant tes règles.')]],
  ['0.53', [t('Nacre+ : la courbe de température apparaît dans le rapport santé à imprimer.')]],
  ['0.52', [t('Nacre+ : courbe de température détaillée (ligne de base, mesures exclues, glaire, export en image).')]],
  ['0.51', [t('Journée difficile : quand tu notes une douleur forte, l\'accueil se simplifie et l\'aide arrive en premier.')]],
  ['0.50', [t('Nacre+ : carnet de consultation, pour préparer tes questions et garder ce qu\'on t\'a dit.')]],
  ['0.49', [t('Résumé de fin de règles : durée, intensité et comparaison avec les précédentes.')]],
  ['0.48', [t('Ce journal des changements.')]],
  ['0.47', [t('Nacre+ : « Mes moments », pour savoir si un événement risque de tomber pendant tes règles.')]],
  ['0.46', [t('Calendrier : touche un jour pour voir où il se situe dans ton cycle et ce que tu as noté.')]],
  ['0.45', [t('Mes rappels : rendez-vous, médicament ou test, une fois, chaque semaine, chaque mois ou un jour du cycle.')]],
  ['0.44', [t('Écran de verrouillage plus clair, et adapté aux petits écrans.')]],
  ['0.42', [t('Message partenaire : rien ne laisse deviner ta fenêtre fertile si tu ne la partages pas.')]],
  ['0.40', [t('Bibliothèque : filtres par thème.')]],
  ['0.36', [t('Grossesse : la frise des grandes étapes du suivi, avec leurs dates.')]],
  ['0.33', [t('Démarrage plus rapide : chaque langue se charge seulement si tu en as besoin.')]],
  ['0.30', [t('Calendrier : « Modifier mes règles » pour ajouter ou enlever des jours d\'un toucher.')]],
  ['0.27', [t('Historique refait : ton rythme en un coup d\'œil, et des raccourcis vers les analyses.')]],
  ['0.26', [t('Nouvelle situation « Traitement hormonal », avec des prévisions et des alertes adaptées.')]],
  ['0.25', [t('Saisie du jour plus rapide : suggestions, raccourcis et bouton « Terminé » toujours visible.')]],
  ['0.23', [t('Score de flux : compter tes protections pour mesurer des règles abondantes.')]],
  ['0.18', [t('Faux code, sortie rapide et effacement automatique des vieilles données.')]],
  ['0.17', [t('Nacre+ : des fonctions nouvelles en option. Ce qui est gratuit le reste.')]],
];

sheetView('changelog', () => `<h2>${t('Nouveautés')}</h2>
  <p class="muted">${t('Ce qui a changé dans Nacre, version par version. Version actuelle : {v}.', { v: APP_VERSION })}</p>
  <ol class="clog">${LOG().map(([v, xs]) => `<li><b>${v}</b><span>${xs.join(' ')}</span></li>`).join('')}</ol>
  <p class="small">${t('Une fonction ne disparaît jamais sans être annoncée ici.')}</p>
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`);

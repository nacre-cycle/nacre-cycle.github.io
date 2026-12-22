// Premières règles, pour une personne de 9 à 15 ans : ce qui est normal, ce dont on parle, les mots, des messages, des gestes.
// Sources dans ../src/perte.ts (clé premieres). Ni fertilité ni sexualité d'office : ces sujets ont leurs propres articles.
export default {
  ok: [
    [`Les avoir avant ou après les autres`, `Les premières règles arrivent souvent vers 12 ans, parfois dès 8 ans, parfois vers 15 ans. Ton corps a son propre calendrier, et ce n'est pas une course.`],
    [`Des règles qui ne viennent pas chaque mois`, `Au début, elles peuvent sauter un mois ou revenir vite. Il faut souvent quelques années pour qu'un rythme s'installe.`],
    [`Du sang rouge, rose ou marron`, `La couleur change selon les jours. Le marron est fréquent, surtout au début et à la fin.`],
    [`Très peu de sang`, `Les premières fois, ce sont parfois juste quelques taches pendant deux ou trois jours. Et même quand ça paraît beaucoup, c'est en général quelques cuillères à soupe en tout.`],
    [`De petits morceaux dans le sang`, `Ce sont des caillots : du sang qui s'est épaissi. Petits, ils sont courants. S'ils sont gros, plus larges qu'une pièce de 2 euros, ou très nombreux, parles-en.`],
    [`Le ventre qui tire`, `Des crampes légères dans le ventre ou le dos sont courantes, surtout les premiers jours. Une bouillotte tiède, une douche chaude ou un peu de marche peuvent aider. Demande à un adulte avant de prendre un médicament, et pas d'aspirine avant 16 ans sans avis médical.`],
    [`Des pertes claires ou blanches`, `Un liquide dans ta culotte peut apparaître des mois avant les premières règles. Si ça gratte, si ça brûle ou si l'odeur devient forte, dis-le à un adulte.`],
    [`Une tache sur un vêtement`, `Ça arrive à presque tout le monde un jour. Un pull noué autour de la taille, et tu as le temps de te changer.`],
  ],
  talk: [
    [`Ta protection est trempée en 1 à 2 heures`, `Tu perds peut-être trop de sang, et cela se soigne. Si une protection est traversée toutes les heures deux heures de suite, ou si tu as la tête qui tourne, appelle le 15 ou le 112, avec un adulte si tu peux.`, `Le jour même`],
    [`La douleur t'empêche d'aller en cours`, `Avoir très mal n'est pas une étape obligatoire. Dis-le à un adulte : il existe des solutions, et un ou une médecin peut chercher la cause. Si une douleur très forte arrive d'un coup, ou avec un malaise, appelle le 15 ou le 112.`, `Dès cette fois-ci`],
    [`Tes règles durent plus de 7 jours`, `Note le premier et le dernier jour. Un ou une médecin peut vérifier que tout va bien et que tu ne manques pas de fer.`, `Cette semaine`],
    [`Plus rien depuis 3 mois`, `Des règles qui sautent un mois, c'est courant au début. Trois mois sans règles, on en parle, surtout si tu manges peu, si tu fais beaucoup de sport ou si tu vis une période difficile.`, `Au bout de 3 mois`],
    [`Pas encore de règles à 15 ans`, `Le plus souvent, ce n'est pas grave, mais un ou une médecin peut vérifier. Si rien n'a commencé à changer dans ton corps, on peut en parler dès 13 ans. Pareil si tes seins ont commencé à pousser il y a plus de 3 ans.`, `À 15 ans, ou dès 13 ans sans aucun signe`],
    [`De la fièvre avec un tampon ou une coupe`, `Retire la protection tout de suite, préviens un adulte et demande un avis médical le jour même. Avec une forte fièvre, des boutons, des vomissements ou un malaise, appelle le 15 ou le 112, et dis que tu portais un tampon ou une coupe. C'est rare, mais grave.`, `Tout de suite`],
    [`Quelqu'un te touche sans ton accord`, `Ton corps est à toi, et ce n'est jamais ta faute. Parles-en à un adulte de confiance ; s'il ne t'écoute pas, va voir quelqu'un d'autre. En France, le 119 répond jour et nuit, gratuitement. En danger maintenant, appelle le 17 ou le 112.`, `Dès que tu peux, même longtemps après`],
  ],
  words: [
    [`Règles`, `Du sang qui s'écoule par le vagin pendant quelques jours, en général 2 à 7. Ce n'est pas une blessure.`],
    [`Cycle`, `Le temps entre le premier jour des règles et le premier jour des règles suivantes. Au début, il change beaucoup d'une fois à l'autre.`],
    [`Utérus`, `Un organe creux dans le bas du ventre. Sa paroi s'épaissit, puis s'en va avec un peu de sang : ce sont les règles.`],
    [`Vagin`, `Le passage qui relie l'utérus à l'extérieur du corps. Il se nettoie seul : on ne lave pas l'intérieur.`],
    [`Vulve`, `La partie extérieure, celle que tu peux voir avec un miroir. Il en existe de toutes les formes.`],
    [`Pertes`, `Un liquide clair, blanc ou un peu jaune qui vient du vagin. Il fait partie du fonctionnement du corps.`],
    [`Flux`, `La quantité de sang qui coule. Sur les paquets, « flux léger » ou « flux abondant » aide à choisir la bonne protection.`],
    [`Hormones`, `Des messagers fabriqués par le corps. Pendant la puberté, ce sont elles qui lancent les changements, les règles comprises.`],
  ],
  say: [
    { to: `À un parent`, m: `J'ai eu mes règles aujourd'hui. Ça va. Est-ce que tu peux acheter des serviettes ? Je préfère qu'on en parle juste tous les deux.` },
    { to: `À un parent, quand ça ne va pas`, m: `J'ai trop mal au ventre à cause de mes règles, et ça m'empêche de suivre en cours. Est-ce qu'on peut prendre un rendez-vous avec un ou une médecin ?` },
    { to: `À l'infirmerie`, m: `Bonjour, j'ai mes règles et je n'ai pas de protection. Est-ce que je peux en avoir une, et rester un moment au calme ?` },
    { to: `À un ami ou une amie`, m: `Tu aurais une serviette ? J'ai mes règles et je n'ai rien sur moi. Tu peux venir avec moi aux toilettes ?` },
    { to: `À un adulte de confiance`, m: `Il faut que je te parle de quelque chose d'important, et ce n'est pas facile à dire. Est-ce qu'on peut se voir aujourd'hui, sans les autres ?` },
  ],
  how: [
    [`Mettre une serviette`, `- Lave-toi les mains.
- Enlève le papier qui couvre la colle.
- Colle la serviette au milieu de ta culotte, partie douce vers toi.
- S'il y a des ailettes, replie-les sous la culotte.
- Change-la toutes les 4 à 6 heures, plus tôt si elle est mouillée ou pleine.`],
    [`Changer au collège`, `- Prends une protection neuve en allant aux toilettes, dans ta poche ou ta trousse.
- Décolle l'ancienne et enroule-la dans du papier ou dans l'emballage de la neuve.
- Jette-la à la poubelle, jamais dans les toilettes.
- Mets la neuve, puis lave-toi les mains.
- Rien sur toi ? Demande à l'infirmerie, à un adulte ou à quelqu'un de ta classe.`],
    [`Laver une tache`, `- Rince à l'eau froide dès que tu peux, pas à l'eau chaude.
- Laisse tremper dans l'eau froide, toute la nuit s'il le faut.
- Mets ensuite le vêtement à laver, comme d'habitude.
- Loin de chez toi, noue un pull autour de ta taille en attendant de te changer.`],
    [`Tenir un jour de piscine`, `- Choisis un maillot menstruel : il n'y a rien à insérer. Un tampon ou une coupe convient aussi, si tu en as envie.
- Laisse la serviette ordinaire au vestiaire : elle se gorge d'eau.
- Avec un tampon, mets-en un propre juste avant et change-le après.
- Après l'eau, enlève vite le maillot mouillé et remets une protection sèche.
- Tu n'es pas à l'aise ? Tu peux ne pas te baigner ce jour-là. Parles-en à ton ou ta prof, ou à l'infirmerie.`],
    [`Préparer sa trousse`, `- Prends une petite trousse qui ferme, que tu aimes bien.
- Mets-y deux serviettes et une culotte propre.
- Ajoute un petit sachet pour ranger du linge taché, et des mouchoirs.
- Garde-la dans ton sac, même quand tu n'attends rien : au début, les règles préviennent rarement.
- Remplace ce que tu utilises le soir même.`],
  ],
};

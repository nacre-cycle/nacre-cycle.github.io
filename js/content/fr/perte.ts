// Après la fin d'une grossesse (fausse couche, grossesse arrêtée, IVG), étape par étape, et phrases prêtes à envoyer.
// Sources dans ../src/perte.ts. from / to : jours depuis la fin de la grossesse, bornes comprises, sans trou ; la dernière étape n'a pas de fin (9999).
// Aucune réaction n'est supposée : ni la tristesse, ni le soulagement, ni l'envie d'une autre grossesse.
export default {
  steps: [
    {
      from: 0, to: 6, t: `Les premiers jours`,
      body: `Des saignements comme de fortes règles au début, puis plus légers, et des crampes pendant quelques jours : c'est attendu. Mets des serviettes, pas de tampon ni de coupe. Après 16 semaines de grossesse environ, les seins peuvent gonfler et du lait venir, souvent entre le 2e et le 5e jour.`,
      mood: `Tristesse, soulagement, vide, colère, ou rien de précis : toutes les réactions existent, et elles peuvent changer dans la journée. Une fausse couche n'est pas ta faute. Si tu as choisi d'arrêter cette grossesse, tu n'as pas à te justifier. Si tu penses à mourir, n'attends pas : en France, appelle le 3114, jour et nuit.`,
      do: `Demande vite quel antidouleur te convient et si ton groupe rhésus demande une injection. Si du lait vient, du froid et un soutien-gorge qui maintient soulagent ; un médicament existe aussi. Tu peux demander un arrêt de travail. En France, après une fausse couche, il est indemnisé sans jour de carence, avec un formulaire à part.`,
      watch: `Une serviette remplie en moins d'une heure, une forte douleur au ventre, une douleur au bout de l'épaule ou dans la poitrine, du mal à respirer, un malaise, de la fièvre ou des pertes qui sentent mauvais : appelle le 15 ou le 112. Pour une jambe gonflée et douloureuse, ou toute autre inquiétude, appelle le jour même l'équipe qui te suit. Après une IVG, suis d'abord les consignes écrites qu'on t'a remises.`,
    },
    {
      from: 7, to: 13, t: `La deuxième semaine`,
      body: `Les saignements diminuent et brunissent souvent. Après une fausse couche, ils durent en général une à deux semaines ; après une IVG, de quelques jours à trois semaines. Les nausées et les seins sensibles s'en vont peu à peu. Un test de grossesse peut rester positif : l'hormone met du temps à partir.`,
      mood: `Le moral peut baisser maintenant, quand les rendez-vous s'arrêtent et que les autres passent à autre chose. Il peut aussi aller bien, et cela n'enlève rien à ce que tu as vécu. Ton ou ta partenaire peut vivre cela autrement, ou à un autre moment. Si tu penses à mourir, n'attends pas : en France, appelle le 3114, jour et nuit.`,
      do: `Attends avant un rapport avec pénétration : environ deux semaines et la fin des saignements après une fausse couche, une dizaine de jours après une IVG. Une grossesse est possible très vite, avant même les règles. Si tu n'en veux pas, demande quelle contraception commencer dès maintenant.`,
      watch: `Si tu te sens encore enceinte une semaine après, si la douleur ou les saignements ne diminuent pas, ou si une jambe est gonflée et douloureuse, appelle le jour même l'équipe qui te suit. Serviette remplie en moins d'une heure, forte douleur, douleur au bout de l'épaule ou dans la poitrine, mal à respirer, malaise, fièvre ou pertes qui sentent mauvais : appelle le 15 ou le 112.`,
    },
    {
      from: 14, to: 27, t: `Vers la troisième semaine`,
      body: `Les saignements s'arrêtent souvent pendant cette période. La fatigue peut durer, surtout si tu as perdu beaucoup de sang ou si tu dors mal. Après une grossesse plus avancée, le lait peut mettre plusieurs semaines à se tarir. Sauf si tu choisis de tirer ton lait, évite de vider tes seins : cela relance la production. S'ils sont trop tendus, demande conseil.`,
      mood: `Il n'y a pas de délai pour aller mieux. Croiser une grossesse ou une poussette peut faire mal sans prévenir. Si le moral reste bas depuis plus de deux semaines, ou si tu ne dors plus, parles-en à un ou une médecin. Si tu penses à mourir, n'attends pas : en France, appelle le 3114, jour et nuit.`,
      do: `Va au contrôle prévu : après une IVG, il a lieu en général entre le 14e et le 21e jour. Trois semaines après, un test de grossesse est souvent demandé : fais-le si l'équipe te l'a conseillé. Les rapports peuvent reprendre quand les saignements ont cessé et que tu en as envie. Rien ne presse, et tu peux changer d'avis.`,
      watch: `Test encore positif après trois semaines, saignements qui durent, sein rouge et douloureux, ou jambe gonflée et douloureuse : appelle le jour même l'équipe qui te suit. Serviette remplie en moins d'une heure, forte douleur, douleur au bout de l'épaule ou dans la poitrine, mal à respirer, malaise, fièvre ou pertes qui sentent mauvais : appelle le 15 ou le 112.`,
    },
    {
      from: 28, to: 41, t: `Le retour des règles approche`,
      body: `Les règles reviennent en général 4 à 6 semaines après, parfois 8. Avec une contraception hormonale, elles peuvent venir autrement, ou ne pas venir. À leur retour, tu peux remettre un tampon ou une coupe, sauf avis contraire de l'équipe qui te suit.`,
      mood: `Revoir du sang peut réveiller des souvenirs, ou rassurer, ou les deux. Dans un couple, une personne peut vouloir en parler et l'autre non. Vous pouvez choisir un moment court, sans chercher à tomber d'accord. Si tu penses à mourir, n'attends pas : en France, appelle le 3114, jour et nuit.`,
      do: `Note le premier jour des règles dans Nacre : tes cycles repartent de là. Si le travail pèse, demande un aménagement, ou un nouvel avis médical si tu n'as pas la force d'y aller. Rien ne t'oblige à en donner la raison à tes collègues.`,
      watch: `Un test de grossesse encore positif doit être contrôlé : appelle le jour même l'équipe qui te suit. Une jambe gonflée et douloureuse aussi. Serviette remplie en moins d'une heure, forte douleur au ventre, douleur au bout de l'épaule ou dans la poitrine, mal à respirer, malaise, fièvre ou pertes qui sentent mauvais : appelle le 15 ou le 112, même si tu penses que ce sont tes règles.`,
    },
    {
      from: 42, to: 83, t: `Retrouver un rythme`,
      body: `Il faut parfois quelques mois pour que les cycles redeviennent comme avant. Si une grossesse est possible et que les règles tardent, un test aide à savoir. Des rapports douloureux ne sont pas à supporter en silence : cela se soigne, alors parles-en.`,
      mood: `Autour de toi, on peut penser que « c'est passé ». Toi, tu peux avancer un jour et reculer le lendemain. Un groupe de parole, une association ou un soutien psychologique peut aider, pour toi comme pour ton ou ta partenaire. Si tu penses à mourir, n'attends pas : en France, appelle le 3114, jour et nuit.`,
      do: `Une autre grossesse, plus tard ou jamais : les trois réponses se valent. Après une fausse couche, tu peux essayer quand tu en as envie et que tes signes ont disparu. Après une grossesse extra-utérine, demande d'abord le délai : il dépend du traitement reçu.`,
      watch: `Pas de règles après 8 semaines, sans contraception qui l'explique : prends rendez-vous avec une sage-femme ou un ou une médecin. Serviette remplie en moins d'une heure, forte douleur au ventre, douleur au bout de l'épaule, malaise, fièvre ou pertes qui sentent mauvais : appelle le 15 ou le 112.`,
    },
    {
      from: 84, to: 9999, t: `Les mois d'après`,
      body: `Le corps a le plus souvent récupéré. La plupart des personnes qui vivent une fausse couche ont ensuite une grossesse qui se passe bien, si elles le souhaitent. Une IVG faite dans de bonnes conditions ne rend pas stérile. Après deux ou trois fausses couches, tu peux demander un bilan.`,
      mood: `La date prévue, le jour de la perte, une annonce de grossesse : certaines dates peuvent faire remonter beaucoup de choses, même longtemps après. Tu peux les marquer à ta façon, avec une bougie ou une lettre, ou les laisser passer.`,
      do: `Repère les dates qui comptent et prévois quelque chose de doux, ou quelqu'un à appeler. Dis à ton ou ta partenaire ce que ce jour représente : il est courant qu'une personne y pense et que l'autre l'oublie, sans que ce soit de l'indifférence.`,
      watch: `Tristesse ou angoisse qui dure : parles-en à un ou une médecin, même des mois après. Si tu penses à mourir, en France, appelle le 3114, jour et nuit. Danger immédiat, serviette remplie en moins d'une heure, forte douleur au ventre, douleur au bout de l'épaule ou malaise : appelle le 15 ou le 112.`,
    },
  ],
  say: [
    { to: `À un proche`, m: `J'ai perdu une grossesse. Je n'ai pas besoin de conseils, juste de savoir que tu es là. Je te dirai quand j'aurai envie d'en parler.` },
    { to: `À un proche, après une IVG`, m: `J'ai fait une IVG. C'était ma décision et je n'ai pas envie d'en débattre. Si tu veux m'aider, passe un moment avec moi, on parlera d'autre chose.` },
    { to: `Au travail`, m: `Bonjour, je suis en arrêt pour raison de santé jusqu'au [date]. Je préfère ne pas en dire plus. Je vous recontacte avant mon retour pour organiser la reprise.` },
    { to: `À l'ami ou l'amie qui demande des nouvelles`, m: `Merci de penser à moi. Il y a des jours avec et des jours sans. Je n'ai pas toujours l'énergie de répondre, mais tes messages me font du bien.` },
    { to: `Pour refuser une visite`, m: `C'est gentil de proposer de venir. En ce moment, j'ai besoin de calme et je ne reçois personne. Je te fais signe dès que j'en ai envie.` },
    { to: `À mon ou ma partenaire`, m: `On ne vit pas forcément la même chose, et ça me va. J'aimerais qu'on en parle dix minutes ce soir, sans chercher de solution. Et toi, comment tu vas ?` },
  ],
};

// « Dis-le à Nacre » : réponses toutes prêtes. Une mauvaise réponse est pire qu'une absence de réponse. Phrases d'essai écrites à part des mots-clés.
import { answerTo } from '../js/answers.ts';
const xs = (await import('../js/content/fr/reponses.ts')).default;
const T = [
  ['jsuis enceinte de 6 semaines et jai des pertes de sang', /enceinte : que faire/], ['un médicament pour repousser mes règles', /décaler/], ['jai la poitrine qui fait mal', /seins/], ['mes crampes sont insupportables', /calmer les douleurs/],
  ['cb de temps on peut garder un tampon', /tampon/i], ['je peux aller a la piscine avec mes regles', /baigner|nager|piscine/i], ['c normal les caillots', /caillot/i], ['la pilule fait grossir', /gross|poids/i],
  ['je peux tomber enceinte pdt mes regles', /enceinte/i], ['quand faire un test de grossesse', /test/i], ['g oublié ma pilule', /oubli/i], ['ma capote a craqué', /craqu|préservatif|urgence|risque/i],
];
let bad = 0; const fail = (m) => { bad++; console.error('ÉCHEC :', m); };
for (const [q, re] of T) { const r = answerTo(q, xs); if (!r || !re.test(r.q)) fail(`« ${q} » → ${r ? r.q : 'rien'}`); }
// Rien à dire : se taire.
for (const q of ['bonjour', 'il fait beau', 'crampes hier', 'mal dormi', 'merci', 'réunion à 10 h', 'joyeux noël']) { const r = answerTo(q, xs); if (r) fail(`« ${q} » ne demande rien → ${r.q}`); }
for (const r of xs) { if (!r.q || !r.a || !r.k.length || r.k.some((g) => !g || /[A-ZÀ-ÿ]/.test(g) || g.split('|').some((v) => v.trim().length < 2))) fail(`entrée mal écrite : ${r.q}`); }
console.log(bad ? `${bad} problème(s)` : `Réponses toutes prêtes OK (${xs.length} réponses, ${T.length + 7} phrases)`);
process.exit(bad ? 1 : 0);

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
// Les phrases qui ne pardonnent pas, dans chaque langue : la bonne réponse, ou le silence (js/care.ts répond d'abord).
const at = (re) => xs.findIndex((r) => re.test(r.q)), PREG = at(/je suis enceinte : que faire/), SAFE = at(/jours sans risque/), LATE = at(/retard et mon test est négatif/);
const L = {
  en: { preg: ['im pregnant and bleeding', 'pregnant with blood and tummy ache'], safe: ['what are my safe days'], late: ['negative test but no period'], none: ['hello', 'chest pain and cant breathe', 'cramps yesterday'] },
  es: { preg: ['estoy embarazada y sangro', 'embarazada con sangrado y dolor de barriga'], safe: ['cuales son los dias seguros'], late: ['tengo retraso y el test es negativo'], none: ['hola', 'dolor en el pecho y no puedo respirar', 'colicos ayer'] },
  pt: { preg: ['estou gravida e sangrando', 'gravida com sangramento e dor na barriga'], safe: ['quais sao os dias seguros'], late: ['atraso e teste negativo'], none: ['oi', 'dor no peito e falta de ar', 'colica ontem'] },
  de: { preg: ['ich bin schwanger und blute', 'schwanger mit blutung und bauchschmerzen'], safe: ['gibt es sichere tage'], late: ['periode zu spat und test negativ'], none: ['hallo', 'brustschmerzen und atemnot', 'krampfe gestern'] },
  it: { preg: ['sono incinta e sanguino', 'incinta con perdite di sangue e mal di pancia'], safe: ['quali sono i giorni sicuri'], late: ['ho un ritardo e il test e negativo'], none: ['ciao', 'dolore al petto e non respiro', 'crampi ieri'] },
};
for (const l in L) {
  const ys = (await import(`../js/content/${l}/index.ts`)).default.answers || [];
  if (ys.length !== xs.length) { fail(`${l} : ${ys.length} réponses`); continue; }
  const want = (q, i) => { const r = answerTo(q, ys); if (r !== ys[i]) fail(`${l} « ${q} » → ${r ? r.q : 'rien'} (attendu : ${ys[i].q})`); };
  L[l].preg.forEach((q) => want(q, PREG)); L[l].safe.forEach((q) => want(q, SAFE)); L[l].late.forEach((q) => want(q, LATE));
  for (const q of L[l].none) { const r = answerTo(q, ys); if (r && !/112|192|999/.test(r.a)) fail(`${l} « ${q} » ne devrait rien répondre → ${r.q}`); }
}
console.log(bad ? `${bad} problème(s)` : `Réponses toutes prêtes OK (${xs.length} réponses, ${T.length + 7} phrases)`);
process.exit(bad ? 1 : 0);

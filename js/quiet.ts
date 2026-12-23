// Quand « Dis-le » a le droit de se taire (0.109). Principe, après deux relectures : on ne liste pas ce qui est grave (on en oublie toujours),
// on liste ce qui est anodin. Un seul mot inconnu dans la phrase, et elle est lue en entier. Une carte de trop vaut mieux qu'un appel sans réponse.
const words = (s: string) => new Set(s.trim().split(/\s+/));
/** Mots qui n'ajoutent rien à « il ne m'a jamais frappée ». Absents exprès : non / no, mais, avait, dit, quand, hier, toujours, encore. */
const PLAIN = words(`
je j me m moi il elle on ne n pas jamais ni mon mes ton copain copine mari mec conjoint compagnon ex pere mere frere freres soeur parents famille ami amie amis papa maman est sont a ai ont et ou de d du des le la les l un une rien personne
tres vraiment super gentil gentille adorable doux douce tendre genial bien aime aimee amoureuse heureuse contente tranquille tout va ca c suis oui lol mdr ouf heureusement merci par faire quoi que ce soit chez nous ete fait rire
i my he she they we you not never boyfriend husband girlfriend partner wife dad mum mom father mother brother sister family friend is are has have the and or of to anyone anybody nobody one ever anything do lovely kind sweet nice great good gentle caring loves love loved happy really very thank god luckily thankfully fine ok okay it s all at home been any makes laugh
yo mi mis en casa mama el ella ellos novio novia marido pareja esposo padre madre padres hermano hermana familia es son ha han he y o las los una nadie nada nunca jamas muy bueno buena dulce carinoso amable amor quiero quiere feliz todo hacer gracias dios lo le se
eu meu minha meus ele ela eles namorado namorada companheiro pai mae pais irmao irma e sao tem as os um uma da do ninguem muito bom boa carinhoso gentil otimo bem amo ama tudo fazer gracas deus
ich mich mir mein meine meinen er sie es wir freund freundin mann vater mutter bruder schwester eltern familie ist sind hat und oder zu ein eine der das niemand keiner jemand nichts je nie niemals sehr lieb nett toll gut liebevoll glucklich liebt liebe alles wirklich zum gluck gott sei dank wurde
io mio mia miei lui lei loro ragazzo ragazza marito compagno fidanzato mamma fratello sorella genitori famiglia sono hanno stata di il gli in nessuno niente nulla mai molto buono dolce gentile bravo bene felice tutto fare grazie dio
`);
/** Et pour « je saigne moins que d'habitude » : de quoi dire quand, et rien d'autre. */
const BLOOD = words(`
saigne saigner saignement saignements sang regles flux quand ces cette mois ci jour jours aujourd hui matin peu comme vu eu
blood bleed bleeding period periods flow when this month day days today morning bit little i'm m am in on at like that seen had
sangro sangrar sangre sangrado regla cuando este esta mes dia dias hoy manana poco asi
sangrando sangue menstruacao quando esse essa hoje pouco estou to assim
blute bluten blut blutung periode regel tage wenn diesen monat tag heute morgen bisschen noch so hab habe
sanguino sanguinare mestruazioni ciclo questo mese giorno giorni oggi po cosi
`);
const only = (s: string, more?: Set<string>) => s.split(/[^a-z0-9ßœ]+/).every((x) => !x || PLAIN.has(x) || !!more?.has(x));
/** Il ne reste que des mots sans conséquence. « Mais » ou « non » en tout début de phrase ne changent rien ; « toujours » n'est anodin que suivi d'un mot gentil (« pas toujours » ne l'est pas). */
const LEAD = /^ *(?:mais|but|pero|mas|aber|ma|non|no|nao|nein|nope) (?=[a-z])/, ALWAYS = /(?<![a-z])(?:toujours|always|siempre|sempre|immer) (?=(?:gentil|doux|adorable|tendre|sweet|kind|nice|gentle|lovely|dulce|bueno|carin|dolce|bravo|lieb|nett))/g;
export const onlyPlain = (s: string) => only(s.replace(/ +/g, ' ').replace(LEAD, ' ').replace(ALWAYS, ' '));
export const onlyPlainBlood = (s: string) => only(s, BLOOD);

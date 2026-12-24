// « Dis-le » en projet bébé (0.129) : « au bout de combien de temps consulter ? », « tous les combien ? », et la déception du retour des règles.
// Seulement si toute la phrase est faite de mots anodins ; la réponse s'ajoute toujours à l'aide.
import { S } from './app.ts';
import { getLang } from './i18n.ts';
import { plainQ, smallWord } from './answers.ts';

type L = Record<string, string>;
const only = (f: string, l: L) => { const ok = new Set((l[getLang()] || l.fr).split(' ')); return f.trim().split(' ').every((w) => ok.has(w) || smallWord(w, getLang()) || /^\d{1,2}$/.test(w)); };
const TRY: L = {
  fr: 'quand quel a au bout de combien temps consulter consulte faire un une bilan fertilite faut il doit on je dois partir essaie essaye essayons essais essayer depuis mois ans an annee semaines sans succes resultat ca marche pas toujours rien pour avoir bebe enfant tomber tombe enceinte fait c est normal tous toutes les jours l amour rapports frequence fois par semaine si ne medecin gyneco voir aller qu y arrive arrivons n en voila deja cette encore inquieter s',
  en: 'when how long should we i do before see a doctor consult gp get checked test tests fertility check checkup been trying try for months month years year weeks without success luck not working still nothing to have baby get pregnant getting is it normal often every day days sex love times per week after what point the of already ve worry',
  es: 'cuando cuanto tiempo hasta antes debo debemos hay que consultar consultamos ir al medico medica hacer un una estudio de fertilidad llevamos llevo intentando intentandolo intento desde hace meses mes anos ano semanas sin exito resultado no funciona todavia nada para tener bebe quedar embarazada quedarme es normal cada cuantos dias relaciones amor veces por semana a partir los ya que',
  pt: 'quando quanto tempo ate antes devo devemos procurar consultar ir ao medico medica fazer um uma exame exames avaliacao de fertilidade estamos estou tentando tentativas tentar ha meses mes anos ano semanas sem sucesso resultado nao funciona ainda nada para ter bebe engravidar gravida e normal a cada quantos dias relacoes amor vezes por semana partir os depois ja que',
  de: 'wann wie lange soll sollen wir ich zum zur arzt arztin untersuchen lassen fruchtbarkeit fruchtbarkeitstest check versuchen versuche es seit monaten monat jahren jahr wochen ohne erfolg klappt nicht immer noch nichts um ein baby zu bekommen schwanger werden ist das normal oft jeden tag alle tage sex mal pro woche nach ab wir sich',
  it: 'quando quanto tempo devo dobbiamo consultare andare dal medico medica fare un una controllo esame esami di fertilita proviamo provo provando stiamo sto cercando da mesi mese anni anno settimane senza successo risultato non funziona ancora niente per avere bambino restare rimanere incinta e normale ogni quanti giorni rapporti amore volte alla settimana a partire i dopo gia che bisogna',
};
const TRYW = /(?<![a-z])(?:bilan|consult\w*|essa(?:ie|ye|yons|is|yer)|marche pas|tous les|frequence|fois par|doctor|gp|checked|check|trying|often|every day|estudio|llev\w*|intent\w*|cada cuantos|veces|medic[oa]|exames?|avaliacao|tent\w*|quantos dias|vezes|arzt\w*|untersuchen|fruchtbarkeit\w*|versuch\w*|klappt|jeden tag|wie oft|mal pro|controllo|esam[ei]|prov\w*|cercando|quanti giorni|volte)(?![a-z])/;
/** Déjà enceinte, ou un bébé dont on parle : pas cette réponse. */
const HASBABY = /(?<![a-z])(?:(?<!(?:tomber|tombe|pas|toujours|nicht|noch|yet|etre|get|getting|become|becoming|fall|falling|quedar|quedarme|quedarse|quedo|ficar|restare|rimanere|restar|rimango|resto|not) )(?:enceinte|pregnant|embarazada|gravida|schwanger(?! (?:zu )?(?:werde\w*|geworden|wird))|incinta)|(?:mon|ma|notre|my|our|mi|nuestro|meu|nosso|mein|unser|mio|nostro) (?:bebe|enfant|baby|child|hijo|filho|kind|bambino)|(?:bebe|baby|bambino) (?:est|a|is|has|esta|ha|ist|hat|e))(?![a-z])/;
const AGAIN: L = {
  fr: 'j ai encore mes les regles je suis si tellement decue decu degoutee degoute triste marre ce mois ci oui voila de nouveau et c est fichu rate zut elles sont la aujourd hui snif pff bof',
  en: 'i i ve got have my period again it is back here so sad disappointed gutted fed up this month today and s came',
  es: 'otra vez la regla me ha vuelto a venir bajar estoy triste harta decepcionada este mes hoy y de nuevo ya tengo mi',
  pt: 'de novo a menstruacao desceu veio estou triste cansada decepcionada este mes hoje e outra vez minha ja',
  de: 'schon wieder meine die periode ist da ich bin traurig enttauscht so diesen monat heute und hab habe',
  it: 'di nuovo le mestruazioni il ciclo ancora mie mio sono tornate arrivate triste delusa stufa questo mese oggi e ho',
};
/** « J'ai encore mes règles, je suis dégoûtée » : rien d'autre dans la phrase. Une douleur, un vertige, une durée, et la réponse habituelle reste. */
export const againOnly = (q: string): boolean => { const f = plainQ(q); return !/\d/.test(f) && only(f, AGAIN); };
/** « Au bout de combien de temps consulter ? », « on essaie depuis 6 mois, c'est normal ? », « faut-il faire l'amour tous les jours ? » */
export const ttcSaid = (q: string): boolean => { const f = plainQ(q); return S.state.profile.mode === 'conception' && f.trim().split(' ').length >= 3 && TRYW.test(f) && !HASBABY.test(f) && only(f, TRY); };
/** Un bilan, une consultation : ce n'est pas « quand est ma fenêtre fertile ? ». */
export const checkSaid = (q: string): boolean => S.state.profile.mode === 'conception' && !/(?<![a-z])(?:fertiles?|fecond\w*|ovul\w*|window|fenetre|ventana|janela|finestra|eisprung|fruchtbar\w*|fertili)(?![a-z])/.test(plainQ(q).replace(/ (?:bilan|test|check\w*|estudio|exames?|esam[ei]) (?:de |di |of )?fertil\w*/g, ' ')) && /(?<![a-z])(?:bilan|consult\w*|doctor|gp|check\w*|estudio|medic[oa]|exames?|avaliacao|arzt\w*|untersuch\w*|controllo|esam[ei])(?![a-z])/.test(plainQ(q));

const DOWN = /(?<![a-z])(?:decue?s?|deception|degoute\w*|rate|ratee?|marre|decourag\w*|desesper\w*|pleur\w*|triste\w*|disappoint\w*|gutted|failed|fed up|sad|heartbroken|discouraged|decepcion\w*|fracas\w*|harta|hart[ao]s|desanimad\w*|frustrad\w*|falhou|cansad\w*|enttausch\w*|fehlgeschlagen|satt|traurig\w*|entmutigt|delus\w*|fallit\w*|stuf[oai]|scoraggiat\w*)(?![a-z])/;
const ABOUT = /(?<![a-z])(?:regles|essa\w*|ce mois|mois ci|test|negatif|period|trying|this month|negative|regla|intent\w*|este mes|negativo|menstruacao|tent\w*|neste mes|periode|versuch\w*|diesen monat|negativ|mestruazioni|prov\w*|questo mese)(?![a-z])/;
/** La déception du retour des règles, en projet bébé : une phrase de soutien, en plus des réponses et des numéros. */
export const downSaid = (q: string): boolean => { const f = plainQ(q); return S.state.profile.mode === 'conception' && DOWN.test(f) && ABOUT.test(f); };

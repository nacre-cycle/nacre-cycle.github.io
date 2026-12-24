// « Dis-le » dans l'année après une naissance (0.126) : trois questions banales, comprises sans redire « accouchement ». Et une pilule prise en retard, à tout moment.
// Seulement si TOUTE la phrase est faite de mots anodins ; la réponse s'ajoute toujours à l'aide, elle ne la remplace jamais.
import { S } from './app.ts';
import { diff, today } from './core.ts';
import { getLang, t } from './i18n.ts';
import { plainQ, smallWord } from './answers.ts';
import { lastPositive } from './cycles.ts';
import { HORMONAL } from './model.ts';

type L = Record<string, string>;
const words = (l: L) => new Set((l[getLang()] || l.fr).split(' '));
const only = (f: string, l: L, num = false) => { const ok = words(l); return f.trim().split(' ').every((w) => ok.has(w) || smallWord(w, getLang()) || (num && /^\d+h?$/.test(w))); };
/** Beaucoup, trop, depuis des semaines : ce n'est plus la même question. */
const MUCHL: L = {
  fr: 'beaucoup|trop|plus|enormement|non stop|mois|semaines?|longtemps', en: 'much|too|more|lots?|heavy|heavily|non stop|weeks?|months?|long|ages', es: 'mucho|mucha|mas|demasiado|semanas?|mes|meses|tiempo',
  pt: 'muito|muita|mais|demais|semanas?|mes|meses|tempo', de: 'viel|zu viel|stark|mehr|wochen?|monate?n?|lange|ewig', it: 'molto|troppo|piu|settiman[ae]|mes[ei]|tanto|tempo',
};
const much = (f: string) => new RegExp(`(?<![a-z])(?:${MUCHL[getLang()] || MUCHL.fr})(?![a-z])`).test(f);
/** Une phrase négative parle d'autre chose (« est-ce que je peux ne pas faire l'amour ? »). */
const NEG = /(?<![a-z])(?:pas|ne|n|jamais|sans|not|don|dont|never|without|no|nunca|sin|nao|sem|nicht|nie|kein[a-z]*|ohne|non|mai|senza)(?![a-z])/;

const AGAIN: L = {
  fr: 'je saigne un peu petit petits peu saignement saignements leger c est ce sont que qu mes les regles reviennent revient revenues retour de couches deja encore ou pas peut etre normal du sang traces depuis hier aujourd hui ce matin est',
  en: 'i am m bleeding a little bit light spotting is it are my period periods back coming come returning already again or not maybe normal since yesterday today this morning some blood',
  es: 'sangro sangrando estoy un poco sangrado ligero manchado es son mi la regla reglas periodo vuelve volviendo vuelta ya otra vez o no quizas normal desde ayer hoy esta manana me ha vuelto',
  pt: 'sangro sangrando estou um pouco sangramento leve escape e sao minha a menstruacao voltando voltou volta ja de novo ou nao talvez normal desde ontem hoje manha',
  de: 'ich blute ein bisschen wenig leicht leichte blutung schmierblutung ist das sind meine die periode regel tage kommt kommen zuruck wieder schon oder nicht vielleicht normal seit gestern heute morgen',
  it: 'sanguino un po poco sanguinamento leggero perdite spotting e sono le mie mestruazioni il mio ciclo tornando tornato tornate tornano torna gia di nuovo o no forse normale da ieri oggi stamattina stanno sta',
};
const PERIODW = /(?<![a-z])(?:regles|retour de couches|periods?|reglas?|periodo|menstruacao|periode|regel|tage|mestruazioni|ciclo)(?![a-z])/, BACKW = /(?<![a-z])(?:revien\w*|revenues|retour|back|return\w*|again|vuel\w*|volv\w*|otra vez|volt\w*|de novo|zuruck|wieder|torn\w*|di nuovo|saign\w*|bleeding|spotting|sangr\w*|manchado|escape|blut\w*|schmierblutung|sanguin\w*|perdite)(?![a-z])/;
const SEX: L = {
  fr: 'on peut pouvons je puis peux quand est ce que qu refaire faire reprendre reprend recommencer l amour les rapports sexuels sexe le a partir de apres bebe naissance accouchement mon ma copain partenaire avec et',
  en: 'when can we i have start having sex again make love after the baby birth is it ok to with my partner safe',
  es: 'cuando podemos puedo volver a tener hacer el amor relaciones sexuales sexo despues del parto bebe con mi pareja se puede',
  pt: 'quando podemos posso voltar a ter fazer amor relacoes sexuais sexo depois do parto bebe com meu parceiro minha parceira pode',
  de: 'wann konnen durfen wir darf kann ich wieder sex haben miteinander schlafen nach der geburt dem baby mit meinem partner meiner partnerin',
  it: 'quando possiamo posso tornare a fare l amore rapporti sessuali sesso dopo il parto bambino con mio partner si puo riprendere i',
};
const SEXW = /(?<![a-z])(?:amour|rapports|sexe|sex|love|amor|relaciones|sexo|relacoes|miteinander schlafen|mit meine[mr] partner(?:in)? schlafen|amore|rapporti|sesso)(?![a-z])/, WHENW = /(?<![a-z])(?:quand|partir|when|cuando|quando|wann|peut|peux|puis|can|podemos|puedo|puede|posso|pode|durfen|konnen|darf|kann|possiamo|puo)(?![a-z])/;
const VISIT: L = {
  fr: 'c est quand la ma visite consultation rendez vous rdv de controle postnatale post natale apres accouchement naissance quel moment faut il prendre dois je faire a lieu combien de semaines',
  en: 'when is my the postnatal check checkup up visit appointment after birth baby giving how many weeks do i have to go should book',
  es: 'cuando es la mi visita revision consulta cita de control posparto despues del parto cuantas semanas tengo que ir pedir',
  pt: 'quando e a minha visita consulta revisao de controle pos parto depois do quantas semanas tenho que ir marcar',
  de: 'wann ist die meine nachsorgeuntersuchung nachuntersuchung abschlussuntersuchung kontrolle kontrolltermin termin nach der geburt wie viele wochen muss ich hin machen',
  it: 'quando e la mia visita consulenza appuntamento di controllo dopo il parto quante settimane devo andare prenotare',
};
const VISITW = /(?<![a-z])(?:visite|consultation|rendez vous|rdv|check|checkup|visit|appointment|visita|revision|consulta|cita|revisao|nachsorgeuntersuchung|nachuntersuchung|abschlussuntersuchung|kontrolle|kontrolltermin|termin|appuntamento)(?![a-z])/, WHENV = /(?<![a-z])(?:quand|quel moment|combien|when|how many|cuando|cuantas|quando|quantas|wann|wie viele|quante)(?![a-z])/;
/** Le titre exact de la réponse écrite, par langue. */
const REP: Record<string, string> = { fr: 'Quand reprendre les rapports après un accouchement ?', en: 'When can we have sex again after giving birth?', es: '¿Cuándo retomar las relaciones después de un parto?', pt: 'Quando retomar as relações depois do parto?', de: 'Wann kann man nach der Geburt wieder Sex haben?', it: 'Quando riprendere i rapporti dopo un parto?' };

export interface Said { ask?: string; title?: string; text?: string; link?: string; label?: string }
export function bornAsk(q: string, question: boolean): Said | null {
  const p = S.state.profile, f = plainQ(q), n = p.birth ? diff(p.birth, today()) : -1;
  if (p.mode === 'pregnancy' || p.loss || S.a.ptest || lastPositive(S.state, today(), 56) || n < 0 || n > 365) return null;
  const asked = question || /[?¿]/.test(q);
  if (n > 42 && asked && only(f, AGAIN) && !much(f) && !NEG.test(f) && PERIODW.test(f) && BACKW.test(f)) return { title: t('Le retour des règles ?'), text: [
    t('C\'est possible : après une naissance, elles reviennent souvent vers 6 à 8 semaines, et bien plus tard en allaitant.'),
    n <= 84 ? t('Si ça n\'a jamais vraiment cessé depuis la naissance, dis-le à ta sage-femme.') : '',
    HORMONAL.includes(p.contra) ? t('Avec ta contraception, de petits saignements qui ne sont pas des règles sont aussi fréquents.') : '',
    t('Un rapport non protégé il y a plus de 3 semaines ? Fais un test.'),
    t('Saignement qui augmente, gros caillots, fièvre ou pertes qui sentent mauvais : appelle le jour même. Malaise, ou plusieurs grandes serviettes trempées en deux heures : appelle le 15 ou le 112.'),
  ].filter(Boolean).join(' ') };
  if (asked && only(f, SEX) && !NEG.test(f) && SEXW.test(f) && WHENW.test(f)) return { ask: REP[getLang()] };
  if (n <= 180 && asked && only(f, VISIT, true) && !NEG.test(f) && VISITW.test(f) && WHENV.test(f)) return { title: t('La visite d\'après l\'accouchement'), text: t('Une consultation est prévue 6 à 8 semaines après l\'accouchement, avec une sage-femme ou un ou une médecin. C\'est le bon moment pour parler de tout, du corps comme du moral.') + ' ' + (n > 56 ? t('Si elle n\'a pas eu lieu, il est encore temps de prendre rendez-vous.') : ''), link: 'data-sheet="visits"', label: t('Carnet de consultation') };
  return null;
}

const LATEP: L = {
  fr: 'j ai je pris prends prise avale ma mon la pilule comprime avec h heure heures de retard en trop tard plus que d habitude ce matin soir hier aujourd hui est ce grave c que dois je faire environ',
  en: 'i ve took taken take my the pill hour hours h late later than usual this morning tonight yesterday today is it ok a problem was about around',
  es: 'he tome tomado tomo mi la pildora pastilla con hora horas h de retraso tarde mas esta manana noche ayer hoy es grave unos',
  pt: 'tomei tomo minha a pilula com hora horas h de atraso atrasada tarde mais hoje manha noite ontem e grave cerca',
  de: 'ich habe hab meine die pille stunde stunden h zu spat spater verspatet verspatung mit genommen heute morgen abend gestern ist das schlimm etwa',
  it: 'ho preso presa prendo la mia pillola con ora ore h di ritardo in tardi piu stamattina stasera ieri oggi e grave circa',
};
/** Une seule, la sienne : « dix comprimés » n'est pas un retard. */
const PILLW = /(?<![a-z])(?:(?:ma|la) pilule|mon comprime|(?:my|the) pill|(?:mi|la) (?:pildora|pastilla)|(?:minha|a) pilula|(?:meine|die) pille|(?:mia|la) pillola)(?![a-z])/, HOURSW = /(?<![a-z0-9])(?:environ |about |around |unos |unas |cerca de |etwa |circa )?(?:\d{1,2}|une?|deux|trois|quatre|cinq|six|sept|huit|an?|one|two|three|four|five|six|una|dos|tres|cuatro|cinco|seis|uma|duas|quatro|eine|zwei|drei|vier|funf|sechs|due|tre|quattro|cinque|sei) ?(?:h|heures?|hours?|horas?|stunden?|or[ae]|minutes?|minuten|minutos?|minut[oi])(?: ?\d{1,2})?(?![a-z])/g, LATEW = /(?<![a-z])(?:(?:de|en) retard|trop tard|plus tard|late|later|retraso|tarde|atraso|atrasada|spat|spater|verspatet|verspatung|ritardo|tardi)(?![a-z])/, TOOKW = /(?<![a-z])(?:pris|prise|avale|took|taken|tome|tomado|tomei|genommen|preso|presa)(?![a-z])/;
const NOTTAKEN = /(?<![a-z])(?:n|pas|jamais|not|didn|haven|never|no|nunca|nao|nicht|keine|nie|non|mai|toutes|all|todas|alle|tutte)(?![a-z])/;
/** « J'ai pris ma pilule avec 5h de retard » : elle est prise ; reste à savoir si le retard compte. L'app ne devine pas la durée : la fiche « Oubli » la demande. */
export function lateTaken(q: string): boolean {
  const f = plainQ(q);
  return S.state.profile.contra === 'pill' && S.state.profile.mode !== 'pregnancy' && PILLW.test(f) && LATEW.test(f) && TOOKW.test(f) && !NOTTAKEN.test(f) && !/(?<![a-z])(?:un|du|mon|le|a|my|un|el|ein|meine) (?:retard|delay|retraso|atraso|verspatung|ritardo)(?![a-z])/.test(f) && only(f.replace(HOURSW, ' ').replace(/ +/g, ' '), LATEP);
}

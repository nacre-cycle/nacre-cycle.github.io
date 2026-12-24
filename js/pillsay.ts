// « Dis-le », ce que dit une personne sous pilule (0.120) : arrêter, gastro, reprise après la pause, migraine avec troubles de la vue.
// Pour les deux premiers, seulement si TOUTE la phrase est faite de ces mots : le score appris y lisait une détresse ou une urgence.
import { S } from './app.ts';
import { addDays, today } from './core.ts';
import { getLang } from './i18n.ts';
import { plainQ } from './answers.ts';
import { sad } from './tone.ts';

type L = Record<string, string>;
const STOP: L = {
  fr: '(?:je (?:veux|voudrais|pense|vais|compte|souhaite)|j aimerais|j envisage d|envie d|j ai envie d)?(?: ?(?:arreter|stopper))(?: de prendre)? (?:la|ma) (?:pilule|contraception)(?: (?:bientot|cette annee|ce mois ci|pour avoir un bebe|pour faire un bebe|pour voir|un peu|quelques mois))?',
  en: '(?:i (?:want|would like|m going|m thinking of|plan)(?: to)?|i d like to|thinking of)?(?: ?(?:stop|come off|stopping|coming off|quit))(?: taking)? (?:the|my) (?:pill|birth control|contraception)(?: (?:soon|this year|to have a baby|for a while))?',
  es: '(?:quiero|quisiera|me gustaria|voy a|pienso|estoy pensando en)? ?dejar(?: de tomar)? (?:la|mi) (?:pildora|pastilla anticonceptiva|anticoncepcion)(?: (?:pronto|este ano|para tener un bebe))?',
  pt: '(?:quero|queria|gostaria de|vou|penso em|estou pensando em)? ?(?:parar|deixar)(?: de tomar| com)? (?:a|minha) (?:pilula|contracepcao)(?: (?:logo|este ano|para ter um bebe))?',
  de: '(?:ich (?:will|mochte|werde|uberlege) )?(?:die|meine) (?:pille|verhutung)(?: (?:bald|dieses jahr))? (?:absetzen|abzusetzen)',
  it: '(?:voglio|vorrei|penso di|sto pensando di)? ?(?:smettere|sospendere)(?: di prendere)? (?:la|la mia) (?:pillola|contraccezione)(?: (?:presto|quest anno|per avere un bambino))?',
};
/** « Je veux arrêter la pilule » : une question de contraception. « Je veux tout arrêter », « arrêter mon traitement » se lisent en entier. */
export const stopPill = (q: string): boolean => !sad(q) && new RegExp(`^(?:${STOP[getLang()] || STOP.fr})$`).test(plainQ(q).trim());

const GUT: L = {
  fr: 'j ai je une un la le gastro gastroenterite diarrhee diarrhees vomi vomis vomissements nausees et mais prends pris prise pilule ma mon sous suis depuis ce cette matin soir nuit hier aujourd hui apres avec',
  en: 'i ve have had got a the stomach flu bug gastro diarrhea diarrhoea threw up vomited been sick nausea and but take taking took on my pill since this morning last night yesterday today after with',
  es: 'tengo he una la el gastroenteritis gastro diarrea vomite vomitado nauseas y pero tomo tome tomado mi pildora desde esta manana anoche ayer hoy despues de con',
  pt: 'estou tenho com uma a o gastro gastroenterite virose diarreia vomitei nausea nauseas e mas tomo tomei minha pilula desde hoje de manha ontem noite depois',
  de: 'ich hab habe eine einen magen darm grippe durchfall erbrochen mich ubergeben ubelkeit und aber nehme genommen die meine pille seit heute morgen gestern abend nach mit',
  it: 'ho una la il gastroenterite gastro diarrea vomitato vomito nausea e ma prendo preso presa mia pillola da stamattina ieri oggi sera dopo con',
};
/** « J'ai une gastro et je prends la pilule » : la réponse sur la pilule vomie. Un mot de plus (sang, malaise, « je n'arrive plus à boire »), et l'urgence reste. */
export const gutPill = (q: string): boolean => { const f = plainQ(q).trim(), ok = new Set((GUT[getLang()] || GUT.fr).split(' ')), p = S.state.profile; if (['pregnancy', 'postpartum'].includes(p.mode) || S.a?.ptest || (p.birth && p.birth > addDays(today(), -180))) return false; return !sad(q) && !/(?<![a-z])(?:nuit et|et (?:matin|soir|nuit)|night and|and night|y noche|e noite|nacht und|und nacht|e notte)(?![a-z])/.test(f) && /(?<![a-z])(?:pilule|pill|pildora|pilula|pille|pillola)(?![a-z])/.test(f) && /(?<![a-z])(?:gastro\w*|diarr\w*|vom\w*|threw|sick|stomach|virose|durchfall|erbrochen|ubergeben|magen)(?![a-z])/.test(f) && f.split(' ').every((w) => ok.has(w)); };

/** Un mal de tête, et la vue qui se trouble : peut-être une aura. Les signes, pas seulement le mot. */
const HEAD = /(?<![a-z])(?:migraines?|(?:mal|maux) (?:de|a la) (?:tete|crane)|cephalees?|headaches?|head hurts|dolor(?:es)? de cabeza|jaquecas?|migranas?|dor(?:es)? de cabeca|enxaquecas?|kopfschmerz\w*|kopfweh|migrane|mal di testa|emicrani\w*)(?![a-z])/;
const SIGHT = /(?<![a-z])(?:(?<!(?<![a-z])(?:tete|mal|elle|il|on|y) )auras?(?! (?:disparu|passe|ete|eu|dure|fini|besoin))|zig ?zags?|taches? (?:dans|devant) (?:les yeux|la vue|mes yeux)|(?:taches?|points?|lumieres?|traits?|eclairs?) (?:lumineu\w*|noirs? (?:(?:devant|dans) (?:les|mes) yeux|qui bougent)|qui (?:clignotent|scintillent))|je vois (?:des (?:taches|eclairs|points|lumieres|flashs?|etoiles)|flou|trouble|double)|(?:vue|vision) (?:brouillee|trouble\w*|floue|qui se brouille)|troubles? (?:de la vue|visuels?)|(?:vois|voyais|voit) (?:plus|rien) d un oeil|scintill\w*|flashing lights|flashes of light|(?:blurry|blurred) vision|spots (?:in|before) my eyes|seeing (?:spots|flashes|stars|zigzags)|i see (?:spots|flashes|stars)|blind spots?|manchas en (?:los ojos|la vista)|veo (?:manchas|destellos|luces|borroso)|vision borrosa|destellos|luces (?:brillantes|parpadeantes)|manchas na (?:vista|visao)|vejo (?:manchas|flashes|luzes|embacado)|(?:visao|vista) (?:embacada|turva|borrada)|flimmer\w*|lichtblitz\w*|sehstorung\w*|verschwommen\w*|sehe (?:blitze|flecken|sterne|zacken)|macchie (?:negli occhi|davanti agli occhi)|vedo (?:macchie|lampi|luci|sfocato)|vista (?:offuscata|annebbiata)|lampi di luce)(?![a-z])/;
export const auraSaid = (q: string): boolean => { const f = plainQ(q); return HEAD.test(f) && SIGHT.test(f); };
/** La phrase parle d'une contraception qui peut contenir un œstrogène. */
export const oestroWord = (q: string): boolean => /(?<![a-z])(?:pilule|patch|anneau|pill|ring|pildora|parche|anillo|pilula|adesivo|anel|pille|pflaster|pillola|cerotto|anello)(?![a-z])/.test(plainQ(q));

const BACK: L = {
  fr: 'quand quel jour est ce que je j dois reprendre reprends recommencer recommence commencer commence ma la pilule plaquette nouvelle prochaine apres pause a partir de faut il',
  en: 'when what day do i should have to must need start restart starting begin my the new next pill pack pills after break again',
  es: 'cuando que dia tengo debo empezar empiezo volver a tomar retomar mi la el nuevo proximo pildora blister caja despues del de descanso',
  pt: 'quando que dia devo tenho recomecar recomeco comecar comeco voltar a tomar minha nova proxima pilula cartela depois da pausa de',
  de: 'wann muss soll ich an welchem tag wieder mit der die meine meiner neue neuen nachste nachsten pille packung anfangen beginnen nehmen nach pause',
  it: 'quando che giorno devo ricominciare ricomincio iniziare inizio riprendere riprendo la il mia nuovo prossimo pillola blister dopo pausa a',
};
/** « Quand est-ce que je reprends ma pilule ? » : la date, que l'app connaît. */
export const backAsk = (q: string): boolean => { const f = plainQ(q).trim(), ok = new Set((BACK[getLang()] || BACK.fr).split(' ')); return !/(?<![a-z])(?:dia despues|day after|morning after|dia seguinte|giorno dopo|lendemain|danach|urgen\w*|emergen\w*|notfall\w*)(?![a-z])/.test(f) && /(?<![a-z])(?:quand|quel jour|when|what day|cuando|que dia|quando|wann|welchem|che giorno)(?![a-z])/.test(f) && /(?<![a-z])(?:pilule|plaquette|pill|pills|pack|pildora|blister|pilula|cartela|pille|packung|pillola)(?![a-z])/.test(f) && f.split(' ').every((w) => ok.has(w)); };

const NEWP: L = {
  fr: 'j ai (?:commence|entame|demarre) (?:ma|une) (?:nouvelle |prochaine )?plaquette(?: (?:de pilule|aujourd hui|ce matin|ce soir))*', en: 'i (?:ve |have )?(?:just )?started (?:my|a|the) (?:new |next )?(?:pill )?pack(?: (?:today|this morning))?', es: '(?:he )?(?:empezado|empece) (?:el|mi|un) (?:nuevo |proximo )?blister(?: (?:hoy|esta manana))?',
  pt: 'comecei (?:a|minha|uma) (?:nova |proxima )?cartela(?: (?:hoje|hoje de manha))?', de: 'ich habe (?:heute )?(?:die|meine|eine) (?:neue |nachste )?packung (?:angefangen|begonnen)', it: 'ho iniziato (?:il|un) (?:nuovo |prossimo )?blister(?: (?:oggi|stamattina))?',
};
/** « J'ai commencé ma nouvelle plaquette » : un geste à enregistrer. */
export const newPack = (q: string): boolean => new RegExp(`^(?:${NEWP[getLang()] || NEWP.fr})$`).test(plainQ(q).trim());

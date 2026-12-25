// « Dis-le », ce que dit une personne sous pilule (0.120) : arrêter, gastro, reprise après la pause, migraine avec troubles de la vue.
// Pour les deux premiers, seulement si TOUTE la phrase est faite de ces mots : le score appris y lisait une détresse ou une urgence.
import { MOODDRUG, TAKES } from './moodw.ts';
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

const PBLEED: L = {
  fr: 'je j ai du un peu de sang saigne saignement saignements saignote perds pertes alors que quand meme pendant prends sous avec la ma pilule pourquoi des est ce normal c entre les regles plaquette patch anneau et mais',
  en: 'i m am bleeding bleed have got some a little bit of light blood spotting while when even though but on the my pill why is it normal to breakthrough between periods taking patch ring',
  es: 'sangro tengo un poco de sangre sangrado sangrados manchado manchados aunque pero y tomo tomando estoy la mi pildora por que con es normal entre reglas parche anillo',
  pt: 'estou sangrando sangro tenho um pouco de sangue escape escapes sangramento sangramentos mesmo mas e tomando tomo a minha pilula por que com normal entre menstruacoes adesivo anel',
  de: 'ich blute habe hab etwas ein bisschen blut zwischenblutung zwischenblutungen schmierblutung schmierblutungen trotz mit unter der die meine meiner pille warum ist das normal pflaster ring nehme obwohl aber und',
  it: 'sanguino ho un po di sangue perdite spotting anche se ma e prendo la mia pillola perche con sotto normale tra le mestruazioni cerotto anello mentre',
};
/** « Je saigne sous pilule » : fréquent, une question et une note, pas « Appeler le 15 » (0.143). Un mot de plus (beaucoup, caillots, mal, depuis trois semaines), et l'urgence reste. « En continu » ne se lit que derrière la pilule, chez une personne qui la prend sans pause. */
export const pillBleed = (q: string): boolean => {
  const p = S.state.profile, ok = new Set((PBLEED[getLang()] || PBLEED.fr).split(' ')); if (['pregnancy', 'postpartum', 'perimenopause'].includes(p.mode) || S.a?.ptest || S.a?.lossAt || (p.birth && p.birth > addDays(today(), -180))) return false;
  let f = plainQ(q).trim(); if (p.regimen === 'cont') f = f.replace(/(?<![a-z])((?:prends (?:la|ma) )?pilule|pildora|pilula|pillola|pill) (?:en continu|en continuo|continua|sem pausa|continuativa|in continuo|continuously|back to back)(?![a-z])/, '$1');
  return !sad(q) && /(?<![a-z])(?:pilule|patch|anneau|pill|ring|pildora|parche|anillo|pilula|adesivo|anel|pille|pflaster|pillola|cerotto|anello)(?![a-z])/.test(f) && /(?<![a-z])(?:sang|saign\w*|pertes|bleed\w*|blood|spotting|sangr\w*|manchad\w*|escapes?|blut\w*|\w+blutung(?:en)?|sanguin\w*|perdite)(?![a-z])/.test(f) && f.split(' ').every((w) => ok.has(w));
};

/* ---------- Pilule arrêtée, traitement commencé (0.143) : toute la phrase, et rien d'autre ---------- */
const TAIL: L = { fr: 'aujourd hui|hier|avant hier|ce matin|ce mois ci|cette semaine|la semaine derniere|le mois dernier|il y a (?:un|une|deux|trois|quatre|cinq|quelques|\\d+) (?:jours?|semaines?|mois)', en: 'today|yesterday|this morning|this week|this month|last week|last month|(?:a|two|three|four|a few|\\d+) (?:days?|weeks?|months?) ago', es: 'hoy|ayer|esta manana|esta semana|este mes|la semana pasada|el mes pasado|hace (?:un|una|dos|tres|\\d+) (?:dias?|semanas?|mes|meses)', pt: 'hoje|ontem|hoje de manha|esta semana|este mes|semana passada|mes passado|ha (?:um|uma|dois|duas|tres|\\d+) (?:dias?|semanas?|mes|meses)', de: 'heute|gestern|heute morgen|diese woche|diesen monat|letzte woche|letzten monat|vor (?:einem|einer|zwei|drei|\\d+) (?:tag|tagen|woche|wochen|monat|monaten)', it: 'oggi|ieri|stamattina|questa settimana|questo mese|la settimana scorsa|il mese scorso|(?:un|una|due|tre|\\d+) (?:giorni?|settiman[ae]|mes[ei]) fa' };
const QUIT: L = {
  fr: '(?:j ai (?:arrete|stoppe)(?: de prendre)?|je (?:ne )?prends? plus) (?:la|ma) (?:pilule|contraception)', en: 'i (?:ve |have )?(?:just )?(?:stopped|quit|came off|stopped taking) (?:the|my) (?:pill|contraception)|i (?:don t|no longer|do not) take (?:the|my) pill(?: anymore)?|i (?:m|am) (?:not on|no longer on|off) the pill(?: anymore)?',
  es: '(?:he dejado|deje|ya no tomo)(?: de tomar)? (?:la|mi) (?:pildora|anticoncepcion)', pt: '(?:parei(?: com)?|deixei|parei de tomar|deixei de tomar|nao tomo mais) (?:a|minha) pilula', de: '(?:ich habe|ich hab|habe|hab) (?:die|meine) pille abgesetzt|ich nehme (?:die|meine) pille nicht mehr', it: '(?:ho (?:smesso|sospeso|interrotto)(?: di prendere)?|non prendo piu) (?:la|la mia) pillola',
};
const whole = (q: string, core: string) => plainQ(q).trim().match(new RegExp(`^(?:${core})(?: (?:${TAIL[getLang()] || TAIL.fr}))?$`));
/** « J'ai arrêté la pilule », « je ne prends plus la pilule ». « Je prends plus la pilule à la même heure » n'est pas un arrêt. */
export const quitPill = (q: string): boolean => !!whole(q, QUIT[getLang()] || QUIT.fr);
const DRUG = '(?:' + MOODDRUG + '|dienogest\\w?|visanne|endovela|norethisteron\\w?|noretisteron\\w?|duphaston|utrogestan|progesteron\\w?|metformin\\w?|levothyrox|spironolacton\\w?|letrozol\\w?|clomid|orilissa|ryeqo|decapeptyl|enantone|fer|iron|hierro|ferro|eisen)', BAD = 'un|une|des|du|de|la|le|les|mon|ma|mes|the|some|an|my|el|los|las|una|unos|unas|uma|uns|umas|ein|eine|einen|einem|die|der|das|den|dem|il|lo|gli|uno|arrets?|repos|examens?|echo\\w*|irm|scanner|prise|bilan|analyses?|seances?|kine\\w*|regime|sport|tests?|radio\\w*|pilule|contraception|sterilet|implant|patch|anneau|rest|scans?|blood|pill|coil|exercise|reposo|pruebas?|analisis|pildora|diu|repouso|exames?|pilula|ruhe|pille|spirale|riposo|esami|pillola', DAYW = 'hier|avant|aujourd|cette|semaine|mois|matin|soir|today|yesterday|this|last|week|month|ayer|esta|semana|ontem|hoje|heute|gestern|letzte|oggi|ieri|questa|scorsa|pour|contre|for|para|contra|fur|gegen|per|contro', NAME = `((?!(?:${BAD})(?![a-z]))[a-z]{3,20}(?: (?:\\d+(?: ?mg)?|(?!(?:${BAD}|${DAYW})(?![a-z]))[a-z]{4,20}))?)`;
const NEWT: L = {
  fr: `(?:on|(?:le|la|mon|ma) (?:medecin|docteur|gyneco|gynecologue|sage femme|specialiste)) m a prescrit (?:du |de la |de l |des |un |une |le |la |l )?${NAME}|j ai (?:commence|demarre|debute)(?: a prendre)? (?:le |la |du |de la |l |de l |mon |un )?(${DRUG}|nouveau traitement|traitement)|j ai change de (?:traitement|medicament)`,
  en: `i (?:was|ve been|have been|got) prescribed (?:some )?${NAME}|(?:my|the) (?:doctor|gp|gynecologist) prescribed(?: me)? (?:some )?${NAME}|i (?:ve |have )?(?:just )?started(?: taking| on)? (${DRUG}|(?:a|my) new (?:medication|treatment|medicine))|i (?:ve |have )?changed (?:my )?(?:medication|treatment|medicine)`,
  es: `me (?:han recetado|recetaron) (?:el |la |un |una )?${NAME}|(?:el medico|la medica|mi ginecolog[ao]) me (?:ha recetado|receto) (?:el |la |un |una )?${NAME}|(?:he empezado|empece)(?: a tomar| con)? (?:el |la )?(${DRUG}|un tratamiento nuevo|tratamiento nuevo)|he cambiado de (?:tratamiento|medicacion|medicamento)`,
  pt: `me receitaram (?:o |a |um |uma )?${NAME}|(?:o medico|a medica|minha ginecologista) (?:me )?receitou (?:o |a |um |uma )?${NAME}|comecei(?: a tomar| com)? (?:o |a )?(${DRUG}|um tratamento novo|um novo tratamento)|mudei de (?:tratamento|remedio|medicacao)`,
  de: `mir wurde ${NAME} verschrieben|ich habe ${NAME} verschrieben bekommen|ich habe (?:heute |gestern )?(?:mit )?(?:dem |der )?(${DRUG}|einem neuen medikament|einer neuen behandlung) (?:angefangen|begonnen)|ich habe (?:das medikament|die behandlung) gewechselt`,
  it: `mi hanno prescritto (?:il |la |un |una |del |della )?${NAME}|(?:il medico|la dottoressa|la mia ginecologa) mi ha prescritto (?:il |la |un |una |del |della )?${NAME}|ho iniziato(?: a prendere)? (?:il |la )?(${DRUG}|una nuova terapia|una nuova cura)|ho cambiato (?:terapia|cura|farmaco)`,
};
/** « On m'a prescrit du diénogest » : le nom, tel qu'il est écrit. Rien si la phrase dit autre chose. */
export const newTreat = (q: string): { name: string } | null => {
  const m = whole(q, NEWT[getLang()] || NEWT.fr) || whole(q, TAKES[getLang()] || TAKES.fr); if (!m) return null;
  const got = m.slice(1).find(Boolean) || '', at = got && new RegExp(`^${DRUG}$`).test(got) || (got && !/(?<![a-z])(?:traitement|treatment|medication|medicine|tratamiento|tratamento|medikament|behandlung|terapia|cura)(?![a-z])/.test(got)) ? plainQ(q).trim().split(' ').join(' ').indexOf(got) : -1;
  if (at < 0) return { name: '' };
  const words = q.split(/[^\p{L}\p{N}]+/u).filter(Boolean), i = plainQ(q).trim().slice(0, at).split(' ').filter(Boolean).length, raw = words.slice(i, i + got.split(' ').length).join(' '); return { name: raw.charAt(0).toUpperCase() + raw.slice(1) };
};
/** Un mal de tête, et la vue qui se trouble : peut-être une aura. Les signes, pas seulement le mot. */
const HEAD = /(?<![a-z])(?:migraines?|(?:mal|maux) (?:de|a la) (?:tete|crane)|cephalees?|headaches?|head hurts|dolor(?:es)? de cabeza|jaquecas?|migranas?|dor(?:es)? de cabeca|enxaquecas?|kopfschmerz\w*|kopfweh|migrane|mal di testa|emicrani\w*)(?![a-z])/;
const SIGHT = /(?<![a-z])(?:(?<!(?<![a-z])(?:tete|mal|elle|il|on|y) )auras?(?! (?:disparu|passe|ete|eu|dure|fini|besoin))|zig ?zags?|taches? (?:dans|devant) (?:les yeux|la vue|mes yeux)|(?:taches?|points?|lumieres?|traits?|eclairs?) (?:lumineu\w*|noirs? (?:(?:devant|dans) (?:les|mes) yeux|qui bougent)|qui (?:clignotent|scintillent))|je vois (?:des (?:taches|eclairs|points|lumieres|flashs?|etoiles)|flou|trouble|double)|(?:vue|vision) (?:brouillee|trouble\w*|floue|qui se brouille)|troubles? (?:de la vue|visuels?)|(?:vois|voyais|voit) (?:plus|rien) d un oeil|scintill\w*|flashing lights|flashes of light|(?:blurry|blurred) vision|spots (?:in|before) my eyes|seeing (?:spots|flashes|stars|zigzags)|i see (?:spots|flashes|stars)|blind spots?|manchas en (?:los ojos|la vista)|veo (?:manchas|destellos|luces|borroso)|vision borrosa|destellos|luces (?:brillantes|parpadeantes)|manchas na (?:vista|visao)|vejo (?:manchas|flashes|luzes|embacado)|(?:visao|vista) (?:embacada|turva|borrada)|flimmer\w*|lichtblitz\w*|sehstorung\w*|verschwommen\w*|sehe (?:blitze|flecken|sterne|zacken)|macchie (?:negli occhi|davanti agli occhi)|vedo (?:macchie|lampi|luci|sfocato)|vista (?:offuscata|annebbiata)|lampi di luce)(?![a-z])/;
/** Les mêmes signes, dits autrement (0.148) : « éclairs devant les yeux », « Zickzacklinien », « Blitze vor den Augen », « me duele la cabeza ». */
const HEAD2 = /(?<![a-z])(?:mal au crane|(?:ma|la) tete me fait mal|head (?:is |s )?(?:pounding|throbbing|killing me)|(?:me|mi) duele (?:mucho |tanto )?la cabeza|(?:minha )?cabeca (?:esta |ta )?do(?:i|endo)|kopf tut (?:mir )?weh|kopf (?:drohnt|hammert)|mi fa (?:tanto |molto )?male la testa|testa che (?:scoppia|pulsa))(?![a-z])/;
const SIGHT2 = /(?<!(?<![a-z])(?:pas de|pas d|sans|no|without|sin|sem|ohne|keine?|senza) )(?<![a-z])(?:(?:eclairs?|flash(?:s|es)?|lumieres?|etoiles|points|lignes|zigzags?|paillettes|taches)(?: [a-z]+)? (?:devant|dans) (?:les|mes|l|mon|la|ma) (?:yeux|oeil|vue|vision)|vois (?:plein )?(?:des|de) (?:petite?s )?(?:zig ?zags?|lignes|lueurs|lumieres|points|eclairs|taches|etoiles)|(?:flash(?:es)?|lights?|sparkles|spots|stars|lines|dots)(?: [a-z]+)? (?:in front of|before|in|across) (?:my |the )?(?:eyes?|vision|sight)|(?:see|seeing|saw) (?:[a-z]+ )?(?:zig ?zags?|lines|dots|lights|flashes|sparkles)|(?:rayos|destellos?|luces|lucecitas|puntos|puntitos|estrellas|estrellitas|chispas|relampagos|manchas|lineas)(?: [a-z]+)? (?:delante de|ante|en|frente a) (?:los|mis) ojos|veo (?:[a-z]+ )?(?:rayos|puntos|puntitos|lineas|estrellas|estrellitas|lucecitas|relampagos)|zigue ?zagues?|(?:luzes|luzinhas|pontos|pontinhos|raios|linhas|estrelas|estrelinhas|flashes|clar(?:ao|oes)|manchas|riscos)(?: [a-z]+)? (?:na frente dos|nos|diante dos|em frente aos) (?:meus )?olhos|vejo (?:[a-z]+ )?(?:raios|linhas|estrelas|estrelinhas|luzes|luzinhas|pontos|pontinhos|riscos)|zick ?zack[a-z]*|zacken|flacker[a-z]*|(?:blitze?|punkte?|flecken|sterne|sternchen|lichter|linien)(?: [a-z]+)? (?:vor|in) (?:den|meinen|dem|meinem) (?:augen?|sichtfeld|blickfeld)|seh(?:e|en)? (?:(?:nur|lauter|so|kleine|helle|schwarze|bunte) )*(?:punkte|sternchen|lichter|linien|lichtblitze)|(?:blitze|sterne|punkte|lichter|zacken) (?:sehe|sehen|gesehen)|(?:lampi|luci|lucine|puntini|punti|stelle|stelline|macchie|linee|scintille|flash)(?: [a-z]+)? (?:davanti agli|negli|davanti ai miei) occhi|vedo (?:[a-z]+ )?(?:puntini|linee|stelle|stelline|lucine|scintille))(?![a-z])/;
const HERS = /(?<!(?<![a-z])(?:comme|like|como|wie|come) )(?<![a-z])(?:ma|mon|my|mi|minha|meu|meine?r?|mia|mio) (?:mere|maman|soeur|fille|copine|amie?|femme|mother|mum|mom|sister|daughter|girlfriend|wife|friend|madre|hermana|hija|novia|amiga|mae|irma|filha|namorada|mutter|schwester|tochter|freundin|frau|sorella|figlia|ragazza|moglie)(?![a-z])/;
export const auraSaid = (q: string): boolean => { const f = plainQ(q); return (HEAD.test(f) || HEAD2.test(f)) && (SIGHT.test(f) || (SIGHT2.test(f) && !HERS.test(f))); };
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

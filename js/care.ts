// Phrases qui demandent de l'aide avant tout (0.97) : détresse, violences, rapport à risque, pilule oubliée, grossesse, erreur de saisie.
// Reconnues sur le téléphone, dans les 6 langues à la fois (texte sans accents). Une réponse de trop vaut mieux qu'un « Je n'ai pas compris ».
// Numéros vérifiés le 22/12/2026 : 3114.fr, samhsa.gov et fcc.gov (988), nhs.uk (116 123, 0808 2000 247), sanidad.gob.es (024), gov.br (180), UNICEF Brasil (188),
// familienportal.de et gesund.bund.de (0800 111 0 111, 116 016), telefonoamico.it, 1522 (Dipartimento per le Pari Opportunità), thehotline.org.
import { S, on, render } from './app.ts';
import { diff, esc, today } from './core.ts';
import { icon } from './icons.ts';
import { getLang, t } from './i18n.ts';
import { telBtns } from './tel.ts';
import type { Said } from './say.ts';

export type Care = 'distress' | 'violence' | 'risk' | 'pill' | 'loss' | 'preg' | 'uti' | 'undo' | 'between' | 'stopped' | 'ended';
const w = (alts: string) => new RegExp(`(?<![a-z])(?:${alts})`);
const RULES: [Care, RegExp][] = [
  ['distress', w('(?:envie|besoin|veux|voudrais|prefere(?:rais)?) (?:de |d )?mourir|me tuer(?![a-z])|suicid|suizid|selbstmord|en finir avec (?:la|ma) vie|(?:plus|pas) (?:envie de|vouloir|veux) vivre|me faire du mal|me scarifi|me mutil|idees noires'
    + '|(?:want|wanna) (?:to )?die(?![a-z])|kill myself|end my life|(?:hurt|harm|cut) myself|self harm|(?:don t|do not) want to live'
    + '|quiero morir|matarme|no quiero (?:seguir viviendo|vivir)|hacerme dano|autolesi|quero morrer|me matar(?![a-z])|nao quero (?:mais )?viver|me machucar de proposito|me cortar(?![a-z])'
    + '|(?:will|mochte) (?:nur |einfach )?sterben|sterben (?:will|mochte)|umbringen|nicht mehr leben|mich selbst verletz|voglio morire|uccidermi|ammazzarmi|farmi del male|non voglio piu vivere')],
  ['violence', w('viol(?:e|ee|er)?(?![a-z])|m a (?:force|agress|frapp|battu|tape)|(?:il|elle|on|copain|copine|mari|femme|ami|amie|ex|conjoint|pere|mere) me (?:frappe|bat|force|tape)(?![a-z])|violences?(?![a-z])|agress(?:ion|ee?) sexuel|sans mon (?:accord|consentement)'
    + '|raped?(?![a-z])|forced me|(?:hits|hit|beats|beat) me|sexual(?:ly)? assault|abuses me|abusive|me (?:violo|violaron|obligo|forzo|pega|pego|maltrat)|violacion|violad[ao]|abusaron de mi|abuso sexual'
    + '|estupr|me (?:forcou|obrigou|bate|bateu|agredi)|abusou de mim|vergewaltig|(?:hat|haben) mich gezwungen|schlagt mich|misshandel|missbrauch|violentat|stupr|mi (?:ha costrett|ha forzat|picchia|ha picchiat|maltratta)|abusat')],
  ['risk', w('(?:capote|preservatif).{0,22}(?:craqu|cass|dechir|perc|gliss|romp)|(?:pas|sans|oublie).{0,14}(?:capote|preservatif)|rapports? (?:sexuels? )?(?:(?:non|pas|mal) proteg|sans (?:protec|capot|preserv|rien)|a risque)|pilule du lendemain|contraception d urgence'
    + '|condom.{0,16}(?:broke|split|slipp|tore|came off|ripped)|(?:no|without|not use|t use|forgot).{0,12}condom|unprotected|plan b(?![a-z])|morning after|emergency contracept'
    + '|(?:condon|preservativo).{0,22}(?:rompi|roto|salio|romp|estour|fur|rotto|sfilat)|(?:rompio|salio|rotto|sfilato|estourou|furou|rompeu).{0,14}(?:condon|preservativo|camisinha)|(?:sin|sem|senza) (?:un |una |il |la )?(?:condon|preservativo|camisinha|proteccion|protecao|protezion)|(?:pastilla|pildora) del dia despues|anticoncep[a-z]* de emergencia'
    + '|camisinha.{0,22}(?:estour|romp|fur|saiu)|pilula do dia seguinte|contracepcao de emergencia|kondom.{0,26}(?:gerissen|geplatzt|abgerutscht|kaputt)|(?:ohne|kein) (?:kondom|verhutung)|ungeschutzt|pille danach|rapport[oi] non protett|pillola del giorno dopo|contraccezione d emergenza')],
  ['pill', w('oubli.{0,16}(?:pilule|comprime|cachet)|(?:pilule|comprime).{0,14}oubli|(?:pas|rate).{0,8}(?:pris|prendre).{0,10}pilule|(?:forg[eo]t|miss|skipp).{0,16}pill|(?:didn t|did not) take.{0,8}pill|olvid.{0,22}(?:pastilla|pildora)|no (?:me )?(?:he )?toma?[a-z]*.{0,8}(?:pastilla|pildora)'
    + '|esquec.{0,22}pilula|nao tomei.{0,8}pilula|pille.{0,16}vergess|vergess.{0,16}pille|dimentic.{0,18}pillola|saltat.{0,10}pillola')],
  ['loss', w('fausse couche|(?:perdu|perte).{0,6}(?:bebe|grossesse)|avort|ivg(?![a-z])|miscarr|abortion|lost (?:my|the|a) (?:baby|pregnancy)|aborto|perdi.{0,8}(?:bebe|embarazo|gravidez)|fehlgeburt|abtreibung|baby verloren|pers[oa] il (?:mio )?(?:bambino|bebe)')],
  ['preg', w('enceinte|pregnant|embarazad|gravida(?![a-z])|schwanger(?![a-z])|incinta')],
  ['uti', w('brul.{0,24}(?:pipi|urin)|(?:pipi|urin).{0,16}brul|burn.{0,18}(?:pee|urin)|(?:pee|urinat).{0,16}burn|(?:arde|ardor|escuece|ardencia).{0,18}(?:orin|urin|pis|xixi)|brenn.{0,20}(?:pinkel|wasserlassen|urin)|(?:pinkeln|wasserlassen).{0,14}brenn|bruci.{0,20}(?:pipi|urin)')],
  ['undo', w('(?:supprim|effac|enlev|annul|retir)[a-z]* .{0,14}(?:regle|saignement)|(?:delete|remove|cancel|erase|undo).{0,14}period|(?:borr|elimin|quit|cancel)[a-z]* .{0,14}(?:regla|periodo)'
    + '|(?:apag|exclu|remov|cancel)[a-z]* .{0,16}menstruacao|(?:periode|blutung).{0,14}(?:losch|entfern)|(?:losch|entfern)[a-z]* .{0,14}(?:periode|blutung)|(?:cancell|elimin|togli)[a-z]* .{0,16}(?:mestruazion|ciclo)')],
  ['between', w('(?:entre|en dehors de) (?:mes |les |deux |2 )regles?|between (?:my |two )?periods|entre (?:mis |las |dos |mi )?(?:reglas?|periodos)|(?:entre|fora d)[a-z]* (?:as |a |minhas |duas )?menstruac|zwischen (?:den |meinen |zwei )?(?:perioden|blutungen|tagen)|tra (?:le |due |una |un )?(?:mestruazion|ciclo)')],
];
/** Langage SMS, fautes et autres tournures (relecture du 22/12/2026). */
const MORE: Partial<Record<Care, RegExp>> = {
  distress: w('(?:vie|life|vida|leben|vita) .{0,16}(?:vaut (?:plus|pas|rien)|vale (?:nada|a pena|niente)|sens(?![a-z])|worth|pointless|sentido|sinn|wert|senso)|a quoi bon vivre|worth living|(?:veux|voudrais|envie de|quisiera|queria|quiero|vorrei|voglio) (?:disparaitre|desaparecer|sumir|sparire)|si je disparai|(?:be|was|were|am) dead|better off without me|(?:lieber|ware) tot|(?:estar|essere) mort[ao]|(?:plus|pas|not?|dont want to|nao|non|nie mehr|no) (?:me |mi )?(?:reveiller|wake up tomorrow|acordar|despert|svegliarmi|aufwachen)|(?:hurt|harm|cutt)ing myself|verletze mich|(?:cachets|pills|pastillas|remedios?|tabletten|pastiglie|pillole).{0,20}(?:expres|mourir|to die|end (?:it|things)|morir|morrer|sterben|morire)|no quiero estar aqui|mourir(?![a-z])(?! de )|killing myself|wish i (?:was|were) dead|(?:veux|vais|voudrais|envie d) (?:d )?en finir(?![a-z])|dont (?:want|wanna) (?:to )?live|don t wanna live|better off dead|no (?:puedo mas con mi vida|tengo ganas de vivir)|(?:j ?)?(?:veu|vx|veux|ve) (?:plus vivre|mourir|crever)|peux plus de vivre|envie d ?en finir|me coup(?:e|er) les (?:bras|veines)|j?me (?:fais|fait) du mal|kill my self|want to be alive|end it all|kms(?![a-z])|(?:quiero|kiero) (?:morir|matar)|me quiero (?:morir|matar)|acabar (?:con|com a) (?:mi|minha) vida|me cort[eo] (?:los brazos|las venas|de proposito)|qro morrer|aguento mais viver|leben nehmen|ritze mich|nicht mehr da sein|vog?l?i?j?o (?:morire|farla finita)|mi taglio(?! (?:i|le) (?:capelli|unghie))'),
  violence: w('(?:peur|scared|afraid|miedo|medo|angst|paura) (?:de|of|a|do|vor|di|del) (?:mon |my |mi |meu |meinem |mio )?(?:mari|copain|mec|conjoint|pere|husband|boyfriend|partner|dad|marido|novio|pareja|namorado|mann|freund|vater|marito|ragazzo|compagno|padre|ex)(?![a-z])|me menac|threat(?:ens?|ened) (?:me|to)|me (?:amenaz|ameac)|bedroht mich|mi minacci|abus[a-z]* (?:de|di) (?:moi|mi|me|mim)(?![a-z])|abused me|m oblige a (?:coucher|baiser|faire l amour)|(?:touche|touched|toco|tocou) (?:me|les seins|les fesses)|touched me|grop(?:ed|ing)|manose|begrapsch|palpeggi|passou a mao|(?:pushed|slapped|kicked|punched|grabbed) me|(?:alors que|quand) je (?:ne |le )?(?:voulais|voulait) pas|(?:j ai|j avais|je lui ai) dit non|did ?n ?t want (?:it|to have sex)|no (?:queria|quise) (?:y|pero) (?:el|me)|(?:il|elle|on|copain|mec|mari|ex|pere|frere) ma (?:force|frapp|viol|touch|tap|battu)|(?:sans|sin|senza)(?: que je| mon| mi| il mio)? (?:veuille|consent\\w*|consenso)|jai dit non|j ai dit non|made me have sex|i said no|chok(?:ed|es) me|me golpe|me agrid|sem eu querer|mich geschlagen|nein gesagt|ohne dass ich wollte'),
  risk: w('(?:a|avait|avons|ai) rien mis(?![a-z])|rien utilise|(?:fait|hicimos|fizemos|fatto) (?:l amour )?(?:sans rien|sin nada|sem nada|senza niente)|jou[iy]t? (?:dedans|en moi)|(?:use|used|using) (?:any )?protection|c[ua]me? inside|(?:vino|corrio|gozou) (?:a?dentro)|venuto dentro|ohne gummi|in mir gekommen'),
  pill: w('saut[a-z]* (?:un|une|mon|ma|1|2|deux) (?:comprime|pilule)|pilule.{0,8}(?:en|de) retard|pill.{0,10} late(?![a-z])|late pill|(?:oubli|zap+)[a-z]*.{0,10}pill?ule|esquec.{0,20}anticoncep|pille.{0,10}verge|scordat.{0,10}pillola'),
  preg: w('enc[ie]{1,2}n?te(?![a-z])|pregnen|embaras|schwnag|incita(?![a-z])'),
  loss: w('foss?e couche'),
  uti: w('(?:mal|douleurs?|pique).{0,14}(?:urin|pipi)|hurts?.{0,12} (?:pee|urinat)|(?:dolor|duele|molestia) al orinar|(?:dor|doi).{0,8} urinar|schmerz.{0,14}wasserlass|(?:dolore|male).{0,10} (?:urin|pipi)|cystite|cistit|blasenentz|(?:sting|quema|queima).{0,18}(?:pee|pis|orin|xixi)|brenn.{0,20}pipi'),
  undo: w('^(?:[a-z0-9]+ ){0,5}(?:trompee? de (?:date|jour)|wrong (?:date|day)|equivoque de (?:fecha|dia)|(?:data|dia) errad[ao]|falsche[nrs]? (?:tag|datum)|(?:data|giorno) sbagliat[ao])$|sup+rim[a-z]* .{0,14}regle|(?:regle|period|regla|menstruacao|periode|ciclo|mestruazioni).{0,8}(?:par erreur|by mistake|por error|errado|falsch|per sbaglio)'),
  between: w('saigne.{0,14}pas mes regle|not on my period|sin estar con la regla|zwischenblutung'),
  stopped: w('(?:pas|plus|jamais) (?:eu )?(?:mes|de) regles?.{0,12}(?:depuis|ca fait)|(?:depuis|ca fait) .{0,18}(?:pas|plus|sans) (?:eu )?(?:mes |de |les )?regles?|no period (?:for|in|since)|(?:haven t|have not|not) had (?:my|a) period|(?:no|sin) .{0,16}(?:regla|periodo).{0,10}(?:desde|hace)|hace .{0,16}(?:sin|no) .{0,16}(?:regla|periodo)|(?:sem|nao) .{0,14}menstrua.{0,12}(?: ha | faz |desde)|(?:keine|nicht) .{0,8}periode.{0,12}seit|seit .{0,18}keine periode|(?:non|senza) .{0,18}(?:mestruazion|ciclo).{0,10} da '),
  ended: w('regles? (?:sont |est |c est )?(?:fini|termin|arrete)|(?:fini|fin de) (?:mes |les )?regles?|period (?:is |has |just )?(?:over|ended|finished|stopped)|(?:regla|periodo) (?:se )?(?:ha )?(?:termin|acab)|se me fue la regla|menstruacao (?:ja )?(?:acab|termin|parou)|periode (?:ist )?(?:vorbei|zu ende|beendet)|(?:mestruazioni|ciclo) (?:sono |e )?(?:finit|terminat)')
};
/** Tournures de tous les jours qui ressemblent à une alerte sans en être une : retirées avant de lire. */
const IDIOMS = /(?<![a-z])(?:(?:crampes?|chef|boss|cramps|colicos?|colicas?|krampfe|crampi)(?: \w+){0,3} (?:me tuer|matarme|me matar|umbringen|uccidermi)|(?:mourir|die|morir(?:me)?|morrer|sterben|morire) (?:de (?:rire|chaud|faim|honte|la verguenza|tanta vergonha)|laughing|vor \w+|dal ridere)|me matar de \w+|me cortar o cabelo|(?:cut|cutting) myself shaving|(?:forcee?|oblig[oa]u?|forzo|costretta) (?:a )?(?:manger|comer|mangiare|parar)|(?:work|arbeit)(?: \w+){0,2} (?:forced me|gezwungen)|(?:heat|news|sun|sol|sole|sonne)(?: \w+){0,2} (?:hit|pega|picchia)|(?:hit|beat) me (?:hard|at)|me pego un susto|me bateu uma? \w+|me pega el sol|schlagt mich nieder|mi picchia in testa|abusato d(?:i|ei) \w+|(?:pas|t|not|no|nao|non(?: ho)?) (?:oublie|forget|olvide|esqueci|dimenticato) (?:ma|my|la|a) (?:pilule|pill|pastilla|pilula|pillola)|nicht vergessen|(?:pas|pas etre|pas etais|not|wasn t|isn t|no estoy|no estaba|no estar|nao estou|nao estava|nao estar|nicht|non sono|non ero|non essere) (?:enceinte|pregnant|embarazada|gravida|schwanger|incinta)|(?:copine|sister|hermana|irma|schwester|sorella)(?: \w+){0,2} (?:enceinte|pregnant|embarazada|gravida|schwanger|incinta)|prote[a-z]+ solare?|plan b for)/g;
const plain = (q: string) => q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
/** Les règles viennent d'arriver, et la phrase le dit : elles se notent, même si on parle aussi de grossesse ou de retard. */
const ARRIVED = w('j ?ai (?:enfin |bien |eu )?mes regles?(?! depuis)|regles? (?:sont |est |ont )?(?:enfin )?(?:arriv|revenu|commenc|debarqu)|premieres? regles?|retour de couches|got my period|period (?:has |have |just |finally |is )*(?:came|come|started|arrived|here|back)|first period'
  + '|me (?:ha |han )?(?:bajado|bajo|vino|venido|llego|llegado) (?:por fin )?la regla|primera regla|tengo la regla|(?:desceu|veio|chegou) (?:a )?(?:minha )?menstruacao|menstruacao (?:finalmente )?(?:desceu|veio|chegou|comecou|voltou)|menstruei|primeira menstruacao'
  + '|habe? .{0,14}meine (?:periode|tage)|periode .{0,12}(?:gekommen|begonnen|zuruck)|erste periode|mestruazioni .{0,10}(?:arrivat|iniziat|cominciat|tornat|venut)|mi sono (?:venute|arrivate|tornate)|prime mestruazioni|ho (?:le mestruazioni|il ciclo)');
/** « Pas arrivées », « no me ha bajado », « non ho il ciclo » : le contraire. */
const NOTYET = w('meine (?:tage|periode) (?:immer )?(?:noch )?nicht|(?:pas|jamais|plus|not|never|haven t|hasn t|no|nunca|nao|nicht|noch nicht|kein[a-z]*|non|mai) (?:[a-z]+ ){0,3}?(?:eu |got |had |me (?:ha |han )?(?:bajado|bajo|vino|venido|llego|llegado)|tengo la regla|tenido|desceu|veio|chegou|menstruei|arriv|commenc|started|come|came|gekommen|begonnen|(?:mi )?sono (?:venute|arrivate|tornate)|ho (?:le mestruazioni|il ciclo))');
const arrived = (f: string) => ARRIVED.test(f) && !NOTYET.test(f.replace(/(?:pas|jamais|no|non|nao) (?:eu |tenido |avuto |tive )?(?:de |mes |my |la )?(?:regles?|period|regla|menstruacao) (?:depuis|for|desde|hace) .*/, ' '));
/** La grossesse est affirmée, au présent. */
const IS_PREG = w('(?:je suis|chui|jsuis|j suis) (?:bien |vraiment )?enceinte|i ?(?: a)?m (?:\\w+ ){0,3}pregnant|estoy (?:\\w+ )?embarazada|(?:estou|to) (?:\\w+ )?gravida|ich bin (?:\\w+ ){0,2}schwanger|schwanger (?:in|im) |sono (?:\\w+ )?incinta|(?:enceinte|embarazada|gravida) de |incinta di |weeks pregnant');
/** « Je pensais que j'étais enceinte » n'affirme rien : retiré avant de lire. */
const isPreg = (f: string) => IS_PREG.test(f.replace(/(?:dachte|glaubte|thought|pensais|croyais|pensaba|creia|pensei|achei|achava|pensavo|credevo)(?: [a-z]+){0,3} (?:schwanger|pregnant|enceinte|embarazada|gravida|incinta)/g, ' '));
const hopedNot = (f: string) => HOPED.test(f) && !isPreg(f);
/** N'importe quel mot pour les règles : dit par une personne enceinte, c'est un saignement. */
const PERIOD = w('regles?(?![a-z])|period(?![a-z])|regla(?![a-z])|menstrua|periode(?![a-z])|meine tage|ciclo(?![a-z])|mestruazion');
/** Grossesse espérée, crainte ou écartée : la personne ne dit pas qu'elle est enceinte. */
const HOPED = w('esper|pens(?:ais|ait)|croy(?:ais|ait)|peur d|hoped|hoping|thought i|esperaba|pensaba|creia|pensei|achei|achava|esperava|hoffte|gehofft|dachte|speravo|pensavo|credevo');
export function careOf(q: string): Care[] {
  const f = plain(q).replace(IDIOMS, ' ').replace(/ +/g, ' ').trim(), out = RULES.filter(([k, r]) => r.test(f) || MORE[k]?.test(f)).map(([k]) => k);
  if (MORE.stopped!.test(f)) out.push('stopped');
  else if (MORE.ended!.test(f)) out.push('ended');
  return out.includes('loss') ? out.filter((k) => k !== 'preg') : out;
}
/** Ce que ces mots changent dans la saisie proposée : « effacer mes règles » n'en ajoute pas, « entre mes règles » n'en est pas, « last night » est hier. */
export function careFix(q: string, said: Said, yesterday: string, today: string): Said {
  const c = careOf(q), f = plain(q);
  let days = said.days.map((d) => ({ ...d, patch: { ...d.patch } }));
  // « Enfin arrivées aujourd'hui, pas eu de règles depuis 2 mois » : les deux moitiés se contredisent pour l'analyseur ; on propose le début.
  if (arrived(f) && c.includes('stopped') && !said.question && !days.some((d) => d.patch.flow)) {
    const date = /(?<![a-z])(?:hier|yesterday|ayer|ontem|gestern|ieri)(?![a-z])/.test(f) ? yesterday : today, day = days.find((d) => d.date === date);
    if (day) day.patch.flow = 'medium'; else days.push({ date, patch: { flow: 'medium' } });
  }
  // Enceinte (ou après une perte non déclarée), un saignement n'est pas un début de règles ; en mode grossesse, le noter déclenche l'alerte.
  const p = S.state.profile, notPeriod = c.includes('undo') || (p.mode !== 'pregnancy' && isPreg(f)) || (c.includes('stopped') && !arrived(f)) || (!(arrived(f) && (!c.includes('preg') || hopedNot(f))) && ((c.includes('preg') && p.mode !== 'pregnancy') || (c.includes('loss') && !S.a?.lossAt)));
  for (const d of days) { if (notPeriod) delete d.patch.flow; else if (c.includes('between') && d.patch.flow) d.patch.flow = 'spotting'; }
  // « 3 bouffées de chaleur » : le nombre se note aussi.
  const HOT = /(?<!\d)(\d{1,2}|une|deux|trois|quatre|cinq|six|one|two|three|four|five|six|una|dos|tres|cuatro|cinco|uma|duas|quatro|eine|zwei|drei|vier|funf|due|tre|quattro|cinque) (?:\w+ )?(?:bouffee|hot fl|sofoco|fogacho|onda|hitzewallung|vampat)/.exec(f);
  if (HOT) {
    const N: Record<string, number> = { une: 1, one: 1, una: 1, uma: 1, eine: 1, deux: 2, two: 2, dos: 2, duas: 2, zwei: 2, due: 2, trois: 3, three: 3, tres: 3, drei: 3, tre: 3, quatre: 4, four: 4, cuatro: 4, quatro: 4, vier: 4, quattro: 4 };
    const n = Number(HOT[1]) || N[HOT[1]] || 5, day = days.find((d) => d.patch.sym?.includes('hotflash')) || days[0];
    if (day && n) { day.patch.hot = n >= 5 ? 5 : n >= 2 ? 3 : 1; if (/(?<![a-z])(?:sueur|transpir|sweat|sudor|suor|schwitz|sudat)/.test(f)) day.patch.night = true; }
  }
  // En essayant d'avoir un bébé, « rapport hier » veut dire non protégé ; ailleurs, on ne devine pas.
  if (p.mode === 'conception' && !c.includes('violence') && !c.includes('risk') && /(?<![a-z])(?:rapports?(?! (?:de|du|medical))|fait l amour|had sex|made love|relaciones|sexo|transei|transamos|sex(?![a-z])|miteinander geschlafen|rapporti|fatto l amore)/.test(f) && !days.some((d) => d.patch.sex) && !/(?<![a-z])(?:pas|sans|aucun|no|without|sin|sem|kein|nessun|mal|douleur|pain|dolor|dor|schmerz)(?![a-z])/.test(f)) {
    const when = /(?<![a-z])(?:hier|yesterday|ayer|ontem|gestern|ieri)(?![a-z])/.test(f) ? yesterday : today, day = days.find((d) => d.date === when);
    if (day) day.patch.sex = 'unprotected'; else if (!said.question) days.push({ date: when, patch: { sex: 'unprotected' } });
  }
  if (/(?<![a-z])(?:last night|anoche|ontem a noite|gestern abend|ieri sera|hier soir)(?![a-z])/.test(f)) {
    const now = days.find((d) => d.date === today);
    // « Mal dormi la nuit dernière » parle du sommeil ; « ce matin » dans la même phrase : on ne déplace rien.
    const slept = now && (['sleep', 'sleepH', 'night'] as const).some((k) => now.patch[k] !== undefined), both = /(?<![a-z])(?:aujourd hui|ce matin|today|this morning|hoy|esta manana|hoje|esta manha|heute|oggi|stamattina)(?![a-z])/.test(f);
    if (now && !slept && !both && !days.some((d) => d.date === yesterday)) {
      const past: any = {}, rest: any = {};
      for (const k in now.patch) (['sleep', 'sleepH', 'energy', 'night'].includes(k) ? rest : past)[k] = (now.patch as any)[k];
      days = [{ date: yesterday, patch: past }, { date: today, patch: rest }, ...days.filter((d) => d !== now)];
    }
  }
  return { ...said, days: days.filter((d) => Object.keys(d.patch).length).sort((a, b) => (a.date < b.date ? -1 : 1)) };
}
/** Singulier et langage SMS : « g mes regle » se lit « j'ai mes règles ». */
export const tidy = (q: string) => (getLang() === 'fr' ? q.replace(/(?<![\p{L}])(mes|les|des|mé|mais)\s+r([eèé])gle(?![\p{L}])/giu, 'mes r$2gles') : q);

const LINES: Record<string, { d: [string, string][]; v: [string, string][] }> = {
  fr: { d: [['3114', 'Prévention du suicide, 24 h/24']], v: [['3919', 'Violences Femmes Info, 24 h/24'], ['0800059595', 'Viols Femmes Informations, lun.-ven., 10 h-19 h']] },
  en: { d: [['988', 'US: Suicide & Crisis Lifeline'], ['116123', 'UK: Samaritans']], v: [['18007997233', 'US: Domestic Violence Hotline'], ['08082000247', 'UK: Domestic Abuse Helpline']] },
  es: { d: [['024', 'España: conducta suicida']], v: [['016', 'España: violencia de género']] },
  pt: { d: [['188', 'Brasil: CVV, apoio emocional']], v: [['180', 'Brasil: Central de Atendimento à Mulher']] },
  de: { d: [['08001110111', 'Deutschland: TelefonSeelsorge']], v: [['116016', 'Deutschland: Hilfetelefon']] },
  it: { d: [['0223272327', 'Italia: Telefono Amico']], v: [['1522', 'Italia: antiviolenza e stalking']] },
};
const SHOWN: Record<string, string> = { '116123': '116 123', '18007997233': '1-800-799-7233', '08082000247': '0808 2000 247', '08001110111': '0800 111 0 111', '116016': '116 016', '0223272327': '02 2327 2327', '0800059595': '0800 05 95 95' };
export const tels = (k: 'd' | 'v') => `<div class="telrow care-tel">${(LINES[getLang()] || LINES.fr)[k].map(([n, l]) => `<a class="btn soft tel-btn" href="tel:${n}">${icon('phone', 18)}<span><b>${SHOWN[n] || n}</b><small>${esc(l)}</small></span></a>`).join('')}</div>`;
const link = (label: string, attrs: string) => `<button class="btn soft" data-a="open" ${attrs}>${label}</button>`;
const art = (label: string, page: string) => `<button class="link" data-a="art-open" data-page="${page}">${label}</button>`;
const card = (cls: string, title: string, text: string, more: string) => `<section class="card glass alert ${cls} say-care" role="status"><h3>${title}</h3><p class="muted" style="margin:0 0 10px">${text}</p>${more}</section>`;

const BLEED = w('saign|sang(?![a-z])|sangue|bleed|blood|sangr|blut|sanguin|spotting|manchad|manchando|pertes (?:brunes|marron|rouges|roses)|escape|schmierblut|perdite');
const MUCH = w('beaucoup|abondan|enorm|hemorragi|heavy|heavily|a lot|mucho|mucha|abundan|muito|muita|stark|viel|molto|tanto|caillot|clots');
// Signes d'alerte de la grossesse et des semaines d'après (0.99) : reconnus seulement avec ce contexte.
const PREG_SIGN = w('fievre|mal (?:a|de) (?:la )?tete|maux de tete|vue troubl|vois (?:trouble|flou)|perdu les eaux|perds? (?:les eaux|du liquide)|perte de liquide|contraction|bouge (?:moins|plus|pas)|bouge presque|gonfl|fever|headache|blurr|waters (?:broke|have broken)|leaking fluid|moving less|not moving|isn t moving|swollen|swelling|fiebre|dolor de cabeza|vision borrosa|veo borroso|romp\\w* aguas|perd\\w* liquido|contraccion|se mueve (?:menos|poco)|no se mueve|hinchad|febre|dor de cabeca|visao (?:embacada|turva)|bolsa (?:estourou|rompeu)|perd\\w* liquido|contraco|(?:mexe|mexendo) (?:menos|pouco)|nao (?:esta )?mex|inchad|fieber|kopfschmerz|kopfweh|sehstorung|sehe verschwommen|fruchtwasser|fruchtblase|wehen(?![a-z])|bewegt sich (?:\\w+ )?(?:weniger|nicht|kaum)|geschwollen|febbre|mal di testa|vedo (?:sfocato|doppio)|rott\\w* le acque|perd\\w* liquido|contrazion|si muove (?:meno|poco)|non si muove|gonfi');
const BABY_IN = w('(?:mon |le |my |the |mi |el |meu |o |mein |das |il |il mio )?(?:bebe|baby|bimbo|bambino) (?:\\w+ ){0,2}(?:bouge|moving|mov|se mueve|no se|mexe|mexendo|bewegt|si muove|non si)');
const BORN = w('accouch|gave birth|given birth|had (?:a|my) baby|postpartum|di a luz|he dado a luz|he parido|dei a luz|depois do parto|despues del parto|entbunden|entbindung|nach der geburt|ho partorito|dopo il parto|cesarienne|c section|cesarea|kaiserschnitt|cesareo');
const BORN_SIGN = w('fievre|mal (?:a|de) (?:la )?tete|maux de tete|vue troubl|poitrine|respir|jambe|gonfl|caillot|hemorragi|fever|headache|blurr|chest|breath|swollen|clots?|fiebre|dolor de cabeza|vision borrosa|pecho|pierna|hinchad|coagulo|febre|dor de cabeca|peito|perna|inchad|fieber|kopfschmerz|kopfweh|brustschmerz|atem|luft|geschwollen|klumpen|febbre|mal di testa|petto|gamba|gonfi|coagul');
const CHEST = w('poitrine|thorax|chest|pecho|peito|torace|petto|brustkorb|brustschmerz|schmerzen in der brust');
const BREATH = w('respir|souffle court|essouffl|breath|falta de aire|ahog|falta de ar|sem ar|atem|luft|fiato');
/** « Je n'en peux plus » : pas forcément une détresse vitale, mais jamais une liste d'articles. */
const TOOMUCH = w('(?:n )?en peux plus|je craque|suis a bout|tiens plus|can t (?:take (?:it|this)|cope)|falling apart|no puedo mas|no aguanto mas|nao aguento mais|nao dou conta|kann nicht mehr|halte es nicht (?:mehr )?aus|bin am ende|non ce la faccio piu|non ne posso piu');
const CRY = w('pleur|epuis|triste|deprim|vide(?![a-z])|angoiss|cry|exhaust|sad(?![a-z])|empty|anxious|llor|agotad|vacia|angustia|chor(?:o|an|ar)|exaust|vazi|wein|erschopf|traurig|leer(?![a-z])|piang|esaust|vuot');
/** Les réponses, avant tout le reste. Ce qui peut être noté reste proposé dessous. */
export function careHtml(q: string, said: Said): string {
  const c = careOf(q), mode = S.state.profile.mode, has = (k: Care) => c.includes(k);
  const wants = mode === 'conception' || mode === 'pregnancy';
  let out = '';
  if (has('distress')) out += card('', t('Tu n\'as pas à affronter ça sans aide'), t('Si tu penses à mourir ou à te faire du mal, parle à quelqu\'un maintenant : ces personnes sont là pour écouter, sans juger. En danger immédiat, appelle le 15 ou le 112.'), tels('d') + link(t('Toutes les ressources d\'aide'), 'data-sheet="info" data-page="help"'));
  if (has('violence')) out += card('', t('Ce n\'est pas de ta faute'), t('Tu peux en parler, de façon confidentielle, à des personnes formées. Après un rapport forcé, va aux urgences dès que possible, même sans porter plainte : des soins peuvent éviter une grossesse ou une infection. En danger immédiat, appelle le 17 ou le 112.'), tels('v') + link(t('Toutes les ressources d\'aide'), 'data-sheet="info" data-page="help"'));
  const f = plain(q), bleeds = BLEED.test(f), sos = telBtns() + link(t('Signes d\'urgence'), 'data-sheet="info" data-page="emergency"');
  const came = arrived(f), hoped = came && hopedNot(f);
  // Dans le doute, l'urgence d'abord : enceinte, tout mot de saignement ou de règles la montre, même avec « fausse couche » dans la phrase.
  const says = bleeds || came || (PERIOD.test(f) && !said.question && !has('stopped') && !NOTYET.test(f));
  const pregBleed = says && (mode === 'pregnancy' || isPreg(f) || ((bleeds || came) && has('preg') && !hoped && !has('loss')));
  const pregSign = !pregBleed && !hopedNot(f) && ((PREG_SIGN.test(f) && (mode === 'pregnancy' || isPreg(f) || (has('preg') && !has('loss')))) || (BABY_IN.test(f) && PREG_SIGN.test(f)));
  if (pregSign) out += card('', t('Un signe à ne pas laisser passer'), t('Saignement, douleur forte, perte de liquide, fièvre, maux de tête qui durent ou bébé qui bouge moins : appelle ta maternité ou le 15 sans attendre.'), sos);
  const since = S.state.profile.birth && !S.state.profile.loss ? diff(S.state.profile.birth, today()) : 999;
  if (CHEST.test(f) && BREATH.test(f)) out += card('', t('Signes d\'urgence'), t('Une douleur dans la poitrine avec du mal à respirer est une urgence : appelle le 15 ou le 112 maintenant.'), sos);
  const recent = BORN.test(f) || (mode === 'postpartum' && since <= 84);
  if (!has('distress') && !has('violence')) {
    if (mode === 'postpartum' && since <= 365 && (CRY.test(f) || TOOMUCH.test(f))) out += card('', t('Ce que tu ressens compte'), t('Après une naissance, les larmes et l\'épuisement sont fréquents les deux premières semaines. Si ça dure, si c\'est très fort ou si tu n\'arrives plus à te reposer, parles-en aujourd\'hui à ta sage-femme ou à ton médecin : ça se soigne. Si tu penses à te faire du mal, appelle maintenant.'), tels('d') + art(t('Baby blues ou dépression du post-partum ?'), 'postpartum'));
    else if (TOOMUCH.test(f)) out += card('', t('C\'est beaucoup, en ce moment'), t('Tu n\'as pas à tenir sans aide. Parler à quelqu\'un peut soulager, même si rien ne presse. Si tu penses à te faire du mal, appelle maintenant.'), tels('d') + link(t('Un moment pour soi'), 'data-sheet="breathe"'));
  }
  if (!pregBleed && !pregSign && (BORN_SIGN.test(f) || (bleeds && MUCH.test(f))) && (recent)) out += card('', t('Après l\'accouchement : quand appeler'), t('Un signe inhabituel après une naissance mérite un appel, même des semaines après. Malaise, mal de tête violent, douleur dans la poitrine ou saignement très abondant : appelle le 15 ou le 112.'), telBtns() + link(t('Les signes à connaître après un accouchement'), 'data-sheet="info" data-page="afterbirth"'));
  if (pregBleed) out += card('', t('Saignement pendant une grossesse'), t('Enceinte, un saignement demande un avis médical le jour même. Après 3 mois de grossesse, appelle ta maternité tout de suite. Si tu saignes beaucoup, ou en cas de douleur forte ou de malaise, appelle le 15 ou le 112.'), sos);
  else if (has('loss') && bleeds && MUCH.test(f)) out += card('', t('Saignement ou douleur après la grossesse'), t('Contacte aujourd\'hui l\'équipe qui te suit. Si tu remplis une grande serviette toutes les 30 minutes pendant plus de 2 heures, si tu fais un malaise ou si personne ne répond, appelle le 15 ou le 112.'), sos);
  const risk = has('risk') || said.days.some((d) => d.patch.sex === 'unprotected'), pill = has('pill') || said.days.some((d) => d.patch.pill === 'missed');
  if (risk && !wants) out += card('info', t('Rapport à risque ?'), t('Une contraception d\'urgence est possible jusqu\'à 5 jours après. Plus elle est prise tôt, plus elle est efficace.'), link(t('Que faire maintenant ?'), 'data-sheet="urgent" data-what="sex"'));
  else if (pill && !wants) out += card('info', t('Pilule oubliée ?'), t('Ce qu\'il faut faire dépend du retard et du type de pilule. Quelques questions suffisent.'), link(t('Que faire maintenant ?'), 'data-sheet="urgent" data-what="pill"'));
  if (has('loss')) out += card('info', t('Après la fin d\'une grossesse'), mode === 'pregnancy' ? t('Prends le temps qu\'il te faut. Dans « Ma situation », dis à Nacre que cette grossesse s\'est arrêtée. Et voici les signes à surveiller.') : t('Prends le temps qu\'il te faut. Voici les signes à surveiller.'), (mode === 'pregnancy' ? link(t('Ma situation'), 'data-sheet="mode"') : '') + art(t('Fausse couche'), 'miscarriage') + ' ' + art(t('IVG'), 'ivg'));
  if (has('preg') && mode !== 'pregnancy' && !pregBleed && !pregSign && !hoped) out += card('info', t('Grossesse'), t('Si tu n\'as pas encore fait de test : il est fiable à partir du premier jour de retard, ou 3 semaines après le dernier rapport à risque. Si c\'est confirmé, choisis « Je suis enceinte » dans « Ma situation ».'), link(t('Ma situation'), 'data-sheet="mode"') + art(t('Début de grossesse'), 'earlypreg'));
  if (has('uti')) out += card('info', t('Brûlure en urinant'), t('Ça peut être une infection urinaire : demande un avis médical, le jour même si tu as de la fièvre, mal au dos ou si une grossesse est possible.'), '');
  if (has('undo')) out += card('info', t('Corriger mes règles'), t('Dans le calendrier, touche chaque jour pour ajouter ou enlever un saignement.'), `<button class="btn soft" data-a="cal-fix">${t('Modifier mes règles')}</button>`);
  if (has('stopped') && mode !== 'pregnancy' && !came) out += card('info', t('Pas de règles depuis un moment'), t('Si tes dernières règles ne sont pas notées ici, ajoute-les : Nacre répondra mieux. Après 3 mois sans règles, un avis médical est conseillé.'), link(t('Ajouter des règles passées'), 'data-sheet="pastp"') + art(t('Causes possibles'), 'late'));
  if (has('ended') && S.a?.periods.length && (S.a.inPeriod || diff(S.a.periods[S.a.periods.length - 1].end, today()) <= 3)) out += card('info', t('Fin de tes règles'), t('Choisis le dernier jour de saignement.'), link(t('Noter la fin'), 'data-sheet="endday"'));
  return out;
}
/** Toujours visible, que la phrase soit comprise ou non : aucune liste de mots ne reconnaît tous les appels à l'aide. */
export const helpLink = () => `<p class="center say-help"><button class="link" data-a="open" data-sheet="info" data-page="help">${icon('heart', 16)} ${t('Besoin d\'aide ? Numéros utiles')}</button></p>`;
/** Ouvre le calendrier, prêt à corriger. */
on('cal-fix', () => { S.sheets = []; S.tab = 'calendar'; S.calEdit = true; render(); window.scrollTo(0, 0); });

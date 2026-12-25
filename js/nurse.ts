// « Dis-le », après une naissance (0.148) : un sein rouge, chaud ou douloureux (mastite), une boule dans le vagin, arrêter d'allaiter.
// Une langue à la fois. « Poitrine », « chest », « pecho », « peito », « petto », « Brust » seuls ne suffisent jamais : une douleur dans la poitrine garde le 15.
// Ces cartes s'ajoutent à l'aide. Ce que le calcul appris croyait entendre ne se tait que si TOUTE la phrase est faite de mots écrits ici, sans fièvre ni malaise.
import { S, on, undoable } from './app.ts';
import { getLang, t } from './i18n.ts';
import { plainQ } from './answers.ts';
import { sad } from './tone.ts';
import { bornDry, bornN, lossBack, noExpected } from './afterborn.ts';
import { icon } from './icons.ts';

/** own : le sein, sans doute possible ; amb : sein ou poitrine, seulement avec un signe qui se voit ; look : rouge, chaud, dur ; hurt : douleur ; flu : état grippal ; named : la chose nommée ; feed : donner le sein (retiré avant de lire) ; nurse : allaitement ; past : une vieille histoire ; words : les mots d'une phrase calme. */
interface Sein { own: string; amb?: string; look: string; hurt: string; flu: string; named: string; feed: string; nurse: string; past: string; other: string; words: string }
const SEIN: Record<string, Sein> = {
  fr: { own: 'seins?(?! (?:de|du|d) )|tetons?|mamelons?|nichons?', look: 'rouges?|rougeurs?|chaude?s?|brulante?s?|dure?s?|durcie?s?|engorge\\w*|plaques?|boules?|bosses?|grosseurs?|infecte\\w*|inflamme\\w*', hurt: 'gonfle\\w*|enfle\\w*|mal|douleurs?|douloureu\\w*|brule\\w*|brulures?|sensibles?|tendue?s?|lourde?s?|crevasses?|gerce\\w*|lance|elance\\w*|saignent?',
    flu: 'fievre|fievreu\\w*|febrile|frissons?|grippee?|grippe|grippal\\w*|courbatures?|courbaturee?|3[89]|40', named: 'mastites?|engorgements?|(?:canal|canaux)(?: lactiferes?| galactophores?)? bouches?|abces (?:au|du) sein', feed: '(?:donne\\w*|prend\\w*|refuse\\w*|tete\\w*|lache\\w*) (?:le |au |mon )sein', nurse: 'allait\\w*|tetees?|donne\\w* le sein|montee de lait|tire lait',
    past: 'il y a (?:\\w+ )?(?:ans?|annees?|mois)|l an dernier|l annee derniere|a l epoque|guerie?|deja (?:eu|fait)', other: 'soeurs?|amie?s?|copines?|copains?|mec|mari|conjointe?|mere|cousines?|collegues?|voisines?|tante',
    words: 'j ai je m mon ma mes un une le la les l au aux du des de d sein seins teton tetons mamelon mamelons gauche droit droite est sont et tres tout toute rouge rouges chaud chauds chaude dur durs dure gonfle gonfles brulant douloureux mal mastite engorgement engorge engorges boule plaque peut etre crois que c depuis hier aujourd hui ce matin soir allaite tetee tetees quand pendant apres fait font brule' },
  en: { own: 'breasts?(?! (?:pumps?|milk|cancer|pads?|exam|screening))|boobs?|nipples?|tits?|titt(?:y|ies)', look: 'red|redness|hot|hard|lumps?|lumpy|engorged|infected|inflamed|warm|streaks?', hurt: 'swollen|swelling|hurts?|hurting|sore|pains?|painful|aches?|aching|tender|heavy|burns?|burning|cracked|bleeding|stabbing',
    flu: 'fever|feverish|flu|fluey|chills|shivers|shivery|shivering|achy|temperature|3[89]|40|10[0-4]', named: 'mastitis|engorgement|(?:blocked|clogged|plugged) (?:milk )?ducts?|milk bleb', feed: 'breast ?feed\\w*|breast ?fed', nurse: 'breast ?feed\\w*|nursing|latch\\w*|pumping', past: '(?:years?|months?) ago|last year|used to|healed|(?:already |previously )had', other: 'sister|friends?|wife|girlfriend|boyfriend|husband|partner|mum|mom|mother|cousin|colleague|aunt',
    words: 'i ve have got had m am my a an the one both is are and it s very really so all red hot hard swollen sore painful tender lump breast breasts boob boobs nipple nipples left right hurt hurts aching mastitis engorged engorgement blocked duct milk think maybe since yesterday today this morning when breastfeeding feeding nursing after feels feel looks' },
  es: { own: 'senos?(?! (?:de|del) )|tetas?|pezon(?:es)?|mamas|pechos', amb: 'pecho|(?:una|la) mama', look: 'roj[oa]s?|enrojecid\\w*|calientes?|dur[oa]s?|endurecid\\w*|bultos?|congestionad\\w*|infectad\\w*', hurt: 'hinchad\\w*|inflamad\\w*|duelen?|dolor(?:es)?|dolorid\\w*|doloros\\w*|arden?|ardiendo|escuecen?|grietas?|sensibles?|tens[oa]s?|pesad[oa]s?|pinchazos?|sangran?',
    flu: 'fiebre|febril|escalofrios?|gripe|griposa?|3[89]|40', named: 'mastitis|ingurgitacion|(?:conductos?|ductos?) (?:obstruid\\w*|tapad\\w*|bloquead\\w*)|obstruccion mamaria', feed: '(?:doy|dar|dando|damos|toma\\w*|coge\\w*) (?:el |la )?(?:pecho|teta)', nurse: 'amamant\\w*|lactancia|(?:doy|dar|dando) (?:el |la )?(?:pecho|teta|de mamar)|tomas', past: 'hace (?:\\w+ )?(?:anos?|mes|meses)|el ano pasado|curad[ao]|ya tuve', other: 'hermana|amigas?|novi[ao]|marido|pareja|mujer|madre|prima|companera|vecina|tia',
    words: 'tengo un una el la los las mi mis y esta estan muy me duele duelen al a con seno senos teta tetas pezon pezones pecho pechos izquierdo izquierda derecho derecha rojo roja rojos rojas caliente calientes duro dura duros duras hinchado hinchada hinchados hinchadas dolorido bulto en mastitis creo que desde ayer hoy esta manana cuando doy dar de mamar despues' },
  pt: { own: 'seios?(?! (?:da|de|do) )|mamilos?|tetas?|mamas|peitos|bicos? d[oe] (?:peito|seio)', amb: 'peito|mama', look: 'vermelh\\w*|quentes?|dur[oa]s?|endurecid\\w*|empedrad\\w*|carocos?|nodulos?|infeccionad\\w*', hurt: 'inchad\\w*|inflamad\\w*|doi|doem|doendo|dor|dores|dolorid\\w*|doloros\\w*|arde|ardem|ardendo|rachaduras?|rachad\\w*|fissuras?|tens[oa]s?|pesad[oa]s?|sensive(?:l|is)|sangrando|fisgadas?',
    flu: 'febre|febril|calafrios?|gripe|gripad\\w*|3[89]|40', named: 'mastite|leite empedrado|ingurgitamento|(?:ductos?|canal|canais) (?:entupid\\w*|obstruid\\w*|bloquead\\w*)', feed: '(?:dou|dar|dando|pega\\w*|larga\\w*) (?:o |a )?(?:peito|mama)', nurse: 'amament\\w*|(?:dou|dar|dando) (?:o peito|de mamar|mama)|mamadas?', past: 'ha (?:\\w+ )?(?:anos?|mes|meses)|(?:anos|meses) atras|ano passado|curad[ao]|ja tive', other: 'irma|amigas?|namorad[ao]|marido|parceir[ao]|esposa|mae|prima|colega|vizinha|tia',
    words: 'estou to com tenho um uma o a os as meu minha meus e esta estao muito bem no na seio seios mamilo mamilos peito peitos mama mamas esquerdo esquerda direito direita vermelho vermelha vermelhos quente quentes duro dura duros inchado inchada inchados empedrado empedrada dolorido dolorida doendo doi dor caroco mastite acho que desde ontem hoje de manha quando amamento amamentar depois' },
  de: { own: 'bruste[n]?|brustwarzen?|nippel|busen|titten', amb: 'brust', look: 'rot|rote[rnms]?|gerotet\\w*|rotung|heiss\\w*|warm\\w*|hart\\w*|verhartet\\w*|verhartung\\w*|knoten|knubbel|entzundet\\w*', hurt: 'geschwollen\\w*|prall\\w*|schmerz\\w*|weh|wund\\w*|gespannt\\w*|schwer|brenn\\w*|empfindlich\\w*|rissig\\w*|einriss\\w*|blute[nt]|sticht',
    flu: 'fieber|schuttelfrost|grippe\\w*|grippig\\w*|gliederschmerzen|3[89]|40', named: 'mastitis|brustentzundung|milchstau|milchknoten|(?:verstopfte[rn]? )milchgang|milchgang (?:ist )?verstopft', feed: '(?:die|der) brust (?:geben|gebe|nimmt|nehmen)|an (?:die|der) brust', nurse: 'stille|stillen|stillst|stillt|stillzeit|gestillt|anlegen|abpumpen|milcheinschuss', past: 'vor (?:\\w+ )?(?:jahr\\w*|monat\\w*)|letztes jahr|damals|verheilt|schon mal', other: 'schwester|freundin|freund|mann|frau|partner\\w*|mutter|cousine|kollegin|nachbarin|tante',
    words: 'ich hab habe hatte eine einen ein die der das meine mein meiner meinen linke linken rechte rechten brust bruste brustwarze brustwarzen ist sind und sehr ganz total so rot heiss warm hart geschwollen knoten in an tut tun weh schmerzt schmerzen mir milchstau brustentzundung mastitis glaube vielleicht seit gestern heute morgen beim nach dem wenn stille stillen fuhlt sich' },
  it: { own: 'seni|seno(?! (?:alla|al|a|di|della|del) )|mammell[ae]|capezzol[oi]|tett[ae]|poppe', amb: 'petto', look: 'ross[oaie]|arrossat\\w*|cald[oaie]|bollent[ei]|dur[oaie]|indurit\\w*|nodul[oi]|pallin[ae]|infiammat\\w*|infett\\w*', hurt: 'gonfi\\w*|male|dolor[ei]|dolent[ei]|dolorant\\w*|doloros\\w*|brucia\\w*|ragad[ei]|tes[oi]|pesant[ei]|sensibil[ei]|fitt[ae]|sanguina\\w*',
    flu: 'febbre|febbricitante|brividi|influenza\\w*|3[89]|40', named: 'mastite|ingorgo(?: mammario)?|dott[oi] (?:ostruit[oi]|bloccat[oi]|intasat[oi])', feed: '(?:do|dare|dando|prende\\w*) il seno', nurse: 'allatt\\w*|poppat[ae]|(?:do|dare|dando) il seno', past: '(?:ann[oi]|mes[ei]) fa|l anno scorso|guarit[ao]|gia avuto', other: 'sorella|amic[ah]e?|ragazz[ao]|marito|moglie|compagn[ao]|madre|mamma|cugina|collega|vicina|zia',
    words: 'ho un una il lo la i le mio mia miei e sono molto tutto al ai fa fanno mi male seno seni capezzolo capezzoli tetta tette sinistro sinistra destro destra rosso rossa rossi caldo calda caldi duro dura duri gonfio gonfia gonfi dolente dolorante nodulo mastite ingorgo credo che da ieri oggi stamattina quando allatto dopo la poppata' },
};
/** Une autre partie du corps, ou le bébé, entre le sein et le signe : ce n'est pas du sein qu'on parle. */
const STOP = '(?!(?:bebe|baby|fils|fille|son|daughter|hij[oa]|filh[oa]|sohn|tochter|kind(?! of)|figli[oa]|bambin[oa]|bimb[oa]|joues?|cheeks?|mejillas?|bochechas?|wangen?|guanc[ei]|visage|face|cara|rosto|gesicht|viso|front|forehead|jambes?|legs?|calf|piernas?|pernas?|beine?|gamb[ae]|mollets?|wade|ventre|belly|tummy|stomach|vientre|barriga|bauch\\w*|pancia|tete|head|cabeza|cabeca|kopf\\w*|testa|dos|back|espalda|costas|rucken\\w*|schiena|gorge|throat|garganta|hals\\w*|gola|cicatrice|scar|cicatriz|narbe|lait|milk|leche|leite|milch|latte)(?![a-z]))[a-z0-9]+';
const NEG: Record<string, string> = { fr: '(?:pas|plus|jamais|sans|ni|aucune?)(?: (?:de|d|du|des|la|une?|tres|trop|vraiment|si|du tout))*', en: '(?:not|no|isn t|aren t|don t|doesn t|haven t|without|never|nor)(?: (?:a|any|have|very|that|really|so|too|more|longer))*', es: '(?:no|sin|ni|nunca|tampoco)(?: (?:me|esta|estan|tengo|muy|la|el|un))*', pt: '(?:nao|sem|nem|nunca)(?: (?:esta|estao|estou|com|tenho|muito|mais|e))*', de: '(?:nicht|kein\\w*|ohne|nie|weder)(?: (?:sehr|so|mehr|wirklich))*', it: '(?:non|senza|ne|mai)(?: (?:ho|e|sono|mi|fa|molto|piu|la|il))*' };
const re = (r: string, g = '') => new RegExp(`(?<![a-z0-9])(?:${r})(?![a-z0-9])`, g);
const read = (q: string) => { const l = SEIN[getLang()] ? getLang() : 'fr', x = SEIN[l], f0 = plainQ(q).trim(), signs = `${x.look}|${x.hurt}|${x.flu}|${x.named}`; return { x, f0, f: f0.replace(re(`${NEG[l]} (?:${signs})`, 'g'), ' ').replace(re(x.feed, 'g'), ' ').replace(/ +/g, ' ').trim() }; };
/** Deux mots de la même idée, dans un sens ou dans l'autre, à six mots de distance au plus. */
const near = (f: string, a: string, b: string): boolean => { const gap = `(?: ${STOP}){0,6}? `; return re(`(?:${a})${gap}(?:${b})`).test(f) || re(`(?:${b})${gap}(?:${a})`).test(f); };
/** « Je palpe mes seins pour chercher une boule » : un examen, pas un signe. Une boule seule n'y suffit pas ; rouge, chaud, dur ou une douleur, si. */
const CHECK = /(?<![a-z])(?:palp\w*|autopalpation|examin\w*|verifi\w*|depistage|mammo\w*|cancers?|check\w*|self exam\w*|screening|autoexam\w*|autoexplor\w*|autoesam\w*|revis\w*|explor\w*|mamogra\w*|apalp\w*|(?:ab)?tast\w*|kontroll\w*|untersuch\w*|krebs|autopalpazione|controll\w*|tumor\w*|cancro)(?![a-z])/, LUMP = /(?<![a-z])(?:boules?|bosses?|grosseurs?|lumps?|lumpy|bultos?|carocos?|nodul\w*|knoten|knubbel|pallin[ae])(?![a-z])/g;
/** Des seins tendus avant les règles : la phrase le dit, et rien n'est rouge, chaud ou fiévreux. */
const CYCLEW = /(?<![a-z])(?:regles?|spm|cycles?|ovulation|menstru\w*|periods?|pms|ovulat\w*|time of the month|regla|periodo|ovulacion|mens|tpm|ovulacao|periode|regel|zyklus|eisprung|meine[rn]? tagen?|den tagen|mestrua\w*|ciclo|ovulazione)(?![a-z])/;
const RED = 'roug\\w*|chaud\\w*|brulante?s?|red|redness|hot|warm|roj[oa]s?|enrojecid\\w*|calientes?|vermelh\\w*|quentes?|rot|rote[rnms]?|gerotet\\w*|rotung|heiss\\w*|warm\\w*|ross[oaie]|arrossat\\w*|cald[oaie]|bollent[ei]';
type Level = '' | 'sore' | 'sign';
function level(q: string): Level {
  const { x, f: g, f0 } = read(q), f = CHECK.test(g) ? g.replace(LUMP, ' ').replace(/ +/g, ' ').trim() : g;
  if (re(x.other).test(f) || (re(x.past).test(f) && !lostIn(q) && !re(`${x.look}|${x.flu}`).test(f)) || (CYCLEW.test(f0) && !re(`${x.named}|${RED}|${x.flu}`).test(f))) return '';
  if (re(x.named).test(f) || near(f, x.own, x.look) || (x.amb && near(f, x.amb, x.look))) return 'sign';
  if (near(f, x.own, x.hurt)) return re(x.flu).test(f) ? 'sign' : 'sore';
  // « Me duele el pecho », « die Brust tut weh » : sein ou poitrine ? Seulement avec un état grippal ou l'allaitement dans la phrase.
  if (x.amb && near(f, x.amb, x.hurt) && (re(x.flu).test(f) || re(x.nurse).test(f0))) return re(x.flu).test(f) ? 'sign' : 'sore';
  return re(x.own).test(f) && re(x.flu).test(f0) && re(x.flu).test(f) ? 'sign' : '';
}
/* ---------- Une perte dite dans la phrase, même si « Ma situation » ne le sait pas (0.148) ---------- */
const IDIOM = /(?<![a-z])(?:morte? de (?:fatigue|rire|peur|faim|soif|trouille|sommeil|chaud|froid)|mort subite|dead tired|cot death|dead skin|muert[oa] de (?:sueno|cansancio|miedo|hambre|risa|frio|calor)|muerte subita|mort[oa] de (?:sono|cansaco|medo|fome|frio|calor)|morte subita|mort[oa] di (?:sonno|fame|paura|stanchezza|freddo|caldo)|stanc[oa] mort[oa]|morte in culla|plotzlicher kindstod|(?:lost|lose|losing) (?:the |my )?baby (?:weight|fat))(?![a-z])/g;
/** any : dit sans détour ; kid : l'enfant ; end : sa mort, à quatre mots de lui au plus ; lost : « j'ai perdu mon bébé ». « Mon bébé a perdu du poids » n'en est pas. */
const LOST: Record<string, { any: string; kid: string; end: string; lost: string }> = {
  fr: { any: 'mort ?nee?s?|fausses? couches?|deuil|mamange|enterrement|enterre|obseques|sans vie|bebe ange|(?:petit )?ange (?:est )?parti\\w*', kid: 'bebes?|fils|filles?|enfants?|jumeaux|jumelles|jumeau|jumelle|nourrisson|petite?', end: 'morte?s?|decedee?s?|deces|decede\\w*|partie?s? trop tot|au ciel|nous a quittes?|n a pas survecu|plus (?:la(?! (?:tetees?|tetine)(?![a-z]))|parmi nous)', lost: 'perdu(?:e|s|es)? (?:mon|ma|mes|notre|nos|un|une|le|la|ce|l un de mes|deux) ' },
  en: { any: 'stillb\\w*|still ?born|born (?:still|sleeping|asleep|dead)|miscarr\\w*|grieving|grief|funeral|bereave\\w*|angel baby', kid: 'bab(?:y|ies)|sons?|daughters?|twins?|child|newborn|little (?:one|boy|girl)', end: 'died|dead|death|passed away|didn t (?:make it|survive)|did not (?:make it|survive)|no longer (?:here|alive|with us)|in heaven', lost: '(?:lost|loss of) (?:my|our|the|a|one of my) ' },
  es: { any: 'abortos? (?:espontaneo|tardio)|aborto|duelo|funeral|entierro|sin vida|bebe (?:estrella|angel)', kid: 'bebes?|hij[oa]s?|nin[oa]s?|gemel\\w*|melliz\\w*', end: 'murio|murieron|muert[oa]s?|fallec\\w*|ya no esta(?! (?:mamando|tomando (?:el |la )?(?:pecho|teta|leche))(?![a-z]))|en el cielo|al cielo|no sobrevivio', lost: '(?:perdi|perdido|perdimos) (?:a )?(?:mi|al|el|la|nuestr[oa]|un|una) ' },
  pt: { any: 'aborto|luto|natimort\\w*|funeral|enterro|velorio|sem vida|bebe anjo', kid: 'bebes?|nenem|filh[oa]s?|gemeos|gemeas|filhinh[oa]', end: 'morreu|morreram|mort[oa]s?|falec\\w*|partiu|no ceu|virou (?:anjo|estrelinha)|nao (?:resistiu|sobreviveu)', lost: '(?:perdi|perdido|perdemos) (?:o |a )?(?:meu |minha |nosso |nossa |um |uma )?' },
  de: { any: 'fehlgeburt\\w*|totgeb\\w*|tot geboren|sternenkind\\w*|trauer\\w*|beerdig\\w*|leblos\\w*|still geboren|stille geburt', kid: 'babys?|kind(?:er)?|sohn|tochter|zwillinge?n?|kleine[rns]?', end: 'gestorben\\w*|verstorben\\w*|tot|tote[sn]?|starb|im himmel|nicht (?:uberlebt|geschafft)', lost: '(?:verlor|verlust) (?:mein\\w*|unser\\w*|des|von) ' },
  it: { any: 'aborto|lutto|funerale|senza vita|bimb[oa] angelo', kid: 'bimb[oa]|bambin[oa]|bebe|figli[oa]|gemell\\w*|neonat[oa]', end: 'mort[oa]|morti|decedut\\w*|decesso|mancat[oa]|a mancare|in cielo|non ce l ha fatta|non e sopravvissut[oa]', lost: '(?:perso|persa|perduto) (?:il |la |un |una )?(?:mio |mia |nostro |nostra )?' },
};
/** « J'ai perdu mon lait, bébé pleure » : ce n'est pas le bébé qui est perdu. */
const THING = '(?:lait|colostrum|milk|leche|calostro|leite|colostro|latte)(?! (?:et|and|y|e)(?![a-z]))(?![a-z])';
/** Une perte dite clairement : une écoute, et jamais « continue à allaiter ». */
export function lostIn(q: string): boolean {
  const x = LOST[getLang()] || LOST.fr, f = plainQ(q).replace(IDIOM, ' ').replace(/ +/g, ' ').trim(), gap = '(?: [a-z0-9]+){0,4}? ';
  return re(x.any).test(f) || re(`(?:${x.kid})${gap}(?:${x.end})|(?:${x.end})${gap}(?:${x.kid})|${x.lost}(?:(?!${THING})[a-z]+ ){0,2}?(?:${x.kid})`).test(f) || re(`(?:${x.kid}) (?:que j ai|qu on a|que nous avons|i|we|que|che ho|che abbiamo|das ich|das wir)(?: he| hemos)? (?:perdue?s?|lost|perdi|perdido|perdimos|perdemos|perso)`).test(f)
    || (getLang() === 'de' && re(`(?:${x.kid})(?: (?!hat |hatte )[a-z0-9]+){0,4}? verloren`).test(f));
}
/** Un mot de perte, même loin d'un enfant (« mon ange », « elle est décédée ») : l'allaitement se tait aussi, sans rien affirmer d'autre. */
const LOSTISH = /(?<![a-z])(?:mon ange|mes anges|mamange|etoiles? au ciel|parti\w* trop tot|mort\w*|deced\w*|deces|deuil|avort\w*|ivg|img|died|dead|death|passed away|abort\w*|grief|griev\w*|muert\w*|murio|fallec\w*|duelo|mi angel|morreu|falec\w*|luto|meu anjo|gestorben\w*|verstorben\w*|totgeb\w*|sternenkind\w*|fehlgeburt\w*|trauer\w*|mein engel|decedut\w*|decesso|lutto|mio angelo)(?![a-z])/;
export const lostTalk = (q: string): boolean => !!S.state?.profile.loss || lostIn(q) || LOSTISH.test(plainQ(q).replace(IDIOM, ' ')) || (getLang() === 'de' && /(?<![a-z])(?:tot|tote[sn]?)(?![a-z])/.test(plainQ(q)));
/** Pour qui : dans l'année après une naissance, quand « J'allaite » est coché, ou quand la phrase le dit. Une simple douleur sans allaitement, passé 12 semaines, garde sa réponse habituelle. */
export function breastSaid(q: string): Level {
  const p = S.state.profile, n = bornN(); if (p.mode === 'pregnancy' || S.a?.ptest) return '';
  const v = level(q); if (!v) return '';
  const { x, f0 } = read(q), milk = (!!p.breastfeeding || re(x.nurse).test(f0)) && !p.loss, named = re(x.named).test(f0);
  return milk || (n >= 0 && n <= (v === 'sign' ? 365 : 84)) || (named && !p.loss) ? v : '';
}
/** Un mot qui peut aussi dire la poitrine, avec une douleur : rien d'autre ne se tait, et la phrase « mal à respirer » garde toute la place. */
export const breastMaybe = (q: string): boolean => { const { x, f } = read(q); return !!x.amb && !re(x.own).test(f) && !re(x.named).test(f) && near(f, x.amb, x.hurt); };
export const breastText = (q: string): string => { const loss = lostTalk(q); return [t('Un sein chaud et douloureux, souvent rouge (ça se voit moins sur une peau noire ou foncée), avec ou sans l\'impression d\'avoir la grippe, peut être une infection : appelle aujourd\'hui ta sage-femme ou un ou une médecin.'), loss ? '' : t('Si tu allaites, continue si tu peux, quand ton bébé le demande. Une douleur à chaque tétée vient souvent d\'une mauvaise prise du sein, et une sage-femme peut t\'aider.'), t('Gros frissons, confusion, malaise, ou ça empire vite : appelle le 15 ou le 112.')].filter(Boolean).join(' '); };

/* ---------- Une boule ou un poids dans le vagin ---------- */
const BULGE: Record<string, { a: string; v: string; words: string }> = {
  fr: { a: 'boules?|bosse|poids|pesanteur|lourdeur|quelque chose (?:qui )?(?:sort|descend|tombe)', v: 'vagin', words: 'j ai je sens une un la le petite grosse boule bosse poids pesanteur lourdeur dans au vagin depuis l mon ma accouchement naissance quelque chose qui comme sort descend du hier est ce normal' },
  en: { a: 'lump|bulge|ball|heaviness|weight|dragging|something (?:is )?(?:coming|falling|hanging)', v: 'vagina', words: 'i ve have got can feel a the lump bulge ball heaviness weight something is coming out of falling hanging in my vagina since giving birth gave the after delivery it like small big yesterday normal there s' },
  es: { a: 'bulto|bola|peso|pesadez|algo (?:que )?(?:sale|baja|cae)', v: 'vagina', words: 'tengo siento noto un una el la bulto bola peso pesadez algo que sale baja cae en de por mi vagina desde parto di a luz despues del como pequeno grande es normal' },
  pt: { a: 'bola|caroco|peso|algo (?:saindo|descendo|caindo)', v: 'vagina', words: 'estou com sinto tenho um uma o a bola caroco peso algo saindo descendo caindo na da minha vagina desde parto depois do pari como pequena grande e normal' },
  de: { a: 'kugel|knubbel|beule|knoten|druck|schweregefuhl|fremdkorper\\w*|etwas (?:\\w+ ){0,3}(?:heraus|raus|hangt)', v: 'scheide|vagina', words: 'ich hab habe spure fuhle ein eine einen kugel knubbel beule knoten druck schweregefuhl in der meiner scheide vagina seit geburt nach etwas kommt aus raus heraus hangt wie klein gross ist das normal' },
  it: { a: 'palla|pallina|bozzo|rigonfiamento|peso|pesantezza|qualcosa (?:che )?(?:esce|scende)', v: 'vagina', words: 'ho sento un una il la palla pallina bozzo rigonfiamento peso pesantezza qualcosa che esce scende nella dalla in mia vagina da dal dopo parto come piccola grande e normale' },
};
const BORNW = /(?<![a-z])(?:accouch\w*|naissance|birth|delivery|baby|parto|luz|pari|geburt|entbindung|partorito)(?![a-z])/, CLOT = /(?<![a-z])(?:sang|caillots?|saign\w*|blood|clots?|bleed\w*|sangre|coagul\w*|sangr\w*|sangue|blut\w*|gerinnsel|sanguin\w*|tampon\w*|cup|coupe|copa|coletor|coppetta)(?![a-z])/;
/** « J'ai une boule dans le vagin depuis l'accouchement » : sans doute une descente d'organes. Pas un caillot, pas un tampon oublié. */
export function bulgeSaid(q: string): boolean {
  const p = S.state.profile, n = bornN(), x = BULGE[getLang()] || BULGE.fr, f = plainQ(q).trim();
  if (p.mode === 'pregnancy' || S.a?.ptest || CLOT.test(f) || re((SEIN[getLang()] || SEIN.fr).other).test(f)) return false;
  return ((n >= 0 && n <= 365) || BORNW.test(f)) && re(`(?:${x.a})(?: [a-z]+){0,5} (?:${x.v})`).test(f);
}
/** Toute la phrase tient dans ces mots, sans fièvre : le calcul appris n'a plus rien à deviner. */
export function bornCalm(q: string): boolean {
  const l = SEIN[getLang()] ? getLang() : 'fr', f = plainQ(q).trim().split(' '), all = (w: string) => { const ok = new Set(w.split(' ')); return f.every((y) => ok.has(y)); };
  return (all(SEIN[l].words) && !!breastSaid(q)) || (all(BULGE[l].words) && bulgeSaid(q)) || !!weanSaid(q);
}

/* ---------- Après la perte d'un bébé : aucune réponse ne parle d'allaitement la première ---------- */
/** L'allaitement, dit par la personne ou par une réponse (texte sans accents). */
const MILKW = /(?<![a-z])(?:(?:l |d |en )?allait\w*|tetees?|sevr\w*|(?:donn\w*|prend\w*) le sein|breast ?fe\w*|nursing|wean\w*|lactancia|lactar|amamant\w*|destet\w*|(?:doy|das|dar|dando) (?:el |la )?(?:pecho|teta|de mamar)|amament\w*|desmam\w*|(?:dou|dar|dando) (?:o peito|de mamar)|stille|stillen|stillst|stillt|stillzeit|gestillt|abstill\w*|abgestillt|allatt\w*|svezz\w*)(?![a-z])/;
/** Les mots à retirer dans les réponses écrites pour tout le monde ; la phrase reste entière. */
const DROP: Record<string, [string, string][]> = {
  fr: [['Allaitement, ménopause', 'Ménopause'], [', d\'allaitement ou de diabète', ' ou de diabète'], [', en allaitant,', ',']], en: [['Breastfeeding, the menopause', 'The menopause'], ['pregnant, breastfeeding or have', 'pregnant or have'], ['not pregnant or breastfeeding', 'not pregnant'], [', while breastfeeding,', ',']],
  es: [['La lactancia, la menopausia', 'La menopausia'], ['embarazo, lactancia o', 'embarazo o'], [', dando el pecho,', ',']], pt: [['A amamentação, a menopausa', 'A menopausa'], ['gravidez, amamentação ou', 'gravidez ou'], [', amamentando,', ',']],
  de: [['Auch Stillen, die Menopause', 'Auch die Menopause'], ['Schwangerschaft, beim Stillen oder', 'Schwangerschaft oder'], [', in der Stillzeit,', ',']], it: [['Anche l\'allattamento, la menopausa', 'Anche la menopausa'], ['gravidanza, allattamento o', 'gravidanza o'], [', allattando,', ',']],
};
export const milkWord = (x: string): boolean => MILKW.test(plainQ(x));
/** La même réponse, sans l'allaitement, sauf si la personne en parle elle-même. */
export function noMilk(q: string, txt: string): string {
  if (!lostTalk(q) || (milkWord(q) && !lostIn(q)) || !milkWord(txt)) return txt;
  return (DROP[getLang()] || DROP.fr).reduce((x, [a, b]) => x.replace(a, b), txt);
}

/* ---------- Des réponses écrites pour d'autres ---------- */
const SIGNQ = /(?<![a-z])(?:signes?|symptom\w*|signs?|sintom\w*|signos?|sina(?:l|is)|anzeichen|segn[oi])(?![a-z])/;
const NOPER: Record<string, string> = {
  fr: '(?:pas|plus|jamais|sans|aucune?|n ai)(?: [a-z]+){0,3} regles|regles(?: [a-z]+){0,4} (?:pas|plus)', en: '(?:no|not|haven t|without|never|don t)(?: [a-z]+){0,3} periods?|periods?(?: [a-z]+){0,3} (?:not|hasn t|haven t|stopped|gone)',
  es: '(?:no|sin|ni)(?: [a-z]+){0,4} (?:regla|periodo|menstruacion)|(?:regla|periodo|menstruacion)(?: [a-z]+){0,2} no', pt: 'nao (?:[a-z]+ )?menstru[a-z]*|(?:nao|sem|nem)(?: [a-z]+){0,3} (?:menstruacao|menstruar)|menstruacao(?: [a-z]+){0,2} nao|nao (?:desceu|desce|veio)',
  de: '(?:keine?|nicht|ohne|nie)(?: [a-z]+){0,3} (?:periode|regel|tage|blutung|menstruation)|(?:periode|regel|tage)(?: [a-z]+){0,3} (?:nicht|aus|weg)', it: '(?:non|senza|niente|nessun[a-z]*)(?: [a-z]+){0,4} (?:ciclo|mestruazioni|mestruata)|(?:ciclo|mestruazioni)(?: [a-z]+){0,3} non',
};
/** « À cause des hormones, avant les règles » en allaitant ; « dès le jour où tes règles étaient attendues » quand aucune n'est attendue ; « rendez-vous après 3 mois sans règles » cinq mois après une naissance.
 * Rien : la réponse convient. '' : elle se tait, la carte d'aide répond déjà. Sinon : la réponse à montrer à sa place. */
export function bornReply(q: string, r: { art: string; k: string[] }, shown: boolean): ReturnType<typeof bornDry> | '' {
  if (r.art === 'breastpain' && breastSaid(q) && !breastMaybe(q)) return '';
  if (r.art === 'earlypreg' && noExpected() && SIGNQ.test(' ' + r.k[0].replace(/\|/g, ' ') + ' ') && !SIGNQ.test(plainQ(q))) return '';
  const back = r.art === 'postpartum' && /regle|period|regla|menstru|mestru/.test(r.k[1] || '') && !/enceint|pregnan|embaraz|gravid|schwanger|incint/.test(r.k.join());
  const lost = lostTalk(q) && !milkWord(q); // elle en parle elle-même : la réponse habituelle
  if (lost && r.art === 'postpartum' && !back && /enceint|pregnan|embaraz|gravid|schwanger|incint/.test(r.k.join())) return { title: t('Une grossesse après un accouchement ?'), text: t('Elle est possible dès 3 semaines après, même sans règles. La pilule combinée attend en général 6 semaines : parle de contraception avec une sage-femme ou un ou une médecin.'), art: 'contraception' };
  if (back && lost) return shown && bornDry(false, true) ? '' : bornDry(false, true) || lossBack(); // jamais « en allaitant », même après le retour des règles ou passé un an
  const b = bornDry(quitSaid(q), lostTalk(q)); if (!b) return null;
  if (back ? !shown || (!!S.state.profile.loss && !lost) : !(['amenorrhea', 'noperiodchoice', 'menopause'].includes(r.art) && re(NOPER[getLang()] || NOPER.fr).test(plainQ(q)))) return null;
  return shown ? '' : b;
}

/* ---------- Arrêter d'allaiter ---------- */
const N = '(?:\\d{1,2}|une?|deux|trois|quatre|cinq|six|a|one|two|three|four|five|una?|dos|tres|cuatro|cinco|seis|uma?|dois|duas|quatro|eine[mr]?|zwei|drei|vier|funf|sechs|due|tre|quattro|cinque|sei|quelques|a few)';
const WEAN: Record<string, { want: string; done: string; tail: string }> = {
  fr: { want: '(?:(?:comment|quand|est ce que) )?(?:(?:(?:est ce que )?je (?:ne )?(?:veux|voudrais|souhaite|vais|pense|peux|dois|compte)|j aimerais|j ai envie d|j envisage d|envie d|on peut|puis je) (?:a )?)?(?:(?:arreter|stopper|finir) (?:d allaiter|l allaitement|mon allaitement|les tetees|de donner le sein)(?: (?:mon bebe|mon fils|ma fille|bebe))?|plus allaiter|sevrer (?:mon bebe|mon fils|ma fille|bebe|le bebe))|j arrete (?:d allaiter|l allaitement|mon allaitement)',
    done: '(?:je )?(?:n )?allaite plus|(?:je )?j allaite plus|je (?:ne )?donne plus le sein|j ai (?:arrete|fini|stoppe|termine) (?:d allaiter|l allaitement|mon allaitement|les tetees|de donner le sein)|(?:mon|l) allaitement est (?:fini|termine)|j ai sevre (?:mon bebe|mon fils|ma fille|bebe|le bebe)', tail: `maintenant|bientot|aujourd hui|hier|du tout|cette semaine|la semaine derniere|(?:depuis|il y a) (?:hier|${N} (?:jours?|semaines?|mois))|progressivement|doucement|en douceur|petit a petit|completement` },
  en: { want: '(?:(?:how|when) (?:do|can|should) i |can i |i (?:want|would like|d like|plan|have|need) to |i m (?:going to|thinking of|planning to|ready to) |thinking of |how to )?(?:(?:stop|stopping|quit|finish) (?:breast ?feeding|nursing)|wean|weaning)(?: (?:my |the )?(?:baby|son|daughter))?',
    done: 'i (?:ve |have )?(?:just )?(?:stopped|finished|quit) (?:breast ?feeding|nursing)|i (?:m|am) (?:not|no longer) (?:breast ?feeding|nursing)|i (?:don t|do not|no longer) breast ?feed|i (?:ve |have )?weaned (?:my |the )?(?:baby|son|daughter)', tail: `now|soon|today|yesterday|any ?more|this week|last week|gradually|slowly|completely|${N} (?:days?|weeks?|months?) ago` },
  es: { want: '(?:(?:como|cuando) )?(?:(?:puedo|quiero|quisiera|me gustaria|voy a|debo|pienso|estoy pensando en) )?(?:(?:dejar|parar)(?: de)? (?:dar (?:el |la )?(?:pecho|teta)|dar de mamar|amamantar|la lactancia)|destetar(?: (?:a mi|al) (?:bebe|hij[oa]))?)',
    done: '(?:ya )?no (?:doy (?:el |la )?(?:pecho|teta)|doy de mamar|amamanto)(?: mas)?|(?:he dejado|deje)(?: de)? (?:dar (?:el |la )?(?:pecho|teta)|dar de mamar|amamantar|la lactancia)|he destetado(?: (?:a mi|al) (?:bebe|hij[oa]))?', tail: `ya|ahora|pronto|hoy|ayer|esta semana|la semana pasada|(?:desde )?hace ${N} (?:dias?|semanas?|mes|meses)|poco a poco|del todo` },
  pt: { want: '(?:(?:como|quando) )?(?:(?:posso|quero|queria|gostaria de|vou|devo|penso em|estou pensando em) )?(?:(?:parar|deixar)(?: de| com)? (?:amamentar|dar (?:o peito|de mamar|mama)|a amamentacao)|desmamar(?: (?:o |a |meu |minha )?(?:bebe|filh[oa]))?)',
    done: '(?:eu )?(?:ja )?nao (?:amamento|estou (?:mais )?amamentando|dou (?:mais )?(?:o peito|de mamar|mama))(?: mais)?|(?:eu )?(?:ja )?(?:parei|deixei)(?: de| com) (?:amamentar|dar (?:o peito|de mamar|mama)|a amamentacao)|(?:ja )?desmamei(?: (?:o |a |meu |minha )?(?:bebe|filh[oa]))?', tail: `agora|logo|hoje|ontem|esta semana|semana passada|(?:ha|faz) ${N} (?:dias?|semanas?|mes|meses)|aos poucos|de vez` },
  de: { want: '(?:(?:ich (?:will|mochte|wurde gern|werde)|(?:wie|wann) (?:kann|soll) ich|kann ich|wie) )?(?:(?:bald|jetzt|langsam) )?(?:(?:meine?[nmr]?|unsere?[nmr]?|das|den|die|dem) (?:kleine[nrs]? )?(?:babys?|kind(?:er)?|sohn|tochter|jungen?|madchen|kleine[nrs]?|zwillinge) )?(?:abstillen|(?:mit dem |das )stillen (?:aufhoren|beenden)|aufhoren zu stillen|nicht mehr stillen)',
    done: 'ich stille (?:(?:meine?[nmr]?|unsere?[nmr]?|das|den|die|dem) (?:kleine[nrs]? )?(?:babys?|kind(?:er)?|sohn|tochter|jungen?|madchen|kleine[nrs]?|zwillinge) )?(?:nicht mehr|nicht langer|nimmer)|ich hab(?:e)? (?:(?:heute|gestern|letzte woche) )?(?:(?:meine?[nmr]?|unsere?[nmr]?|das|den|die|dem) (?:kleine[nrs]? )?(?:babys?|kind(?:er)?|sohn|tochter|jungen?|madchen|kleine[nrs]?|zwillinge) )?(?:abgestillt|aufgehort (?:(?:meine?[nmr]?|unsere?[nmr]?|das|den|die|dem) (?:kleine[nrs]? )?(?:babys?|kind(?:er)?|sohn|tochter|jungen?|madchen|kleine[nrs]?|zwillinge) )?zu stillen|mit dem stillen aufgehort)', tail: `jetzt|bald|heute|gestern|langsam|diese woche|letzte woche|(?:seit|vor) ${N} (?:tag(?:en)?|wochen?|monat(?:en)?)` },
  it: { want: '(?:(?:come|quando) )?(?:(?:posso|voglio|vorrei|devo|penso di|sto pensando di|ho deciso di) )?(?:(?:smettere|finire)(?: di)? (?:allattare|dare il seno)|interrompere l allattamento)',
    done: '(?:io )?non allatto piu|non sto piu allattando|non do piu il seno|ho (?:smesso|finito) di (?:allattare|dare il seno)|ho interrotto l allattamento', tail: `ora|adesso|presto|oggi|ieri|questa settimana|la settimana scorsa|da ${N} (?:giorn[oi]|settiman[ae]|mes[ei])|${N} (?:giorn[oi]|settiman[ae]|mes[ei]) fa|gradualmente|piano piano|poco a poco|del tutto` },
};
/** L'enfant nommé après le verbe : « j'ai arrêté d'allaiter mon fils ». */
const WHOM: Record<string, string> = {
  fr: ' (?:(?:mon|ma|mes|notre|nos|le|la|les) (?:petite? |grande? )?)?(?:bebes?|fils|filles?|enfants?|jumeaux|jumelles|petite?|puce|loulou|nourrisson)', en: ' (?:my |the |our )?(?:little |baby |oldest |youngest )?(?:bab(?:y|ies)|sons?|daughters?|child|children|kids?|twins|toddler|boy|girl|newborn|one)| my \\d+ (?:day|week|month|year)s? old(?: (?:baby|son|daughter|boy|girl))?',
  es: ' (?:a )?(?:mis? |al |el |la |los |las |nuestr[oa] )?(?:bebes?|hij[oa]s?|nin[oa]s?|pequen[oa]|gemel[oa]s|melliz[oa]s|peque)', pt: ' (?:para |pra |pro |ao |a |o |os |as )?(?:meus? |minhas? |nosso |nossa )?(?:bebes?|nenem|filh[oa]s?|filhinh[oa]|menin[oa]|crianca|gemeos|gemeas)',
  de: ' (?:meine?[nmr]? |unsere?[nmr]? |das |den |die |dem )(?:kleine[nrs]? )?(?:babys?|kind(?:er)?|sohn|tochter|jungen?|madchen|kleine[nrs]?|zwillinge)', it: ' (?:a |al |alla |ai )?(?:il |la |i |le )?(?:mi[oa] |miei |mie |nostr[oa] )?(?:bebe|bambin[oaie]|bimb[oaie]|figli[oae]?|figli|gemell[ie]|piccol[oa]|neonat[oa])',
};
const whom = (x: string): string => `(?:${x})(?:(?:${WHOM[getLang()] || WHOM.fr})(?: (?:de|di) \\d+ (?:jours?|semaines?|mois|ans?|dias?|semanas?|mes|meses|anos?|giorni|settimane|mes[ei]|ann[oi]))?)?`;
/** La phrase entière, dans l'ordre. « … je n'en peux plus », « je veux tout arrêter », « il veut que j'arrête d'allaiter » n'y passent jamais : l'aide garde la main. */
export function weanSaid(q: string): '' | 'want' | 'done' {
  if (S.state.profile.mode === 'pregnancy' || S.state.profile.loss || sad(q)) return '';
  const x = WEAN[getLang()] || WEAN.fr, f = plainQ(q).trim(), is = (core: string) => new RegExp(`^(?:${core})(?: (?:${x.tail})){0,2}$`).test(f);
  return is(whom(x.done)) ? 'done' : is(whom(x.want)) ? 'want' : '';
}
/** Une autre idée commence. */
const NEXT: Record<string, string> = { fr: 'et|mais|car|donc|alors|puis|je?', en: 'and|but|so|because|i', es: 'y|pero|porque', pt: 'e|mas|porque', de: 'und|aber|weil', it: 'e|ma|perche' };
/** « Je n'allaite plus depuis 3 semaines et… » : dit au milieu d'une autre phrase. */
export const quitSaid = (q: string): boolean => { const x = WEAN[getLang()] || WEAN.fr; return new RegExp(`(?<![a-z])${whom(x.done)}(?: (?:${x.tail}))*(?= (?:${NEXT[getLang()] || NEXT.fr})(?![a-z])|$)`).test(plainQ(q).trim()); };
export function weanCard(q: string): string {
  const k = weanSaid(q); if (!k) return '';
  const milk = !!S.state.profile.breastfeeding;
  return `<section class="card glass say-ans" data-say><h3>${k === 'done' ? t('Tu n\'allaites plus ?') : t('Arrêter d\'allaiter')}</h3><p class="muted" style="margin:0">${k === 'done' ? '' : t('C\'est ton choix. Le plus doux est d\'enlever une tétée à la fois, sur quelques semaines : ça évite des seins trop pleins et une mastite.') + ' ' + (bornN() < 365 && !lostTalk(q) ? t('Avant 1 an, remplace chaque tétée enlevée par du lait infantile.') + ' ' : '')}${t('Un sein rouge, chaud ou douloureux : appelle le jour même.')} ${t('Les règles peuvent revenir, et une grossesse est possible avant leur retour.')}${milk && k === 'want' ? ' ' + t('Quand ce sera fait, dis-le ici ou dans « Ma situation ».') : ''}</p>${milk ? `<button class="btn soft" data-a="bf-off" style="margin-top:10px">${icon('check', 18)} ${t('Je n\'allaite plus')}</button>` : ''}</section>`;
}
on('bf-off', () => undoable(t('C\'est noté.'), (s) => { s.profile.breastfeeding = false; }));

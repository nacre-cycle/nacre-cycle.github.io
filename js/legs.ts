// « Dis-le » : une jambe gonflée, un mollet douloureux, une phlébite (0.142). Une langue à la fois, des mots de liaison écrits d'avance : « jambe, bouillotte chaude » ou « ich leg mich hin, mir ist heiss » n'y sont pas.
// Signes : NHS, « DVT (deep vein thrombosis) ». « Mal aux jambes », « jambes lourdes » restent une note ordinaire.
import { getLang } from './i18n.ts';

interface Leg { a: string[]; no: string; clot: string; named: string }
const LEGS: Record<string, Leg> = {
  fr: { a: [
    '(?:jambe|mollet)(?: (?:est|et|mais|a|toute?|tres|bien|un|peu|trop|rouge|chaude?|gonfle\\w*|droite?|gauche|douloureu\\w*|dure?|qui|elle|il|depuis|hier|devenue?|me|lance|fait|mal|semble|sans|raison|soudain|d|un|coup)){0,6} (?:gonfl\\w*|enfl\\w*|rouge|chaude?)',
    '(?:mal|douleurs?)(?: (?:a|au|dans|la|le|mon|ma|sur|derriere|terrible|forte|vive|bizarre|tres|fait)){0,4} (?:mollet|jambe (?:gauche|droite)|une seule jambe)',
    '(?:mollet|jambe (?:gauche|droite))(?: (?:me|m|fait|est|tres|tout|qui|a|tellement)){0,4} (?:mal|douloureu\\w*)'],
  no: 'pas (?:de |tres |trop |vraiment |si |du tout |plus )?(?:gonfl\\w*|enfl\\w*|rouge|chaude?|mal|douleurs?|douloureu\\w*)|(?:n ai|n a|n est) plus (?:gonfl\\w*|enfl\\w*|rouge|chaude?|mal|douloureu\\w*)', clot: 'phlebite|thrombose', named: '(?:caillots?|thrombose|phlebite) (?:dans|a|de) (?:la|ma|une) jambe' },
  en: { a: [
    '(?:leg|calf)(?: (?:is|and|but|very|really|a|bit|so|has|been|gone|got|red|hot|warm|painful|sore|looks|feels|all|s|left|right|also|quite|swollen|for|no|reason|suddenly)){0,6} (?:swollen|swelling|red|hot|warm)', 'swollen (?:left |right |red |sore |painful )?(?:leg|calf)',
    '(?:pains?|ache|aches)(?: (?:in|on|at|the|my|back|of|down)){0,5} (?:calf|(?:left|right|one) leg)', '(?:calf|(?:left|right|one) leg)(?: (?:really|is|s|so|very|has|been|keeps)){0,3} (?:hurts?|hurting|sore|painful|aches|aching)'],
  no: '(?:not|no|isn t|doesn t|don t|without|never)(?: (?:very|that|really|so|too|any|a bit))? (?:swollen|swelling|red|hot|warm|pain|painful|hurt\\w*|sore)', clot: 'dvt|thrombosis|phlebitis', named: '(?:clots?|dvt|thrombosis) in (?:my|the|one) leg' },
  es: { a: [
    '(?:pierna|pantorrilla)(?: (?:esta|muy|y|pero|la|se|me|ha|puesto|izquierda|derecha|un|poco|algo|bastante|roja|caliente|hinchada|duele|dolorida|sin|motivo|razon|de|repente)){0,6} (?:hinchad\\w*|roja|caliente)', 'hinchada (?:la|una) (?:pierna|pantorrilla)',
    '(?:dolor|duele)(?: (?:mucho|en|de|la|mi|fuerte)){0,5} (?:pantorrilla|pierna (?:izquierda|derecha)|una sola pierna)', '(?:pantorrilla|pierna (?:izquierda|derecha))(?: (?:me|muy|mucho|esta)){0,3} (?:duele|dolorida)'],
  no: '(?:no|sin|ni)(?: (?:me|esta|tengo|muy|es|tan))? (?:hinchad\\w*|roja|caliente|duele|dolor)', clot: 'trombosis|flebitis', named: '(?:coagulos?|trombosis|flebitis) en (?:la|una) pierna' },
  pt: { a: [
    '(?:perna|panturrilha)(?: (?:esta|ta|muito|e|mas|ficou|um|pouco|direita|esquerda|bem|vermelha|quente|inchada|doendo|dolorida|sem|motivo|de|repente)){0,6} (?:inchad\\w*|vermelha|quente)', 'inchaco (?:na|em uma|numa) (?:perna|panturrilha)',
    '(?:dor|dores|doi|doendo)(?: (?:muito|na|no|em|de|minha|a|forte)){0,5} (?:panturrilha|perna (?:esquerda|direita)|uma perna so|uma so perna)', '(?:panturrilha|perna (?:esquerda|direita))(?: (?:esta|ta|me|muito)){0,3} (?:doi|doendo|dolorida)'],
  no: '(?:nao|sem|nem)(?: (?:esta|ta|me|tenho|muito|e|tao))? (?:inchad\\w*|vermelha|quente|doi|dor|doendo)', clot: 'trombose|flebite', named: '(?:coagulos?|trombose|flebite) na perna' },
  de: { a: [
    '(?:bein|wade|unterschenkel)(?: (?:ist|und|aber|sehr|ganz|etwas|leicht|links|rechts|so|dick|rot|heiss|warm|geschwollen|schmerzt|auch|ohne|grund|plotzlich|seit|gestern|heute)){0,6} (?:geschwollen|rot|heiss|warm|dick)', 'geschwollene[sn]? (?:bein|wade)',
    'schmerz\\w*(?: (?:in|im|der|meiner|meinem|starke|nur|an)){0,4} (?:wade|(?:linken|rechten) bein|einem bein)', 'wadenschmerz\\w*', '(?:wade|linkes bein|rechtes bein)(?: (?:so|sehr|mir)){0,3} (?:tut (?:\\w+ )?weh|schmerzt)', 'tut (?:mir )?(?:die|das|mein|meine) (?:wade|linkes? bein|rechtes? bein) (?:\\w+ )?weh'],
  no: '(?:nicht|kein\\w*|ohne)(?: (?:sehr|so|mehr|wirklich))? (?:geschwollen|rot|heiss|warm|dick|schmerz\\w*|weh)', clot: 'thrombose|venenentzundung|phlebitis', named: '(?:blutgerinnsel|thrombose|venenentzundung) (?:im|in meinem) bein' },
  it: { a: [
    '(?:gamba|polpaccio)(?: (?:e|ed|ma|molto|si|mi|destra|sinistra|un|po|tutt[ao]|ross[ao]|cald[ao]|gonfi\\w+|fa|male|diventat[ao]|senza|motivo|da|ieri|improvvisamente)){0,6} (?:gonfi\\w*|ross[ao]|cald[ao])',
    '(?:male|dolore|dolori)(?: (?:al|alla|il|la|mio|mia|nel|nella|solo|forte)){0,5} (?:polpaccio|gamba (?:sinistra|destra)|una gamba sola|una sola gamba)', '(?:polpaccio|gamba (?:sinistra|destra))(?: (?:mi|molto|tanto|e)){0,3} (?:fa male|dolorante)'],
  no: '(?:non|senza|ne)(?: (?:ho|e|mi|mi fa|molto|e molto))? (?:gonfi\\w*|ross[ao]|cald[ao]|male|dolor\\w*)', clot: 'trombosi|flebite|tromboflebite', named: '(?:coagulo|coaguli|trombosi|flebite) (?:nella|alla) gamba' },
};
const ME = /(?<![a-z])(?:j|je|m|i|ich|tengo|yo|temo|miedo|tenho|estou|eu|medo|ho|sto|mi|hab|habe)(?![a-z])/, THEN = /(?<![a-z])(?:risques?|deja|eu une|antecedents?|famille|il y a (?:\w+ )?(?:ans?|mois)|history|had|risk|(?:years?|months?) ago|family|riesgo|tuve|tenido|hace (?:\w+ )?(?:anos?|mes|meses)|familia|risco|tive|ha (?:\w+ )?(?:anos?|mes|meses)|risiko|hatte|familie|vor (?:\w+ )?(?:jahre?n?|monate?n?)|rischio|avuto|famiglia|(?:ann[io]|mes[ei]) fa)(?![a-z])/;
/** f : la phrase sans accents. Un risque, une phlébite d'il y a des années ou celle d'une autre personne (kin) n'est pas une jambe qui fait mal aujourd'hui ; un signe dit avec, si. */
export function legSaid(f: string, kin = false): boolean {
  const l = LEGS[getLang()] || LEGS.fr, w = (r: string) => new RegExp(`(?<![a-z])(?:${r})(?![a-z])`, 'g'), g = f.replace(w(l.no), ' ').replace(/ +/g, ' ');
  if (w(l.a.join('|')).test(g)) return true;
  return !kin && !THEN.test(g) && (w(l.named).test(g) || (w(l.clot).test(g) && (g.trim().split(' ').length < 3 || ME.test(g))));
}

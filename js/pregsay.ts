// « Dis-le » pendant la grossesse (0.128) : signes à dire le jour même, naissance annoncée, « quand l'annoncer ? », ventre qui durcit.
// Tout s'ajoute à l'aide existante. Repères : NHS (premature labour, itching and ICP, severe vomiting), et les articles de l'app.
import { S } from './app.ts';
import { getLang } from './i18n.ts';
import { plainQ, smallWord } from './answers.ts';
import { badVomit } from './early.ts';

const has = (r: string) => new RegExp(`(?<![a-z])(?:${r})(?![a-z])`);
const ITCH = has('grat\\w*|demang\\w*|itch\\w*|pica\\w*|picor\\w*|comezon|coceira|cocando|coca|juck\\w*|prurit\\w*|prude'), ITCHBAD = has('partout|nuits?|forte?s?|fortement|intens\\w*|insupport\\w*|(?:dors|dormir)|mains?|pieds?|paumes?|everywhere|all over|nights?|severe\\w*|badly|sleep|hands?|feet|palms|todo el cuerpo|todas partes|noches?|fuertes?|dorm\\w*|manos?|pies|corpo todo|toda parte|noite|maos?|pes|uberall|nachts?|stark\\w*|schlafen|hande|fusse|dappertutto|ovunque|notte|mani|piedi'), INTIM = has('vulv\\w*|vagin\\w*|sexe|intim\\w*|genital\\w*|levres|crotch|down there|partes intimas|scheide\\w*|en bas|tete|cheveux|head|scalp|kopf\\w*|testa');
const VOM = has('vomi\\w*|vomit\\w*|throw\\w* up|threw up|being sick|erbrech\\w*|erbroch\\w*|kotz\\w*|ubergeb\\w*|nausees?'), VOMBAD = has('gard\\w* (?:plus |meme |pas |absolument )*rien|rien garder|(?:meme pas|ni) l eau|tout ce que je (?:mange|bois|avale)|(?:rien|plus rien) ne reste|tout le temps|sans arret|toute la journee|n arrete pas|can ?t keep (?:anything|food|water|it)|keep nothing|(?:not )?even water|everything i (?:eat|drink)|all day|all the time|constantly|non ?stop|nothing stays|no retengo nada|ni (?:siquiera )?(?:el )?agua|todo lo que (?:como|bebo)|todo el (?:dia|tiempo)|sin parar|nao (?:consigo )?(?:segur\\w*|manter) nada|nem (?:a )?agua|tudo o? ?que (?:como|bebo)|o (?:dia|tempo) todo|sem parar|(?:behalte|bleibt) nichts|nichts (?:bei mir )?behalten|nicht (?:ein)?mal wasser|den ganzen tag|standig|non (?:riesco a )?(?:tratten\\w*|ten\\w*) (?:niente|nulla)|nemmeno (?:l )?acqua|tutto quello che (?:mangio|bevo)|tutto il giorno|continuamente');
/** Signes à dire le jour même, sans être une urgence immédiate. `f` : phrase déjà sans accents ni signes niés. */
export const daySigns = (f: string, q = f): ('itch' | 'vomit')[] => [...(ITCH.test(f) && ITCHBAD.test(f) && !INTIM.test(f) ? ['itch' as const] : []), ...(VOM.test(f) && (VOMBAD.test(f) || badVomit(q, f)) ? ['vomit' as const] : [])];

/** « Mon ventre durcit » : un ventre dur, sans autre précision. */
export const tight = (q: string): boolean => has('(?:ventre|uterus|belly|bump|tummy|stomach|barriga|vientre|panza|bauch|pancia) (?:\\w+ ){0,3}(?:durci\\w*|dur|contract\\w*|tighten\\w*|tight|hard|harden\\w*|dur[ao]|endurec\\w*|hart|verhartet|indurisc\\w*)').test(plainQ(q));

const only = (f: string, l: Record<string, string>) => { const ok = new Set((l[getLang()] || l.fr).split(' ')); return f.trim().split(' ').every((w) => ok.has(w) || smallWord(w, getLang()) || /^\d{1,2}$/.test(w)); };
const BIRTH: Record<string, string> = {
  fr: 'bebe est ne nee nes nees la arrive arrivee enfin notre nos mon ma petit petite fille fils garcon jumeaux jumelles j ai accouche viens d accoucher cette nuit ce matin soir hier aujourd hui il y a jours heures et sont va bien tout on hopital cesarienne par',
  en: 'the my our baby is here was born has arrived i gave birth ve given just had boy girl son daughter twins were this morning last night yesterday today ago days hours and all well finally a by c section',
  es: 'el la mi nuestro nuestra bebe nene nena nino nina hijo hija ya nacio ha nacido esta aqui llego he dado a luz di acabo de dar parido pari anoche ayer hoy manana hace dias horas y todo bien gemelos gemelas nacieron por fin cesarea',
  pt: 'o a meu minha nosso nossa bebe nenem menino menina filho filha nasceu ja esta aqui chegou dei luz acabei de dar pari ontem hoje manha noite ha dias horas e tudo bem gemeos nasceram finalmente cesarea',
  de: 'das unser mein meine unsere baby sohn tochter kind ist da geboren angekommen ich habe entbunden gerade heute nacht gestern morgen vor tagen stunden und alles gut zwillinge sind wurde endlich kaiserschnitt per',
  it: 'il la mio mia nostro nostra bambino bambina bimbo bimba figlio figlia e nato nata nati nate arrivato arrivata ho partorito appena stanotte ieri oggi stamattina fa giorni ore tutto bene gemelli sono qui finalmente cesareo',
};
const BIRTHW = has('(?:j ai|on a|a|viens d|vient d) accouch\\w*|(?:bebe|fille|fils|garcon|jumeaux|jumelles) (?:est|sont) (?:enfin )?(?:nee?s?|la|arrivee?s?)|gave birth|given birth|(?:baby|boy|girl|son|daughter|twins) (?:is|was|were|has|have) (?:finally )?(?:here|born|arrived)|(?:nacio|nacido|nacieron)|(?:dado|di|dar) a luz|parido|pari|(?:nasceu|nasceram)|(?:dei|dar) a luz|entbunden|(?:ist|sind) (?:endlich )?(?:da|geboren)|geboren|partorito|(?:e|sono) (?:finalmente )?nat[oaie]|(?:bimb[oa]|bambin[oa]) e (?:arrivat[oa]|qui)');
/** « Bébé est né » en mode grossesse : proposer de passer à l'après-accouchement. Toute la phrase doit être faite de ces mots : « né sans vie », « ma sœur a accouché » n'en sont pas. */
export const birthSaid = (q: string): boolean => { const f = plainQ(q); return S.state.profile.mode === 'pregnancy' && !/[?¿]/.test(q) && !has('pas|n|quand|ou|not|when|where|no|cuando|donde|nao|quando|onde|nicht|wann|wo|non|dove|si|if|se|wenn|plus|still|vais|(?:va|dans) (?:accoucher|\\d+)|bientot|soon|will|pronto|vou|logo|werde|bald|presto|mois|months?|meses|monate?n?|mes[ei]').test(f) && !(['es', 'pt'].includes(getLang()) && has('mes').test(f)) && BIRTHW.test(f) && only(f, BIRTH); };

const TELL: Record<string, string> = {
  fr: 'quand comment a partir de quel moment annoncer dire je dois faut il peut on ma mon mes la grossesse que suis enceinte au travail patron patronne employeur chef mere pere parents famille proches amis a ma mon l le leur annonce mois semaines est ce qu',
  en: 'when how should do i we can tell announce telling my boss employer manager work parents mum mom dad family friends that am pregnant the pregnancy about at what week month',
  es: 'cuando como debo puedo decir decirle decirles anunciar contar mi embarazo que estoy embarazada a en el trabajo jefe jefa madre padre padres familia amigos momento semana mes',
  pt: 'quando como devo posso contar dizer anunciar minha a gravidez que estou gravida no trabalho para ao chefe meu meus mae pai pais familia amigos momento semana mes',
  de: 'wann wie soll muss kann ich wir sagen erzahlen verkunden meine meinem meiner meinen die schwangerschaft dass schwanger bin auf der arbeit chef chefin arbeitgeber eltern mutter vater familie freunden woche',
  it: 'quando come devo posso dire dirlo annunciare comunicare la mia gravidanza che sono incinta al lavoro capo datore di madre padre genitori famiglia amici ai miei momento settimana mese',
};
/** « Quand annoncer ma grossesse à mon travail ? » : une annonce, rien d'autre. Un seul mot de plus (« j'ai peur de… »), et la carte d'aide reste. */
export const tellSaid = (q: string): boolean => { const f = plainQ(q); return !has('(?:enceinte|grossesse|embarazada|embarazo|gravida|gravidez|incinta|gravidanza|pregnant|pregnancy) (?:de|d|du|do|da|di|del|from|by|with)|von|vom|pas|ne|not|don|never|nicht|nie|nao|nunca|non|jamais').test(f) && !(getLang() !== 'pt' && has('no').test(f)) && has('annonc\\w*|dire|tell\\w*|announce|decir\\w*|anunciar|contar|dizer|sagen|erzahlen|verkunden|dirlo|annunciare|comunicare').test(f) && has('enceinte|grossesse|pregnant|pregnancy|embarazo|embarazada|gravidez|gravida|schwanger|schwangerschaft|incinta|gravidanza').test(f) && has('quand|comment|quel|when|how|should|cuando|como|debo|quando|devo|wann|wie|soll|muss|dois|faut|come').test(f) && only(f, TELL); };

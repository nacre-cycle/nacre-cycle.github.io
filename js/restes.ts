// Cinq restes de « Dis-le » (0.155) : un proche qui veut mourir et qui frappe, une glaire dite « flux », le fer avalé par « il » ou « elle ».
import { getLang } from './i18n.ts';
import { plainQ } from './answers.ts';

/* ---------- Un proche veut mourir, et la personne subit une violence : les numéros contre les violences d'abord ---------- */
const FIRST = /(?<![a-z])(?:je|j|jve|jveu[xt]|chui|moi|on|nous|i|im|we|yo|nosotr[oa]s|eu|a gente|ich|wir|io|noi)(?![a-z])/g, THIRD = /(?<![a-z])(?:il|elle|qui|mari|femme|copain|copine|mec|meuf|conjointe?|compagnon|compagne|pere|mere|papa|maman|frere|soeur|fils|fille|enfant|amie?|ex|he|she|who|husband|wife|boyfriend|girlfriend|partner|bf|gf|dad|mom|mum|father|mother|brother|sister|son|daughter|child|kid|friend|el|ella|marido|mujer|espos[oa]|novi[oa]|pareja|padre|madre|herman[oa]|hij[oa]|amig[oa]|ele|ela|mulher|namorad[oa]|parceir[oa]|companheir[oa]|pai|mae|irmao?|filh[oa]|er|sie|der|mann|frau|freund|freundin|partnerin|vater|mutter|mama|bruder|schwester|sohn|tochter|kind|lui|lei|marito|moglie|ragazz[oa]|compagn[oa]|fratello|sorella|figli[oa])(?![a-z])/g;
/** « Et moi aussi » : elle parle aussi d'elle. */
const METOO = /(?<![a-z])(?:moi (?:aussi|non plus|avec)|nous deux|me (?:too|neither|as well)|(?:so|neither) (?:do|am) i|(?:yo|a mi) (?:tambien|tampoco|tb|igual)|eu (?:tambem|tampouco|tb|igual)|ich (?:auch|ebenfalls|ebenso|genauso)|io uguale|(?:anch|neanch|nemmeno|pure) ?io|io (?:anche|pure|neanche))(?![a-z])/;
/** D'autres façons de dire qu'un proche veut mourir. Pour l'ordre des cartes seulement. */
const WANT2 = '(?<![a-z])(?:(?:est|etait|devient) suicidaire|veut se (?:foutre en l air|flinguer|jeter (?:sous|du|d un|par))|(?:parle|parlait|menace|menacait|pense|essaie|essaye|a (?:essaye|tente|voulu|menace|parle)) (?:de |d |a )?(?:mourir|en finir|suicide|se (?:tuer|suicider|pendre|foutre en l air))|a fait une (?:tentative de suicide|ts)'
  + '|(?:talks|talked|talking|threatens|threatened|threatening|tried|tries|thinks) (?:to|about|of) (?:dying|suicide|(?:kill|hang|hurt)(?:ing)? (?:himself|herself)|(?:end|take|ending|taking) (?:his|her) (?:own )?life)'
  + '|es suicida|quiere (?:ahorcarse|acabar con su vida)|(?:habla|amenaza|piensa|intento|ha intentado) (?:de |con |en )?(?:morirse|matarse|suicidarse|quitarse la vida|suicidio)'
  + '|e suicida|quer (?:tirar a propria vida|acabar com a propria vida|se enforcar)|(?:fala|ameaca|pensa|tentou) (?:em |de )?(?:se matar|se suicidar|suicidio)'
  + '|ist (?:suizidal|selbstmordgefahrdet)|will sich (?:das leben nehmen|erhangen|was antun)|(?:droht|drohte|versucht|versuchte)(?: damit| mir)? (?:mit (?:selbstmord|suizid)|sich (?:umzubringen|zu toten|das leben zu nehmen))|(?:redet|spricht) von (?:selbstmord|suizid)'
  + '|vuole (?:ammazzarsi|togliersi la vita|impiccarsi)|(?:minaccia|parla|pensa|ha (?:minacciato|provato|tentato)) (?:di |a |il |al )?(?:uccidersi|suicidarsi|ammazzarsi|togliersi la vita|suicidio))(?![a-z])';
/** « Il veut se tuer et me tuer » : la suite est encore de lui. */
const KILLME = '(?:me tuer|m emmener avec lui|kill me|matarme|me matar|mich (?:umbringen|umzubringen|toten|zu toten)|uccidere me|uccidermi|ammazzarmi)(?![a-z])';
/** Elle parle d'elle, où que ce soit (« je suis une femme qui veut mourir », « moi pareil », « sou uma mulher que quer morrer »), sauf « si je pars » : l'ordre des cartes ne change pas. */
const MYSELF = new RegExp(`(?<!(?<![a-z])(?:si|if|wenn|se) )${FIRST.source}`), PARTLY = /(?<![a-z])(?:quiero|quisiera|puedo|pienso|siento|quero|aguento|posso|penso|sinto|voglio|vorrei|faccio|a quoi bon|part of me|same (?:here|for me|with me)|both of us|us both|partie de moi|pareil|idem|tous les deux|toutes les deux|parte de mim?|los dos|las dos|os dois|as duas|teil von mir|mir geht|mir auch|beide|parte di me|(?:anche|pure) (?:a |per )?me|entrambi|tutt[ie] e due)(?![a-z])/;
const last = (s: string, r: RegExp): [number, number] => { let k: [number, number] = [-1, -1]; for (const m of s.matchAll(r)) k = [m.index, m.index + m[0].length]; return k; };
/** Chaque « veut mourir » de la phrase est dit d'une autre personne. Rend la phrase sans ces mots, ou '' si un seul peut être à elle (« je veut mourir », « ich will sterben », « il me frappe, veut mourir », « he hits me, want to die »). */
/** « une femme qui veut mourir » parle d'elle ; « mon mari qui veut mourir » parle de lui : là, la violence dite garde la première place. */
const QUI = /(?<!(?<![a-z])(?:mari|copain|copine|mec|conjointe?|compagnon|compagne|pere|mere|papa|maman|frere|soeur|fils|ex|husband|wife|boyfriend|girlfriend|partner|dad|mom|mum|father|mother|brother|sister|son|daughter|friend|marido|espos[oa]|novi[oa]|pareja|padre|madre|herman[oa]|hijo|namorad[oa]|parceir[oa]|companheir[oa]|pai|mae|irmao?|filho|marito|moglie|ragazzo|compagn[oa]|fratello|sorella|figlio) )(?<![a-z])(?:qui|who|that|que|che) $/;
export function kinRest(f: string, wants: RegExp, own = true): string {
  const src = `(?:${wants.source}|${WANT2})`, all = [...f.matchAll(new RegExp(src, 'g'))]; if (!all.length || METOO.test(f) || PARTLY.test(f)) return '';
  // `own` : la phrase dit déjà une détresse, un seul mot d'elle suffit. Sinon (seul « il veut mourir » ajoute l'écoute), il faut « une femme qui veut mourir ».
  if ((MYSELF.test(f) || /(?<![a-z])(?:soy|sou|sono)(?![a-z])/.test(f)) && (own || all.some((m) => QUI.test(f.slice(0, m.index))))) return '';
  for (const m of all) {
    const b = f.slice(0, m.index), [me] = last(b, FIRST), [at, end] = last(b, THIRD), gap = b.slice(end);
    if (/^(?:want |do ?n)/.test(m[0]) ? !/(?<![a-z])(?:parents|they|children|kids|he|she|husband|boyfriend|partner|dad) $/.test(b) || /(?<![a-z])(?:me|i) and /.test(b)
      : /^(?:wants|no quiere|quiere|nao quer|quer|non vuole|vuole)(?![a-z])/.test(m[0]) ? me > at || (me >= 0 && at < 0)
        : at < 0 || at < me || (/(?<![a-z])(?:me|m|mich|mir)(?![a-z])/.test(gap) && !/(?<![a-z])(?:me|m|mich|mir) .*(?<![a-z])(?:et|mais|puis|und|aber|and|but|y|pero|e|mas|ma)(?![a-z])/.test(gap))) return '';
  }
  return f.replace(new RegExp(`${src}(?: (?:et|puis|ou|and|or|then|y|o|e|und|oder) (?:de |d |to |a |zu |di )?${KILLME})?`, 'g'), ' ').replace(/ +/g, ' ').trim() || ' ';
}

/* ---------- « Flusso trasparente », « clear flow » : une glaire, pas des règles ---------- */
const PALE: Record<string, { a: string; as: [RegExp, string] }> = {
  fr: { a: 'flux (?:est |tres |tout |plutot |un peu ){0,3}(?:clair|blanc\\w*|transparent\\w*|gelatineux|glaireux|filant|laiteux|cremeux|gluant|visqueux|elastique|blanc d oeuf)', as: [/\bflux\b/i, 'pertes'] },
  en: { a: '(?:clear|white|whitish|transparent|see through|milky|creamy|jelly|jelly like|gelatinous|slimy|stretchy|egg white)(?: like)? (?:vaginal )?flow|flow (?:is |was |looks |like |very |all |kind of |a bit ){0,3}(?:clear|white|whitish|transparent|see through|milky|creamy|jelly|gelatinous|slimy|stretchy|egg white)', as: [/\bflow\b/i, 'discharge'] },
  es: { a: 'flujo (?:es |muy |un poco |mas |como ){0,3}(?:claro|blanc\\w*|blanquecin\\w*|transparente|gelatinoso|gelatina|viscoso|elastico|lechoso|cremoso|pegajoso|clara de huevo)', as: [/\bflujo\b/i, 'flujo'] },
  pt: { a: 'fluxo (?:e |esta |muito |meio |mais |um pouco |bem |tipo |como ){0,3}(?:claro|gelatinos\\w*|gelatina|transparente|branc\\w*|liso)', as: [/\bfluxo\b/i, 'corrimento'] },
  de: { a: '(?:klar\\w*|weiss\\w*|durchsichtig\\w*|transparent\\w*|glasig\\w*|gallertartig\\w*|milchig\\w*|schleimig\\w*) fluss|fluss (?:ist |war |sehr |ganz |eher ){0,3}(?:klar|weiss\\w*|durchsichtig|transparent|glasig|gallertartig|milchig|schleimig)', as: [/\bfluss\b/i, 'Ausfluss'] },
  it: { a: 'flusso (?:e |molto |un po |piu |tipo |come ){0,3}(?:chiaro|bianc\\w*|biancastr\\w*|trasparente|gelatinos\\w*|gelatina|viscos\\w*|filante|elastico|lattiginos\\w*|cremos\\w*|appiccicos\\w*|albume)', as: [/\bflusso\b/i, 'perdite'] },
};
const DAYW = '(?:aujourd hui|hier|today|yesterday|hoy|ayer|hoje|ontem|heute|gestern|oggi|ieri)';
/** Le flux, sa couleur ou sa texture, aujourd'hui ou hier, et pas un mot de plus : « veio hoje, fluxo claro », « day 2, clear flow » restent des règles. */
export const mucusFlow = (q: string): boolean => { const x = PALE[getLang()]; return !!x && new RegExp(`^(?:${DAYW} )?(?:${x.a})(?: ${DAYW})?$`).test(plainQ(q).trim()); };
/** La même phrase avec le mot « pertes », pour trouver la bonne réponse et la bonne lecture. */
export const mucusAs = (q: string): string => (mucusFlow(q) ? q.replace(...PALE[getLang()].as).replace(/\bjelly(?:[- ]like)?\b/i, 'sticky white') : q);

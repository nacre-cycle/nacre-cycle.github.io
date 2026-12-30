// Réponses courtes aux questions fréquentes (0.100) : une liste écrite et sourcée, cherchée par mots-clés. Pas d'intelligence artificielle.
// Chaque groupe de mots-clés doit être présent ; une variante est un début de mot (« baign »), ou plusieurs mots.
export interface Rep { /** Les seuls mots permis : un autre (« mon fils a avalé… »), et cette réponse se tait. */ only?: string; q: string; k: string[]; a: string; art: string; /** Question de puberté : 1 = avant 20 ans, 2 = à tout âge. */ /** Mots qui changent tout le sens (« pilules pour dormir ») : cette réponse se tait. */ not?: string; /** Tournure obligatoire (expression régulière) : sans elle, cette réponse se tait. */ need?: string; /** give : don du sang (18 ans, ni enceinte, ni 6 mois après une naissance) ; inside : à insérer (pas dans les 6 semaines après une naissance) ; stain : tache (avant 45 ans). */ w?: 'give' | 'inside' | 'stain' | 'hiud' | 'nopreg'; p?: 1 | 2; /** La question parle de soi (« un homme trans ») : ses mots-clés de personne sont permis. */ me?: 1 }
export const plainQ = (s: string) => ' ' + s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
/** La réponse la plus précise (le plus de groupes, puis les mots-clés les plus longs), ou rien. À égalité parfaite, rien : mieux vaut se taire que répondre à côté. */
const onlys = new Map<string, Set<string>>(), strange = (only: string, f: string) => { const ok = onlys.get(only) || new Set(only.split(' ')); onlys.set(only, ok); return f.trim().split(' ').some((w) => !ok.has(w)); };
const vetoed = (x: Rep, f: string) => (!!x.only && strange(x.only, f)) || (!!x.need && !new RegExp(x.need).test(f)) || !!x.not && new RegExp(`(?<![a-z])(?:${x.not})`).test(f);
export function answerTo(q: string, xs: Rep[]): Rep | null {
  const f = plainQ(q);
  if (f.trim().length < 3) return null;
  let best: Rep | null = null, top = 0, tie = false;
  for (const x of xs) {
    if (vetoed(x, f)) continue;
    let len = 0, ok = true;
    for (const g of x.k) { const v = g.split('|').filter((y) => f.includes(' ' + y)).sort((a, b) => b.length - a.length)[0]; if (!v) { ok = false; break; } len += v.trim().length; }
    if (!ok) continue;
    const s = x.k.length * 100 + len;
    if (s > top) { top = s; best = x; tie = false; } else if (s === top) tie = true;
  }
  return tie ? null : best;
}

/** Petits mots des questions, sans conséquence. Rien qui parle d'un mal-être, d'un geste ou d'une personne. */
const SMALL: Record<string, string> = {
  fr: 'an ans annee annees mois bientot qui a ai as au aux avec avoir c ca ce ces cet cette comment combien d dans de des dois doit du en encore est et eu faut j jai je l la le les m ma mes mon n ne normal normale ont ou par pas pendant peut peux peuvent plus pour pourquoi puis qu quand que quel quelle quels quelles quoi s savoir si sont suis sur t un une va vais y apres avant grave etre',
  en: 'year years months soon next a about after am an and any are at be before but can could do during for from get got have how i if in into is it its just long m more much my normal not of on one or s safe should still t that the there to too was what when where while why will with would you your',
  es: 'ano anos meses pronto a al antes como con cual cuales cuando cuanto cuanta cuantos cuantas de debo del despues durante e en entre es esta estan estoy grave hay he la las los mi mis muy no normal o para pasa por porque puede pueden puedo que qui ser si son tengo tiene toma un una uno y ya',
  pt: 'ano anos meses logo a ao aos antes as com como da das de depois devo do dos durante e em enquanto entre esta estou eu grave isso ja mais meu meus minha minhas na nas nao no normal nos o os ou para pode podem por porque posso pra qual quais quando quanto quanta quantos quantas que sem ser tem tenho ter tomar um uma',
  de: 'jahr jahre jahren monate monaten bald ab aber als am an auch auf aus bei beim bin bis da das dass dem den der des die ein eine einem einen einer fur gibt habe haben hat ich im in ist kann kannst konnen lange man mein meine meinem meinen meiner mit muss nach nicht noch normal oder schlimm sein sind so soll sollte uber um und vom von vor wahrend wann warum was wenn werden wie wieder wird wo woran zum zur zwischen',
  it: 'anno anni mesi presto a ad ai al alla alle anche che chi come con cosa cose da dal dalla dei del della delle devo di dopo dove durante e ed grave ha hai ho i il in io la le ma mia mie miei mio nel nella no non normale o per perche piu possiamo posso prima puo quale quali quando quanta quanto quante quanti sara senza sono sta su tra un una uno va',
};
const small = new Map<string, Set<string>>();
const smallOf = (l: string) => small.get(l) || (small.set(l, new Set((SMALL[l] || SMALL.fr).split(' '))), small.get(l)!);
export const smallWord = (w: string, l: string) => smallOf(l).has(w);
const toks = (s: string) => plainQ(s).trim().split(' ').filter(Boolean);
const titles = new WeakMap<Rep, Set<string>>();
const big = (r: Rep, l: string) => titles.get(r) || (titles.set(r, new Set(toks(r.q).filter((w) => !smallOf(l).has(w)))), titles.get(r)!);
/** Une question qu'on connaît déjà, presque mot pour mot (0.113) : sa réponse à elle, même si une autre partage ses mots-clés. */
function byTitle(q: string, xs: Rep[], l: string): Rep | null {
  const qs = new Set(toks(q).filter((w) => !smallOf(l).has(w))); if (qs.size < 2) return null;
  const like = (a: Set<string>, b: Set<string>) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / (a.size + b.size - n); }, full = new Set(toks(q));
  let best: Rep | null = null, top = 0;
  // Les petits mots départagent (« pendant » ou « juste avant » les règles).
  for (const r of xs) { if (vetoed(r, plainQ(q))) continue; const j = like(qs, big(r, l)); if (j < 0.75) continue; const v = j + like(full, new Set(toks(r.q))) / 10; if (v > top) { top = v; best = r; } }
  return best;
}
/** La réponse, et si la phrase ne dit rien d'autre que cette question : chaque mot vient de la question connue, de ses mots-clés, ou des petits mots. Alors une carte d'aide incertaine n'a pas à passer devant. `title` : la question elle-même. */
/** Un souhait qui a sa fiche. Reconnu seulement s'il ne reste aucun autre mot : « je veux arrêter » tout court n'en est pas un. */
const WISH = /^(?:je (?:ne )?(?:veux|voudrais)|j aimerais|on (?:veut|voudrait|aimerait)|i (?:want|d like|would like)|we want|quiero|queremos|me gustaria|quero|queremos|gostaria|ich (?:will|mochte)|wir wollen|voglio|vorrei|vorremmo) /;
const ASKED = /^(?:est ce|combien|comment|pourquoi|quand|quel|quelle|quels|quelles|c est quoi|que|qu|peut on|puis je|on peut|je peux|y a t il|faut il|a quel|a quoi|can|could|should|do|does|is|are|how|what|when|where|which|why|am|puedo|se puede|como|cuando|cuanto|cuanta|que|cual|por que|es|hay|posso|pode|da para|quando|quanto|quantos|qual|por que|o que|como|e|darf|kann|wie|wann|warum|was|welche|welcher|ist|gibt|tut|hilft|posso|si puo|come|quando|quanto|quale|perche|cosa|cos|che|e) /;
/** Une personne, un pronom, un geste ou une obligation : permis seulement si la question connue le dit elle-même. « Comment dire à maman ce que papa me fait quand j'ai mes règles ? » n'est pas « Comment dire à mes parents que j'ai mes règles ? ». */
const SOMEONE: Record<string, string> = {
  fr: 'il ils elle elles on lui leur papa pere beau maman mere frere soeur oncle tonton cousin prof copain copine mec mari conjoint ami garcon homme gars fait fais font force touche oblige',
  en: 'he she they him his them someone dad daddy father mum mom mummy mother brother sister uncle cousin teacher boyfriend girlfriend husband wife partner man boy guy does did makes made must forced',
  es: 'ella ellos ellas papa padre madre mama hermano tio primo profe novio novia marido pareja hombre chico hace hacen obliga',
  pt: 'ele ela eles elas papai pai mae mamae irmao tio namorado parceiro homem menino faz fazem obriga',
  de: 'er ihn ihm papa vater papi mutter mama mami bruder onkel lehrer freund mann junge macht tut zwingt',
  it: 'lui lei loro papa babbo padre madre mamma fratello zio ragazzo uomo fa fanno costringe',
};
const people = new Map<string, Set<string>>();
const peopleOf = (l: string) => people.get(l) || (people.set(l, new Set((SOMEONE[l] || SOMEONE.fr).split(' '))), people.get(l)!);
/** « él » écrit sans accent : un pronom s'il est suivi d'un verbe ou de « me », sinon un article. */
export const heEs = (q: string) => /(?<![a-z])el (?:me|te|se|nos|no|ya|esta|estaba|quiere|queria|hace|hizo|dice|dijo|viene|vino|va|ha|toca|mira|pega)(?![a-z])/.test(plainQ(q));
/** La phrase parle-t-elle de quelqu'un d'autre ? */
export const someone = (q: string, l: string) => heEs(q) || toks(q).some((w) => peopleOf(l).has(w));
export function known(q: string, xs: Rep[], l: string): { r: Rep; exact: boolean; title: boolean } | null {
  const same = byTitle(q, xs, l), r = same || answerTo(q, xs); if (!r) return null;
  const ts = big(r, l), sm = smallOf(l), num = (w: string) => /^\d{1,2}$/.test(w), ks = r.k.flatMap((g) => g.split('|').flatMap((v) => v.trim().split(' ').map((w, i, a) => ({ w, end: i < a.length - 1 || v.endsWith(' ') })))).filter((k) => k.w.length > 2);
  const own = new Set(toks(r.q)), qs = toks(q);
  // Seule une question peut être « connue » : « il me fait mal quand… », « I have to have sex when it hurts » se lisent en entier.
  if (!(/[?¿]/.test(q) || ASKED.test(qs.join(' ')) || (WISH.test(qs.join(' ')) && ['noperiodchoice', 'preconception', 'pericontra'].includes(r.art))) || /(?<![a-z])(?:have to|has to|dois me|tengo que|tenho que|ich muss)(?![a-z])/.test(qs.join(' ')) || heEs(q) || qs.some((w) => peopleOf(l).has(w) && !own.has(w) && !r.me)) return { r, title: false, exact: false };
  return { r, title: !!same && qs.length <= own.size + 3 && toks(q).every((w) => sm.has(w) || ts.has(w) || num(w)), exact: toks(q).every((w) => sm.has(w) || ts.has(w) || num(w) || ks.some((k) => (k.end || k.w.length < 4 ? w === k.w : w.startsWith(k.w)))) };
}

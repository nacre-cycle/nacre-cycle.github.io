// Stérilet et implant dans « Dis-le » et les alertes (0.122) : fièvre et douleur, fils, date de changement, absence de saignement, ovulation.
import { S } from './app.ts';
import { today, addDays } from './core.ts';
import { t, getLang, fmtShort } from './i18n.ts';
import { smallWord, plainQ } from './answers.ts';
import { isIud } from './alerts.ts';
import type { State } from './model.ts';

const DEVICE = (c?: string) => isIud(c) || c === 'implant';
/** Le même jour, n ans plus tard (29 février : le 28). */
const years = (d: string, n: number) => (Number.isInteger(n) ? `${Number(d.slice(0, 4)) + n}${d.slice(4) === '-02-29' && (Number(d.slice(0, 4)) + n) % 4 ? '-02-28' : d.slice(4)}` : addDays(d, Math.round(n * 365.25)));
/** Date de fin prévue d'un stérilet ou d'un implant, si la pose et la durée sont connues. */
export const deviceEnd = (p: State['profile']): string => (DEVICE(p.contra) && p.contraDate && p.contraYears ? years(p.contraDate, p.contraYears) : '');

export const IUDW = /(?<![a-z])(?:sterilets?|diu|mirena|kyleena|jaydess|iud|ius|coil|dispositivo intrauterino|espiral|t de cobre|spirale|kupferspirale|hormonspirale|kupferkette|t di rame)(?![a-z])/;
const IMPL = /(?<![a-z])(?:[ld]?implants?|nexplanon|implante|implantat|hormonstabchen|impianto)(?![a-z])/;
const CHANGE = /(?<![a-z])(?:chang(?:er|e|ed|ee?s?)|remplac\w*|retirer|enlever|replaced?|removed?|taken out|cambi[a-z]*|quitar\w*|retirar\w*|sustituir\w*|trocar\w*|tirar\w*|wechsel\w*|gewechselt|(?:aus)?tausch\w*|ausgetauscht|ersetz\w*|gezogen|entfern\w*|togliere|sostituire|rimuovere|expire\w*|perime\w*|caduca|vence|scade)(?![a-z])/;
const WHENQ = /(?<![a-z])(?:quand|combien de temps|jusqu a quand|quelle date|when|how long|what date|cuando|cuanto tiempo|hasta cuando|que fecha|quando|quanto tempo|ate quando|que data|wann|wie lange|welches datum|fino a quando|che data)(?![a-z])/;
const PREGS = /(?<![a-z])(?:enceinte|pregnant|embarazada|gravida|schwanger|incinta)(?![a-z])/;
const BLEEDW = /(?<![a-z])(?:saigne\w*|sang|regles?|bleed\w*|blood|periods?|sangr\w*|regla|menstruac\w*|blut\w*|periode|tage|sanguin\w*|sangue|mestrua\w*|ciclo)(?![a-z])/;
/** Pas de saignement : le « pas » doit porter sur le saignement, et aucun autre saignement ne doit rester dans la phrase. Ni « sans », ni « jamais », ni « without » : « pas un jour sans saignement » dit le contraire. */
const NOBLD = /(?<![a-z])(?:(?:pas|aucun)(?: eu| de| mes| les){0,2} (?:saignements?|regles?)|plus (?:de |mes |eu de |eu mes )regles|rien eu|no (?:bleeding|periods?)|(?:haven|hasn|didn) t had (?:any |a |my )?(?:bleeding|periods?)|had nothing|(?:ningun|no tengo|no he tenido)(?: ningun| la| mi)? (?:sangrados?|regla|menstruacion)|no he tenido nada|(?:nenhum|nao tive|nao tenho)(?: nenhum)? (?:sangramentos?|menstruacao)|nao tive nada|keine (?:blutung(?:en)?|periode)|nichts gehabt|(?:nessun|non ho avuto|non ho)(?: il| le)? (?:sanguinamenti|sanguinamento|mestruazioni|ciclo)|avuto niente)(?![a-z])/;
const WITHOUT = /(?<![a-z])(?:sans|jamais|without|never|sin|nunca|sem|ohne|nie|niemals|senza|mai)(?![a-z])/;
/** « Pas un jour sans saignement », « kein Tag ohne Blutung » : tout le contraire. */
const EVERYDAY = /(?<![a-z])(?:pas|aucune?|no|not|without|ni|ningun|nenhum|nem|kein[a-z]*|nicht|nessun[a]?|non)(?: une?| a| um| ein| single| seule?| solo)* (?:jours?|semaines?|days?|weeks?|dias?|semanas?|tag|tage|woche|giorn[oi]|settimana)(?![a-z])/;
/** « Pas de saignement aujourd'hui, mais avant oui » : deux moments, deux idées. */
const TWO = /(?<![a-z])(?:aujourd hui|hier|avant|today|yesterday|before|earlier|hoy|ayer|antes|hoje|ontem|heute|gestern|vorher|oggi|ieri|prima|but|mais|pero|mas|aber|et|and|und|(?<!\d )(?:days?|jours?|dias?|tagen?|giorn[oi]))(?![a-z])/;
const dry = (f: string) => NOBLD.test(f) && !TWO.test(f) && !(getLang() === 'es' && / y /.test(f)) && !(getLang() === 'it' && / (?:ma|e) /.test(f)) && !(getLang() === 'pt' && / e /.test(f)) && !WITHOUT.test(f) && !EVERYDAY.test(f) && !BLEEDW.test(f.replace(new RegExp(NOBLD.source, 'g'), ' '));
const NONE = /(?<![a-z])(?:can t|cant|cannot|don t|dont|pas|plus|rien|aucune?|sans|jamais|no|not|none|nothing|without|haven|hasn|didn|never|sin|nada|ningun[a]?|nunca|sem|nenhum[a]?|nao|kein[a-z]*|nicht|nichts|ohne|nie|nessun[a]?|niente|senza|non|mai)(?![a-z])/;
const POSED = /(?<![a-z])(?:pose|posee|poser|mis|mettre|fitted|inserted|put in|puesto|pusieron|colocado|colocaron|colocaram|colocou|coloquei|eingesetzt|gesetzt|bekommen|gelegt|inserit[oa]|mess[oa])(?![a-z])/;
/** Rien que des mots sans danger : au moindre autre mot, les réponses habituelles gardent la main. */
const CALM = new Set(('sterilet sterilets diu mirena kyleena jaydess iud ius coil dispositivo intrauterino espiral t cobre spirale kupferspirale hormonspirale kupferkette rame implant implants limplant dimplant nexplanon implante implantat hormonstabchen impianto hormonal hormonale hormonell hormonelle ormonale cuivre copper kupfer '
  + 'quand combien temps jusqu quelle date est ce que qu dois doit faut il je on le la mon ma changer change remplacer retirer enlever garder etre encore toujours fin ans annees actuel nouveau '
  + 'when how long what date should do i need to have my the it be changed replaced removed taken out get replace remove keep left still does expire expires years '
  + 'cuando cuanto tiempo hasta que fecha tengo debo hay mi el lo cambiar cambiarlo cambiarme quitar quitarme quitarlo retirar sustituir toca anos '
  + 'quanto tempo ate data tenho devo preciso meu minha trocar tirar troca '
  + 'wann wie lange welches datum muss soll ich meine meiner die der gewechselt wechseln tauschen ausgetauscht austauschen ersetzt ersetzen gezogen entfernt entfernen werden wird jahre '
  + 'quando fino che data bisogna va vanno mia mio cambiare cambiarla cambiata togliere sostituire sostituita rimuovere anni '
  + 'suis je enceinte n ai a eu pas plus rien aucun aucune sans jamais de du depuis un une deux trois mois semaine semaines jour jours saignement saignements regles regle avec sous peut etre pourrais serais si et mais car normal test faire '
  + 'am pregnant could be no not had nothing none any without never haven hasn didn t had for since month months week weeks day days bleeding period periods with on if and but normal is this '
  + 'estoy embarazada puedo estar no he tenido nada ningun sin nunca desde hace un mes meses semana semanas dia dias sangrado sangrados regla menstruacion con y pero es normal '
  + 'estou gravida posso sera sou nao tive nada nenhum sem nunca ha faz mes meses sangramento sangramentos menstruacao com e mas '
  + 'bin schwanger kann konnte sein keine kein nicht nichts ohne nie seit einem monat monaten woche wochen tag tagen blutung blutungen periode tage mit und aber normal hatte habe gehabt '
  + 'sono incinta posso essere potrei non ho avuto niente nessun nessuna senza mai da mese mesi settimana settimane giorno giorni sanguinamento sanguinamenti mestruazioni mestruazione ciclo con ma '
  + 'j ovule ovuler ovulation malgre ovulate ovulating ovulo ovular ovulacion ovulacao ovuliere eisprung habe noch trotz ancora ovulare ovulazione ainda todavia sigo aun continuo '
  + 'm me fait fais pose posee poser mis mettre hier aujourd hui matin y suis got fitted inserted put in yesterday today ago last was were they pusieron puesto colocado colocaron han ayer hoy colocaram colocou coloquei colocar ontem hoje wurde mir bekommen eingesetzt gesetzt gelegt gestern heute vor am letzten messo messa inserito inserita hanno ieri oggi fa scorso '
  + 'les fils arrive sens sentir trouve trouver touche toucher ce soir can feel find threads strings anymore any noto siento encuentro los hilos ya nao sinto acho encontro consigo sentir os fios mais spure fuhle finde ertaste die faden mehr sento trovo riesco sentire i fili piu '
  + 'janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre january february march april may june july august september october november december enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre janeiro fevereiro marco maio junho julho setembro outubro novembro dezembro januar februar marz juni juli august oktober dezember gennaio febbraio aprile maggio giugno luglio settembre ottobre dicembre').split(' '));
const calm = (f: string) => f.trim().split(' ').every((w) => CALM.has(w) || /^\d+(?:er|st|nd|rd|th)?$/.test(w) || smallWord(w, getLang()));

const THREAD = /(?<![a-z])(?:(?:les|des|aux|2|deux) fils|(?:the|my|any) (?:threads?|strings?)|(?:los|unos) hilos|(?:os|meus) fios|(?:die|den|keine|meine) faden|(?:i|dei) fili)(?![a-z])/, FEEL = /(?<![a-z])(?:sen[st]\w*|trouv\w*|touch\w*|feel\w*|felt|find\w*|found|sient\w*|not[oa]\w*|encuentr\w*|sint\w*|ach[oa]\w*|encontr\w*|spur\w*|fuhl\w*|gefunden|tast\w*|trov\w*)(?![a-z])/;
const IUDSAY: Record<string, string> = { fr: 'sterilet', en: 'coil', es: 'diu', pt: 'diu', de: 'spirale', it: 'spirale' };
/** « Je ne sens plus les fils, j'ai peur » : avec un stérilet dans le profil, on sait de quels fils il s'agit. */
export const threadsSaid = (q: string): string => { const f = plainQ(q); return isIud(S.state.profile.contra) && !IUDW.test(f) && THREAD.test(f) && FEEL.test(f) && NONE.test(f) ? q.replace(/[?!.\s]+$/, '') + ' ' + IUDSAY[getLang()] : q; };
const NOTHREAD: Record<string, string> = { fr: 'je ne sens plus les fils sterilet', en: 'can t feel the threads coil', es: 'no noto los hilos diu', pt: 'nao sinto os fios diu', de: 'spure nicht faden spirale', it: 'non sento i fili spirale' };
const NOBLEED: Record<string, string> = { fr: 'pas de regles sterilet', en: 'no periods coil', es: 'no tengo la regla diu', pt: 'nao menstruo diu', de: 'keine periode ausgeblieben spirale', it: 'non ho le mestruazioni spirale' };
/** Sous une contraception sans cycle, l'absence de règles est attendue (0.133). Une injection en retard, elle, laisse un doute. */
export const noBleedNow = (): boolean => S.a?.kind === 'suppressed' && S.state.profile.mode !== 'hormone' && S.state.profile.contra !== 'copper';
/** La question toute prête à chercher à la place, ou une réponse écrite avec les dates du profil. */
export function iudAsk(q: string, question = false): { ask?: string; title?: string; text?: string; btn?: string; art?: string; /** Montrée seulement si aucune aide urgente ne l'est. */ calm?: boolean; /** Rien d'autre à craindre dans la phrase : pas de ligne de doute en dessous. */ sure?: boolean } | null {
  const p = S.state.profile, f = plainQ(q); if (p.mode === 'pregnancy' || S.a.ptest || !calm(f)) return null;
  const mine = p.contra === 'implant' ? IMPL.test(f) : isIud(p.contra) && IUDW.test(f);
  if (S.a.kind === 'suppressed' && p.mode !== 'hormone' && (question || /[?¿]/.test(q)) && PREGS.test(f) && dry(f)) return { ask: NOBLEED[getLang()], calm: true };
  if (PREGS.test(f) || BLEEDW.test(f)) return null; // grossesse ou saignement : les réponses habituelles
  const sure = !NONE.test(f);
  if (p.contra === 'hiud' && /(?<![a-z])(?:ovul|eisprung)/.test(f)) return { sure, title: t('Ovulation et stérilet hormonal'), text: t('Souvent oui, surtout avec le temps : il agit d\'abord dans l\'utérus. Il reste efficace même si tu ovules. Nacre ne peut pas dire quand.'), art: 'c_hiud' };
  if (isIud(p.contra) && THREAD.test(f) && FEEL.test(f) && NONE.test(f)) return { ask: NOTHREAD[getLang()] };
  if (!mine) return null;
  if (CHANGE.test(f) && WHENQ.test(f)) {
    const end = deviceEnd(p);
    return { sure, title: t('Quand le changer ?'), text: !end ? t('Cela dépend du modèle. La date est souvent sur la carte remise à la pose ; sinon, demande à la personne qui l\'a posé. Note ensuite la date de pose et la durée : Nacre te préviendra avant la fin.')
      : end < today() ? t('La durée prévue de ta contraception est dépassée depuis le {d}. Prends rendez-vous pour la faire vérifier ou changer.', { d: fmtShort(end) })
        : t('D\'après tes dates, vers le {d}. Si la personne qui l\'a posé t\'a donné une autre date, suis-la.', { d: fmtShort(end) }), btn: end ? t('Contraception') : t('Noter la date de pose') };
  }
  if (POSED.test(f) && !CHANGE.test(f) && !WHENQ.test(f) && !/\?/.test(q) && sure) return { /* « il m'a fait mettre un stérilet » : la ligne d'aide reste */ title: t('Date de la pose'), text: t('Note-la avec la durée prévue : Nacre te préviendra avant la date de changement.'), btn: t('Noter la date de pose') };
  return null;
}

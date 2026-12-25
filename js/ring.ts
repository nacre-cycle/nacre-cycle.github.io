// L'anneau et le patch (0.148) : les dates des gestes, le saignement entre les règles, et ce que répond « Dis-le » à un anneau sorti, gardé trop longtemps ou remis en retard.
import { S, on, undoable } from './app.ts';
import { addDays, diff, today } from './core.ts';
import { t, tn, colon, getLang, fmtLong, fmtDM, fmtDMs, fmtShort, fmtSpan } from './i18n.ts';
import { plainQ, someone } from './answers.ts';
import { sad } from './tone.ts';
import { analyze, maxFlow, type Analysis, type Period } from './cycles.ts';
import { flowLabel } from './labels.ts';
import { deviceEnd, type iudAsk } from './iud.ts';
import type { Flow, State } from './model.ts';

/* ---------- Quand retirer, changer ou remettre ---------- */
const low = (d: string) => (['de', 'en'].includes(getLang()) ? fmtLong(d) : fmtLong(d).replace(/^./, (c) => c.toLowerCase()));
/** « Anneau à retirer : dimanche 3 janvier · Nouvel anneau : dimanche 10 janvier ». `hide` : en mode discret, la date seule. */
export function gestLine(c: string | undefined, regimen: string | undefined, start: string | undefined, hide = false): string {
  const T = today(); if (!c || !['ring', 'patch'].includes(c) || !start || start > T) return '';
  const ring = c === 'ring', n = diff(start, T), out: [string, string][] = [];
  if (regimen === 'cont') { const every = ring ? 21 : 7, r = n % every; out.push([addDays(T, r || !n ? every - r : 0), ring ? t('Anneau à changer') : t('Patch à changer')]); }
  else {
    const day = (n % 28) + 1, first = addDays(T, 1 - day);
    if (!ring && day <= 14) out.push([addDays(first, day <= 7 ? 7 : 14), t('Patch à changer')]);
    else { if (day <= 21) out.push([addDays(first, 21), ring ? t('Anneau à retirer') : t('Patch à retirer')]); out.push([addDays(first, 28), ring ? t('Nouvel anneau') : t('Nouveau patch')]); }
  }
  return hide ? t('Prochain geste : {d}', { d: low(out[0][0]) }) : out.map(([d, l]) => `${l}${colon()} ${low(d)}`).join(' · ');
}
export const gestHome = (s: State): string => { const x = s.profile.regimen ? gestLine(s.profile.contra, s.profile.regimen, s.profile.packStart, !!s.settings.discreet) : ''; return x ? `<div class="sep small">${x}</div>` : ''; };
/** Le geste d'après le prochain (« Nouvel anneau : dimanche 10 janvier. »), pour « Dis-le ». */
export const gestAfter = (s: State): string => { const x = gestLine(s.profile.contra, s.profile.regimen, s.profile.packStart).split(' · ')[1]; return x ? ' ' + x + '.' : ''; };
export const gestForm = (c: string, regimen?: string, start?: string): string => { const x = gestLine(c, regimen, start); return x ? `<p class="small"><b>${x}</b></p>` : ''; };

/** Après l'arrêt d'une méthode : une grossesse est possible avant le retour des règles, sauf avec un stérilet au cuivre en place et dans ses dates. */
export function backLine(p: State['profile'], from: string, lost: boolean): string {
  if (p.contra !== 'copper') return t('Une grossesse est possible avant leur retour.');
  const T = today(), d = p.contraDate || '', end = deviceEnd(p);
  return d && d <= T && (!lost || d >= from) && (end ? T < end : diff(d, T) < 3 * 365) ? t('Ton stérilet au cuivre protège depuis la pose.') : '';
}

/* ---------- Un saignement entre les règles ---------- */
const FL = ['spotting', 'light', 'medium', 'heavy', 'xheavy'] as const;
/** Sur l'accueil : le saignement d'aujourd'hui ou d'hier, à quoi il ressemble, et le geste pour dire que ce sont des règles. */
export function midCard(s: State, a: Analysis): string {
  const x = a.between?.at(-1), T = today(); if (!x || a.ptest || diff(x.end, T) > 1) return '';
  const cur = s.days[T]?.flow, chips = (['light', 'medium', 'heavy', 'xheavy'] as Flow[]).map((f) => `<button class="chip rose" data-a="flow-today" data-flow="${f}" aria-pressed="${cur === f}">${flowLabel(f)}</button>`).join('');
  return `<section class="card glass"><p class="eyebrow">${t('Saignement')}</p><h2>${t('Saignement entre les règles, jour {n}', { n: diff(x.start, T) + 1 })}</h2><p class="muted" style="margin:4px 0 0">${t('Ta contraception est en cours : Nacre ne compte pas ce saignement comme des règles. C\'est fréquent les premiers mois. S\'il dure, revient ou te gêne, parles-en en consultation.')}</p><p class="small" style="margin:8px 0">${t('Flux aujourd\'hui')}</p><div class="chips">${chips}</div><button class="link" data-a="mid-mine" data-d="${x.start}" style="margin-top:8px">${t('Ce sont mes règles')}</button></section>`;
}
on('mid-mine', (el) => undoable(t('C\'est noté.'), (s) => { s.cycles.kept = [...new Set([...s.cycles.kept, el.dataset.d!])]; }));
on('mid-not', (el) => undoable(t('C\'est noté.'), (s) => { s.cycles.kept = unkept(s, el.dataset.d!); }));
const unkept = (s: State, d: string) => s.cycles.kept.filter((k) => Math.abs(diff(k, d)) > 3);
/** « Ce sont mes règles » a été dit : on peut revenir dessus, tant que le calcul y voit un saignement entre les règles. */
export function midUndo(d: string | null): string {
  const s = S.state; if (!d || !s.cycles.kept.some((k) => Math.abs(diff(k, d)) <= 3) || !analyze({ ...s, cycles: { ...s.cycles, kept: unkept(s, d) } }, today()).between?.some((x) => x.start === d)) return '';
  return `<div style="margin-top:6px"><button class="link" data-a="mid-not" data-d="${d}">${t('C\'est un saignement entre les règles')}</button></div>`;
}
const span = (x: Period) => (x.len > 1 ? fmtSpan(x.start, x.end) : fmtDMs(x.start));
/** Dans l'historique, sous le cycle qui le contient. */
export const midLine = (from: string, to: string): string => (S.a?.between || []).filter((x) => x.start >= from && x.start < to).map((x) => `<div class="small" style="margin-top:6px">${t('Saignement entre les règles')}${colon()} ${span(x)} <button class="link" data-a="mid-mine" data-d="${x.start}">${t('Ce sont mes règles')}</button></div>`).join('');
/** Dans le rapport : chaque épisode de l'année, avec son flux. */
export function midReport(s: State, a: Analysis): string {
  const xs = (a.between || []).filter((x) => diff(x.start, a.today) <= 365).reverse(); if (!xs.length) return '';
  return `<h2>${t('Saignements entre les règles, 12 derniers mois')}</h2><p>${t('Notés pendant que la contraception était en cours (anneau, patch ou comprimés). Ils ne sont pas comptés comme des règles.')}</p><ul>${xs.map((x) => `<li>${fmtShort(x.start)}${x.len > 1 ? ' – ' + fmtShort(x.end) : ''}${colon()} ${flowLabel(FL[maxFlow(s, x)])}</li>`).join('')}</ul>`;
}
/** « Quand consulter ? » et les questions du rapport : à partir de deux jours en trois mois, comme sans contraception. */
export function midFlag(a: Analysis, xs: { title: string }[]): { title: string; why: string; page: string; id?: string; urgent?: boolean }[] {
  const n = (a.between || []).flatMap((x) => x.days).filter((d) => diff(d, a.today) <= 90).length, title = t('Saignements entre les règles');
  return n < 2 || a.ptest || xs.some((x) => x.title === title) ? [] : [{ title, why: tn(n, '{n} jour sur les 3 derniers mois.', '{n} jours sur les 3 derniers mois.'), page: 'spotting', id: 'mid' }];
}

/* ---------- « Dis-le » : l'anneau sorti, gardé trop longtemps, remis en retard (délais : RCP de NuvaRing, ANSM ; Manuel MSD) ---------- */
type L = Record<string, string>;
const RING = /(?<![a-z])(?:l ?anneau|anneau|ring|nuvaring|vaginalring|verhutungsring|anillo|anel|anello)(?![a-z])/, VAG = /(?<![a-z])(?:anneau (?:vaginal|contraceptif)|nuvaring|vaginal ring|contraceptive ring|vaginalring|verhutungsring|anillo (?:vaginal|anticonceptivo)|anel (?:vaginal|anticoncepcional|contraceptivo)|anello (?:vaginale|contraccettivo|anticoncezionale))(?![a-z])/;
/** Il est dehors, ou l'a été. */
const OUT: L = {
  fr: 'sorti|ressorti|sort|sortir|tombe|tomber|expulse|glisse|dehors|hors', en: 'fell|fallen|falls? out|(?:came|comes?) out|slipped|slips|slid|popped|outside|(?:was|were|been|be|is|stay|left) out|out for', es: 'salido|salio|sale|salir|salirse|caido|cayo|cae|caerse|fuera', pt: 'saiu|sai|sair|caiu|cai|cair|fora|escorregou',
  de: 'draussen|drausen|raus ?gerutscht|heraus ?gerutscht|raus ?gefallen|heraus ?gefallen|raus ?gekommen|heraus ?gekommen|rausrutschen|herausrutschen|rausfallen|herausfallen', it: 'uscito|esce|uscire|caduto|cade|cadere|fuori|scivolato',
};
/** Retiré par la personne elle-même. */
const TAKEN: L = {
  fr: 'enleve|enlever|retire|retirer|ote|oter', en: 'took|take|taken|taking|removed?|removing|pull(?:ed)?', es: 'quitado|quite|quitar|quitarme|quitarmelo|quitarlo|sacado|saque|sacar|sacarme|sacarmelo|sacarlo|retirar|retirado', pt: 'tirei|tirar|tirado|retirei|retirar|removi|remover',
  de: 'raus ?genommen|heraus ?genommen|raus ?nehmen|heraus ?nehmen|raus ?gemacht|raus ?machen|raus ?geholt|raus ?holen|entfernt|entfernen', it: 'tolto|togliere|toglierlo|togliermi|tolgo|levato|levare|rimosso|rimuovere',
};
/** Gardé au-delà de trois semaines, ou retrait oublié. */
const LONG: L = {
  fr: 'oublie (?:d|de)(?: le| l)? ?(?:enlever|oter|retirer)|(?:garde|laisse|reste|porte)(?: [a-z0-9]+){0,6} (?:trop|plus de (?:3|4|5|6|trois|quatre|cinq|six) semaines|(?:4|5|6|quatre|cinq|six) semaines)|trop longtemps', en: 'forgot(?:ten)? to (?:take|remove|pull)|in(?: for)? too long|(?:left|kept|had|been)(?: [a-z0-9]+){0,5} (?:too long|over (?:3|4|three|four) weeks|(?:4|5|6|four|five|six) weeks|(?:a|one|1) week (?:too|extra|longer)[a-z ]*)', es: 'olvid[a-z]*(?: de)? (?:quitar[a-z]*|sacar[a-z]*|retirar[a-z]*)|(?:dejado|deje|llevado|llevo|tenido|puesto)(?: [a-z0-9]+){0,5} (?:demasiado|de mas|(?:4|5|6|cuatro|cinco|seis) semanas|mas de (?:3|4|tres|cuatro) semanas)', pt: 'esqueci(?: de)? (?:tirar|retirar|remover)|(?:deixei|fiquei|usei|ficou)(?: [a-z0-9]+){0,5} (?:demais|a mais|muito tempo|(?:4|5|6|quatro|cinco|seis) semanas|mais de (?:3|4|tres|quatro) semanas)',
  de: 'vergessen(?: [a-z]+){0,5} (?:rauszunehmen|herauszunehmen|rauszuholen|rauszumachen|zu entfernen|rausnehmen|herausnehmen)|(?:rauszunehmen|herauszunehmen|rauszuholen|rauszumachen|zu entfernen|rausnehmen|herausnehmen) vergessen|(?:zu lange?|langer als (?:3|4|drei|vier) wochen|(?:4|5|6|vier|funf|sechs) wochen|(?:1|eine) woche zu lange?)(?: [a-z]+){0,2} (?:drin|gelassen|getragen|dringelassen)|zu lange? drin', it: 'dimenticat[oa](?: [a-z]+)? di (?:togliere|toglierlo|togliermi|rimuovere|levare|levarlo)|(?:lasciato|tenuto|portato)(?: [a-z0-9]+){0,5} (?:troppo|di troppo|(?:4|5|6|quattro|cinque|sei) settimane|piu di (?:3|4|tre|quattro) settimane)',
};
/** Le nouveau, remis trop tard. */
const LATE: L = {
  fr: 'oublie (?:d|de)(?: le| l| en)? ?(?:re)?(?:mettre|poser|placer|inserer)|(?:mis|remis|mettre|remettre|pose|poser|nouvel)(?: [a-z0-9]+){0,7} (?:en retard|trop tard|de retard)|retard(?: [a-z0-9]+){0,5} (?:mettre|remettre|poser|nouvel)', en: 'forgot(?:ten)? to (?:put|insert|start|replace)|(?:put|inserted|started)(?: [a-z0-9]+){0,6} late|new ring(?: [a-z0-9]+){0,5} late|late(?: [a-z]+){0,5} (?:new ring|putting|inserting)', es: 'olvid[a-z]*(?: de)? (?:poner[a-z]*|colocar[a-z]*|volver a poner[a-z]*)|(?:puse|puesto|ponerme|poner|nuevo)(?: [a-z0-9]+){0,6} (?:tarde|retraso)', pt: 'esqueci(?: de)? (?:colocar|recolocar|por|botar)|(?:coloquei|colocar|botei|novo)(?: [a-z0-9]+){0,6} (?:atrasado|atraso|tarde)',
  de: 'vergessen(?: [a-z]+){0,5} (?:einzusetzen|einzulegen|reinzutun|reinzumachen|einsetzen|einlegen)|(?:einzusetzen|einzulegen|reinzutun|reinzumachen|einsetzen|einlegen) vergessen|zu spat (?:eingesetzt|eingelegt|reingemacht|reingetan)|neuen? ring(?: [a-z0-9]+){0,4} (?:zu spat|vergessen)', it: 'dimenticat[oa](?: [a-z]+)? di (?:mettere|metterlo|rimettere|rimetterlo|inserire|inserirlo)|(?:messo|mettere|inserito|nuovo)(?: [a-z0-9]+){0,6} (?:in ritardo|tardi)',
};
const SEXW = /(?<![a-z])(?:rapports?|sexe|l amour|sex|sexo|relacion(?:es)?|relac(?:ao|oes)|transar?|sesso|rapport[oi]|geschlechtsverkehr)(?![a-z])/;
/** Vouloir l'arrêter : la réponse habituelle. Quelqu'un d'autre qui l'enlève : jamais cette réponse. */
const STOPR = /(?<![a-z])(?:arret\w*|stopper|veux|voudrais|aimerais|stop\w*|quit|want|d like|r[au]n out|quiero|quisiera|quero|queria|parar|will|mochte|absetz\w*|aufhor\w*|smett\w*|voglio|vorrei)(?![a-z])/, TOOK = /(?<![a-z])(?:(?<!se )me (?:lo )?(?:ha|han) (?:quitado|sacado|retirado)|mi ha\w* (?:tolto|levato)|quelqu un|marido|marito|jemand|man hat|wurde mir|sans (?:mon accord|ma permission|me demander|mon avis)|without (?:my (?:consent|permission)|asking)|(?<=(?<![a-z])que )me (?:quite|saque)|sin (?:mi (?:permiso|consentimiento)|pedir\w*|preguntar\w*)|sem (?:minha permissao|meu consentimento|eu querer|pedir|perguntar)|ohne (?:zu fragen|mein\w* (?:zustimmung|erlaubnis|einverstandnis))|senza (?:il mio (?:permesso|consenso)|chieder\w*)|je dormais|mon sommeil|asleep|sleeping|dormida|dormia|im schlaf|schlief|geschlafen|dormivo|(?:a|avait) ete (?:enleve|retire) par|(?:m a|m ont) (?:enleve|retire|ote|pris|cache)|(?<!(?<![a-z])i (?:just |ve just )?)took)(?![a-z])/, TOOKES = /(?:quit|sac)ó(?!\p{L})/iu;
/** « ¿Cuándo me quito el anillo? » : la date. Sans point d'interrogation, « me quito » peut être « me quitó » : quelqu'un d'autre. */
export const quitoAsk = (q: string): boolean => !/ quito /.test(plainQ(q)) || (/[?¿]/.test(q) && !TOOKES.test(q));
const is = (x: L, f: string) => new RegExp(`(?<![a-z])(?:${x[getLang()] || x.fr})(?![a-z])`).test(f);
/** « Il est sorti il y a 5 heures », « ça fait 5 heures », « 3 ore fa » : l'anneau et l'heure, pas quelqu'un. */
const own = (q: string) => plainQ(q).replace(/(?<![a-z])(?:il y a|(?:faut|doit|peut|est ce qu) il|il (?:est|peut|doit|sort|tombe|reste|a glisse|faut)|je fais|(?:peut|doit) on|on (?:peut|doit)|(?:ca|cela) fait|faz (?=\d|um|dois|duas|tres|quatro|cinco)|er (?:ist|war|kann|darf|bleibt|rutscht))(?![a-z])/g, ' ').replace(/(?<![a-z])(or[ae]|giorn[oi]|settiman[ae]) fa(?![a-z])/g, '$1').replace(/ +/g, ' ');
function ringSaid(q: string): 'out' | 'long' | 'late' | 'sex' | null {
  const f = own(q), p = S.state.profile; if (!RING.test(f) || !(p.contra === 'ring' || VAG.test(f)) || p.mode === 'pregnancy' || S.a?.ptest || sad(q) || OTHER.test(f) || TOOK.test(f) || TOOKES.test(q) || (STOPR.test(f) && !SEXW.test(f)) || someone(f, getLang())) return null;
  if (is(OUT, f)) return 'out';
  if (is(LONG, f)) return 'long';
  if (is(LATE, f)) return lateNew(f) ? 'late' : 'out';
  return is(TAKEN, f) ? (SEXW.test(f) ? 'sex' : WHEN.test(f) ? null : 'out') : null;
}
const NEWW = /(?<![a-z])(?:nouvel|nouveau|new|nuevo|novo|neuen?|neuer|nuovo)(?![a-z])/;
/** Est-ce bien le NOUVEL anneau qui tarde ? Oui s'il est dit, pendant la pause, ou les premiers jours prévus. Sinon, l'anneau en cours est resté dehors : la règle des 3 heures, plus prudente. */
function lateNew(f: string): boolean {
  const pk = S.a?.kind === 'pack' && S.state.profile.contra === 'ring' ? S.a.pack : null, taken = is(TAKEN, f), sex = SEXW.test(f);
  if (NEWW.test(f) || pk?.inBreak) return !(taken && sex);
  return !!pk && pk.day <= 7 && !taken && !sex;
}
/** Des règles en retard, une grossesse : ces questions-là gardent leur réponse. */
const OTHER = /(?<![a-z])(?:regles?|periods?|regla|menstrua\w*|periode|mestrua\w*|ciclo|enceinte|pregnant|embarazada|gravida|schwanger\w*|incinta|test)(?![a-z])/;
const WHEN = /(?<![a-z])(?:quand|quel jour|when|cuando|que dia|quando|che giorno|wann|welchem tag)(?![a-z])/;
const TODAY = /(?<![a-z])(?:aujourd hui|ce (?:matin|midi|soir)|a l instant|today|this (?:morning|evening|afternoon)|tonight|just now|hoy|esta manana|hoje|heute|oggi|stamattina|stasera)(?![a-z])/;
/** Une réponse écrite, au lieu de celle sur le retrait ou sur l'arrêt de la pilule. L'aide et les numéros ne bougent pas. */
export function ringAsk(q: string): ReturnType<typeof iudAsk> {
  const k = ringSaid(q); if (!k) return null;
  const pk = S.a?.kind === 'pack' && S.state.profile.contra === 'ring' ? S.a.pack : null, leaf = ' ' + t('Les délais changent selon le modèle : suis la notice.'), sex = ' ' + t('S\'il y a eu un rapport, demande vite en pharmacie si une contraception d\'urgence est utile.'), sure = ringPure(q), art = 'c_patchring';
  // Retiré pendant la pause : 7 jours au plus. La date seulement s'il est retiré aujourd'hui, le jour prévu : un jour de décalage ferait 8 jours sans anneau.
  if (k === 'out' && pk?.inBreak && !is(OUT, own(q)) && !is(LATE, own(q))) return { sure, help: !sure, art, title: pk.day === pk.active + 1 && TODAY.test(own(q)) ? t('Nouvel anneau le {d}', { d: fmtDM(addDays(today(), 7)) }) : t('Semaine de pause'), text: t('C\'est la semaine de pause. Pas plus de 7 jours sans anneau : au-delà, la protection baisse.') };
  if (k === 'out') return { sure, help: !sure, art, title: t('Anneau sorti ou retiré'), text: t('Moins de 3 heures dehors : la protection reste. Rince-le à l\'eau froide ou tiède et remets-le tout de suite.') + ' ' + t('Plus de 3 heures, ou si tu ne sais pas : préservatif pendant 7 jours. Les deux premières semaines, remets le même. La troisième, jette-le et demande en pharmacie quand mettre le nouveau.') + sex + leaf };
  if (k === 'long') return { sure, help: !sure, art, title: t('Anneau gardé plus de 3 semaines'), text: t('Retire-le maintenant. Jusqu\'à 4 semaines en tout, la protection reste : fais ta pause, 7 jours au plus, puis mets le nouveau. Au-delà de 4 semaines, elle peut baisser : préservatif, et un test de grossesse avant de mettre le nouveau.') + sex + leaf };
  if (k === 'late') return { sure, help: !sure, art, title: t('Nouvel anneau en retard'), text: t('Mets-le dès que tu y penses. Après plus de 7 jours sans anneau, la protection a baissé : préservatif pendant 7 jours.') + sex + leaf };
  return { sure, help: !sure, art, title: t('Enlever l\'anneau pendant un rapport ?'), text: t('Ce n\'est pas nécessaire. Si tu l\'enlèves, rince-le à l\'eau froide ou tiède et remets-le dans les 3 heures. Au-delà, préservatif pendant 7 jours.') + leaf };
}
const WORDS: L = {
  fr: 'je j ai eu mon l un une le la de d a au en et est ce que qu c quand combien temps peut puis peux dois doit faut heure heures jour jours semaine semaines depuis pendant apres avant anneau vaginal contraceptif nuvaring sorti ressorti sort sortir tombe tomber expulse glisse dehors hors enleve enlever retire retirer ote oter remettre remis remets mettre mis poser pose nouveau nouvel garde garder laisse reste rester oublie trop longtemps plus moins retard hier aujourd hui matin soir rapport rapports deux trois quatre cinq six pour',
  en: 'i took my the a ring vaginal nuvaring is was has have had been be it came come comes out fell fall falls fallen slipped slips popped take taken taking remove removed left kept in too long for how can could should do does did when what if hour hours day days week weeks one two three four five six forgot forgotten to put insert new back late today yesterday this morning last night during sex after before and of stay while',
  es: 'se me ha he salido sale salio salir caido cayo el mi un anillo vaginal anticonceptivo nuevo fuera estuvo estado esta estar puede puedo quitarme quitarmelo quitar quitado sacado sacar sacarme sacarmelo durante sexo relacion relaciones sexuales hoy ayer cuando cuanto tiempo dejado deje puesto demasiado olvide olvidado de poner ponerme ponermelo volver a hora horas dia dias semana semanas mas menos en la una dos tres cuatro cinco seis tarde debo tengo que lo con para quite saque y',
  pt: 'para meu o a um anel vaginal anticoncepcional novo saiu sai sair caiu cai cair fora ficou ficar escorregou tirei tirar tirado retirei retirar posso pode devo quando quanto tempo durante sexo relacao relacoes hoje ontem deixei demais esqueci de colocar recolocar por hora horas dia dias semana semanas ha mais menos muito dentro preciso e eu que no na uma duas tres quatro cinco seis tarde atrasado atraso',
  de: 'ich hab habe den der das ein eine neuen neue neuer mein meinen ring vaginalring nuvaring ist war mir rausgerutscht herausgerutscht rausgefallen herausgefallen rausgekommen draussen raus rein rausnehmen herausnehmen rausgenommen herausgenommen rauszunehmen herauszunehmen entfernen entfernt einsetzen eingesetzt einzusetzen einlegen eingelegt wieder vergessen zu lang lange drin gelassen kann darf muss soll wann wie beim sex wahrend stunde stunden tag tage woche wochen heute gestern seit vor nach bleiben sein und im am zwei drei vier funf sechs spat fur',
  it: 'mi e uscito esce uscire l il un lo anello vaginale nuovo contraccettivo rimasto stare fuori caduto cade scivolato ho tolto togliere toglierlo togliermi tolgo posso puo devo quando quanto tempo durante sesso rapporto i rapporti oggi ieri lasciato tenuto troppo a lungo dimenticato di mettere metterlo rimettere inserire ora ore giorno giorni settimana settimane per da piu meno una due tre quattro cinque sei in ritardo tardi era stato rimetterlo',
};
/** TOUTE la phrase est faite de ces mots, et elle parle de l'anneau : ce que le calcul appris croit y entendre ne s'affiche pas. Les règles écrites, elles, parlent toujours. */
export function ringPure(q: string): boolean {
  const f = own(q).trim(); if (/(?<![a-z])(?:peux|puis) plus(?![a-z])/.test(f)) return false; const ok = new Set((WORDS[getLang()] || WORDS.fr).split(' ')); if (!f.split(' ').every((w) => ok.has(w) || /^\d{1,2}$/.test(w))) return false;
  return !!ringSaid(q) || (S.state.profile.contra === 'ring' && RING.test(f) && WHEN.test(f) && is(TAKEN, f) && !sad(q) && !TOOK.test(f) && !TOOKES.test(q) && !STOPR.test(f) && !someone(f, getLang()));
}

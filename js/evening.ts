// « Dis-le », les phrases du soir (0.118) : « RAS », « on a fait l'amour hier », « soirée arrosée », « un résumé pour ma gynéco ».
// Seulement si TOUTE la phrase est faite de ces mots : un mot de plus, et elle est lue en entier, avec l'aide et les numéros.
import { S, commit, on, offerUndo, render } from './app.ts';
import { addDays, esc, today } from './core.ts';
import { getAge } from './cycles.ts';
import { icon } from './icons.ts';
import { getLang, t } from './i18n.ts';
import { plainQ } from './answers.ts';
import { plainTone } from './tone.ts';
import { isEmptyDay, type Day } from './model.ts';
import './fineday.ts';

type L = Record<string, string>;
/** De quand on parle, et des mots de liaison. */
const WHEN: L = {
  fr: 'aujourd hui|hier soir|hier|ce soir|ce matin|cette nuit|et|oui|bon|ben|voila',
  en: 'today|last night|yesterday|tonight|this morning|and|yes|well',
  es: 'hoy|anoche|ayer|esta noche|esta manana|y|si|bueno|pues',
  pt: 'hoje|ontem a noite|ontem|esta noite|hoje de manha|e|sim|bom',
  de: 'heute|gestern abend|gestern|heute abend|heute nacht|heute morgen|und|ja|also',
  it: 'oggi|ieri sera|ieri|stasera|stanotte|stamattina|e|si|beh',
};
const FINE: L = {
  fr: 'ras|r a s|rien a signaler|rien de (?:special|particulier|neuf|nouveau)|tout (?:va|s est) (?:tres )?bien(?: passe)?|tout est ok|ca va(?: tres| plutot)? bien|ca va|je vais (?:tres |plutot )?bien|(?:une )?(?:bonne|super|belle|chouette) (?:journee|soiree|nuit)|(?:une )?(?:journee|soiree) (?:normale|tranquille|calme|cool|sympa|ordinaire)',
  en: 'nothing (?:special |new |much )?to report|nothing (?:special|new)|all (?:is )?(?:good|fine|ok|well)|i (?:m|am) (?:fine|ok|good|doing (?:well|fine|good))|everything (?:is |s )?(?:fine|ok|good)|(?:a )?(?:normal|good|quiet|calm|nice|ordinary) (?:day|evening|night)',
  es: 'nada (?:especial|nuevo)|sin novedad(?:es)?|todo (?:va |esta )?(?:muy )?bien|todo normal|estoy (?:muy )?bien|(?:un )?(?:buen dia|dia (?:normal|tranquilo|bueno))|(?:una )?(?:buena noche|noche tranquila)',
  pt: 'nada (?:de )?(?:especial|novo)|(?:esta )?tudo (?:bem|certo|normal|tranquilo)|estou (?:muito )?bem|(?:um )?(?:dia (?:normal|tranquilo|calmo|bom)|bom dia)|(?:uma )?noite tranquila',
  de: 'nichts besonderes|keine besonderheiten|alles (?:gut|ok|okay|normal|bestens|in ordnung)|mir geht (?:s|es) (?:sehr )?gut|(?:ein )?(?:ganz )?(?:normaler|ruhiger|guter|schoner) (?:tag|abend)',
  it: 'niente di (?:speciale|nuovo|particolare)|(?:va )?tutto (?:molto )?(?:bene|ok|normale|a posto)|sto (?:molto )?bene|(?:una )?(?:giornata|serata) (?:normale|tranquilla|bella|buona)|(?:una )?(?:bella|buona) (?:giornata|serata)',
};
const LOVE: L = {
  fr: '(?:on a|nous avons|j ai) fait l amour|(?:on a|j ai) eu (?:un |des )?(?:rapports?|relations?)(?: sexuels?| sexuelles?)?|on a couche ensemble|(?:un )?rapport sexuel',
  en: '(?:we|i) (?:had sex|made love)|had sex',
  es: '(?:hicimos|hemos hecho|he hecho) el amor|(?:tuvimos|tuve|hemos tenido) (?:sexo|relaciones)(?: sexuales)?',
  pt: '(?:a gente fez|fizemos|fiz) (?:amor|sexo)|transamos|transei|(?:tivemos|tive) (?:uma )?(?:relacao|relacoes)(?: sexual| sexuais)?',
  de: '(?:wir hatten|ich hatte|hatten|hatte) (?:gestern abend |gestern |heute morgen |heute nacht |heute )?sex|wir haben miteinander geschlafen|sex gehabt',
  it: '(?:abbiamo|ho) fatto (?:l amore|sesso)|(?:abbiamo|ho) avuto (?:un )?rapport[oi](?: sessual[ei])?',
};
const SHEATH: L = {
  fr: '(?:avec|sans) (?:un |une |de )?(?:preservatifs?|capotes?|protection)|(?:non |pas )?proteges?|avec (?:mon|ma) (?:copain|copine|mec|mari|cherie?|conjointe?|femme|partenaire|amoureux|amoureuse)',
  en: '(?:with|without|no) (?:a )?(?:condoms?|protection)|protected|unprotected|with my (?:boyfriend|girlfriend|husband|wife|partner)',
  es: '(?:con|sin) (?:un )?(?:condon|preservativo|proteccion)|con mi (?:novio|novia|marido|mujer|pareja)',
  pt: '(?:com|sem) (?:uma )?(?:camisinha|preservativo|protecao)|com (?:o )?(?:meu|minha) (?:namorado|namorada|marido|esposa|parceiro|parceira)',
  de: '(?:mit|ohne) (?:einem )?(?:kondom|verhutung)|geschutzt|ungeschutzt|mit mein(?:em|er) (?:freund|freundin|mann|frau|partner|partnerin)',
  it: '(?:con|senza) (?:il |un )?(?:preservativo|protezione)|con (?:il mio |la mia )?(?:ragazzo|ragazza|marito|moglie|partner)',
};
const NOSHEATH = /(?<![a-z])(?:sans|non proteges?|pas proteges?|without|no|unprotected|sin|sem|ohne|ungeschutzt|senza)(?![a-z])/, YESSHEATH = /(?<![a-z])(?:preserv\w*|capotes?|protec\w*|proteges?|condoms?|protected|condon|camisinha|kondom|verhutung|geschutzt|protezione)(?![a-z])/;
const DRINK: L = {
  fr: '(?:j ai |on a )?bu (?:(?:un|une|deux|trois|quelques|[123]) )?(?:petits? |petites? )?(?:(?:verres?|coupes?) de (?:vin|rouge|blanc|rose|champagne|biere|cidre)|coups?|bieres?|cocktails?)|(?:j ai |on a )?bu (?:du vin|du champagne|de l alcool)|(?:une )?(?:petite )?soiree (?:un peu |bien )?arrosee|(?:un )?aper(?:o|itif)|alcool',
  en: '(?:i |we )?(?:had|drank) (?:(?:a|one|two|three|some|a few|a couple of|[123]) )?(?:glass(?:es)? of (?:wine|champagne|beer|prosecco)|drinks|beers?|cocktails?)|(?:i |we )?drank (?:some )?(?:wine|alcohol)|alcohol',
  es: '(?:(?:he )?bebido|bebi|tome|(?:he )?tomado) (?:(?:una|un|dos|tres|unas|algunas|[123]) )?(?:copas?(?: de (?:vino|champan))?|cervezas?|vasos? de (?:vino|cerveza)|cocteles?)|(?:bebi|tome) (?:vino|alcohol)|alcohol',
  pt: '(?:bebi|tomei) (?:(?:uma|um|duas|dois|tres|algumas|[123]) )?(?:tacas?(?: de (?:vinho|champanhe))?|copos? de (?:vinho|cerveja)|cervejas?|drinks?)|bebi (?:vinho|alcool)|alcool',
  de: '(?:ich hab(?:e)? |hab(?:e)? |wir haben )?(?:(?:ein|eine|zwei|drei|ein paar|[123]) )?(?:(?:glas|glaser) (?:wein|sekt|bier)|bier|biere|cocktails?|drinks?) getrunken|(?:etwas )?(?:wein|alkohol) getrunken|alkohol',
  it: '(?:(?:ho|abbiamo) )?bevuto (?:(?:un|una|due|tre|qualche|[123]) )?(?:bicchier[ei] di (?:vino|birra|spumante)|birr[ae]|cocktail)|(?:ho )?bevuto (?:vino|alcol)|aperitivo|alcol',
};
const REPW: L = {
  fr: 'montre montrer moi fais faire sortir je veux voudrais j aimerais peux tu un une le la les mon ma mes resume rapport bilan recap recapitulatif pour gyneco gynecologue medecin docteur docteure sage femme au a en pdf exporter export imprimer envoyer partager donner cycles cycle regles donnees suivi historique consultation rendez vous rdv prochain prochaine de du',
  en: 'show me make i want need would like to a an the my summary report recap overview for gyn gyno gynecologist gynaecologist doctor gp midwife nurse appointment export print send share as in pdf cycles cycle periods period data history next',
  es: 'muestrame mostrar ensenar quiero necesito hacer un una el la mi mis resumen informe para ginecologa ginecologo medica medico doctora doctor matrona cita consulta exportar imprimir enviar en pdf ciclos ciclo reglas datos historial a al proxima',
  pt: 'mostrar mostra quero preciso fazer um uma o a meu minha meus resumo relatorio para ginecologista medica medico doutora doutor parteira consulta exportar imprimir enviar em pdf ciclos ciclo dados historico me proxima',
  de: 'zeig zeige zeigen mir ich will mochte brauche eine einen ein die den der meine meiner meinen mein meinem zusammenfassung bericht ubersicht fur arzt arztin frauenarzt frauenarztin hebamme termin exportieren drucken schicken als pdf zyklen zyklus daten verlauf nachsten',
  it: 'mostra mostrami mostrare voglio vorrei fare un una il la mio mia miei i riassunto resoconto riepilogo rapporto referto per ginecologa ginecologo medico medica dottoressa dottore ostetrica visita esportare stampare inviare in pdf cicli ciclo dati storico al alla prossima',
};
const REP1 = /(?<![a-z])(?:resume|rapport|bilan|recap\w*|summary|overview|resumen|informe|resumo|relatorio|zusammenfassung|bericht|ubersicht|riassunto|resoconto|riepilogo|referto|pdf|export\w*|esportare|imprim\w*|print|drucken|stampare)(?![a-z])|(?<![a-z])(?:a|the|my|cycle|period|pdf) report(?![a-z])/;
const WHO = /(?<![a-z])(?:gyn\w*|ginec\w*|medec\w*|medic\w*|docteure?|doctora?|dott\w*|doutora?|sage femme|gp|midwife|nurse|matrona|parteira|ostetrica|hebamme|arzt|arztin|frauenarzt\w*|consult\w*|appointment|cita|termin|visita|rendez vous|rdv)(?![a-z])/;
/** « Montrer mes cycles à ma gynéco » : montrer, et des notes à montrer. « Montre-moi un médecin » n'est pas une demande de rapport. */
const SHOW = /(?<![a-z])(?:montrer?|envoyer|partager|donner|show|send|share|mostrar\w*|muestrame|ensenar|enviar|mostra\w*|inviare|zeig\w*|schicken)(?![a-z])/, DATA = /(?<![a-z])(?:cycles?|regles|donnees|historique|suivi|periods?|data|history|ciclos?|reglas|datos|historial|dados|historico|zykl\w*|daten|verlauf|cicli|dati|storico)(?![a-z])/;
const REP2 = /(?<![a-z])(?:gyn\w*|ginec\w*|medec\w*|medic\w*|docteure?|doctora?|dott\w*|doutora?|sage femme|gp|midwife|nurse|matrona|parteira|ostetrica|hebamme|arzt|arztin|frauenarzt\w*|consult\w*|appointment|cita|termin|visita|rendez vous|rdv|pdf|cycles?|cicl[oi]s?|zykl\w*)(?![a-z])/;

const whole = (q: string, ...ls: L[]) => { const l = getLang(), one = ls.map((x) => x[l]).join('|'); return new RegExp(`^(?:(?:${one}|${WHEN[l]}) )+$`).test(plainQ(q).trim() + ' '); };
const has = (q: string, x: L) => new RegExp(`(?<![a-z0-9])(?:${x[getLang()]})(?![a-z0-9])`).test(plainQ(q).trim());
const dayOf = (q: string) => (/(?<![a-z])(?:hier|yesterday|last night|ayer|anoche|ontem|gestern|ieri)(?![a-z])/.test(plainQ(q)) ? addDays(today(), -1) : today());
const card = (title: string, text: string, rest: string) => `<section class="card glass say-ans" data-say><h3>${title}</h3><p class="muted" style="margin:0">${text}</p>${rest}</section>`;
/** Enceinte, après une naissance ou une perte, test positif, moins de 16 ans : ces phrases-là se lisent en entier. */
const plainLife = () => { const p = S.state.profile, a = S.a, y = getAge(S.state, today()); return !['pregnancy', 'postpartum'].includes(p.mode) && !a.ptest && !a.lossAt && !(p.birth && p.birth > addDays(today(), -180)) && !(y !== null && y < 16); };

/** La réponse, si toute la phrase est anodine ; sinon rien. */
export function eveningAsk(q: string, question: boolean): string {
  const f = plainQ(q).trim(), l = getLang(); if (!f || !plainTone(q) || /💊|💉|🩸/u.test(q) || !FINE[l] || f.split(' ').length > 14) return '';
  // Un résumé pour la consultation : l'écran existe.
  const rw = REPW[l].split(' ');
  if (f.split(' ').length >= 2 && ((REP1.test(f) && REP2.test(f)) || (SHOW.test(f) && DATA.test(f) && WHO.test(f) && !/(?<![a-z])(?:next|prochain|proximo|proximos|nachsten|prossimo) (?:cycle|period|ciclo|zyklus)/.test(f))) && !/(?<![a-z])to report (?:a|the|my|this) (?:doctor|gp|gyn\w*|nurse|midwife)/.test(f) && f.split(' ').every((w) => rw.includes(w))) return card(t('Rapport pour ma consultation'), t('Résumé imprimable ou en PDF'), `<button class="link" data-a="open" data-sheet="report">${t('Ouvrir')}</button>`);
  if (question || !plainLife()) return '';
  if (has(q, FINE) && whole(q, FINE)) {
    const at = dayOf(q), full = !isEmptyDay(S.state.days[at]), past = at !== today();
    return card(t('Rien à signaler'), full ? t('Cette journée a déjà des notes : rien à ajouter.') : t('Un jour calme compte aussi.'), full ? '' : `<button class="btn soft" data-a="ev-fine" data-date="${at}" style="margin-top:10px">${icon('check', 18)} ${past ? t('Noter pour hier') : t('Noter ma journée')}</button>`);
  }
  const d = dayOf(q), at = d === today() ? t('Aujourd\'hui') : t('Hier');
  // « Sans préservatif » a déjà ses cartes (contraception d'urgence, à noter) : on n'y touche pas.
  if (!NOSHEATH.test(f) && S.state.profile.mode !== 'conception' && has(q, LOVE) && whole(q, LOVE, SHEATH)) return sexCard(q);
  return drinkCard(q, d, at);
}
/** Un rapport à noter, avec ou sans préservatif : la personne choisit. */
export function sexCard(q: string): string {
    const f = plainQ(q).trim(), d = dayOf(q), at = d === today() ? t('Aujourd\'hui') : t('Hier'), v = S.state.days[d]?.sex, yes = YESSHEATH.test(f), chip = (k: string, x: string) => `<button class="chip" data-a="ev-sex" data-v="${k}" data-date="${d}" aria-pressed="${v === k}">${v === k ? icon('check', 15) : ''}${x}</button>`;
    return card(`${t('Un rapport à noter ?')} (${at.toLowerCase()})`, yes ? t('Touche pour le noter.') : t('Avec ou sans préservatif ? Touche pour le noter.'), `<div class="chips" style="margin-top:10px">${chip('protected', t('Protégé'))}${yes ? '' : chip('unprotected', t('Non protégé'))}</div>${v === 'unprotected' ? `<button class="link" data-a="open" data-sheet="urgent" data-what="sex">${t('Risque de grossesse ? Voir quoi faire')}</button>` : ''}`);
}
function drinkCard(q: string, d: string, at: string): string {
  if (has(q, DRINK) && whole(q, DRINK)) {
    const tag = tagName(), on = !!S.state.days[d]?.tags?.includes(tag);
    return card(`${t('Alcool')} (${at.toLowerCase()})`, t('Ajoute l\'étiquette à ce jour : tu verras si elle revient avec tes douleurs ou ton sommeil.'), `<div class="chips" style="margin-top:10px"><button class="chip" data-a="ev-tag" data-date="${d}" aria-pressed="${on}">${on ? icon('check', 15) : ''}${esc(tag)}</button></div>`);
  }
  return '';
}
const fold = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** L'étiquette « Alcool » déjà créée (quelle que soit la casse), sinon son nom par défaut. */
const tagName = () => S.state.settings.tags.find((x) => fold(x) === fold(t('Alcool'))) || t('Alcool');
on('ev-sex', (el) => { const d = el.dataset.date!, v = el.dataset.v as Day['sex']; const snap = JSON.stringify(S.state); commit((s) => { const x: Day = { ...(s.days[d] || {}), u: Date.now() }; if (x.sex === v) delete x.sex; else x.sex = v; s.days[d] = x; s.settings.show.sex = true; }); offerUndo(snap, t('C\'est noté.')); render(); });
on('ev-tag', (el) => { const d = el.dataset.date!, tag = tagName(); const snap = JSON.stringify(S.state); commit((s) => { if (!s.settings.tags.includes(tag)) s.settings.tags.push(tag); const x: Day = { ...(s.days[d] || {}), u: Date.now() }, had = x.tags || []; x.tags = had.includes(tag) ? had.filter((y) => y !== tag) : [...had, tag]; if (!x.tags.length) delete x.tags; s.days[d] = x; }); offerUndo(snap, t('C\'est noté.')); render(); });

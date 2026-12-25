// Les tournures de mots2.ts que l'analyseur lit aussi (say.ts, signs.ts) : rien que des mots, sans l'app.
const RX = new Map<string, RegExp>();
/** Un motif compilé une seule fois. */
export const rx = (s: string): RegExp => { let r = RX.get(s); if (!r) RX.set(s, (r = new RegExp(s))); return r; };
/* ---------- « Quando mi viene il ciclo? » ---------- */
const NEXT: Record<string, string> = {
  fr: '(?:et )?dans combien de (?:temps|jours) (?:est ce que )?(?:j ai|j aurai|je vais avoir|viennent|arrivent|reviennent) mes (?:prochaines )?regles|(?:et )?(?:mes (?:prochaines )?regles c est quand|c est quand mes (?:prochaines )?regles)',
  en: '(?:and )?when (?:am i|will i be) (?:next )?due(?: on| to come on| to start)|(?:and )?in how many days (?:is my (?:next )?period(?: due| coming)?|will i get my (?:next )?period|do i get my (?:next )?period)',
  es: '(?:y )?(?:en|dentro de) (?:cuantos dias|cuanto tiempo|cuanto) (?:me (?:viene|baja|toca|vendra|bajara|llega)|tengo|tendre) (?:la|mi)(?: proxima)? regla',
  pt: '(?:e )?quando (?:vai descer|desce|vai vir|e que desce|vai descer pra mim|desce pra mim)|(?:e )?(?:em|daqui a) quantos dias (?:(?:vai |)(?:desce|descer|vem|vir|chega|chegar) (?:a )?minha(?: proxima)? menstruacao|(?:eu )?(?:vou )?menstru(?:o|ar))|(?:e )?quando (?:vem|chega|desce) (?:o )?meu(?: proximo)? fluxo',
  de: '(?:und )?wann (?:bekomme|kriege|habe) ich (?:meine (?:nachste )?(?:tage|periode|regel|menstruation|nachsten tage)|die (?:nachste )?periode)(?: wieder)?|(?:und )?wann kommen (?:meine|die)(?: nachsten)? tage(?: wieder)?|(?:und )?in wie ?vielen tagen (?:kommt|bekomme ich|kriege ich|habe ich|kommen) meine(?: nachsten?)? (?:periode|tage|regel)',
  it: '(?:e |ma )?(?:quando|(?:tra|fra) (?:quanto(?: tempo)?|quanti giorni)|(?:in )?che giorno) (?:(?:mi )?(?:viene|verra|arriva|arrivera|torna|tornera|ritorna|tocca|inizia|iniziera|comincia)|(?:mi )?(?:deve|dovrebbe|dovra) (?:venire|arrivare|tornare|iniziare)|(?:deve|dovrebbe|dovra) (?:venirmi|arrivarmi|tornarmi)|avro|ho|dovrei avere|devo avere|e|sara) (?:il (?:mio )?(?:prossimo )?ciclo(?: mestruale)?|le (?:mie )?(?:prossime )?mestruazioni)|(?:e )?(?:quando|(?:tra|fra) (?:quanto|quanti giorni)) (?:mi )?(?:vengono|verranno|arrivano|arriveranno|tornano|devono venire|dovrebbero venire|dovrebbero arrivare)(?: le (?:mie )?(?:prossime )?mestruazioni)?|(?:e )?quando il ciclo|(?:e )?(?:quanto|quanti giorni) manca(?:no)? (?:al (?:mio )?(?:prossimo )?ciclo|alle (?:mie )?(?:prossime )?mestruazioni)',
};
/** « Quando mi viene il ciclo? », la question entière. « Quando mi viene il ciclo mi fa male » garde sa réponse sur la douleur. */
export const nextAsk = (f: string, l: string): boolean => !!NEXT[l] && rx(`^(?:${NEXT[l]})$`).test(f.trim());

/** « Mir ist heute total schlecht » : ce qui peut se glisser entre les deux. « Nicht » et « kein » n'y sont pas. */
export const ILLDE = '(?:(?:so|total|heute|gerade|jetzt|immer|immernoch|noch|oft|schon|wieder|sehr|richtig|echt|voll|super|mega|extrem|etwas|leicht|ziemlich|bisschen|ein|auch|nur|standig|dauernd|manchmal|plotzlich|irgendwie|einfach|morgens|abends|nachts|morgen|abend|fruh|den|ganzen|tag|seit|gestern|es) ){0,5}';

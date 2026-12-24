// Le ton d'une phrase : ce que les mots seuls ne disent pas (0.118).
/** Émojis gais ou neutres : ils ne changent pas le sens. Tous les autres (larmes, colère, cœur brisé…) font lire la phrase en entier. */
const EASY = new Set([...'😊🙂😀😄😁😃😆😅😂🤣😉😌😎🥰😍😘😋🤗🥳🤩🤔😴❤💕💖💗💓🩷💜🖤🤍👍👌🙌👏🙏🙋💪✌🎉🎊✨🌸🌞☀⭐🍷🍺🍻🥂🍹🍸🍾🍫🍩🍕☕✅📅🩸💊💉🌡🤰👶🍼🧘🏃🚲🏳🌈⚧♀♂👩👨🧑⚕💦']);
/** Un signe de détresse que les mots ne montrent pas : smiley triste (dans les deux sens), émoji qui n'est ni gai ni neutre, autre alphabet. */
export const sad = (q: string): boolean => (q.match(/💊|💉/gu) || []).length > 1 || /🏳(?!\ufe0f?\u200d[🌈⚧])/u.test(q) || /[:;=]\s?['’´`",]?\s?-?[([{/\\|<]|[)\]}/\\|]-?['’´`",]?[:;=]|T_T|;[-_];|<\/3|>\s?[_.]?\s?<|[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(q) || [...q].some((c) => /\p{Extended_Pictographic}/u.test(c) && !/[0-9#*©®™]/.test(c) && !EASY.has(c));
/** Rien que des lettres, des chiffres, une ponctuation simple et des émojis gais ou neutres : la seule écriture qu'une réponse courte peut suivre. « ça va... » n'en est pas une. */
export const plainTone = (q: string): boolean => !sad(q) && !/\.\s?\.|…/.test(q) && /^[\p{Script=Latin}\p{M}\p{N}\s,.!?'’«»¿¡\-\p{Extended_Pictographic}\u200d\ufe0f\u{1F3FB}-\u{1F3FF}]*$/u.test(q);

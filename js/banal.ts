// Des phrases banales que le calcul appris prenait pour une détresse ou une violence (0.147) : « i want to track my cycle », « des poils au menton », « j'ai des pertes marron ».
// La règle de everyday.ts : TOUTE la phrase est faite de ces mots, et un des mots du sujet y est. Un mot de plus (« … if anyone cares », « i hate my body »), et l'aide garde la main. Les règles écrites, elles, parlent toujours.
import { S } from './app.ts';
import { addDays, today } from './core.ts';
import { getLang } from './i18n.ts';

interface Set1 { need: string; words: string; /** Après une naissance ou une perte, l'épuisement garde sa carte. */ tired?: boolean }
const SETS: Record<string, Set1[]> = {
  en: [
    { need: 'gp|doctor|nurse|midwife|gynecologist|ovulating|ovulate|ovulation|cycle|cycles|period|periods|pcos|data|password|passcode|language|cup|pads|tampons|report|weight|spots|acne|appointment|fertile|window|symptoms|app|clue|flo|mood',
      words: 'i d like would want to wanna know if when what how im i m am is are ovulating ovulation ovulate talk speak to my gp doctor nurse midwife gynecologist track log see check understand change import export cycle cycles period periods pcos data from flo clue password passcode language app buy a the some cup pads tampons menstrual next due about fertile window mood symptoms book an appointment report weight spots acne month today please' },
    { need: 'exhausted', tired: true, words: 'i m am feel feeling so very really a bit exhausted today tonight morning evening after work with because of from my period cramps' },
    { need: 'hair|hairs', words: 'hair hairs on my chin upper lip face chest belly neck and i ve have got get some a few dark thick coarse more facial growing the' },
  ],
  fr: [{ need: 'epuisee?', tired: true, words: 'je suis me sens tres trop vraiment un peu completement tellement epuisee epuise aujourd hui ce soir matin midi apres le travail la journee avec a cause de par mes les regles crampes' }, { need: 'pertes?', words: 'j ai eu des une la perte pertes marron marrons brune brunes rose rosees rosee blanche blanches transparentes un peu de aujourd hui ce matin soir hier depuis' }],
  es: [{ need: 'alma', tired: true, words: 'no puedo con mi alma hoy de cansancio' }, { need: 'polvo|reventad[ao]', tired: true, words: 'estoy hecha hecho polvo reventada reventado hoy de cansancio' }],
  de: [{ need: 'erschopft', tired: true, words: 'ich bin fuhle mich sehr so total ein bisschen erschopft heute abend morgen nach der arbeit wegen meiner mit periode krampfe' }],
};
/** f : la phrase sans accents. */
export function banalSaid(f: string): boolean {
  const w = f.replace(/(?<![a-z])this (?=(?:morning|evening|month)(?![a-z]))|(?<=(?<![a-z])know )more |(?<![a-z])lose (?=weight(?![a-z]))/g, '').replace(/(?<![a-z])(?:stop|get rid of) (?:having |getting )?(?=(?:spots|acne)(?![a-z]))/g, ' ').trim().split(/ +/);
  const p = S.state.profile, hard = p.mode === 'postpartum' || p.mode === 'pregnancy' || !!S.a?.ptest || !!S.a?.lossAt || (!!p.birth && p.birth > addDays(today(), -365));
  return (SETS[getLang()] || []).some((s) => { if (s.tired && hard) return false; const ok = new Set(s.words.split(' ')), need = new RegExp(`^(?:${s.need})$`); return w.length > 1 && w.some((x) => need.test(x)) && w.every((x) => ok.has(x)); });
}

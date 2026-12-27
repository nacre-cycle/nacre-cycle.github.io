// Les perles de saisie (0.106, sculptées depuis la 0.157) : un visage par humeur, un dessin par symptôme, une couleur par famille. Faites pour Nacre.
// Le dessin ne porte jamais le sens à lui seul : le mot est toujours écrit dessous (lecteurs d'écran, daltonisme).
import { esc } from './core.ts';

/** Le rendu 3D de chaque dessin (docs/refonte/3d/perles) : visages en billes, symptômes en galets, mats. */
const img = (k: string) => new URL(`../img/p/${k}.webp`, import.meta.url).href;

type Tint = 'rose' | 'red' | 'peach' | 'gold' | 'mint' | 'blue' | 'lilac' | 'grey';
/** La famille de chaque perle, par couleur. Un nom ajouté ici demande son image dans img/p. */
const BY: Record<string, string> = {
  mint: 'calm nausea vomit',
  gold: 'happy motivated irritable bloating digestive gas heartburn constipation diarrhea cravings appetite noappetite lv-e1 lv-e2 lv-e3',
  peach: 'energetic social restless acne oilyskin dryskin itchskin hairloss hair swelling',
  lilac: 'confident sensitive swings fatigue sleepy insomnia dreams brainfog dizziness palpit clumsy',
  rose: 'loving cramps headache migraine backache breasts spotting_pain pelvic neck joints muscles legs',
  red: 'angry overwhelmed hotflash fever',
  blue: 'anxious sad lonely dryness vitch vburn vodor peeoften peeburn leaks lv-s1 lv-s2 lv-s3 chills cold',
  grey: 'low guilty unmotivated dark',
};
const G: Record<string, Tint> = Object.fromEntries(Object.entries(BY).flatMap(([c, ks]) => ks.split(' ').map((k) => [k, c as Tint])));
/** Les visages : des billes. Le reste : des galets. */
const FACE = new Set('calm happy energetic confident motivated loving irritable angry anxious sad sensitive low swings overwhelmed restless lonely guilty unmotivated nausea vomit sleepy cold'.split(' '));
/** Une perle, sans son mot : dans le calendrier, les bilans, les listes. */
export const pearl = (k: string, size = 46, cls = '') => {
  const g = G[k], letter = [...k.trim()][0]?.toLocaleUpperCase() || '•';
  return `<span class="prl t-${g ? g + ' im' + (FACE.has(k) ? '' : ' sq') : 'lilac'} ${cls}" style="--s:${size}px" aria-hidden="true">${g ? `<img src="${img(k)}" alt="" decoding="sync" draggable="false">` : `<b>${esc(letter)}</b>`}</span>`;
};
/** Coupe les mots longs entre deux syllabes (trait d'union invisible) : sans dictionnaire, le navigateur coupait « Ballonneme-nts ». */
const V = 'aeiouyàâäáãéèêëíìîïóòôöõúùûüœæ', NEXT = `(?=(?:[bcdfgkpt]r|[bcfgkp]l|ch|sch|qu|gn|ph|th|(?<!c)[hk]|[bcdfgjlmnpqrstvwxz])[${V}])`;
const CUT = new RegExp(`(?<=[${V}]|[${V}][lrnms])${NEXT}|(?=schmerz|beschwerd|schwank|brenn|jucken|druck|verlust|ausfall|losigkeit|wallung|störung|geruch|spannung|schwellung|heaviness|ache)`, 'giu');
export const soft = (s: string, min = 10) => s.replace(min < 10 ? /[\p{L}]{9,}/gu : /[\p{L}]{10,}/gu, (w) => (/schmerz|bauch|beschwerd|schwank|ausfall|losigkeit|wallung|findliche|bodenübung/i.test(w) ? w.replace(/(?=schmerz|bauch|beschwerd|schwank|ausfall|losigkeit|wallung|liche|bodenüb|übung)|(?<=beschwer)(?=den)|(?<=schwan)(?=kungen)/gi, '\u00AD') : w.replace(CUT, (_, i: number) => (i >= 3 && w.length - i >= 4 ? '\u00AD' : ''))));
/** Une perle à toucher : le mot dessous, la perle s'allume quand c'est noté. */
export const pearlBtn = (act: string, k: string, label: string, on: boolean, extra = '', strong = false) =>
  `<button class="pbtn${strong ? ' hi' : ''}" data-a="${act}" data-v="${esc(k)}" ${extra} aria-pressed="${on}">${pearl(k, 50)}<span class="pl">${soft(label, act === 'q-toggle' ? 9 : 10)}</span>${on ? '<i class="ok" aria-hidden="true"></i>' : ''}${strong ? `<span class="hi-b" aria-hidden="true">++</span>` : ''}</button>`;
/** Un niveau (énergie, sommeil) : la valeur enregistrée est le nombre, le dessin est à part. */
export const levelBtn = (f: string, n: number, key: string, label: string, on: boolean) => `<button class="pbtn" data-a="d-num" data-v="${n}" data-f="${f}" aria-pressed="${on}">${pearl(key, 50)}<span class="pl">${soft(label)}</span>${on ? '<i class="ok" aria-hidden="true"></i>' : ''}</button>`;
/** « Tout voir » : la perle vide, au bout de la rangée. */
export const pearlMore = (ic: string, label: string, attrs: string) => `<button class="pbtn more" data-a="open" ${attrs}><span class="prl" style="--s:50px" aria-hidden="true">${ic}</span><span class="pl">${label}</span></button>`;
/** Une perle, son mot et son nombre : ce qui revient le plus. */
export const pearlTop = (k: string, label: string, n: number | string = '') => `<span class="ptop">${pearl(k, 40)}<span class="pl">${soft(label)}</span>${n === '' ? '' : `<b>${n}</b>`}</span>`;
export const tintOf = (k: string): Tint => G[k] ?? 'lilac';
export const hasGlyph = (k: string) => k in G;

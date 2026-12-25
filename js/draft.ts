// Une phrase en cours dans « Dis-le » n'est plus perdue quand Nacre se verrouille (0.155).
// Elle attend en mémoire, chiffrée avec la clé du carnet : rien n'est écrit sur le téléphone, et l'autre carnet ne peut pas la lire. Une heure au plus.
import { S, onLock, render } from './app.ts';
import { careOf, netLine } from './care.ts';
import * as store from './store.ts';

const KEEP = 3_600_000;
let box: Promise<{ iv: string; ct: string }> | null = null, at = 0;
/** Seulement s'il reste un geste à faire (noter, garder en note, créer le rappel) : une question déjà répondue ne revient pas. Et jamais une phrase de violence ou de détresse, ou qui affiche une ligne d'écoute : quelqu'un d'autre pourrait la lire. */
export const toKeep = (q: string, html: string): boolean => /data-a="say-(?:save|asnote|hit|plan)"/.test(html) && !html.includes('care-tel') && !html.includes(netLine('v')) && !html.includes(netLine('d')) && !careOf(q).some((k: string) => k === 'violence' || k === 'distress');
onLock(() => {
  const sh = S.sheets.filter((x) => x.type === 'say').pop(), q = String(sh?.q || '');
  if (!q.trim()) return;
  box = null; if (!sh!.keep) return; // dit par l'écran, au dernier affichage
  box = store.sealText(q); at = Date.now(); box?.catch(() => {});
});
/** « Dis-le » s'ouvre vide : la phrase laissée revient dans le champ, une seule fois. */
export function giveBack(sh: any): void {
  const b = box, age = Date.now() - at;
  if (!b) return;
  if (age < 0 || age > KEEP) { box = null; return; }
  b.then(store.openSealed).then((q) => { if (!q || sh.q || S.locked || S.sheets[S.sheets.length - 1] !== sh) return; box = null; sh.q = q; render(); }).catch(() => {});
}

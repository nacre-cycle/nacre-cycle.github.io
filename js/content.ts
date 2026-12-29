// Contenu long de Nacre (0.99) : articles, parcours, histoires du jour, grossesse, quiz, lexique.
// Un dossier par langue (js/content/<langue>/), chargé à la demande après le premier affichage ; le service worker garde tout hors ligne.
// Petit balisage, pour écrire et traduire sans HTML :
//   ## Titre        - élément de liste        ! phrase d'urgence (encadré rouge)        > bon à savoir (encadré doux)
//   **gras**        [[page|texte]] lien vers un article        [[@fiche|texte]] lien vers un outil de Nacre
import { esc } from './core.ts';
import { getLang, t } from './i18n.ts';

export interface Art { t: string; s: string; b: string }
export type Arts = Record<string, Art>;
export interface Content {
  arts: Arts;
  /** Autres contenus, ajoutés par les écrans qui s'en servent. */
  [k: string]: any;
}
const LOAD: Record<string, () => Promise<{ default: Content }>> = {
  fr: () => import('./content/fr/index.ts'), en: () => import('./content/en/index.ts'), es: () => import('./content/es/index.ts'),
  pt: () => import('./content/pt/index.ts'), de: () => import('./content/de/index.ts'), it: () => import('./content/it/index.ts'),
};
const got: Record<string, Content> = {}, wait: Record<string, Promise<void>> = {};
export type Src = [string, string];
let SRC: Record<string, Src[]> = {};
/** Sources propres à un pays, pour les règles adaptées dans chaque langue. */
const XSRC: Record<string, () => Promise<{ default: Record<string, Src[]> }>> = {
  en: () => import('./content/src/x_en.ts'), es: () => import('./content/src/x_es.ts'), pt: () => import('./content/src/x_pt.ts'), de: () => import('./content/src/x_de.ts'), it: () => import('./content/src/x_it.ts'),
};
const own: Record<string, Record<string, Src[]>> = {};
/** Charge le contenu d'une langue. tests/content.js garantit que chaque langue a tout ; ce qui manquerait ne s'affiche pas. */
export function loadContent(l: string): Promise<void> {
  if (got[l] || !LOAD[l]) return Promise.resolve();
  return (wait[l] ||= Promise.all([LOAD[l](), import('./content/src/index.ts'), XSRC[l]?.()]).then(([m, s, x]) => { got[l] = m.default; SRC = s.default; own[l] = x?.default || {}; }).catch(() => {}).finally(() => { delete wait[l]; }));
}
/** Contenu de la langue affichée, ou null tant qu'il n'est pas chargé. */
export const content = (): Content | null => got[getLang()] || null;
export const sourcesOf = (k: string): Src[] => { const x = own[getLang()]?.[k] || []; return [...x, ...(SRC[k] || []).filter(([, u]) => !x.some(([, v]) => v === u))]; };
/** Bloc « Sources et date » d'un contenu, ou rien. */
export const srcHtml = (k: string, only?: RegExp) => { const s = sourcesOf(k).filter(([, u]) => !only || only.test(u)); return s.length ? `<details class="srcs"><summary>${t('Sources et date')}</summary><ul>${s.map(([l, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(l)}</a></li>`).join('')}</ul></details>` : ''; };
/** Fiches qui ne disent rien de juste sans leur contenu : tant qu'il charge, on le dit, au lieu d'une liste vide. */
const NEED = new Set(['quiz', 'words', 'point', 'food', 'bag', 'birthplan', 'prevention', 'pregweek', 'after', 'path', 'pstep', 'story', 'loss', 'first']);
export const waiting = (type: string) => (NEED.has(type) && !content()
  ? `<h2>${t('Un instant')}</h2><p class="muted">${t('Nacre ouvre ce contenu. S\'il ne s\'affiche pas, ferme l\'app et rouvre-la.')}</p><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>` : '');
let onReady: (() => void) | null = null;
export const onContent = (f: () => void) => { onReady = f; };
/** À chaque affichage : si la langue a changé, charger son contenu puis redessiner. */
export function ensureContent() {
  const l = getLang();
  if (!got[l] && !wait[l]) loadContent(l).then(() => { if (got[l] && getLang() === l) onReady?.(); });
}

/** Typographie : espaces insécables du français (comme t()). */
export const typo = (s: string) => (getLang() === 'fr' ? s.replace(/« /g, '«\u00a0').replace(/ ([»:;?!%])/g, '\u00a0$1') : s);
const inline = (s: string) => typo(esc(s))
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  .replace(/([?!]\]\])\./g, '$1') // « … à risque ? » finit déjà la phrase (0.167)
  .replace(/\[\[@([\w:.-]+)\|(.+?)\]\]/g, (_, k, x) => { const [sh, page] = k.split(':'); return `<button class="link" data-a="open" data-sheet="${sh}"${page ? ` data-page="${page}"` : ''}>${x}</button>`; })
  .replace(/\[\[([\w-]+)\|(.+?)\]\]/g, '<button class="link" data-a="art-open" data-page="$1">$2</button>')
  .replace(/(?<![\d.,/+-])(0 ?800 08 11 11|3919|3114|3018|112|192|999|911)(?![\d.,/-]*\d|\s?(?:g|cm|kg|ml|€|%)(?![a-z]))/g, (n) => `<a class="tel" href="tel:${n.replace(/ /g, '')}">${n}</a>`)
  .replace(/(?<=(?:appelle|Appelle|au|appeler) (?:le )?)15(?= (?:ou|sans|si|en)|[ .,;:])/g, '<a class="tel" href="tel:15">15</a>');
/** Balisage → HTML sûr (tout est échappé d'abord). */
export function md(src: string): string {
  let out = '', list = false;
  const end = () => { if (list) { out += '</ul>'; list = false; } };
  for (const raw of src.trim().split('\n')) {
    const l = raw.trim();
    if (!l) { end(); continue; }
    if (l.startsWith('- ')) { if (!list) { out += '<ul>'; list = true; } out += `<li>${inline(l.slice(2))}</li>`; continue; }
    end();
    if (l.startsWith('## ')) out += `<h3>${inline(l.slice(3))}</h3>`;
    else if (l.startsWith('! ')) out += `<p class="call urg">${inline(l.slice(2))}</p>`;
    else if (l.startsWith('> ')) out += `<p class="call tip">${inline(l.slice(2))}</p>`;
    else out += `<p>${inline(l)}</p>`;
  }
  end();
  return out;
}
/** Une ligne de texte avec gras et liens, sans paragraphe. */
export const mdLine = (s: string) => inline(s);

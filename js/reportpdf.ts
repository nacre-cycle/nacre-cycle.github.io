// Rapport en PDF (0.76) : relit le rapport déjà affiché (une seule source) et le met en page avec js/pdf.ts.
// Les dessins (silhouette, courbes) deviennent des images. Tout se passe sur le téléphone ; le partage est le geste de la personne.
import { S, toast } from './app.ts';
import { today } from './core.ts';
import { getLang, t, fmtShort } from './i18n.ts';
import { makePdf, type Block, type Run } from './pdf.ts';
import { reportHtml } from './info.ts';
import { shareFile } from './tools.ts';
import { loadContent } from './content.ts';

const PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-weight', 'text-anchor'];
/** Dessine un ou deux SVG côte à côte sur fond blanc, en JPEG. */
async function raster(svgs: SVGElement[], names: string[], scale: number): Promise<{ data: Uint8Array; w: number; h: number } | null> {
  const boxes = svgs.map((s) => (s.getAttribute('viewBox') || '0 0 300 150').split(' ').map(Number));
  const gap = 16, cap = names.length ? 14 : 0;
  const w = Math.round((boxes.reduce((p, b) => p + b[2], 0) + gap * (svgs.length - 1)) * scale), h = Math.round((Math.max(...boxes.map((b) => b[3])) + cap) * scale);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
  let x = 0;
  for (let i = 0; i < svgs.length; i++) {
    const [, , bw, bh] = boxes[i];
    const src = svgs[i], copy = src.cloneNode(true) as SVGElement;
    const a = [src, ...src.querySelectorAll('*')], b = [copy, ...copy.querySelectorAll('*')];
    a.forEach((el, k) => { const cs = getComputedStyle(el); b[k].setAttribute('style', PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';') + ';font-family:Helvetica,Arial,sans-serif'); });
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', String(bw * scale)); copy.setAttribute('height', String(bh * scale));
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
    try { await img.decode(); } catch { return null; }
    c.drawImage(img, x, 0, bw * scale, bh * scale);
    if (names[i]) { c.fillStyle = '#5A5266'; c.font = `${10 * scale}px Helvetica, Arial, sans-serif`; c.textAlign = 'center'; c.fillText(names[i], x + (bw * scale) / 2, (bh + 11) * scale); }
    x += (bw + gap) * scale;
  }
  const blob: Blob | null = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9));
  return blob ? { data: new Uint8Array(await blob.arrayBuffer()), w, h } : null;
}
const runs = (el: Element): Run[] => {
  const out: Run[] = [];
  const walk = (n: Node, b: boolean) => { if (n.nodeType === 3) out.push({ x: n.textContent!.replace(/\s*\n\s*/g, ' '), b }); else if (n instanceof Element && !n.matches('svg, .bodies')) n.childNodes.forEach((x) => walk(x, b || n.matches('b, strong'))); };
  walk(el, false);
  return out;
};

export async function reportPdf(): Promise<Uint8Array> {
  await loadContent(getLang());
  // Rendu hors écran, en couleurs claires, le temps de lire la mise en forme des dessins.
  const box = document.createElement('div');
  box.id = 'pdfsrc'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = reportHtml();
  document.body.appendChild(box);
  try {
    const blocks: Block[] = [];
    const visit = async (el: Element): Promise<void> => {
      const tag = el.tagName.toLowerCase(), txt = (el.textContent || '').trim();
      if (tag === 'h1' || tag === 'h2') blocks.push({ k: tag, x: txt });
      else if (tag === 'table') blocks.push({ k: 'table', head: [...el.querySelectorAll('thead th')].map((x) => x.textContent!.trim()), rows: [...el.querySelectorAll('tbody tr')].map((r) => [...r.children].map((x) => x.textContent!.trim())).filter((r) => r.length > 1) });
      else if (tag === 'ul') for (const li of el.children) blocks.push({ k: 'li', runs: runs(li) });
      else if (el.matches('.bodies')) { const r = await raster([...el.querySelectorAll('svg')], [...el.querySelectorAll('figcaption')].map((x) => x.textContent!), 3); if (r) blocks.push({ k: 'img', ...r, maxW: 190 }); }
      else if (tag === 'svg') { const r = await raster([el as SVGElement], [], 3); if (r) blocks.push({ k: 'img', ...r, maxW: 470 }); }
      else if (tag === 'p') { if (txt) blocks.push({ k: 'p', runs: runs(el), small: el.classList.contains('small') || (el as HTMLElement).style.fontSize === '9pt' }); }
      else if ([...el.children].some((c) => c.matches('h2, p, table, ul, svg, div, .bodies'))) for (const c of [...el.children]) await visit(c);
      else if (txt) blocks.push({ k: 'p', runs: runs(el), small: true });
    };
    for (const el of [...box.children]) await visit(el);
    const title = t('Résumé du cycle menstruel');
    return makePdf(blocks.filter((b) => b.k !== 'table' || b.rows.length), { title, foot: `${title} · ${fmtShort(today())} · {p}/{n}`, lang: getLang() });
  } finally { box.remove(); }
}
let busy = false;
export async function sharePdf() {
  if (busy) return;
  busy = true;
  try { await shareFile(`${S.state.settings.discreet ? 'rapport' : 'rapport-cycle'}-${today()}.pdf`, 'application/pdf', (await reportPdf()) as BlobPart); }
  catch { toast(t('Le PDF n\'a pas pu être créé. Essaie « Imprimer ».')); }
  finally { busy = false; }
}

// Générateur de PDF maison (0.76) : texte, titres, listes, tableaux, images JPEG. Pur, testé par tests/run.js.
// Polices standard du format (Helvetica), donc rien à embarquer ; écriture en Windows-1252 (couvre les 6 langues de l'app).
export interface Run { x: string; b?: boolean }
export type Block =
  | { k: 'h1' | 'h2'; x: string }
  | { k: 'p' | 'li'; runs: Run[]; small?: boolean }
  | { k: 'table'; head: string[]; rows: string[][] }
  | { k: 'img'; data: Uint8Array; w: number; h: number; maxW: number }; // pixels, puis largeur voulue en points

const W = 595.28, H = 841.89, MX = 48, TOP = 52, BOTTOM = 56, CW = W - 2 * MX;
const REG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
/** Largeurs des signes hors ASCII (sinon : largeur de la lettre sans accent). */
const EXTRA: Record<string, [number, number]> = { '«': [556, 556], '»': [556, 556], 'œ': [944, 944], 'Œ': [1000, 1000], 'æ': [889, 889], 'Æ': [1000, 1000], '·': [278, 278], '–': [556, 556], '—': [1000, 1000], '…': [1000, 1000], '•': [350, 350], '’': [222, 278], '‘': [222, 278], '“': [333, 500], '”': [333, 500], '„': [333, 500], '°': [400, 400], 'ß': [611, 611], '€': [556, 556], '\u00a0': [278, 278], '×': [584, 584], '±': [584, 584], '¿': [611, 611], '¡': [333, 333], 'ª': [370, 370], 'º': [365, 365], '²': [333, 333], '³': [333, 333] };
/** Caractères Windows-1252 entre 0x80 et 0x9F. */
const CP: Record<string, number> = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, 'Š': 0x8a, 'Œ': 0x8c, 'Ž': 0x8e, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '™': 0x99, 'š': 0x9a, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f };

/** Remplace ce que la police ne sait pas écrire (émojis retirés, signes proches sinon « ? »). */
export function clean(s: string): string {
  return [...s.normalize('NFC').replace(/[\u202f\u2009\u2007]/g, '\u00a0').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/≈/g, '~').replace(/→/g, '->').replace(/[−‑]/g, '-').replace(/✓/g, 'x').replace(/[\t\r\n]+/g, ' ')]
    .map((c) => { const n = c.codePointAt(0)!; return (n >= 32 && n < 127) || (n >= 0xa0 && n <= 0xff) || CP[c] ? c : n > 0x2190 || n === 0x200d || (n >= 0xfe00 && n <= 0xfe0f) ? '' : '?'; }).join('');
}
const code = (c: string) => CP[c] ?? c.charCodeAt(0);
export function width(s: string, size: number, bold = false): number {
  let w = 0;
  for (const c of s) {
    const e = EXTRA[c];
    const n = (c.charCodeAt(0) < 127 ? c : c.normalize('NFD')).charCodeAt(0) - 32;
    w += e ? e[bold ? 1 : 0] : (bold ? BOLD : REG)[n] ?? 556;
  }
  return (w * size) / 1000;
}
const lit = (s: string) => { let o = ''; for (const c of s) { const n = code(c); o += n === 40 || n === 41 || n === 92 ? '\\' + c : String.fromCharCode(n); } return `(${o})`; };

/** Coupe des morceaux de texte (gras ou non) en lignes de largeur `max`. */
export function wrap(runs: Run[], size: number, max: number): Run[][] {
  max = Math.max(max, size * 1.2); // jamais plus étroit qu'une lettre
  const lines: Run[][] = [[]];
  let w = 0;
  const put = (x: string, b?: boolean) => { const l = lines[lines.length - 1], p = l[l.length - 1]; if (p && !!p.b === !!b) p.x += x; else l.push({ x, b }); };
  for (const r of runs) for (let word of clean(r.x).split(/( +)/)) {
    if (!word) continue;
    const space = /^ +$/.test(word);
    if (space) word = ' ';
    let ww = width(word, size, r.b);
    if (space) { if (w) { put(' ', r.b); w += ww; } continue; }
    if (w + ww > max && w) { lines.push([]); w = 0; }
    while (ww > max && word.length > 1) { // mot plus long que la ligne : coupé
      let n = word.length; while (n > 1 && width(word.slice(0, n), size, r.b) > max) n--;
      put(word.slice(0, n), r.b); lines.push([]); word = word.slice(n); ww = width(word, size, r.b);
    }
    put(word, r.b); w += ww;
  }
  return lines.map((l) => { const e = l[l.length - 1]; if (e) e.x = e.x.trimEnd(); return l.filter((r) => r.x); });
}

/** Fabrique le fichier. `foot` : texte en bas de chaque page ({p} page, {n} total). */
export function makePdf(blocks: Block[], opts: { title: string; foot: string; lang: string }): Uint8Array {
  const pages: string[] = [''];
  const imgs: Extract<Block, { k: 'img' }>[] = [];
  let y = H - TOP;
  const out = (s: string) => { pages[pages.length - 1] += s + '\n'; };
  const page = () => { pages.push(''); y = H - TOP; };
  const need = (h: number) => { if (y - h < BOTTOM && y < H - TOP) page(); };
  const f = (n: number) => String(Math.round(n * 100) / 100);
  const line = (l: Run[], x: number, size: number, color: string) => {
    let s = `BT ${color} rg 1 0 0 1 ${f(x)} ${f(y)} Tm `;
    for (const r of l) s += `/${r.b ? 'B' : 'R'} ${size} Tf ${lit(r.x)} Tj `;
    out(s + 'ET');
  };
  const INK = '0.16 0.14 0.19', SOFT = '0.42 0.38 0.46', ROSE = '0.81 0.4 0.52';
  blocks.forEach((b, i) => {
    if (b.k === 'h1') {
      for (const l of wrap([{ x: b.x, b: true }], 19, CW)) { need(26); y -= 19; line(l, MX, 19, INK); y -= 6; }
      y -= 3; out(`${ROSE} rg ${MX} ${f(y)} 44 2.5 re f`); y -= 13;
    } else if (b.k === 'h2') {
      // Un titre ne reste jamais seul en bas de page.
      const nx = blocks[i + 1];
      need(34 + (nx?.k === 'img' ? Math.min(nx.maxW, CW) * (nx.h / nx.w) : nx?.k === 'table' ? 40 : 14));
      y -= 10;
      for (const l of wrap([{ x: b.x, b: true }], 12.5, CW)) { y -= 12.5; line(l, MX, 12.5, INK); y -= 4; }
      y -= 2;
    } else if (b.k === 'p' || b.k === 'li') {
      const size = b.small ? 8.5 : 10, lh = size * 1.42, x = b.k === 'li' ? MX + 12 : MX;
      wrap(b.runs, size, W - MX - x).forEach((l, n) => { need(lh); y -= size; if (b.k === 'li' && !n) { const keep = y; line([{ x: '•' }], MX + 2, size, ROSE); y = keep; } line(l, x, size, b.small ? SOFT : INK); y -= lh - size; });
      y -= b.k === 'li' ? 1.5 : 4;
    } else if (b.k === 'img') {
      const w = Math.min(b.maxW, CW), h = w * (b.h / b.w);
      need(h + 8); y -= h;
      imgs.push(b);
      out(`q ${f(w)} 0 0 ${f(h)} ${MX} ${f(y)} cm /I${imgs.length} Do Q`);
      y -= 8;
    } else if (b.k === 'table') {
      const n = b.head.length, size = 8.5, pad = 4, lh = 11.5;
      // Largeurs : au plus juste pour les colonnes courtes, le reste partagé entre les longues.
      const want = b.head.map((h, c) => Math.max(width(clean(h), size, true), ...b.rows.map((r) => width(clean(r[c] || ''), size))) + 2 * pad + 1);
      const least = b.head.map((h, c) => Math.max(...[h, ...b.rows.map((r) => r[c] || '')].flatMap((x) => clean(x).split(' ')).map((wd) => width(wd, size, true))) + 2 * pad + 1);
      let ws = [...want];
      const sum = (xs: number[]) => xs.reduce((p, q) => p + q, 0);
      if (sum(want) > CW) { const spare = Math.max(0, CW - sum(least)), extra = want.map((v, c) => v - least[c]), tot = sum(extra) || 1; ws = least.map((v, c) => v + (extra[c] / tot) * spare); if (sum(ws) > CW) ws = ws.map((v) => (v * CW) / sum(ws)); }
      else ws = want.map((v) => v + (CW - sum(want)) / n);
      const row = (cells: string[], head: boolean) => {
        const ls = cells.map((x, c) => wrap([{ x, b: head }], size, ws[c] - 2 * pad)), h = Math.max(1, ...ls.map((l) => l.length)) * lh + 2 * pad - 2;
        if (y - h < BOTTOM) { page(); if (!head) row(b.head, true); }
        if (head) out(`0.96 0.92 0.94 rg ${MX} ${f(y - h)} ${f(CW)} ${f(h)} re f`);
        out(`0.86 0.83 0.87 RG 0.6 w ${MX} ${f(y - h)} m ${f(MX + CW)} ${f(y - h)} l S`);
        const y0 = y; let x = MX;
        ls.forEach((l, c) => { y = y0 - pad - size + 1; for (const t of l) { line(t, x + pad, size, INK); y -= lh; } x += ws[c]; });
        y = y0 - h;
      };
      need(2 * lh + 16); row(b.head, true); b.rows.forEach((r) => row(r, false)); y -= 8;
    }
  });
  const N = pages.length;
  pages.forEach((_, i) => { const x = clean(opts.foot.replace('{p}', String(i + 1)).replace('{n}', String(N))); pages[i] += `BT ${SOFT} rg /R 8 Tf 1 0 0 1 ${f((W - width(x, 8)) / 2)} 30 Tm ${lit(x)} Tj ET\n`; });

  // Objets : 1 catalogue, 2 pages, 3-4 polices, 5 infos, puis images, puis page + contenu.
  const chunks: Uint8Array[] = []; const at: number[] = []; let size = 0;
  const bytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
  const push = (x: string | Uint8Array) => { const u = typeof x === 'string' ? bytes(x) : x; chunks.push(u); size += u.length; };
  const obj = (id: number, ...body: (string | Uint8Array)[]) => { at[id] = size; push(`${id} 0 obj\n`); body.forEach(push); push('\nendobj\n'); };
  const img0 = 6, page0 = img0 + imgs.length;
  push('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  const u16 = (s: string) => '<FEFF' + [...s].map((c) => c.length === 1 ? c.charCodeAt(0).toString(16).padStart(4, '0') : '').join('').toUpperCase() + '>';
  obj(1, `<< /Type /Catalog /Pages 2 0 R /Lang (${opts.lang}) /ViewerPreferences << /DisplayDocTitle true >> >>`);
  obj(2, `<< /Type /Pages /Count ${N} /Kids [${pages.map((_, i) => `${page0 + 2 * i} 0 R`).join(' ')}] >>`);
  obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  obj(5, `<< /Title ${u16(opts.title)} >>`); // ni nom, ni logiciel, ni date de création
  imgs.forEach((g, i) => obj(img0 + i, `<< /Type /XObject /Subtype /Image /Width ${g.w} /Height ${g.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${g.data.length} >>\nstream\n`, g.data, '\nendstream'));
  const res = `/Resources << /Font << /R 3 0 R /B 4 0 R >>${imgs.length ? ` /XObject << ${imgs.map((_, i) => `/I${i + 1} ${img0 + i} 0 R`).join(' ')} >>` : ''} >>`;
  pages.forEach((c, i) => {
    obj(page0 + 2 * i, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] ${res} /Contents ${page0 + 2 * i + 1} 0 R >>`);
    obj(page0 + 2 * i + 1, `<< /Length ${bytes(c).length} >>\nstream\n`, c, 'endstream');
  });
  const count = page0 + 2 * N, x0 = size;
  push(`xref\n0 ${count}\n0000000000 65535 f \n` + Array.from({ length: count - 1 }, (_, i) => `${String(at[i + 1]).padStart(10, '0')} 00000 n \n`).join('') + `trailer\n<< /Size ${count} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x0}\n%%EOF\n`);
  const all = new Uint8Array(size); let o = 0;
  for (const c of chunks) { all.set(c, o); o += c.length; }
  return all;
}

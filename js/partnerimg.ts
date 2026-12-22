// Image « mes 3 prochains mois » à envoyer à un ou une partenaire (0.61). Dessinée sur l'appareil (canvas),
// jamais envoyée par Nacre : c'est la personne qui la partage. Mêmes règles d'honnêteté que le calendrier :
// « règles possibles » (fourchette de prévision) et fenêtre fertile seulement si elle est cochée.
import { addDays, today } from './core.ts';
import { t, fmtMonth, getLang } from './i18n.ts';
import type { Analysis } from './cycles.ts';

const W = 1080, PAD = 72, COLW = (W - 2 * PAD) / 7, ROWH = 74;
const inW = (d: string, w: { from: string; to: string } | null | undefined) => !!w && d >= w.from && d <= w.to;

export function partnerWindows(a: Analysis, fert: boolean) {
  const per = a.next ? [a.next, ...a.upcoming] : [];
  const fw: { from: string; to: string }[] = [];
  if (fert && a.fertile) for (let k = 0; k <= 3; k++) fw.push({ from: addDays(a.fertile.from, k * a.len), to: addDays(a.fertile.to, k * a.len) });
  return { per, fw };
}

export async function partnerImage(a: Analysis, fert: boolean, discreet: boolean): Promise<Blob> {
  const T = today();
  const { per, fw } = partnerWindows(a, fert);
  const months: string[] = [];
  for (let k = 0; k < 3; k++) { const d = new Date(Number(T.slice(0, 4)), Number(T.slice(5, 7)) - 1 + k, 1); months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`); }
  const rowsOf = (m: string) => { const d = new Date(m + 'T12:00'); const off = (d.getDay() + 6) % 7; const n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return Math.ceil((off + n) / 7); };
  const H = 250 + months.reduce((s, m) => s + 92 + rowsOf(m) * ROWH + 10 + 36, 0) + (fw.length ? 190 : 140);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!;
  try { await document.fonts.load('600 40px Sora'); } catch {}
  const F = (w: number, px: number) => `${w} ${px}px Sora, system-ui, sans-serif`;
  // Fond nacré doux
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#FBF3F5'); bg.addColorStop(0.5, '#F6F3F1'); bg.addColorStop(1, '#F1EEFA');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2A2530'; g.font = F(700, 54); g.textBaseline = 'alphabetic';
  g.fillText(t('Mes 3 prochains mois'), PAD, 130);
  g.fillStyle = '#4F4858'; g.font = F(400, 30);
  g.fillText(t('Prévisions estimées, elles peuvent bouger.'), PAD, 180);
  const wd = new Intl.DateTimeFormat(getLang(), { weekday: 'narrow' });
  let y = 250;
  for (const m of months) {
    // Carte du mois
    const rows = rowsOf(m), ch = 92 + rows * ROWH + 10;
    g.fillStyle = 'rgba(255,255,255,.78)'; rr(g, PAD - 24, y - 20, W - 2 * PAD + 48, ch, 36); g.fill();
    g.fillStyle = '#2A2530'; g.font = F(600, 36); g.fillText(fmtMonth(m), PAD, y + 30);
    g.fillStyle = '#6B6276'; g.font = F(500, 24); g.textAlign = 'center';
    for (let i = 0; i < 7; i++) g.fillText(wd.format(new Date(2024, 0, 1 + i)).toUpperCase(), PAD + COLW * (i + 0.5), y + 74);
    const first = new Date(m + 'T12:00'), off = (first.getDay() + 6) % 7, n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    for (let k = 0; k < n; k++) {
      const d = addDays(m, k), col = (off + k) % 7, row = Math.floor((off + k) / 7);
      const cx = PAD + COLW * (col + 0.5), cy = y + 92 + row * ROWH + ROWH / 2 - 6, r = 29;
      const p = d >= T && per.some((w) => inW(d, w)), f = d >= T && fw.some((w) => inW(d, w));
      if (f) { g.fillStyle = 'rgba(143,118,218,.20)'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
      if (p) { g.fillStyle = 'rgba(207,101,133,.16)'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = '#CF6585'; g.lineWidth = 3; g.setLineDash([7, 6]); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.setLineDash([]); }
      if (d === T) { g.strokeStyle = '#2A2530'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r + 4, 0, 7); g.stroke(); }
      g.fillStyle = d < T ? '#9A90A6' : '#2A2530'; g.font = F(d === T ? 700 : 500, 28);
      g.fillText(String(k + 1), cx, cy + 10);
    }
    g.textAlign = 'left';
    y += ch + 36;
  }
  // Légende
  const leg = (x: number, label: string, kind: 'p' | 'f') => {
    const cy = y + 16;
    if (kind === 'p') { g.fillStyle = 'rgba(207,101,133,.16)'; g.beginPath(); g.arc(x + 16, cy, 16, 0, 7); g.fill(); g.strokeStyle = '#CF6585'; g.lineWidth = 3; g.setLineDash([5, 4]); g.beginPath(); g.arc(x + 16, cy, 16, 0, 7); g.stroke(); g.setLineDash([]); }
    else { g.fillStyle = 'rgba(143,118,218,.28)'; g.beginPath(); g.arc(x + 16, cy, 16, 0, 7); g.fill(); }
    g.fillStyle = '#2A2530'; g.font = F(500, 28); g.fillText(label, x + 46, cy + 10);
    return x + 46 + g.measureText(label).width + 40;
  };
  let x = leg(PAD, t('Règles possibles'), 'p');
  if (fw.length) { g.font = F(500, 28); if (x + 46 + g.measureText(t('Fenêtre fertile estimée')).width > W - PAD) { y += 56; x = PAD; } leg(x, t('Fenêtre fertile estimée'), 'f'); }
  g.fillStyle = '#6B6276'; g.font = F(400, 24);
  g.fillText(fw.length ? t('Estimation, pas une contraception.') + ' · ' + (discreet ? t('Carnet|discret') : 'Nacre') : (discreet ? t('Carnet|discret') : 'Nacre'), PAD, H - 56);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'));
}

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

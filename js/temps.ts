// Courbe de température détaillée (Nacre+, 0.52.0, nuit du 2026-12-21) : symptothermie.
// Ligne de base (la plus haute des 6 mesures avant la montée), mesures exclues d'un toucher (fièvre, nuit courte),
// glaire et tests d'ovulation sous la courbe, cycles précédents, export en image. La petite courbe reste gratuite.
import { S, on, openSheet, sheetView, commit, render, toast } from './app.ts';
import { addDays, diff, esc, today } from './core.ts';
import { emptyState } from './empty.ts';
import { tempShift } from './cycles.ts';
import { icon } from './icons.ts';
import { t, fmtDM, fmtDMs, fmtNum, fmtShort } from './i18n.ts';
import { mucusLabel } from './labels.ts';
import { isPlus, plusLock } from './plus.ts';
import { shareFile } from './tools.ts';
import { flipTemp, tempAuto, tempOff } from './tempera.ts';
import { lateTest, noRise } from './tempsay.ts';

interface Span { start: string; end: string }
function spans(): Span[] {
  const a = S.a, T = today();
  const out: Span[] = a.cycles.slice(-11).map((c) => ({ start: c.start, end: addDays(c.next, -1) }));
  if (a.lastStart && !out.some((x) => x.start === a.lastStart)) out.push({ start: a.lastStart, end: T });
  return out.reverse(); // le plus récent d'abord
}

const MUCUS_LV: Record<string, number> = { dry: 0, sticky: 1, creamy: 2, watery: 3, eggwhite: 4 };

function chart(sp: Span, forReport = false): { svg: string; info: string; keys: string[] } {
  const s = S.state;
  const len = Math.max(diff(sp.start, sp.end) + 1, 20);
  const pts: { i: number; t: number; d: string; out: boolean }[] = [];
  for (let d = sp.start, i = 0; d <= sp.end; d = addDays(d, 1), i++) { const x = s.days[d]; if (typeof x?.temp === 'number') pts.push({ i, t: x.temp, d, out: tempOff(x) }); }
  const used = pts.filter((p) => !p.out);
  const shift = tempShift(s.days, sp.start, sp.end);
  let cover: number | null = null;
  if (shift) { const before = used.filter((p) => p.d < shift).slice(-6); if (before.length) cover = Math.max(...before.map((p) => p.t)); }
  const W = 340, top = 12, plotH = 150, rows = 34, H = top + plotH + 18 + rows, big = !forReport /* à l'écran, 340 de large s'affiche en 295 : 13 y font 11 px (0.148) */, F = big ? 13 : 9, L = big ? 58 : 34, R = 8;
  const vals = pts.length ? pts.map((p) => p.t) : [36.4, 36.8];
  const lo = Math.floor((Math.min(...vals) - 0.1) * 10) / 10, hi = Math.ceil((Math.max(...vals) + 0.1) * 10) / 10;
  const x = (i: number) => L + (i + 0.5) * ((W - L - R) / len);
  const y = (v: number) => top + plotH - ((v - lo) / Math.max(0.2, hi - lo)) * plotH;
  const cw = (W - L - R) / len;
  let g = '';
  // Bandes des jours de règles.
  for (let d = sp.start, i = 0; d <= sp.end; d = addDays(d, 1), i++) { const f = s.days[d]?.flow; if (f && f !== 'spotting') g += `<rect x="${(L + i * cw).toFixed(1)}" y="${top}" width="${cw.toFixed(1)}" height="${plotH}" fill="var(--rose)" opacity=".14"/>`; }
  // Phase après la montée.
  if (shift) { const i0 = diff(sp.start, shift); g += `<rect x="${(L + i0 * cw).toFixed(1)}" y="${top}" width="${(W - R - L - i0 * cw).toFixed(1)}" height="${plotH}" fill="var(--lilac)" opacity=".07"/>`; }
  // Grille tous les 0,1 °C, étiquettes tous les 0,2 °C.
  for (let v = lo; v <= hi + 1e-9; v = Math.round((v + 0.1) * 10) / 10) {
    const major = Math.round(v * 10) % (big && hi - lo > 2.2 ? 5 : 2) === 0;
    g += `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--line)" stroke-width="${major ? 1 : 0.5}"/>`;
    if (major) g += `<text x="${L - 4}" y="${(y(v) + F / 3).toFixed(1)}" font-size="${F}" fill="var(--ink3)" text-anchor="end">${fmtNum(v)}</text>`;
  }
  // Jours du cycle tous les 5 jours.
  for (let i = 0; i < len; i += 5) g += `<text x="${x(i).toFixed(1)}" y="${top + plotH + (big ? 15 : 12)}" font-size="${F}" fill="var(--ink3)" text-anchor="middle">${i + 1}</text>`;
  // Ligne de base.
  if (cover !== null) g += `<line x1="${L}" x2="${W - R}" y1="${y(cover).toFixed(1)}" y2="${y(cover).toFixed(1)}" stroke="var(--lilac)" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${W - R}" y="${(y(cover) - 4).toFixed(1)}" font-size="${F}" fill="var(--lilac-tx)" text-anchor="end">${t('ligne de base')}</text>`;
  // Courbe (sans les mesures exclues), points, zones de toucher.
  const path = used.map((p, k) => `${k ? 'L' : 'M'}${x(p.i).toFixed(1)},${y(p.t).toFixed(1)}`).join(' ');
  if (used.length > 1) g += `<path d="${path}" fill="none" stroke="var(--rose)" stroke-width="2" stroke-linejoin="round"/>`;
  for (const p of pts) {
    g += p.out
      ? `<circle cx="${x(p.i).toFixed(1)}" cy="${y(p.t).toFixed(1)}" r="3.5" fill="none" stroke="var(--ink3)" stroke-width="1.5"/><line x1="${(x(p.i) - 3).toFixed(1)}" x2="${(x(p.i) + 3).toFixed(1)}" y1="${(y(p.t) - 3).toFixed(1)}" y2="${(y(p.t) + 3).toFixed(1)}" stroke="var(--ink3)"/>`
      : `<circle cx="${x(p.i).toFixed(1)}" cy="${y(p.t).toFixed(1)}" r="3.5" fill="var(--rose)"/>`;
    g += `<circle class="tphit" cx="${x(p.i).toFixed(1)}" cy="${y(p.t).toFixed(1)}" r="11" fill="transparent" data-a="tp-out" data-date="${p.d}"><title>${esc(fmtShort(p.d))} · ${fmtNum(p.t)} °C</title></circle>`;
  }
  // Ligne glaire et ligne tests d'ovulation.
  const ry = top + plotH + 22;
  g += `<text x="${L - 4}" y="${ry + (big ? 9.5 : 7)}" font-size="${big ? F : 8}" fill="var(--ink3)" text-anchor="end">${t('Glaire|courbe')}</text><text x="${L - 4}" y="${ry + (big ? 24.5 : 23)}" font-size="${big ? F : 8}" fill="var(--ink3)" text-anchor="end">${t('Test')}</text>`;
  let nMucus = 0, nLh = 0;
  for (let d = sp.start, i = 0; d <= sp.end; d = addDays(d, 1), i++) {
    const day = s.days[d];
    if (day?.mucus && day.mucus in MUCUS_LV) { nMucus++; const lv = MUCUS_LV[day.mucus]; g += `<rect x="${(x(i) - cw * 0.35).toFixed(1)}" y="${ry}" width="${(cw * 0.7).toFixed(1)}" height="10" rx="2" fill="var(--lilac)" opacity="${(0.15 + lv * 0.21).toFixed(2)}"><title>${esc(mucusLabel(day.mucus))}</title></rect>`; }
    if (day?.lh) { nLh++; g += day.lh === 'pos' ? `<circle cx="${x(i).toFixed(1)}" cy="${ry + 20}" r="4" fill="var(--lilac)"/>` : `<circle cx="${x(i).toFixed(1)}" cy="${ry + 20}" r="3" fill="none" stroke="var(--ink3)"/>`; }
  }
  const svg = `<svg id="tpsvg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${t('Courbe de température détaillée')}" font-family="Sora, system-ui, sans-serif">${g}</svg>`;
  const nOut = pts.filter((p) => p.out).length;
  const said = shift ? '' : noRise(s.days, sp.start, sp.end, used.length, sp.end < today());
  const facts = [
    shift ? t('Montée durable détectée le {d} : ovulation probable vers le {o}.', { d: fmtDM(shift), o: fmtDM(addDays(shift, -1)) }) : said ? said + (forReport ? '' : ` <button class="link" data-a="art-open" data-page="bbt">${t('En savoir plus')}</button>`) : used.length >= 9 ? t('Pas de montée durable visible pour l\'instant.') : t('Mesure chaque matin au réveil, à la même heure : il faut au moins 9 mesures pour voir une montée.'),
    cover !== null ? t('Ligne de base : {v} °C.', { v: fmtNum(cover) }) : '',
    shift ? lateTest(s.days, shift, sp.end) : '',
    tn3(pts.length, nOut),
    pts.some((p) => tempAuto(s.days[p.d])) ? t('Les jours où la fièvre est notée ne comptent pas.') : '',
    nMucus || nLh || forReport ? '' : t('Note ta glaire et tes tests d\'ovulation dans la fiche du jour : ils s\'affichent sous la courbe.'),
  ].filter(Boolean);
  return { svg, keys: [nMucus ? t('Glaire : plus foncé, plus fertile') : '', nLh ? t('Test : rond plein, positif') : ''].filter(Boolean), info: facts.map((f) => `<p class="small" style="margin:6px 0 0">${f}</p>`).join('') };
}
const tn3 = (n: number, out: number) => out === 1 ? t('{n} mesures, dont 1 exclue.', { n }) : out ? t('{n} mesures, dont {o} exclues.', { n, o: out }) : t('{n} mesures.', { n });

sheetView('temps', (sh) => {
  const head = `<h2>${t('Ma courbe de température')}</h2>`;
  if (!isPlus()) return head + `<p class="muted">${t('Ligne de base, mesures exclues, glaire et tests sous la courbe, cycles précédents, export en image.')}</p>` + plusLock(t('Courbe de température détaillée'), t('Pour suivre ta température et ta glaire de près')) + `<button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const list = spans();
  if (!list.length) return head + `${emptyState('temp', t('Pas encore de courbe'), t('Note le début de tes règles et ta température au réveil pour voir ta courbe.'))}<button class="btn" data-a="tp-first">${t('Noter ma journée')}</button><button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
  const ci = Math.min(Number(sh.ci || 0), list.length - 1);
  const sp = list[ci];
  const { svg, info, keys } = chart(sp);
  return `${head}
  <div class="tpnav"><button class="iconbtn" data-a="tp-cyc" data-v="${ci + 1}" ${ci + 1 >= list.length ? 'disabled' : ''} aria-label="${t('Cycle précédent')}">${icon('left')}</button><b>${ci === 0 && sp.end === today() ? t('Cycle en cours') : t('Cycle du {d}', { d: fmtDMs(sp.start) })}</b><button class="iconbtn" data-a="tp-cyc" data-v="${ci - 1}" ${ci === 0 ? 'disabled' : ''} aria-label="${t('Cycle suivant')}">${icon('right')}</button></div>
  <section class="card glass tpcard">${svg}
    <div class="tpleg small"><span><i class="tpk rose"></i>${t('Règles')}</span><span><i class="tpk dash"></i>${t('Ligne de base')}</span><span><i class="tpk out"></i>${t('Exclue')}</span>${keys.map((k) => `<span>${k}</span>`).join('')}</div>
    ${info}
  </section>
  <p class="small" style="margin:10px 2px">${t('Touche un point pour exclure une mesure faussée (fièvre, nuit courte, réveil tardif, alcool) ; touche-le à nouveau pour la remettre.')}</p>
  <button class="btn soft" data-a="tp-export">${icon('share', 18)} ${t('Enregistrer en image')}</button>
  <p class="small muted" style="margin:10px 2px">${t('La symptothermie (suivre sa température et sa glaire) demande un apprentissage. Cette courbe aide à observer ; seule, elle ne sert pas de contraception.')}</p>
  <button class="btn soft" data-a="sheet-close">${t('Fermer')}</button>`;
});
/** La température n'est pas demandée d'office : ce bouton l'ajoute à la fiche du jour, sinon il mènerait à une fiche sans champ. */
on('tp-first', () => { commit((s) => { s.settings.show.temp = true; }); openSheet({ type: 'day', date: today() }); setTimeout(() => document.getElementById('temp-' + today())?.scrollIntoView({ block: 'center' }), 420); });
on('tp-cyc', (el) => { const sh = S.sheets[S.sheets.length - 1]; sh.ci = Math.max(0, Number(el.dataset.v)); render(); });
on('tp-out', (el) => {
  const d = el.dataset.date!;
  commit((s) => { const x = s.days[d]; if (!x) return; flipTemp(x); x.u = Date.now(); });
  toast(tempOff(S.state.days[d]) ? t('Mesure exclue du calcul') : t('Mesure remise dans le calcul'));
});
/** Couleurs claires fixes, quel que soit le thème (image sur fond blanc, impression), sans les zones de toucher. */
function printable(svg: string): string {
  const fixed: Record<string, string> = { rose: '#CF6585', lilac: '#23807E', 'lilac-tx': '#1B6664', ink3: '#86808C', line: '#E4DEE6' };
  return svg.replace(/var\(--([\w-]+)\)/g, (_, v) => fixed[v] || '#888').replace(/<circle class="tphit"[^>]*>.*?<\/circle>/g, '');
}
/** Rapport santé (Nacre+) : la courbe du cycle le plus récent qui a au moins 6 mesures. */
export function reportTemp(): string {
  if (!isPlus()) return '';
  const sp = spans().slice(0, 3).find((x) => { let n = 0; for (let d = x.start; d <= x.end; d = addDays(d, 1)) { const v = S.state.days[d]; if (typeof v?.temp === 'number' && !tempOff(v)) n++; } return n >= 6; });
  if (!sp) return '';
  const { svg, info } = chart(sp, true);
  return `<h2>${t('Température au réveil')} (${t('cycle du {d}', { d: fmtDMs(sp.start) })})</h2><div style="max-width:520px">${printable(svg).replace(' id="tpsvg"', '')}</div>${info.replace(/ class="small"/g, '')}`;
}
/** Image de la courbe : les couleurs du thème sont figées, fond clair, pour l'envoyer ou l'imprimer. */
on('tp-export', async () => {
  const el = document.getElementById('tpsvg');
  if (!el) return;
  let src = printable(el.outerHTML);
  const vb = (el.getAttribute('viewBox') || '0 0 340 220').split(' ').map(Number);
  src = src.replace(' width="100%"', '').replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${vb[2] * 3}" height="${vb[3] * 3}" `).replace(/>/, `><rect width="100%" height="100%" fill="#ffffff"/>`);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
  try { await img.decode(); } catch { toast(t('Impossible de créer l\'image.')); return; }
  const c = document.createElement('canvas');
  c.width = vb[2] * 3; c.height = vb[3] * 3;
  c.getContext('2d')!.drawImage(img, 0, 0);
  c.toBlob((b) => { if (b) shareFile(`${S.state.settings.discreet ? 'carnet' : 'nacre'}-courbe.png`, 'image/png', b); }, 'image/png');
});

// Du fichier choisi au résultat à montrer : ZIP ou non, avec ou sans mot de passe, sur l'appareil. Rien n'est écrit dans le carnet ici.
// Erreurs lancées (l'écran les traduit) : format (inconnu), damaged, too-big, apple-empty, zip-password, zip-other, closed (la personne est passée à autre chose).
import { readAppleStream } from './apple.ts';
import { decodeText, parseMany, summary, withVague, type ImportResult } from './importers.ts';
import { MAX, zipBytes, zipList, zipStream, type ZipEntry } from './zip.ts';

export interface Opened { result?: ImportResult; /** Contenu d'une sauvegarde .nacre. */ nacre?: string; /** ZIP protégé : il faut le mot de passe. */ locked?: boolean }
interface Opts { pw?: string; onApple?: () => void; alive?: () => boolean }
const CODES = /^(?:format|damaged|too-big|apple-empty|zip-password|zip-other|closed)$/;
/** Au plus tant de fichiers lus dans un ZIP ; au-delà, on ignore le reste. Ceux dont le nom parle de règles passent en premier. */
const MAX_FILES = 300;
const NAMED = /(?:cycle|period|menstr|mestr|r[eè]gle|regla|blutung|flow|symptom|clue|drip)[^/]*$|(^|\/)flo\b[^/]*$/i;

export async function openImport(f: File, o: Opts = {}): Promise<Opened> {
  try {
    const h = new Uint8Array(await f.slice(0, 4).arrayBuffer());
    if (/\.zip$/i.test(f.name) || (h[0] === 0x50 && h[1] === 0x4b && h[2] === 3 && h[3] === 4)) return await fromZip(f, o);
    if (/\.xml$/i.test(f.name)) { const r = await fromApple(f.stream() as ReadableStream<Uint8Array>, o); if (r) return r; throw new Error('format'); }
    const own = /\.nacre$/i.test(f.name);
    if (!own && f.size > MAX) throw new Error('too-big');
    const text = decodeText(await f.arrayBuffer());
    if (own || text.trim().startsWith('{"nacre"')) return { nacre: text };
    const r = fromTexts([{ name: f.name, text }]);
    if (r) return { result: r };
    // Commence comme un fichier de données et ne se lit pas : un téléchargement coupé, pas une app inconnue.
    if (/^\uFEFF?\s*[{[]/.test(text)) try { JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new Error('damaged'); }
    throw new Error('format');
  } catch (e: any) {
    throw CODES.test(e?.message) ? e : new Error('damaged'); // lecture interrompue, tailles fausses, décompression impossible
  }
}

/** Export d'Apple Santé, ou null si ce XML vient d'ailleurs. */
async function fromApple(s: ReadableStream<Uint8Array>, o: Opts): Promise<Opened | null> {
  const r = await readAppleStream(s, o);
  if (!r.apple) return null;
  if (!Object.keys(r.days).length) throw new Error('apple-empty');
  return { result: { ...withVague(summary('apple', r.days), r.vague), left: r.left } };
}

function fromTexts(files: { name: string; text: string }[]): ImportResult | null {
  if (!files.length) return null;
  try { const r = parseMany(files); return r.source !== 'unknown' && Object.keys(r.days).length ? r : null; } catch (e: any) { if (e?.message === 'format') return null; throw e; }
}

async function fromZip(f: File, o: Opts): Promise<Opened> {
  const all = (await zipList(f)).filter((e) => !/(^|\/)(?:__MACOSX\/|\._)|\/$/.test(e.name));
  // Une sauvegarde Nacre rangée dans un ZIP (ordinateur, espace de stockage) : la plus récente, d'après son nom.
  const back = all.filter((e) => /\.nacre$/i.test(e.name)).sort((a, b) => (a.name < b.name ? 1 : -1))[0];
  if (back) return back.flags & 1 && !o.pw ? { locked: true } : { nacre: decodeText((await zipBytes(f, back, o)).buffer as ArrayBuffer) };
  // Apple Santé : le nom du fichier suit la langue de l'iPhone. On essaie chaque XML (sauf le document médical « …_cda.xml »), et son contenu décide.
  const xml = all.filter((e) => /\.xml$/i.test(e.name) && !/cda[^/]*$/i.test(e.name)).sort((a, b) => Number(/e[xs]port[^/]*$/i.test(b.name)) - Number(/e[xs]port[^/]*$/i.test(a.name)) || b.usize - a.usize).slice(0, 8);
  const txt = all.filter((e) => /\.(?:json|csv|cluedata|txt)$/i.test(e.name));
  if (!xml.length && !txt.length) throw new Error('format');
  if (!o.pw && [...xml, ...txt].some((e) => e.flags & 1)) return { locked: true };
  let bad: Error | null = null, skipped = 0;
  let apple = false; // export d'Apple Santé reconnu, puis abîmé : on le dit, on ne va pas chercher autre chose à côté
  const stop = (e: any) => { if (apple || /^(?:zip-|apple-|closed)/.test(e?.message)) throw e; bad = e; };
  for (const e of xml) try { const r = await fromApple(await zipStream(f, e, o), { ...o, onApple: () => { apple = true; o.onApple?.(); } }); if (r) return r; } catch (x) { stop(x); }
  // Fichiers sûrs : ce qui a été noté dans Clue est dans measurements.json, et dans Samsung Health dans « …cycle.flow….csv ». Le reste (profil, achats, pas, cœur) n'est lu que s'ils ne donnent rien.
  const own = new Set(txt.filter((e) => /(^|\/)(?:measurements\.json|com\.samsung\.[^/]*cycle\.flow\b[^/]*\.csv)$/i.test(e.name)));
  for (const group of own.size ? [[...own], txt.filter((e) => !own.has(e))] : [txt]) {
    // Les noms parlants, puis les plus petits, jusqu'à la limite : un énorme tableau de pas ne doit pas empêcher de lire celui des règles.
    const fit = new Set<ZipEntry>(); let room = MAX;
    for (const { e } of group.map((e) => ({ e, late: NAMED.test(e.name) ? 0 : 1 })).sort((a, b) => a.late - b.late || a.e.usize - b.e.usize)) {
      if (fit.size >= MAX_FILES) break;
      if (e.usize <= room) { fit.add(e); room -= e.usize; } else bad ||= new Error('too-big');
    }
    const files: { name: string; text: string }[] = [];
    for (const e of group) {
      if (!fit.has(e)) { skipped++; continue; }
      try { files.push({ name: e.name, text: decodeText((await zipBytes(f, e, o)).buffer as ArrayBuffer) }); } catch (x) { stop(x); skipped++; }
    }
    if (o.alive && !o.alive()) throw new Error('closed');
    const r = fromTexts(files);
    if (r) return { result: { ...r, skipped } };
    if (own.size && bad) break; // le bon fichier est là, mais abîmé ou trop gros : on le dit
  }
  throw bad || new Error('format');
}

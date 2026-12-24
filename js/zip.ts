// Lecture d'un ZIP choisi par la personne, sur l'appareil et sans dépendance : le sommaire d'abord, puis seulement les fichiers utiles,
// découpés avec Blob.slice (un export Apple Santé peut peser des centaines de Mo). Mots de passe : ZipCrypto (Clue) et AES de WinZip.
// Erreurs lancées : damaged (fichier abîmé), too-big, zip-protected (mot de passe demandé), zip-password (faux), zip-other (Nacre ne sait pas l'ouvrir, ou pas sur ce téléphone), closed (la personne a fermé la fiche).
export interface ZipEntry { name: string; flags: number; method: number; time: number; crc: number; csize: number; usize: number; off: number; aes?: { strength: number; method: number } }
/** Au-delà, un fichier n'est pas lu d'un bloc : vingt ans de suivi tiennent dans quelques Mo. */
export const MAX = 12e6;
/** Entrées du sommaire lues au plus : un export complet de téléphone en compte quelques milliers. */
const MAX_ENTRIES = 1e5;
/** L'AES se déchiffre bloc par bloc (voir plus bas) : au-delà, ce serait trop long sur un téléphone. */
const MAX_AES = 4e6;

const u32 = (v: DataView, o: number) => v.getUint32(o, true);
const u16 = (v: DataView, o: number) => v.getUint16(o, true);
const u64 = (v: DataView, o: number) => Number(v.getBigUint64(o, true));
const view = async (f: Blob, from: number, to: number) => new DataView(await f.slice(from, to).arrayBuffer());

/** Le sommaire du ZIP (y compris ZIP64). */
export async function zipList(f: Blob): Promise<ZipEntry[]> {
  const tail = await view(f, Math.max(0, f.size - 65557), f.size);
  let eocd = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) if (u32(tail, i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('damaged');
  let count = u16(tail, eocd + 10), cdOff = u32(tail, eocd + 16), cdSize = u32(tail, eocd + 12);
  if (cdOff === 0xffffffff || count === 0xffff || cdSize === 0xffffffff) {
    // ZIP64 : le localisateur se trouve juste avant la fin de répertoire.
    const loc = eocd - 20;
    if (loc < 0 || u32(tail, loc) !== 0x07064b50) throw new Error('damaged');
    const z = await view(f, u64(tail, loc + 8), u64(tail, loc + 8) + 56);
    if (u32(z, 0) !== 0x06064b50) throw new Error('damaged');
    count = u64(z, 32); cdSize = u64(z, 40); cdOff = u64(z, 48);
  }
  if (cdSize > 32e6) throw new Error('damaged'); // un sommaire de 32 Mo : taille fausse, on ne charge pas tout le fichier
  const cd = await view(f, cdOff, cdOff + cdSize), out: ZipEntry[] = [];
  const names = new TextDecoder();
  let p = 0;
  for (let n = 0; n < Math.min(count, MAX_ENTRIES) && p + 46 <= cd.byteLength; n++) {
    if (u32(cd, p) !== 0x02014b50) break;
    const e: ZipEntry = { flags: u16(cd, p + 8), method: u16(cd, p + 10), time: u16(cd, p + 12), crc: u32(cd, p + 16), csize: u32(cd, p + 20), usize: u32(cd, p + 24), off: u32(cd, p + 42), name: '' };
    const nlen = u16(cd, p + 28), xEnd = p + 46 + nlen + u16(cd, p + 30);
    e.name = nlen > 300 ? '' : names.decode(new Uint8Array(cd.buffer, p + 46, nlen)); // un nom démesuré : aucun export n'en a, et le lire coûterait des secondes
    for (let x = p + 46 + nlen; x + 4 <= xEnd; x += 4 + u16(cd, x + 2)) {
      const id = u16(cd, x);
      if (id === 1) {
        // Champ supplémentaire ZIP64 : tailles et position sur 8 octets, dans cet ordre, seulement celles marquées 0xFFFFFFFF.
        let q = x + 4;
        for (const k of ['usize', 'csize', 'off'] as const) if (e[k] === 0xffffffff) { e[k] = u64(cd, q); q += 8; }
      } else if (id === 0x9901) e.aes = { strength: cd.getUint8(x + 8), method: u16(cd, x + 9) };
    }
    p = xEnd + u16(cd, p + 32);
    out.push(e);
  }
  return out;
}

/* ---------- Mots de passe ---------- */
const CRC = Uint32Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? (i >>> 1) ^ 0xedb88320 : i >>> 1; return i; });
const crcOn = (c: number, u: Uint8Array) => { for (let i = 0; i < u.length; i++) c = (c >>> 8) ^ CRC[(c ^ u[i]) & 255]; return c; };
export const crc32 = (u: Uint8Array) => ~crcOn(-1, u) >>> 0;
/** Le mot de passe en octets : UTF-8, puis l'ancien codage de Windows s'il a des accents (« é » ne s'écrit pas pareil). */
function pwBytes(pw: string): Uint8Array[] {
  const u = new TextEncoder().encode(pw);
  if (u.length === pw.length) return [u];
  const tab = new TextDecoder('windows-1252').decode(Uint8Array.from({ length: 256 }, (_, i) => i)), w = Array.from(pw.normalize('NFC'), (c) => tab.indexOf(c));
  return w.includes(-1) ? [u] : [u, Uint8Array.from(w)];
}

/** Ancien chiffrement du ZIP (« ZipCrypto »), celui de l'export de Clue. Le douzième octet dit si le mot de passe est le bon (une fois sur 256 il se trompe : la somme de contrôle tranche ensuite). */
function zipCrypto(d: Uint8Array, pw: Uint8Array, check: number[]): Uint8Array {
  let a = 0x12345678, b = 0x23456789, c = 0x34567890;
  const step = (x: number) => { a = (a >>> 8) ^ CRC[(a ^ x) & 255]; b = (Math.imul(b + (a & 255), 134775813) + 1) | 0; c = (c >>> 8) ^ CRC[(c ^ (b >>> 24)) & 255]; };
  for (const x of pw) step(x);
  if (d.length < 12) throw new Error('damaged');
  const out = new Uint8Array(d.length);
  for (let i = 0; i < d.length; i++) {
    const k = (c | 2) & 0xffff;
    step((out[i] = d[i] ^ (Math.imul(k, k ^ 1) >>> 8)));
    if (i === 11 && !check.includes(out[11])) throw new Error('zip-password');
  }
  return out.slice(12);
}

/** AES de WinZip et 7-Zip : sel, deux octets de contrôle, données, puis un sceau (HMAC) vérifié avant de déchiffrer.
 * Le compteur de WinZip est écrit à l'envers de celui du navigateur : on chiffre donc un bloc à la fois, plutôt que d'écrire notre propre AES. */
async function zipAes(d: Uint8Array, strength: number, pw: Uint8Array, open: () => void): Promise<Uint8Array> {
  const kl = 8 + strength * 8, sl = kl / 2, sub = globalThis.crypto?.subtle;
  if (!sub) throw new Error('zip-other');
  if (d.length < sl + 12) throw new Error('damaged');
  const base = await sub.importKey('raw', pw as BufferSource, 'PBKDF2', false, ['deriveBits']);
  const k = new Uint8Array(await sub.deriveBits({ name: 'PBKDF2', hash: 'SHA-1', salt: d.slice(0, sl), iterations: 1000 }, base, (2 * kl + 2) * 8));
  if (k[2 * kl] !== d[sl] || k[2 * kl + 1] !== d[sl + 1]) throw new Error('zip-password');
  const body = d.slice(sl + 2, -10), seal = d.slice(-10);
  const mac = new Uint8Array(await sub.sign('HMAC', await sub.importKey('raw', k.slice(kl, 2 * kl), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']), body));
  if (seal.some((x, i) => x !== mac[i])) throw new Error('damaged');
  const key = await sub.importKey('raw', k.slice(0, kl), 'AES-CTR', false, ['encrypt']).catch(() => { throw new Error('zip-other'); }); // clé de 192 bits : absente de Chrome
  const out = new Uint8Array(body.length), blocks = Math.ceil(body.length / 16);
  for (let i = 0; i < blocks; i += 512) { open(); await Promise.all(Array.from({ length: Math.min(512, blocks - i) }, async (_, j) => {
    const at = (i + j) * 16, counter = new Uint8Array(16);
    new DataView(counter.buffer).setUint32(0, i + j + 1, true);
    out.set(new Uint8Array(await sub.encrypt({ name: 'AES-CTR', counter, length: 128 }, key, body.slice(at, at + 16))), at);
  })); }
  return out;
}

export interface ZipOpts { pw?: string; /** Faux quand la personne a fermé la fiche ou choisi un autre fichier : on arrête. */ alive?: () => boolean }
/** Vérifie la somme de contrôle au fil de la lecture : un octet abîmé peut donner une date fausse qui se lit très bien. `crc` absent : déjà vérifié autrement. */
function checked(s: ReadableStream<Uint8Array>, crc: number | null, open: () => void): ReadableStream<Uint8Array> {
  const r = s.getReader(); let c = -1;
  return new ReadableStream<Uint8Array>({
    async pull(to) {
      open();
      const { value, done } = await r.read();
      if (!done) { c = crcOn(c, value); to.enqueue(value); return; }
      if (crc !== null && ~c >>> 0 !== crc) throw new Error('damaged');
      to.close();
    },
    cancel: (why) => r.cancel(why),
  });
}

/** Un fichier du ZIP, décompressé au fil de la lecture. Lance `damaged` à la fin si le contenu n'est pas celui d'origine. */
export async function zipStream(f: Blob, e: ZipEntry, o: ZipOpts = {}): Promise<ReadableStream<Uint8Array>> {
  const open = () => { if (o.alive && !o.alive()) throw new Error('closed'); };
  open();
  const lh = await view(f, e.off, e.off + 30);
  if (u32(lh, 0) !== 0x04034b50) throw new Error('damaged');
  const start = e.off + 30 + u16(lh, 26) + u16(lh, 28), method = e.aes ? e.aes.method : e.method;
  let raw = f.slice(start, start + e.csize);
  if (raw.size < e.csize) throw new Error('damaged'); // téléchargement coupé
  if ((method !== 0 && method !== 8) || (method === 8 && typeof DecompressionStream === 'undefined')) throw new Error('zip-other');
  if (e.flags & 1) {
    if (!o.pw) throw new Error('zip-protected');
    if (e.flags & 64 || e.csize > (e.aes ? MAX_AES : MAX)) throw new Error('zip-other');
    const d = new Uint8Array(await raw.arrayBuffer()), keys = pwBytes(o.pw);
    for (const [i, k] of keys.entries()) try {
      raw = new Blob([(e.aes ? await zipAes(d, e.aes.strength, k, open) : zipCrypto(d, k, [e.crc >>> 24, e.time >>> 8])) as BlobPart]);
      break;
    } catch (x: any) { if (x.message !== 'zip-password' || i === keys.length - 1) throw x; }
  }
  const s = raw.stream() as ReadableStream<Uint8Array>;
  return checked(method ? s.pipeThrough(new DecompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>) : s, e.aes ? null : e.crc, open); // AES : le sceau a déjà tout vérifié
}

/** Un fichier du ZIP en entier. La taille annoncée fait foi, à peu de chose près : un petit ZIP piégé peut annoncer un octet et en donner des millions. */
export async function zipBytes(f: Blob, e: ZipEntry, o: ZipOpts = {}): Promise<Uint8Array> {
  if (e.usize > MAX) throw new Error('too-big');
  const max = e.usize + 1024;
  if (e.csize > 2 * max) throw new Error('damaged');
  const reader = (await zipStream(f, e, o)).getReader(), parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > max) { reader.cancel().catch(() => {}); throw new Error('damaged'); }
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let at = 0;
  for (const x of parts) { out.set(x, at); at += x.length; }
  return out;
}

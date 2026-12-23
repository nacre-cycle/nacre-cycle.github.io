// Chiffrement (WebCrypto, intégré au navigateur, aucune bibliothèque externe).
// Données : AES-256-GCM. Clé dérivée d'un code ou d'un mot de passe : PBKDF2-SHA256.
const enc = new TextEncoder();
const dec = new TextDecoder();
const subtle = () => crypto.subtle;
/** WebCrypto attend des tampons « ArrayBuffer » : simple conversion de type. */
const B = (x: any) => x as BufferSource;

export const b64 = (u: ArrayBuffer | Uint8Array) => {
  const a = u instanceof Uint8Array ? u : new Uint8Array(u);
  let s = '';
  for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000));
  return btoa(s);
};
/** Une boucle simple : 200 ms gagnées à l'ouverture d'un carnet de 10 ans sur un petit téléphone. */
export const unb64 = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
export const randomBytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));

export const PIN_ITER = 600_000;

/** Nouvelle clé de données aléatoire, non exportable. */
export const newKey = () => subtle().generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
/** Clé aléatoire sous forme brute (pour pouvoir l'emballer avec un code). */
export const rawKey = () => randomBytes(32);
export const importRaw = (raw: Uint8Array) => subtle().importKey('raw', B(raw), 'AES-GCM', false, ['encrypt', 'decrypt']);

/** Clé dérivée d'un secret texte (code, mot de passe). */
export async function deriveKey(secret: string, salt: Uint8Array, iter = PIN_ITER) {
  const base = await subtle().importKey('raw', B(enc.encode(secret)), 'PBKDF2', false, ['deriveKey']);
  return subtle().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: B(salt), iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
/** Clé dérivée d'octets secrets (sortie PRF d'une clé d'accès). */
export async function deriveFromBytes(bytes: ArrayBuffer | Uint8Array, salt: Uint8Array) {
  const base = await subtle().importKey('raw', B(bytes), 'HKDF', false, ['deriveKey']);
  return subtle().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: B(salt), info: B(enc.encode('nacre-unlock')) }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export interface Box { iv: string; ct: string }
export async function seal(key: CryptoKey, data: Uint8Array | string): Promise<Box> {
  const iv = randomBytes(12);
  const ct = await subtle().encrypt({ name: 'AES-GCM', iv: B(iv) }, key, B(typeof data === 'string' ? enc.encode(data) : data));
  return { iv: b64(iv), ct: b64(ct) };
}
export async function openBytes(key: CryptoKey, box: Box) {
  return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: B(unb64(box.iv)) }, key, B(unb64(box.ct))));
}
export const openText = async (key: CryptoKey, box: Box) => dec.decode(await openBytes(key, box));

/** Fichier de sauvegarde .nacre : tout l'état, chiffré par un mot de passe choisi à l'export. */
export async function sealFile(json: string, password: string) {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt, PIN_ITER);
  const box = await seal(key, json);
  return JSON.stringify({ nacre: 1, kdf: 'PBKDF2-SHA256', iter: PIN_ITER, salt: b64(salt), ...box });
}
export async function openFile(text: string, password: string) {
  const f = JSON.parse(text);
  if (f?.nacre !== 1 || typeof f.salt !== 'string' || typeof f.ct !== 'string' || typeof f.iv !== 'string') throw new Error('format');
  // Le nombre d'itérations vient du fichier : borné, pour qu'un fichier piégé ne bloque pas le téléphone (ni n'affaiblisse le calcul).
  const iter = f.iter === undefined ? PIN_ITER : f.iter;
  if (!Number.isInteger(iter) || iter < 100_000 || iter > 5_000_000) throw new Error('format');
  const key = await deriveKey(password, unb64(f.salt), iter);
  return openText(key, f);
}

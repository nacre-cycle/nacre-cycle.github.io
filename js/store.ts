// Stockage chiffré sur l'appareil (IndexedDB). Rien ne quitte le téléphone.
// Sans code : une clé aléatoire non exportable, gardée par le navigateur.
// Avec code : une clé de données aléatoire, emballée (chiffrée) par une clé dérivée du code ;
// en option, une deuxième copie emballée par le verrou du téléphone (clé d'accès / passkey, extension PRF).
import * as C from './crypto.ts';
import { normalize, type State } from './model.ts';

const DB = 'nacre';
const ST = 'kv';

// Une seule connexion, refermée si une suppression de la base est demandée.
let conn: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (conn) return conn;
  conn = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST);
    r.onsuccess = () => {
      const d = r.result;
      d.onversionchange = () => { d.close(); conn = null; };
      d.onclose = () => { conn = null; };
      res(d);
    };
    r.onerror = () => { conn = null; rej(r.error); };
  });
  return conn;
}
async function get<T = any>(k: string): Promise<T | undefined> {
  const d = await db();
  return new Promise((res, rej) => {
    const r = d.transaction(ST).objectStore(ST).get(k);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function put(entries: Record<string, any>, del: string[] = []) {
  const d = await db();
  return new Promise<void>((res, rej) => {
    const tx = d.transaction(ST, 'readwrite');
    const os = tx.objectStore(ST);
    for (const k in entries) os.put(entries[k], k);
    for (const k of del) os.delete(k);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

export interface Meta {
  v: 1;
  prot: 'none' | 'pin';
  pin?: { salt: string; iter: number; wrap: C.Box; len: number };
  bio?: { id: string; salt: string; wrap: C.Box };
  /** Second code (« faux code ») : ouvre un autre carnet, chiffré à part ('blob2'). */
  alt?: { salt: string; iter: number; wrap: C.Box };
  fails?: number;
  lockUntil?: number;
}

let key: CryptoKey | null = null;
let meta: Meta | null = null;
let bioKek: CryptoKey | null = null; // gardée en mémoire après un déverrouillage par le téléphone
/** Ouvert avec le faux code : on lit et écrit l'autre carnet, et rien ne touche au vrai. */
let decoy = false;
const BLOB = () => (decoy ? 'blob2' : 'blob');
export const isDecoy = () => decoy;
export const hasDecoy = () => !!meta?.alt;

export const getMeta = () => meta;
export const isProtected = () => meta?.prot === 'pin';
export const hasBio = () => !!meta?.bio;

/** Premier accès : 'new' (rien), 'open' (pas de code, état chargé) ou 'locked' (code demandé). */
export async function boot(): Promise<{ status: 'new' | 'open' | 'locked'; state?: State }> {
  meta = (await get<Meta>('meta')) || null;
  if (!meta) return { status: 'new' };
  if (meta.prot === 'none') {
    key = (await get<CryptoKey>('dk')) || null;
    if (!key) throw new Error('clé absente');
    return { status: 'open', state: await readState() };
  }
  return { status: 'locked' };
}

async function readState(): Promise<State> {
  const box = await get<C.Box>(BLOB());
  if (!box) return normalize(null);
  return normalize(JSON.parse(await C.openText(key!, box)));
}

export async function create(state: State) {
  key = await C.newKey();
  meta = { v: 1, prot: 'none' };
  await put({ meta, dk: key, blob: await C.seal(key, JSON.stringify(state)) });
}

let pending: State | null = null;
/** Appelée si un enregistrement échoue (stockage plein…), pour prévenir l'utilisatrice. */
export let onSaveError: (e: unknown) => void = (e) => console.error(e);
export const setSaveErrorHandler = (f: (e: unknown) => void) => { onSaveError = f; };
let timer: any = 0;
let chain: Promise<void> = Promise.resolve();
/** Enregistre (chiffré) en regroupant les saisies rapprochées. */
export function save(state: State) {
  pending = state;
  clearTimeout(timer);
  timer = setTimeout(flush, 250);
}
export function flush() {
  clearTimeout(timer);
  if (!pending || !key) return chain;
  const s = pending;
  pending = null;
  const k = key;
  const slot = BLOB();
  chain = chain.then(async () => put({ [slot]: await C.seal(k, JSON.stringify(s)) })).catch((e) => onSaveError(e));
  return chain;
}

/** Oublie la clé et les données en mémoire (verrouillage). */
export async function lock() {
  await flush();
  key = null;
  bioKek = null;
  decoy = false;
}

const delays = [0, 0, 0, 0, 0, 30, 60, 300, 900, 3600];
export const lockedFor = () => Math.max(0, Math.ceil(((meta?.lockUntil || 0) - Date.now()) / 1000));

/** Déverrouille avec le code. Après 5 erreurs : attente croissante, jamais d'effacement. */
export async function unlockPin(pin: string): Promise<State | null> {
  if (!meta?.pin) return null;
  if (lockedFor() > 0) return null;
  try {
    const kek = await C.deriveKey(pin, C.unb64(meta.pin.salt), meta.pin.iter);
    const raw = await C.openBytes(kek, meta.pin.wrap);
    key = await C.importRaw(raw);
    raw.fill(0);
    meta.fails = 0;
    meta.lockUntil = 0;
    decoy = false;
    await put({ meta });
    return await readState();
  } catch {
    // Le faux code ouvre l'autre carnet, avec exactement le même parcours.
    if (meta.alt) {
      try {
        const kek2 = await C.deriveKey(pin, C.unb64(meta.alt.salt), meta.alt.iter);
        const raw2 = await C.openBytes(kek2, meta.alt.wrap);
        key = await C.importRaw(raw2);
        raw2.fill(0);
        decoy = true;
        meta.fails = 0;
        meta.lockUntil = 0;
        await put({ meta });
        return await readState();
      } catch {}
    }
    meta.fails = (meta.fails || 0) + 1;
    meta.lockUntil = Date.now() + delays[Math.min(meta.fails, delays.length - 1)] * 1000;
    await put({ meta });
    return null;
  }
}

/** Change la protection : nouvelle clé de données, emballée par le code (et le verrou du téléphone si demandé). */
// Passe après tout enregistrement en attente : aucune écriture avec l'ancienne clé ne peut arriver après.
// La clé en mémoire ne change qu'une fois la nouvelle écrite sur le disque.
async function rekey(state: State, pin: string | null, bio: { id: string; salt: string; kek: CryptoKey } | null) {
  if (decoy) return; // avec le faux code, rien ne change la protection du vrai carnet
  clearTimeout(timer);
  pending = null;
  const job = chain.catch(() => {}).then(async () => {
    if (!pin) {
      const k = await C.newKey();
      const m: Meta = { v: 1, prot: 'none' };
      await put({ meta: m, dk: k, blob: await C.seal(k, JSON.stringify(state)) }, ['blob2']); // sans code, plus de faux code
      key = k; meta = m; bioKek = null;
      return;
    }
    const raw = C.rawKey();
    const salt = C.randomBytes(16);
    const kek = await C.deriveKey(pin, salt);
    const m: Meta = { v: 1, prot: 'pin', pin: { salt: C.b64(salt), iter: C.PIN_ITER, wrap: await C.seal(kek, raw), len: pin.length } };
    if (bio) m.bio = { id: bio.id, salt: bio.salt, wrap: await C.seal(bio.kek, raw) };
    if (meta?.alt) m.alt = meta.alt;
    const k = await C.importRaw(raw);
    raw.fill(0);
    await put({ meta: m, blob: await C.seal(k, JSON.stringify(state)) }, ['dk']);
    key = k; meta = m; bioKek = bio?.kek || null;
  });
  chain = job.catch(() => {});
  return job;
}

/** Renvoie true si le déverrouillage par le téléphone a dû être retiré (il faudra le réactiver). */
export async function setPin(state: State, pin: string): Promise<boolean> {
  const had = !!meta?.bio;
  const bio = meta?.bio && bioKek ? { id: meta.bio.id, salt: meta.bio.salt, kek: bioKek } : null;
  await rekey(state, pin, bio);
  return had && !bio;
}
export const removePin = (state: State) => rekey(state, null, null);

/** Vérifie le code (changer le code, réglages sensibles) avec la même attente croissante que l'écran verrouillé. */
export async function checkPin(pin: string) {
  if (!meta?.pin || lockedFor() > 0) return false;
  if (decoy) return /^\d{4,6}$/.test(pin) && pin.length === meta.pin.len; // l'autre carnet ne connaît pas le vrai code
  try {
    await C.openBytes(await C.deriveKey(pin, C.unb64(meta.pin.salt), meta.pin.iter), meta.pin.wrap);
    if (meta.fails) { meta.fails = 0; meta.lockUntil = 0; await put({ meta }); }
    return true;
  } catch {
    meta.fails = (meta.fails || 0) + 1;
    meta.lockUntil = Date.now() + delays[Math.min(meta.fails, delays.length - 1)] * 1000;
    await put({ meta });
    return false;
  }
}

/** Crée ou remplace le faux code (même longueur que le vrai). Le second carnet repart de `state`. */
export async function setDecoy(pin: string, state: State) {
  if (!meta?.pin || decoy || pin.length !== meta.pin.len) return false;
  const raw = C.rawKey();
  const salt = C.randomBytes(16);
  const kek = await C.deriveKey(pin, salt);
  const alt = { salt: C.b64(salt), iter: C.PIN_ITER, wrap: await C.seal(kek, raw) };
  const k2 = await C.importRaw(raw);
  raw.fill(0);
  await flush();
  meta.alt = alt;
  await put({ meta, blob2: await C.seal(k2, JSON.stringify(state)) });
  return true;
}
export async function removeDecoy() {
  if (!meta || decoy) return;
  delete meta.alt;
  await flush();
  await put({ meta }, ['blob2']);
}

/* ---------- Déverrouillage par le verrou du téléphone (clé d'accès + PRF) ---------- */
const rp = () => location.hostname;
export const bioSupported = () => !!(window.PublicKeyCredential && navigator.credentials && location.protocol === 'https:');

async function prfKek(id: Uint8Array, salt: Uint8Array): Promise<CryptoKey | null> {
  const cred: any = await navigator.credentials.get({
    publicKey: {
      challenge: C.randomBytes(32) as BufferSource,
      rpId: rp(),
      allowCredentials: [{ type: 'public-key', id: id as BufferSource }],
      userVerification: 'required',
      extensions: { prf: { eval: { first: salt } } } as any,
    },
  });
  const out = cred?.getClientExtensionResults?.().prf?.results?.first;
  return out ? C.deriveFromBytes(out, salt) : null;
}

/** Active le secours par le verrou du téléphone. Demande le code actuel (pour ré-emballer la clé). */
export async function enableBio(state: State, pin: string): Promise<'ok' | 'unsupported' | 'cancel' | 'badpin'> {
  if (!(await checkPin(pin))) return 'badpin';
  try {
    const cred: any = await navigator.credentials.create({
      publicKey: {
        challenge: C.randomBytes(32) as BufferSource,
        rp: { id: rp(), name: 'Nacre' },
        user: { id: C.randomBytes(16) as BufferSource, name: 'nacre', displayName: 'Nacre' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { userVerification: 'required', residentKey: 'discouraged', authenticatorAttachment: 'platform' },
        extensions: { prf: {} } as any,
      },
    });
    if (!cred) return 'cancel';
    if (!cred.getClientExtensionResults?.().prf?.enabled) return 'unsupported';
    const id = new Uint8Array(cred.rawId);
    const salt = C.randomBytes(32);
    const kek = await prfKek(id, salt);
    if (!kek) return 'unsupported';
    await rekey(state, pin, { id: C.b64(id), salt: C.b64(salt), kek });
    return 'ok';
  } catch (e: any) {
    return e?.name === 'NotAllowedError' ? 'cancel' : 'unsupported';
  }
}

export async function unlockBio(): Promise<State | null> {
  if (!meta?.bio) return null;
  try {
    const kek = await prfKek(C.unb64(meta.bio.id), C.unb64(meta.bio.salt));
    if (!kek) return null;
    const raw = await C.openBytes(kek, meta.bio.wrap);
    key = await C.importRaw(raw);
    raw.fill(0);
    bioKek = kek;
    meta.fails = 0;
    meta.lockUntil = 0;
    await put({ meta });
    return await readState();
  } catch {
    return null;
  }
}

export async function disableBio(state: State, pin: string) {
  if (!(await checkPin(pin))) return false;
  bioKek = null;
  if (meta) delete meta.bio;
  await rekey(state, pin, null);
  return true;
}

/** Efface tout ce que Nacre a enregistré sur cet appareil. */
export async function wipe() {
  if (decoy) { await put({}, ['blob2']); if (meta) { delete meta.alt; await put({ meta }); } key = null; decoy = false; return; } // efface seulement l'autre carnet
  key = null;
  meta = null;
  bioKek = null;
  pending = null;
  clearTimeout(timer);
  await chain.catch(() => {});
  if (conn) { try { (await conn).close(); } catch {} conn = null; }
  await new Promise<void>((res) => {
    const r = indexedDB.deleteDatabase(DB);
    r.onsuccess = r.onerror = () => res();
  });
  // Uniquement les réglages de Nacre : d'autres apps peuvent partager ce stockage.
  try { for (const k of ['nacre-t', 'nacre-d', 'nacre-l']) localStorage.removeItem(k); } catch {}
}

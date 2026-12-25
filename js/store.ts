// Stockage chiffré sur l'appareil (IndexedDB). Rien ne quitte le téléphone.
// Sans code : une clé aléatoire non exportable, gardée par le navigateur.
// Avec code : une clé de données aléatoire, emballée (chiffrée) par une clé dérivée du code ;
// en option, une deuxième copie emballée par le verrou du téléphone (clé d'accès / passkey, extension PRF).
//
// Règles (0.85, après deux relectures indépendantes) :
// 1. L'app peut être ouverte deux fois (onglet et app installée). Toute écriture relit d'abord, dans la MÊME transaction, ce qui est
//    sur le disque : si le code a changé ailleurs, on n'écrit pas ('stale') ; si l'autre copie a écrit, on fusionne ('newer').
// 2. On ne réécrit jamais une fiche `meta` gardée en mémoire : on modifie celle du disque.
// 3. Les variables en mémoire ne changent qu'une fois l'écriture confirmée.
import * as C from './crypto.ts';
import { whileAsking } from './asking.ts';
import { merge3 } from './merge.ts';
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
interface Change { put?: Record<string, any>; del?: string[] }
/** Une transaction : `f` voit ce qui est sur le disque et dit quoi écrire (ou null : rien). Un échec, même tardif, est toujours signalé. */
async function transact(keys: string[], f: (now: Record<string, any>) => Change | null): Promise<void> {
  const d = await db();
  return new Promise<void>((res, rej) => {
    const tx = d.transaction(ST, 'readwrite');
    const os = tx.objectStore(ST);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error || new Error('écriture'));
    tx.onabort = () => rej(tx.error || new Error('écriture abandonnée'));
    const now: Record<string, any> = {};
    const go = () => { const c = f(now); if (!c) return; for (const k in c.put) os.put(c.put[k], k); for (const k of c.del || []) os.delete(k); };
    if (!keys.length) return go();
    keys.forEach((k, i) => { const r = os.get(k); r.onsuccess = () => { now[k] = r.result; if (i === keys.length - 1) go(); }; });
  });
}

export interface Meta {
  v: 1;
  prot: 'none' | 'pin';
  pin?: { salt: string; iter: number; wrap: C.Box; len: number }; // len : nombre de chiffres du code, ou 0 pour une phrase de passe
  bio?: { id: string; salt: string; wrap: C.Box };
  /** Second code (« faux code ») : ouvre un autre carnet, chiffré à part ('blob2').
   * Toujours présent quand il y a un code : rempli au hasard si aucun faux code n'est choisi, pour que la base ne dise pas s'il existe. */
  alt?: { salt: string; iter: number; wrap: C.Box };
  fails?: number;
  lockUntil?: number;
}

let key: CryptoKey | null = null;
let meta: Meta | null = null;
let bioKek: CryptoKey | null = null; // gardée en mémoire après un déverrouillage par le téléphone
/** Ouvert avec le faux code : on lit et écrit l'autre carnet, et rien ne touche au vrai. */
let decoy = false;
/** Un faux code a-t-il été choisi ? Seul le carnet ouvert le dit (information chiffrée avec lui). */
let decoyOn = false;
/** Dernière version lue ou écrite du carnet ouvert : son « iv » (unique) et son texte (point commun pour fusionner). */
let lastIv = '', lastText = '';
const BLOB = () => (decoy ? 'blob2' : 'blob');
export const isDecoy = () => decoy;
export const hasDecoy = () => decoyOn;
/** Texte d'un second carnet plausible (fourni par safety.ts). */
let decoyText: () => string = () => ' '.repeat(6000);
export const setDecoyText = (f: () => string) => { decoyText = f; };
/** Le code a changé ou tout a été effacé dans une autre copie : cette copie doit repartir de zéro. */
let onStale: () => void = () => {};
/** Des données d'une autre copie viennent d'être fusionnées dans `mine` : redessiner. */
let onMerged: (mine: State) => void = () => {};
export const setConflictHandlers = (merged: typeof onMerged, stale: typeof onStale) => { onMerged = merged; onStale = stale; };

export const getMeta = () => meta;
export const isProtected = () => meta?.prot === 'pin';
export const hasBio = () => !!meta?.bio;

/** Ce qui identifie la clé en service. */
const ident = (m: Meta | null | undefined, d = decoy) => (m ? m.prot + ':' + ((d ? m.alt?.salt : m.pin?.salt) || '') : '');
class Stale extends Error {}
class Newer extends Error {}
/** Vérifie, dans la transaction, que cette copie parle bien de la même clé (et, si `blob`, de la même version du carnet). */
function same(now: Record<string, any>, blob: boolean): Meta {
  if (ident(now.meta) !== ident(meta)) throw new Stale();
  const b = now[BLOB()];
  if (blob && b && lastIv && b.iv !== lastIv) throw new Newer();
  return now.meta;
}
/** Modifie la fiche du disque (jamais celle en mémoire), puis met la mémoire à jour. */
async function patch(f: (m: Meta) => void, more: Change = {}) {
  let next: Meta | null = null, err: unknown = null;
  await transact(['meta'], (now) => {
    try { next = { ...same(now, false) }; } catch (e) { err = e; return null; }
    f(next!);
    return { put: { ...more.put, meta: next }, del: more.del };
  });
  if (err) { if (err instanceof Stale) onStale(); throw err; }
  meta = next;
}

/** Premier accès : 'new' (rien), 'open' (pas de code, état chargé) ou 'locked' (code demandé). */
export async function boot(): Promise<{ status: 'new' | 'open' | 'locked'; state?: State }> {
  meta = (await get<Meta>('meta')) || null;
  if (!meta) return { status: 'new' };
  if (meta.prot === 'none') {
    key = (await get<CryptoKey>('dk')) || null;
    if (!key) throw new Error('clé absente');
    return { status: 'open', state: await readState() };
  }
  await fixClock();
  return { status: 'locked' };
}

async function readState(): Promise<State> {
  const box = await get<C.Box>(BLOB());
  const text = box ? await C.openText(key!, box) : 'null';
  const st = normalize(JSON.parse(text));
  // Seulement après un déchiffrement réussi : une clé périmée ne doit pas passer pour la bonne.
  lastIv = box?.iv || '';
  lastText = text;
  pending = null;
  decoyOn = isProtected() && !!st.decoyOn;
  if (!decoy && isProtected() && st.decoyOn === undefined) {
    // Base d'avant la 0.85 : la présence de `alt` disait qu'un faux code existait. On le retient dans le vrai carnet, et on
    // complète `alt` s'il manque, en une seule écriture. En cas d'échec (téléphone plein), on réessaiera la prochaine fois.
    decoyOn = !!meta!.alt;
    try {
      const x = meta!.alt ? null : await dummy(), t = JSON.stringify({ ...st, decoyOn });
      const b = await C.seal(key!, t);
      await patch((m) => { if (x) m.alt = x.alt; }, { put: { blob: b, ...(x ? { blob2: x.blob2 } : {}) } });
      lastIv = b.iv; lastText = t;
    } catch (e) { console.error(e); }
    st.decoyOn = decoyOn;
  }
  return st;
}
/** Un second carnet que personne ne peut ouvrir : même forme qu'un vrai, clés jetées aussitôt. */
async function dummy() {
  const raw = C.rawKey();
  const alt = { salt: C.b64(C.randomBytes(16)), iter: C.PIN_ITER, wrap: await C.seal(await C.importRaw(C.rawKey()), raw) };
  const blob2 = await C.seal(await C.importRaw(raw), decoyText());
  raw.fill(0);
  return { alt, blob2 };
}

export async function create(state: State) {
  const k = await C.newKey(), m: Meta = { v: 1, prot: 'none' }, text = JSON.stringify(state);
  const blob = await C.seal(k, text);
  await transact([], () => ({ put: { meta: m, dk: k, blob } }));
  key = k; meta = m; lastIv = blob.iv; lastText = text;
}

let pending: State | null = null;
/** Appelée si un enregistrement échoue (stockage plein…), pour prévenir. */
export let onSaveError: (e: unknown) => void = (e) => console.error(e);
export const setSaveErrorHandler = (f: (e: unknown) => void) => { onSaveError = f; };
let timer: any = 0, fails = 0;
let chain: Promise<void> = Promise.resolve();
/** Enregistre (chiffré) en regroupant les saisies rapprochées. */
export function save(state: State) {
  pending = state;
  clearTimeout(timer);
  timer = setTimeout(flush, 250);
}
export function flush() {
  clearTimeout(timer);
  if (!pending) return chain;
  const s = pending;
  pending = null;
  // La clé et le carnet sont lus au moment d'écrire (pas avant) : un changement de code en cours est terminé, sa nouvelle clé sert.
  // Un échec ne perd rien : on garde l'état et on réessaie, de plus en plus lentement, jusqu'à la réussite.
  chain = chain.then(() => write(s)).then(() => { if (fails) { fails = 0; onSaveError(null); } }, (e) => { if (!pending && fails < 40) { pending = s; clearTimeout(timer); timer = setTimeout(flush, Math.min(60000, 2000 * 2 ** Math.min(5, fails++))); } onSaveError(e); });
  return chain;
}

async function write(s: State): Promise<void> {
  for (let i = 0; i < 4; i++) {
    if (!key || !meta) return; // verrouillé : rien à écrire
    const text = JSON.stringify(s), box = await C.seal(key, text), slot = BLOB();
    let err: unknown = null;
    await transact(['meta', slot], (now) => { try { same(now, true); } catch (e) { err = e; return null; } return { put: { [slot]: box } }; });
    if (!err) { lastIv = box.iv; lastText = text; return; }
    if (err instanceof Stale || !(await absorb(s))) return onStale();
  }
  throw new Error('conflit');
}
/** Fusionne dans `s` ce que l'autre copie a écrit. false : le carnet ne s'ouvre plus avec notre clé. */
async function absorb(s: State): Promise<boolean> {
  const other = await get<C.Box>(BLOB());
  if (!other || other.iv === lastIv) return !!other;
  let text: string;
  try { text = await C.openText(key!, other); } catch { return false; }
  const out = merge3(normalize(JSON.parse(lastText || 'null')), normalize(JSON.parse(text)), s);
  for (const k of Object.keys(s)) delete (s as any)[k];
  Object.assign(s, out);
  decoyOn = isProtected() && !!s.decoyOn;
  lastIv = other.iv; lastText = text;
  onMerged(s);
  return true;
}
/** Écran verrouillé : le code a pu changer dans une autre copie (sa longueur aussi). */
export async function peek() {
  if (key) return;
  const m = await get<Meta>('meta');
  if (!key && m) meta = m;
}
/** Au retour dans l'app : 'same', 'newer' (une autre copie a écrit) ou 'stale' (code changé, données effacées). */
export async function changed(): Promise<'same' | 'newer' | 'stale'> {
  if (!key || !meta || pending) return 'same';
  await chain;
  const m = await get<Meta>('meta'), b = await get<C.Box>(BLOB());
  if (!key || pending) return 'same';
  return ident(m) !== ident(meta) ? 'stale' : b && b.iv !== lastIv ? 'newer' : 'same';
}
/** Ajoute à `s` ce que l'autre copie a écrit (rien n'est perdu, même une saisie faite pendant la lecture). false : à recharger. */
export const catchUp = (s: State) => {
  let ok = true;
  chain = chain.then(async () => { if (key) ok = await absorb(s); }).catch((e) => onSaveError(e));
  return chain.then(() => ok);
};

/** Un court texte chiffré avec la clé ouverte, puis relu avec la même : gardé en mémoire pendant le verrouillage, jamais écrit (0.155). */
export const sealText = (x: string) => (key ? C.seal(key, x) : null);
export const openSealed = async (b: C.Box) => { try { return key ? await C.openText(key, b) : ''; } catch { return ''; } };
/** Oublie la clé et les données en mémoire (verrouillage). */
export async function lock() {
  // Une saisie arrivée pendant l'écriture part aussi, dans le bon carnet. Stockage en panne : un seul essai, verrouiller passe avant.
  const was = fails; do { await flush(); } while (pending && fails <= was);
  clearTimeout(timer);
  forget();
}
function forget() {
  fails = 0; pending = null; key = null; bioKek = null; decoy = false; decoyOn = false; lastIv = ''; lastText = '';
}

/* ---------- Essais de code ---------- */
const delays = [0, 0, 0, 0, 0, 30, 60, 300, 900, 3600];
const delayMs = () => delays[Math.min(meta?.fails || 0, delays.length - 1)] * 1000;
let waitUntil = 0; // même attente, mesurée par une horloge que les réglages du téléphone ne changent pas
export const lockedFor = () => {
  // Date corrigée sans fermer l'app : l'attente repart de maintenant, sinon elle resterait bloquée à sa valeur.
  if (meta && (meta.lockUntil || 0) > Date.now() + delayMs()) meta = { ...meta, lockUntil: Date.now() + delayMs() };
  const byDate = Math.min(Math.max(0, (meta?.lockUntil || 0) - Date.now()), delayMs());
  return Math.ceil(Math.max(byDate, waitUntil - performance.now(), 0) / 1000);
};
/** Une attente plus longue que le délai normal vient d'une date déréglée : elle repart de maintenant, sinon elle ne finirait jamais. */
async function fixClock(started?: number) {
  if (!meta || (meta.lockUntil || 0) <= Date.now() + delayMs()) return;
  const until = Math.min(Date.now() + delayMs(), started || Infinity); // attente déjà commencée dans cette copie : elle n'est pas relancée
  try { await patch((m) => { m.lockUntil = until; }); } catch { meta = { ...meta, lockUntil: until }; }
}
async function failed() {
  waitUntil = performance.now() + delays[Math.min((meta!.fails || 0) + 1, delays.length - 1)] * 1000;
  try {
    await patch((m) => { m.fails = (m.fails || 0) + 1; m.lockUntil = Date.now() + delays[Math.min(m.fails, delays.length - 1)] * 1000; });
  } catch { meta = { ...meta!, fails: (meta!.fails || 0) + 1 }; }
}
/** Un code juste ne doit jamais être refusé parce que ce détail n'a pas pu être écrit. */
async function succeeded() {
  waitUntil = 0;
  if (!meta!.fails && !meta!.lockUntil) return;
  try { await patch((m) => { m.fails = 0; m.lockUntil = 0; }); } catch { meta = { ...meta!, fails: 0, lockUntil: 0 }; }
}
/** Chiffres du code, ou 0 si c'est une phrase. */
const lenOf = (pin: string) => (/^\d{4,6}$/.test(norm(pin)) ? norm(pin).length : 0);
/** Un même « é » peut s'écrire de deux façons, et certains claviers changent d'eux-mêmes ' en ’, -- en —, ou doublent une espace : on ramène
 * tout à une seule forme, sinon la bonne phrase serait refusée. NE PLUS CHANGER cette règle : elle fait partie de la clé des carnets existants. */
export const norm = (pin: string) => pin.normalize('NFKC').replace(/[\u2018\u2019\u02BC]/g, "'").replace(/[\u201C\u201D\u00AB\u00BB]/g, '"').replace(/[-\u2010-\u2015]+/g, '-').replace(/\s+/g, ' ').trim();
/** Ouvre une clé emballée par un code ; null si ce n'est pas le bon. */
async function unwrap(pin: string, x: { salt: string; iter: number; wrap: C.Box }): Promise<Uint8Array | null> {
  try { return await C.openBytes(await C.deriveKey(norm(pin), C.unb64(x.salt), x.iter), x.wrap); } catch { return null; }
}
/** Avant d'ouvrir : une autre copie a pu changer ou retirer le code. false : à recharger. */
async function refresh() {
  const started = meta?.lockUntil;
  meta = (await get<Meta>('meta')) || null;
  if (!meta?.pin) { onStale(); return false; }
  await fixClock(started);
  return true;
}
/** Installe la clé trouvée et lit le carnet ; si la lecture échoue, rien ne reste ouvert. */
async function enter(raw: Uint8Array, other: boolean): Promise<State> {
  key = await C.importRaw(raw);
  raw.fill(0);
  decoy = other;
  try { return await readState(); } catch (e) { forget(); throw e; }
}

/** Déverrouille avec le code. Après 5 erreurs : attente croissante, jamais d'effacement. */
export async function unlockPin(pin: string): Promise<State | null> {
  if (!(await refresh()) || lockedFor() > 0) return null;
  const m = meta!;
  // Les deux carnets sont toujours essayés : le temps d'ouverture ne dit pas lequel s'ouvre.
  const [real, other] = await Promise.all([unwrap(pin, m.pin!), unwrap(pin, m.alt || m.pin!)]);
  const raw = real || (m.alt ? other : null);
  if (!raw) { await failed(); return null; }
  // Le faux code ne remet pas les erreurs à zéro : il ne doit pas aider à deviner le vrai.
  if (real) await succeeded();
  return enter(raw, !real);
}

/** Change la protection : nouvelle clé de données, emballée par le code (et le verrou du téléphone si demandé). */
// Passe après tout enregistrement en attente. Vérifie, dans la transaction, que l'autre copie n'a rien changé ; sinon fusionne et recommence.
async function rekey(state: State, make: () => Promise<{ m: (old: Meta) => Meta; k: CryptoKey; text: string; put?: Record<string, any>; del?: string[]; done?: () => void }>) {
  if (!key || !state) throw new Error('verrouillé'); // verrouillée entre-temps : jamais un carnet vide à la place du vrai (0.139)
  clearTimeout(timer);
  const left = pending, d0 = decoy; pending = null;
  const job = chain.catch(() => {}).then(async () => {
    for (let i = 0; i < 4; i++) {
      const x = await make(), slot = BLOB(), blob = await C.seal(x.k, x.text);
      if (!key || decoy !== d0) throw new Error('verrouillé'); // verrouillée, ou autre carnet ouvert, pendant le chiffrement : on n'écrit rien
      let err: unknown = null, next: Meta | null = null;
      await transact(['meta', slot], (now) => {
        try { next = x.m(same(now, true)); } catch (e) { err = e; return null; }
        return { put: { ...x.put, meta: next, [slot]: blob }, del: x.del };
      });
      if (!err) { key = x.k; meta = next; lastIv = blob.iv; lastText = x.text; x.done?.(); return; }
      if (err instanceof Stale || !(await absorb(state))) { onStale(); throw new Error('périmé'); }
    }
    throw new Error('conflit');
  });
  // Refusé (stockage en panne) : ce qui attendait d'être enregistré attend toujours.
  chain = job.catch(() => { if (left && !pending && key) save(left); });
  return job;
}
const wrapPin = async (pin: string, raw: Uint8Array) => { const salt = C.randomBytes(16); return { salt: C.b64(salt), iter: C.PIN_ITER, wrap: await C.seal(await C.deriveKey(norm(pin), salt), raw) }; };

async function rekeyReal(state: State, pin: string, bio: { id: string; salt: string; kek: CryptoKey } | null) {
  await rekey(state, async () => {
    // Le faux code a la longueur du vrai : si elle change, il ne pourrait plus être tapé. On le retire (et on le dit).
    const keep = !!meta?.alt && decoyOn && meta.pin?.len === lenOf(pin);
    const raw = C.rawKey(), other = keep ? null : await dummy();
    const p = { ...(await wrapPin(pin, raw)), len: lenOf(pin) };
    const b = bio ? { id: bio.id, salt: bio.salt, wrap: await C.seal(bio.kek, raw) } : undefined;
    const k = await C.importRaw(raw);
    raw.fill(0);
    return {
      k, text: JSON.stringify({ ...state, decoyOn: keep }), del: ['dk'], put: other ? { blob2: other.blob2 } : {},
      m: (old) => ({ v: 1, prot: 'pin', pin: p, ...(b ? { bio: b } : {}), alt: other ? other.alt : old.alt }),
      done: () => { decoyOn = keep; state.decoyOn = keep; bioKek = bio?.kek || null; },
    };
  });
}

/** Ce que le changement a retiré : déverrouillage par le téléphone, faux code (à réactiver). */
export async function setPin(state: State, pin: string): Promise<{ bioLost: boolean; decoyLost: boolean }> {
  if (decoy) {
    // Avec le faux code : change le code de l'autre carnet seulement (même longueur, imposée par le clavier du verrou).
    if (lenOf(pin) !== meta?.pin?.len) throw new Error('longueur');
    await rekey(state, async () => {
      const raw = C.rawKey(), alt = await wrapPin(pin, raw), k = await C.importRaw(raw);
      raw.fill(0);
      return { k, text: JSON.stringify(state), m: (old) => ({ ...old, alt }) };
    });
    return { bioLost: false, decoyLost: false };
  }
  const had = !!meta?.bio, hadDecoy = decoyOn;
  const bio = meta?.bio && bioKek ? { id: meta.bio.id, salt: meta.bio.salt, kek: bioKek } : null;
  await rekeyReal(state, pin, bio);
  return { bioLost: had && !bio, decoyLost: hadDecoy && !decoyOn };
}
/** Avec le faux code seulement : longueur imposée au nouveau code, ou -1 si ce doit être une phrase. 0 : libre. */
export const forcedLen = () => (decoy ? meta?.pin?.len || -1 : 0);
export async function removePin(state: State) {
  if (decoy) return; // avec le faux code, rien ne change la protection du vrai carnet
  await rekey(state, async () => {
    const k = await C.newKey();
    return { k, text: JSON.stringify({ ...state, decoyOn: undefined }), put: { dk: k }, del: ['blob2'], m: () => ({ v: 1, prot: 'none' }), done: () => { decoyOn = false; delete state.decoyOn; bioKek = null; } };
  });
}

/** Vérifie le code (changer le code, réglages sensibles) avec la même attente croissante que l'écran verrouillé.
 * Avec le faux code, c'est lui qui est vérifié : accepter n'importe quoi trahirait l'autre carnet. */
export async function checkPin(pin: string) {
  if (!meta?.pin || lockedFor() > 0) return false;
  const raw = await unwrap(pin, decoy ? meta.alt! : meta.pin);
  if (!raw) { await failed(); return false; }
  raw.fill(0);
  if (!decoy) await succeeded();
  return true;
}

/** Crée, remplace ou retire (`pin` vide) le faux code, et le retient dans le vrai carnet, en une seule écriture. */
async function putDecoy(state: State, on: boolean, other: { alt: any; blob2: C.Box }) {
  await rekey(state, async () => {
    const k = key!;
    return { k, text: JSON.stringify({ ...state, decoyOn: on }), put: { blob2: other.blob2 }, m: (old) => ({ ...old, alt: other.alt }), done: () => { decoyOn = on; state.decoyOn = on; } };
  });
}
/** Même longueur que le vrai code. Le second carnet repart de `fake`. */
export async function setDecoy(pin: string, fake: State, state: State) {
  if (!meta?.pin || lenOf(pin) !== meta.pin.len) return false;
  if (decoy) { decoyOn = true; state.decoyOn = true; return true; } // dans l'autre carnet : même apparence, sans effet
  const raw = C.rawKey(), alt = await wrapPin(pin, raw), k2 = await C.importRaw(raw);
  raw.fill(0);
  await putDecoy(state, true, { alt, blob2: await C.seal(k2, JSON.stringify(fake)) });
  return true;
}
export async function removeDecoy(state: State) {
  if (!meta) return;
  if (decoy) { decoyOn = false; state.decoyOn = false; return; }
  await putDecoy(state, false, await dummy()); // remplacé par un carnet que personne ne peut ouvrir
}

/* ---------- Déverrouillage par le verrou du téléphone (clé d'accès + PRF) ---------- */
const rp = () => location.hostname;
export const bioSupported = () => !!(window.PublicKeyCredential && navigator.credentials && location.protocol === 'https:');

async function prfKek(id: Uint8Array, salt: Uint8Array): Promise<CryptoKey | null> {
  const cred: any = await whileAsking(() => navigator.credentials.get({
    publicKey: {
      challenge: C.randomBytes(32) as BufferSource,
      rpId: rp(),
      allowCredentials: [{ type: 'public-key', id: id as BufferSource }],
      userVerification: 'required',
      extensions: { prf: { eval: { first: salt } } } as any,
    },
  }));
  const out = cred?.getClientExtensionResults?.().prf?.results?.first;
  return out ? C.deriveFromBytes(out, salt) : null;
}

/** Active le secours par le verrou du téléphone. Demande le code actuel (pour ré-emballer la clé). */
export async function enableBio(state: State, pin: string): Promise<'ok' | 'unsupported' | 'cancel' | 'badpin'> {
  const k0 = key;
  if (!(await checkPin(pin))) return 'badpin';
  if (decoy) return 'unsupported'; // l'autre carnet ne doit pas remplacer le secours du vrai
  try {
    const cred: any = await whileAsking(() => navigator.credentials.create({
      publicKey: {
        challenge: C.randomBytes(32) as BufferSource,
        rp: { id: rp(), name: 'Nacre' },
        user: { id: C.randomBytes(16) as BufferSource, name: 'nacre', displayName: 'Nacre' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { userVerification: 'required', residentKey: 'discouraged', authenticatorAttachment: 'platform' },
        extensions: { prf: {} } as any,
      },
    }));
    if (!cred) return 'cancel';
    if (!cred.getClientExtensionResults?.().prf?.enabled) return 'unsupported';
    const id = new Uint8Array(cred.rawId);
    const salt = C.randomBytes(32);
    const kek = await prfKek(id, salt);
    if (!kek) return 'unsupported';
    if (key !== k0) return 'cancel'; // verrouillée, ou autre carnet ouvert, pendant la demande du téléphone
    await rekeyReal(state, pin, { id: C.b64(id), salt: C.b64(salt), kek });
    return 'ok';
  } catch (e: any) {
    return e?.name === 'NotAllowedError' ? 'cancel' : 'unsupported';
  }
}

export async function unlockBio(): Promise<State | null> {
  if (!(await refresh()) || !meta?.bio) return null;
  try {
    const kek = await prfKek(C.unb64(meta.bio.id), C.unb64(meta.bio.salt));
    if (!kek) return null;
    const raw = await C.openBytes(kek, meta.bio.wrap);
    await succeeded();
    const st = await enter(raw, false);
    bioKek = kek;
    return st;
  } catch {
    return null;
  }
}

/** « Code oublié », l'app étant ouverte : le verrou du téléphone confirme à la place du code. Rien n'est ouvert ni rechargé, et la clé du téléphone reste prête pour que setPin la garde.
 * Avec le faux code, la réponse est la même, sans toucher à celle du vrai carnet. */
export async function confirmBio(): Promise<boolean> {
  const k0 = key;
  if (!k0 || !(await refresh()) || !meta?.bio) return false;
  try {
    const kek = await prfKek(C.unb64(meta.bio.id), C.unb64(meta.bio.salt));
    if (!kek) return false;
    const raw = await C.openBytes(kek, meta.bio.wrap); raw.fill(0);
    if (key !== k0) return false; // verrouillée, ou autre carnet ouvert, pendant la demande
    await succeeded(); if (!decoy) bioKek = kek; // la même attente remise à zéro dans les deux carnets
    return true;
  } catch { return false; }
}

export async function disableBio(state: State, pin: string) {
  if (!(await checkPin(pin))) return false;
  if (decoy) return true;
  await rekeyReal(state, pin, null);
  return true;
}

/** Efface tout ce que Nacre a enregistré sur cet appareil. */
export async function wipe() {
  if (decoy) {
    // Efface seulement l'autre carnet : il repart vide, avec le même code. Le vrai n'est pas touché.
    clearTimeout(timer); pending = null;
    await chain.catch(() => {});
    const blob2 = await C.seal(key!, 'null');
    await transact([], () => ({ put: { blob2 } }));
    forget();
    return;
  }
  clearTimeout(timer);
  pending = null;
  await chain.catch(() => {}); // une écriture en cours se termine avant l'effacement
  forget();
  meta = null;
  if (conn) { try { (await conn).close(); } catch {} conn = null; }
  await new Promise<void>((res) => {
    const r = indexedDB.deleteDatabase(DB);
    r.onsuccess = r.onerror = r.onblocked = () => res();
  });
  try { indexedDB.deleteDatabase('nacre-notif'); } catch {}
  // Uniquement les réglages de Nacre : d'autres apps peuvent partager ce stockage.
  try { for (const k of ['nacre-t', 'nacre-d', 'nacre-l', 'nacre-z']) localStorage.removeItem(k); } catch {}
}

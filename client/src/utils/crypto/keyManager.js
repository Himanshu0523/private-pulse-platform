const DB_NAME = 'pulse-crypto';
const STORE_NAME = 'keys';
const KEY_ID = 'identity-private-key';

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveToStore(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(value, key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function getFromStore(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Derives a strong wrapping key from a password using PBKDF2.
 */
async function deriveWrappingKey(password, salt) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 600000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['wrapKey', 'unwrapKey']
  );
}

/**
 * Generates an ECDH P-256 key pair. Private key is non-extractable.
 */
async function generateIdentityKeyPair() {
  return crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true, // publicKey must be exportable; privateKey extractable only for wrapKey
    ['deriveKey', 'deriveBits']
  );
}

/**
 * Creates and securely stores an ECDH identity key pair.
 * Private key is wrapped with a PBKDF2-derived key and stored in IndexedDB.
 * Public key (JWK) is stored separately and returned for upload to server.
 *
 * @param {string} password - User's login password (used for PBKDF2 key derivation)
 * @returns {Promise<object>} publicKeyJwk — upload this to /api/keys/public
 */
export async function createAndStoreKeys(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const wrappingKey = await deriveWrappingKey(password, salt);

  const keyPair = await generateIdentityKeyPair();

  // Generate a single IV for the wrapping operation
  const iv = crypto.getRandomValues(new Uint8Array(12));

  // Wrap the private key once using the correct IV
  const wrappedKey = await crypto.subtle.wrapKey(
    'pkcs8',
    keyPair.privateKey,
    wrappingKey,
    { name: 'AES-GCM', iv }
  );

  // Export public key as JWK for storage + server upload
  const publicKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);

  // Store wrapped private key, salt, and IV in IndexedDB
  await saveToStore(KEY_ID, {
    salt: Array.from(salt),
    wrappedKey: Array.from(new Uint8Array(wrappedKey)),
    iv: Array.from(iv),
  });

  // Store public key separately for fast retrieval
  await saveToStore('publicKey', publicKeyJwk);

  return publicKeyJwk;
}

/**
 * Loads and unwraps the stored private key using the user's password.
 *
 * @param {string} password
 * @returns {Promise<CryptoKey>} Non-extractable ECDH private key
 */
export async function loadPrivateKey(password) {
  const stored = await getFromStore(KEY_ID);
  if (!stored) throw new Error('No private key found in this browser. Please set up encryption first.');

  const salt = new Uint8Array(stored.salt);
  const wrappedKey = new Uint8Array(stored.wrappedKey);
  const iv = new Uint8Array(stored.iv);

  const wrappingKey = await deriveWrappingKey(password, salt);

  return crypto.subtle.unwrapKey(
    'pkcs8',
    wrappedKey,
    wrappingKey,
    { name: 'AES-GCM', iv },
    { name: 'ECDH', namedCurve: 'P-256' },
    false, // private key stays non-extractable after unwrap
    ['deriveKey', 'deriveBits']
  );
}

/**
 * Retrieves the stored public key JWK from IndexedDB.
 */
export async function getStoredPublicKey() {
  return getFromStore('publicKey');
}

/**
 * Returns true if the browser already has keys set up.
 */
export async function hasStoredKeys() {
  const stored = await getFromStore(KEY_ID);
  return !!stored;
}
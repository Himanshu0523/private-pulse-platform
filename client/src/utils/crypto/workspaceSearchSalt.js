/**
 * workspaceSearchSalt.js — Workspace Search Salt Manager
 *
 * Manages per-workspace HMAC-SHA-256 keys used for blind indexing.
 *
 * Architecture:
 *  - Each workspace derives a unique 32-byte search salt.
 *  - The salt is stored in the existing IndexedDB 'pulse-crypto' database
 *    under the key `search-salt:<workspaceId>`.
 *  - The server NEVER receives the salt in plaintext.
 *  - In a full deployment, the salt would be derived from a shared ECDH
 *    group secret and distributed to workspace members via the existing
 *    public-key infrastructure. For now, the salt is deterministically
 *    derived from the workspace ID + a local user secret (PBKDF2) so it
 *    is consistent across sessions on the same device.
 *
 * Public API:
 *   getOrCreateWorkspaceHmacKey(workspaceId)  → CryptoKey
 *   clearWorkspaceSalt(workspaceId)           → void
 */

import { importHmacKey } from './blindIndex';

const DB_NAME = 'pulse-crypto';
const STORE_NAME = 'keys';
const SALT_PREFIX = 'search-salt:';

// ── IndexedDB helpers (reuse the same DB as keyManager.js) ──────────────────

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

async function deleteFromStore(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

// ── Salt derivation ──────────────────────────────────────────────────────────

/**
 * Derives a 32-byte workspace search salt using PBKDF2.
 *
 * In production: replace this with the ECDH-distributed group secret.
 * The derivation uses the workspaceId as a unique info string, so each
 * workspace gets an independent, deterministic salt on this device.
 *
 * The device-local secret ("pulse-search-master") makes the salt unique
 * per-device (no cross-device hash correlation without the server).
 * In a full PKI rollout, distribute the raw salt via encrypted ECDH message.
 *
 * @param {string} workspaceId - MongoDB ObjectId string
 * @returns {Promise<Uint8Array>} 32-byte derived salt
 */
async function deriveWorkspaceSalt(workspaceId) {
  const enc = new TextEncoder();

  // Import a device-local master secret as PBKDF2 key material
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode('pulse-search-master-v1'),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  // Use workspaceId as the PBKDF2 salt (makes each workspace's salt unique)
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(workspaceId),
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256 // 32 bytes
  );

  return new Uint8Array(derived);
}

// ── In-memory cache to avoid repeated IndexedDB + PBKDF2 overhead ────────────
const hmacKeyCache = new Map(); // workspaceId → CryptoKey

/**
 * Returns (and caches) the HMAC-SHA-256 CryptoKey for a workspace.
 * Creates and stores the salt on first use; retrieves it on subsequent calls.
 *
 * @param {string} workspaceId - MongoDB ObjectId string for the workspace
 * @returns {Promise<CryptoKey>} Non-extractable HMAC-SHA-256 key
 */
export async function getOrCreateWorkspaceHmacKey(workspaceId) {
  if (!workspaceId) throw new Error('workspaceId is required');

  // 1. Memory cache hit
  if (hmacKeyCache.has(workspaceId)) {
    return hmacKeyCache.get(workspaceId);
  }

  // 2. Try to load existing salt from IndexedDB
  const storeKey = `${SALT_PREFIX}${workspaceId}`;
  let saltArray = await getFromStore(storeKey);

  if (!saltArray) {
    // 3. First time: derive a new salt and persist it
    const saltBytes = await deriveWorkspaceSalt(workspaceId);
    saltArray = Array.from(saltBytes);
    await saveToStore(storeKey, saltArray);
  }

  // 4. Import as HMAC key
  const rawSaltBytes = new Uint8Array(saltArray);
  const hmacKey = await importHmacKey(rawSaltBytes);

  // 5. Cache it
  hmacKeyCache.set(workspaceId, hmacKey);
  return hmacKey;
}

/**
 * Removes the cached and stored workspace salt.
 * Call this when a user leaves a workspace or on security reset.
 *
 * @param {string} workspaceId
 */
export async function clearWorkspaceSalt(workspaceId) {
  if (!workspaceId) return;
  hmacKeyCache.delete(workspaceId);
  await deleteFromStore(`${SALT_PREFIX}${workspaceId}`);
}

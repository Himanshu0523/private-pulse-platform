import { deriveSharedKey } from './hkdf';

/**
 * Encrypts plaintext for a specific recipient using hybrid encryption.
 *
 * Flow:
 *   1. Generate a random one-time AES-256-GCM key (messageKey)
 *   2. Encrypt the plaintext with messageKey → ciphertext + iv
 *   3. Derive a shared ECDH key from senderPrivate + recipientPublic
 *   4. Wrap (encrypt) the messageKey with the ECDH shared key → encryptedKey + keyIv
 *   5. Return all four values for storage and transmission
 *
 * @param {string} plaintext
 * @param {CryptoKey} recipientPublicKey - imported P-256 ECDH public key
 * @param {CryptoKey} senderPrivateKey   - non-extractable P-256 ECDH private key
 * @returns {Promise<{ciphertext: string, encryptedKey: string, iv: string, keyIv: string}>}
 *   All ArrayBuffers are returned as base64 strings for JSON transmission.
 */
export async function encryptForRecipient(plaintext, recipientPublicKey, senderPrivateKey) {
  const encoder = new TextEncoder();
  const messageBytes = encoder.encode(plaintext);

  // 1. Generate a one-time AES-256-GCM message key
  const messageKey = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true, // must be extractable to wrap it
    ['encrypt', 'decrypt']
  );

  // 2. Encrypt the message with the message key
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    messageKey,
    messageBytes
  );

  // 3. Derive ECDH shared key from sender private + recipient public
  const sharedKey = await deriveSharedKey(senderPrivateKey, recipientPublicKey);

  // 4. Wrap the message key with a separate IV
  const keyIv = crypto.getRandomValues(new Uint8Array(12));
  const encryptedKey = await crypto.subtle.wrapKey(
    'raw',
    messageKey,
    sharedKey,
    { name: 'AES-GCM', iv: keyIv }
  );

  // 5. Return everything as base64 strings for JSON-safe transmission
  const toBase64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));

  return {
    ciphertext: toBase64(ciphertext),
    encryptedKey: toBase64(encryptedKey),
    iv: toBase64(iv),
    keyIv: toBase64(keyIv),
    algorithm: 'AES-GCM',
  };
}
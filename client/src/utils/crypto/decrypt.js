import { deriveSharedKey, importPublicKey } from './hkdf';

/**
 * Decrypts a message encrypted with encryptForRecipient().
 *
 * Flow (mirror of encrypt):
 *   1. Import the sender's public key from JWK
 *   2. Derive the same ECDH shared key from recipientPrivate + senderPublic
 *   3. Unwrap the message key using the shared key + keyIv
 *   4. Decrypt the ciphertext using the message key + iv
 *
 * @param {object} payload
 * @param {string} payload.ciphertext        - base64
 * @param {string} payload.encryptedKey      - base64
 * @param {string} payload.iv                - base64
 * @param {string} payload.keyIv             - base64 (separate IV for key wrapping)
 * @param {object} payload.senderPublicKeyJwk - JWK of sender's ECDH public key
 * @param {CryptoKey} recipientPrivateKey    - non-extractable ECDH private key
 * @returns {Promise<string>} decrypted plaintext
 */
export async function decryptFromSender(payload, recipientPrivateKey, overridePublicKey) {
  const { ciphertext, encryptedKey, iv, keyIv, senderPublicKeyJwk } = payload;

  // Helper: base64 → Uint8Array
  const fromBase64 = (b64) => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

  // 1. Import sender's public key if not overridden
  const senderPublicKey = overridePublicKey || await importPublicKey(senderPublicKeyJwk);

  // 2. Derive the same shared key (recipient private + sender public = same secret as sender derived)
  const sharedKey = await deriveSharedKey(recipientPrivateKey, senderPublicKey);

  // 3. Unwrap the message key using the shared key and keyIv
  const messageKey = await crypto.subtle.unwrapKey(
    'raw',
    fromBase64(encryptedKey),
    sharedKey,
    { name: 'AES-GCM', iv: fromBase64(keyIv) },
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  // 4. Decrypt the message ciphertext
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(iv) },
    messageKey,
    fromBase64(ciphertext)
  );

  return new TextDecoder().decode(decrypted);
}
import { useState, useEffect, useCallback } from 'react';
import {
  createAndStoreKeys,
  loadPrivateKey,
  getStoredPublicKey,
  hasStoredKeys,
} from '@/utils/crypto/keyManager';
import { encryptForRecipient, decryptFromSender } from '@/utils/crypto';
import { importPublicKey } from '@/utils/crypto/hkdf';
import apiClient from '@/services/axios';

// In-memory cache for recipient public keys (survives re-renders)
const publicKeyCache = new Map();

/**
 * Fetches a user's public key from the server and imports it.
 * @param {string} userId
 * @returns {Promise<CryptoKey>}
 */
async function fetchPublicKey(userId) {
  if (publicKeyCache.has(userId)) return publicKeyCache.get(userId);
  try {
    const res = await apiClient.get(`/keys/public/${userId}`, {
      validateStatus: (status) => (status >= 200 && status < 300) || status === 404,
    });
    if (res.status === 404 || !res.data?.publicKey) return null;
    const key = await importPublicKey(res.data.publicKey);
    publicKeyCache.set(userId, key);
    return key;
  } catch (err) {
    throw err;
  }
}

/**
 * Main encryption hook.
 *
 * Usage:
 *   const { ready, error, initialize, encryptFor, decrypt } = useEncryption();
 *
 * After login, call `initialize(password)` to load or create the identity key.
 * Once `ready` is true, use `encryptFor(recipientId, plaintext)` and `decrypt(payload)`.
 */
export function useEncryption() {
  const [privateKey, setPrivateKey] = useState(null);
  const [publicKeyJwk, setPublicKeyJwk] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Load keys if they exist, or create them if not.
   * Must be called with the user's password (used for PBKDF2 wrapping).
   */
  const initialize = useCallback(async (password) => {
    try {
      setError(null);
      const keysExist = await hasStoredKeys();

      if (!keysExist) {
        // First time setup: generate and upload
        const jwk = await createAndStoreKeys(password);
        setPublicKeyJwk(jwk);
        // Upload public key to server
        await apiClient.post('/keys/public', { publicKey: jwk });
      } else {
        const storedPub = await getStoredPublicKey();
        setPublicKeyJwk(storedPub);
      }

      // Load private key (works for both new and existing)
      const priv = await loadPrivateKey(password);
      setPrivateKey(priv);
      setReady(true);
    } catch (err) {
      console.error('Encryption initialization failed:', err);
      setError(err.message || 'Failed to initialize encryption');
      setReady(false);
    }
  }, []);

  /**
   * Encrypt a message for a single recipient (direct chat).
   * Returns an object ready to be sent via Socket.IO (all fields are base64 strings).
   */
  const encryptFor = useCallback(
    async (recipientId, plaintext) => {
      if (!privateKey || !publicKeyJwk) throw new Error('Encryption not ready');
      const recipientPub = await fetchPublicKey(recipientId);
      if (!recipientPub) {
        throw new Error('Recipient has not initialized end-to-end encryption keys yet.');
      }
      const result = await encryptForRecipient(plaintext, recipientPub, privateKey);
      return {
        ...result,
        senderPublicKeyJwk: publicKeyJwk, // attach our public key so the recipient can decrypt
        keyVersion: 1,
      };
    },
    [privateKey, publicKeyJwk]
  );

  /**
   * Decrypt a message payload received from another user.
   */
  const decrypt = useCallback(
    async (payload, otherParticipantId) => {
      if (!privateKey) throw new Error('Encryption not ready');
      let overridePublicKey;
      if (otherParticipantId) {
        overridePublicKey = await fetchPublicKey(otherParticipantId);
      }
      return decryptFromSender(payload, privateKey, overridePublicKey);
    },
    [privateKey]
  );

  return { ready, error, initialize, encryptFor, decrypt, privateKey };
}
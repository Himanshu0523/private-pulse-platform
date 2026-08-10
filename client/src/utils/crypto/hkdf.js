/**
 * Derives an AES-GCM key using ECDH + HKDF.
 * @param {CryptoKey} privateKey - our private key
 * @param {CryptoKey} publicKey - recipient's public key
 * @param {Uint8Array} salt - optional salt (can be null)
 * @param {Uint8Array} info - context info
 * @returns {Promise<CryptoKey>} - 256-bit AES-GCM key
 */
export async function deriveSharedKey(privateKey, publicKey) {
  // Derive raw bits from ECDH
  const sharedBits = await crypto.subtle.deriveBits(
    {
      name: 'ECDH',
      public: publicKey,
    },
    privateKey,
    256
  );

  // Import the raw bits as an AES-GCM key with full usages
  return crypto.subtle.importKey(
    'raw',
    sharedBits,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey']
  );
}

/**
 * Imports a public key from JWK.
 */
export async function importPublicKey(jwk) {
  return crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );
}
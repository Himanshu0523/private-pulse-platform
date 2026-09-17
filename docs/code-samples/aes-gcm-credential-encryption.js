/**
 * Pulse Platform — Production Code Sample: AES-256-GCM Authenticated Encryption
 * Extracted from: server/src/services/credentialEncryption.service.js
 * 
 * Demonstrates:
 * - Authenticated symmetric encryption using AES-256-GCM.
 * - Cryptographically random 96-bit (12-byte) IV per encryption operation.
 * - Additional Authenticated Data (AAD) binding to ensure ciphertext cannot
 *   be swapped across tenants or user contexts.
 * - 128-bit authentication tag verification on decryption.
 */

const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard 96 bits for GCM
const DEFAULT_KEY_ID = 'kms-key-v1';

function getMasterKey() {
  const envKey = process.env.CREDENTIAL_ENCRYPTION_KEY || 'default_secret_master_key_for_private_pulse_32bytes!';
  return crypto.createHash('sha256').update(envKey).digest();
}

/**
 * Encrypt sensitive plaintext token using AES-256-GCM with context AAD binding.
 */
async function encrypt(plaintext, context = {}) {
  if (!plaintext) return null;
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = getMasterKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  // Bind ciphertext to workspace and user context via Additional Authenticated Data (AAD)
  if (context.workspaceId && context.userId) {
    const aad = `${context.workspaceId}:${context.userId}:${context.purpose || ''}`;
    cipher.setAAD(Buffer.from(aad, 'utf8'));
  }

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag();

  return {
    ciphertext: encrypted,
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
    keyId: DEFAULT_KEY_ID,
    algorithm: ALGORITHM,
    version: 1,
  };
}

/**
 * Decrypt payload and verify 128-bit GCM authentication tag and AAD.
 */
async function decrypt(encryptedData, context = {}) {
  if (!encryptedData) return null;
  const payload = typeof encryptedData === 'string' ? JSON.parse(encryptedData) : encryptedData;

  const key = getMasterKey();
  const iv = Buffer.from(payload.iv, 'hex');
  const tag = Buffer.from(payload.tag, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  if (context.workspaceId && context.userId) {
    const aad = `${context.workspaceId}:${context.userId}:${context.purpose || ''}`;
    decipher.setAAD(Buffer.from(aad, 'utf8'));
  }

  let decrypted = decipher.update(payload.ciphertext, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

module.exports = { encrypt, decrypt };

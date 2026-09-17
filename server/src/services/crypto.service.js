/**
 * Encryption Service
 * AES-256-GCM Authenticated Encryption & Decryption for Data at Rest compliance (GDPR & SOC2)
 */
const crypto = require('crypto');

const GCM_ALGORITHM = 'aes-256-gcm';
const CBC_ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 12; // 96 bits for GCM

const SECRET_KEY = process.env.ENCRYPTION_KEY 
  ? (process.env.ENCRYPTION_KEY.length === 64 ? Buffer.from(process.env.ENCRYPTION_KEY, 'hex') : crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY).digest())
  : crypto.scryptSync(process.env.JWT_SECRET || 'fallback-secret-key-32-bytes-long!', 'salt', 32);

/**
 * Encrypt a plaintext string using AES-256-GCM.
 * Returns authenticated payload: `iv_hex:tag_hex:ciphertext_hex`
 */
function encrypt(text) {
  if (!text) return text;
  if (isEncrypted(text)) return text;

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(GCM_ALGORITHM, SECRET_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt an encrypted payload string.
 * Supports AES-256-GCM (`iv:tag:ciphertext`) and legacy AES-256-CBC (`iv:ciphertext`).
 */
function decrypt(encryptedText) {
  if (!encryptedText || typeof encryptedText !== 'string') return encryptedText;

  const parts = encryptedText.split(':');

  // AES-256-GCM (3 parts: iv, authTag, ciphertext)
  if (parts.length === 3 && parts[0].length === 24 && parts[1].length === 32) {
    try {
      const iv = Buffer.from(parts[0], 'hex');
      const tag = Buffer.from(parts[1], 'hex');
      const ciphertext = parts[2];
      const decipher = crypto.createDecipheriv(GCM_ALGORITHM, SECRET_KEY, iv);
      decipher.setAuthTag(tag);
      let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch (err) {
      console.error('[CryptoService] GCM Decryption failed:', err.message);
      return encryptedText;
    }
  }

  // Legacy AES-256-CBC fallback (2 parts: iv, ciphertext)
  if (parts.length === 2 && parts[0].length === 32) {
    try {
      const iv = Buffer.from(parts[0], 'hex');
      const decipher = crypto.createDecipheriv(CBC_ALGORITHM, SECRET_KEY, iv);
      let decrypted = decipher.update(parts[1], 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch (err) {
      console.error('[CryptoService] Legacy CBC Decryption failed:', err.message);
      return encryptedText;
    }
  }

  return encryptedText;
}

/**
 * Check if a string matches the encrypted payload format.
 */
function isEncrypted(text) {
  if (typeof text !== 'string') return false;
  const parts = text.split(':');
  return (
    (parts.length === 3 && parts[0].length === 24 && parts[1].length === 32) ||
    (parts.length === 2 && parts[0].length === 32 && /^[0-9a-fA-F]+$/.test(parts[0]))
  );
}

module.exports = {
  encrypt,
  decrypt,
  isEncrypted
};

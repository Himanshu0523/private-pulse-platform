/**
 * Encryption Service
 * AES-256-CBC Encryption & Decryption for Data at Rest compliance (GDPR & SOC2)
 */
const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';
// Fallback to a default key for dev if ENCRYPTION_KEY is not set in env (must be 32 bytes / 64 hex chars)
const SECRET_KEY = process.env.ENCRYPTION_KEY 
  ? Buffer.from(process.env.ENCRYPTION_KEY, 'hex') 
  : crypto.scryptSync(process.env.JWT_SECRET || 'fallback-secret-key-32-bytes-long!', 'salt', 32);

/**
 * Encrypt a plaintext string.
 * Returns payload string in format: `iv_hex:ciphertext_hex`
 */
function encrypt(text) {
  if (!text) return text;
  // If already encrypted (format check), return as-is
  if (isEncrypted(text)) return text;

  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, SECRET_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  return `${iv.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt an encrypted payload string (`iv_hex:ciphertext_hex`).
 * Returns plaintext string.
 */
function decrypt(encryptedText) {
  if (!encryptedText || !isEncrypted(encryptedText)) return encryptedText;

  try {
    const [ivHex, cipherHex] = encryptedText.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, SECRET_KEY, iv);
    let decrypted = decipher.update(cipherHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('[CryptoService] Decryption failed:', err.message);
    return encryptedText; // Fallback to raw text if decryption fails
  }
}

/**
 * Check if a string matches the encrypted payload format (`32_hex_chars:hex_chars`).
 */
function isEncrypted(text) {
  if (typeof text !== 'string') return false;
  const parts = text.split(':');
  return parts.length === 2 && parts[0].length === 32 && /^[0-9a-fA-F]+$/.test(parts[0]);
}

module.exports = {
  encrypt,
  decrypt,
  isEncrypted
};

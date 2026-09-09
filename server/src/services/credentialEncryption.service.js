const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Recommended 96 bits for GCM
const DEFAULT_KEY_ID = 'kms-key-v1';

// Derive or format a 32-byte key from string
function getMasterKey() {
  const envKey = process.env.CREDENTIAL_ENCRYPTION_KEY || 'default_secret_master_key_for_private_pulse_32bytes!';
  return crypto.createHash('sha256').update(envKey).digest();
}

class CredentialEncryptionService {
  /**
   * Encrypt plaintext string using AES-256-GCM
   * @param {string} plaintext 
   * @param {Object} context 
   * @returns {Promise<Object>} Encrypted payload structure
   */
  async encrypt(plaintext, context = {}) {
    if (!plaintext) return null;
    const iv = crypto.randomBytes(IV_LENGTH);
    const key = getMasterKey();
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    // Optional AAD (Additional Authenticated Data) derived from context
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
   * Decrypt encrypted payload using AES-256-GCM
   * @param {Object|string} encryptedData 
   * @param {Object} context 
   * @returns {Promise<string>} Plaintext
   */
  async decrypt(encryptedData, context = {}) {
    if (!encryptedData) return null;
    let payload = encryptedData;
    if (typeof encryptedData === 'string') {
      try {
        payload = JSON.parse(encryptedData);
      } catch (e) {
        return null;
      }
    }

    const { ciphertext, iv, tag } = payload;
    if (!ciphertext || !iv || !tag) return null;

    const key = getMasterKey();
    const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(iv, 'hex'));
    decipher.setAuthTag(Buffer.from(tag, 'hex'));

    if (context.workspaceId && context.userId) {
      const aad = `${context.workspaceId}:${context.userId}:${context.purpose || ''}`;
      decipher.setAAD(Buffer.from(aad, 'utf8'));
    }

    let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  /**
   * Return currently active Key ID
   */
  getActiveKeyId() {
    return DEFAULT_KEY_ID;
  }

  /**
   * Key rotation interface
   */
  async rotateKeys() {
    return Promise.resolve();
  }
}

module.exports = new CredentialEncryptionService();

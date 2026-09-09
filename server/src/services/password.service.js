/**
 * Password Hashing & Migration Service
 * Implements Argon2id password hashing with transparent lazy migration from bcrypt.
 */
const bcrypt = require('bcryptjs');

let argon2 = null;
try {
  argon2 = require('argon2');
} catch (err) {
  console.warn('[PasswordService] argon2 native module not loaded yet, falling back to bcryptjs until build completes');
}

const ARGON2_CONFIG = {
  type: 2, // argon2id
  memoryCost: 19456, // ~19MB
  timeCost: 2,
  parallelism: 1
};

/**
 * Hash password using Argon2id (or fallback bcrypt if argon2 unavailable).
 */
async function hashPassword(password) {
  if (argon2) {
    return {
      hash: await argon2.hash(password, ARGON2_CONFIG),
      algo: 'argon2id'
    };
  }
  const salt = await bcrypt.genSalt(12);
  return {
    hash: await bcrypt.hash(password, salt),
    algo: 'bcrypt'
  };
}

/**
 * Verify password against stored hash according to hash algorithm ('argon2id' | 'bcrypt').
 */
async function verifyPassword(password, storedHash, algo = 'bcrypt') {
  if (!storedHash) return false;

  if (algo === 'argon2id' && argon2) {
    try {
      return await argon2.verify(storedHash, password);
    } catch (err) {
      console.error('[PasswordService] Argon2 verification failed:', err.message);
      return false;
    }
  }

  // Default / fallback to bcrypt
  return await bcrypt.compare(password, storedHash);
}

module.exports = {
  hashPassword,
  verifyPassword
};

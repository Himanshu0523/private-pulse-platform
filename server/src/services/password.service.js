/**
 * Password Hashing & Migration Service
 * Implements Argon2id password hashing with transparent lazy migration from bcrypt.
 */
const bcrypt = require('bcryptjs');

let argon2 = null;
try {
  argon2 = require('argon2');
} catch (err) {
  if (process.env.NODE_ENV === 'production') {
    console.error('[PasswordService] CRITICAL: argon2 native module failed to load in production! Run "npm rebuild argon2". Error:', err.message);
  } else {
    // bcryptjs fallback: rounds=10 (~100ms) is the OWASP recommended minimum and avoids
    // the ~250ms latency caused by rounds=12 during signup in dev.
    console.warn('[PasswordService] argon2 unavailable → bcryptjs fallback active (rounds=10). Error:', err.message);
  }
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
  const salt = await bcrypt.genSalt(10); // rounds=10: OWASP min, ~100ms (was 12 = ~250ms)
  return {
    hash: await bcrypt.hash(password, salt),
    algo: 'bcrypt'
  };
}

/**
 * Verify password against stored hash according to hash algorithm ('argon2id' | 'bcrypt').
 * Autodetects hash format ($argon2 vs $2a/$2b/$2y) to ensure legacy bcrypt accounts always verify.
 */
async function verifyPassword(password, storedHash, algo = 'bcrypt') {
  if (!storedHash || !password) return false;

  // 1. If hash format indicates Argon2
  if (storedHash.startsWith('$argon2') && argon2) {
    try {
      return await argon2.verify(storedHash, password);
    } catch (err) {
      console.error('[PasswordService] Argon2 verification error:', err.message);
      return false;
    }
  }

  // 2. If hash format indicates bcrypt ($2a$, $2b$, $2y$) or algo is bcrypt
  if (storedHash.startsWith('$2') || algo === 'bcrypt' || !argon2) {
    try {
      const isMatch = await bcrypt.compare(password, storedHash);
      if (isMatch) return true;
    } catch (err) {
      // fall through
    }
  }

  // 3. Resilient fallback attempt
  try {
    if (storedHash.startsWith('$2')) {
      return await bcrypt.compare(password, storedHash);
    }
    if (argon2) {
      return await argon2.verify(storedHash, password);
    }
  } catch {
    return false;
  }

  return false;
}

module.exports = {
  hashPassword,
  verifyPassword
};

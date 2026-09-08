const { redis } = require('../utils/redis');

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION = 15 * 60; // 15 minutes in seconds

// Key for storing attempts: `login:attempts:${email}`
const getAttemptKey = (email) => `login:attempts:${email.toLowerCase()}`;
const getLockKey = (email) => `login:lock:${email.toLowerCase()}`;

/**
 * Check if account is locked (via Redis with optional User DB fallback)
 * @param {string} email
 * @param {Object} [user] - Mongoose User document
 * @returns {Promise<{ locked: boolean, remainingSeconds?: number }>}
 */
const isAccountLocked = async (email, user = null) => {
  // Check MongoDB document first if available
  if (user && user.isLocked && user.isLocked()) {
    const remainingSeconds = Math.max(0, Math.ceil((new Date(user.lockUntil).getTime() - Date.now()) / 1000));
    return { locked: true, remainingSeconds };
  }

  try {
    const lockKey = getLockKey(email);
    const timeout = new Promise((resolve) => setTimeout(() => resolve(0), 300));
    const locked = await Promise.race([redis.exists(lockKey), timeout]);
    if (locked) {
      const ttl = await redis.ttl(lockKey);
      return { locked: true, remainingSeconds: Math.max(0, ttl) };
    }
  } catch (err) {
    console.error('Redis accountLock error:', err.message);
  }

  return { locked: false, remainingSeconds: 0 };
};

/**
 * Increment failed attempts and lock if threshold exceeded
 * @param {string} email
 * @param {Object} [user] - Mongoose User document
 * @returns {Promise<{ locked: boolean, attempts: number, remainingAttempts: number }>}
 */
const incrementFailedAttempts = async (email, user = null) => {
  let attempts = 1;

  try {
    const attemptKey = getAttemptKey(email);
    attempts = await redis.incr(attemptKey);

    if (attempts === 1) {
      await redis.expire(attemptKey, LOCK_DURATION);
    }

    if (attempts >= MAX_LOGIN_ATTEMPTS) {
      const lockKey = getLockKey(email);
      await redis.setex(lockKey, LOCK_DURATION, 'locked');
      await redis.del(attemptKey);
    }
  } catch (err) {
    console.error('Redis incrementFailedAttempts error:', err.message);
    if (user) {
      attempts = (user.loginAttempts || 0) + 1;
    }
  }

  // Also sync with MongoDB User document if provided
  if (user) {
    user.loginAttempts = (user.loginAttempts || 0) + 1;
    if (user.loginAttempts >= MAX_LOGIN_ATTEMPTS || attempts >= MAX_LOGIN_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_DURATION * 1000);
    }
    await user.save().catch((saveErr) => console.error('Error saving user lockout to DB:', saveErr.message));
  }

  const isLockedNow = attempts >= MAX_LOGIN_ATTEMPTS || (user && user.isLocked && user.isLocked());
  const remainingAttempts = Math.max(0, MAX_LOGIN_ATTEMPTS - attempts);

  return {
    locked: isLockedNow,
    attempts,
    remainingAttempts,
  };
};

/**
 * Reset attempts on successful login
 * @param {string} email
 * @param {Object} [user] - Mongoose User document
 */
const resetLoginAttempts = async (email, user = null) => {
  try {
    const attemptKey = getAttemptKey(email);
    const lockKey = getLockKey(email);
    await redis.del(attemptKey, lockKey);
  } catch (err) {
    console.error('Redis resetLoginAttempts error:', err.message);
  }

  if (user && (user.loginAttempts > 0 || user.lockUntil)) {
    user.loginAttempts = 0;
    user.lockUntil = null;
    await user.save().catch((saveErr) => console.error('Error resetting user loginAttempts in DB:', saveErr.message));
  }
};

module.exports = {
  isAccountLocked,
  incrementFailedAttempts,
  resetLoginAttempts,
  MAX_LOGIN_ATTEMPTS,
  LOCK_DURATION,
};
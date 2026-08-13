const { redis } = require('../utils/redis');

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION = 15 * 60; // 15 minutes in seconds

// Key for storing attempts: `login:attempts:${email}`
const getAttemptKey = (email) => `login:attempts:${email.toLowerCase()}`;
const getLockKey = (email) => `login:lock:${email.toLowerCase()}`;

// Check if account is locked
const isAccountLocked = async (email) => {
  try {
    const lockKey = getLockKey(email);
    // Timeout promise (e.g. 300ms fallback)
    const timeout = new Promise(resolve => setTimeout(() => resolve(0), 300));
    const locked = await Promise.race([redis.exists(lockKey), timeout]);
    if (locked) {
      const ttl = await redis.ttl(lockKey);
      return { locked: true, remainingSeconds: ttl };
    }
  } catch (err) {
    console.error('Redis accountLock error:', err.message);
  }
  return { locked: false };
};

// Increment failed attempts and lock if necessary
const incrementFailedAttempts = async (email) => {
  const attemptKey = getAttemptKey(email);
  const attempts = await redis.incr(attemptKey);
  if (attempts === 1) {
    // Set expiry for attempt counter (e.g., 15 minutes)
    await redis.expire(attemptKey, LOCK_DURATION);
  }
  if (attempts >= MAX_LOGIN_ATTEMPTS) {
    // Lock the account
    const lockKey = getLockKey(email);
    await redis.setex(lockKey, LOCK_DURATION, 'locked');
    // Remove attempt counter (optional)
    await redis.del(attemptKey);
    return { locked: true };
  }
  return { locked: false, attempts };
};

// Reset attempts on successful login
const resetLoginAttempts = async (email) => {
  const attemptKey = getAttemptKey(email);
  const lockKey = getLockKey(email);
  await redis.del(attemptKey, lockKey);
};

module.exports = {
  isAccountLocked,
  incrementFailedAttempts,
  resetLoginAttempts,
};
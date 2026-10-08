const { redis } = require('./client');

class RedisLockManager {
  async acquire(lockName, ttlMs = 5000) {
    const lockKey = `lock:${lockName}`;
    const identifier = Math.random().toString(36).substring(2);
    try {
      const result = await redis.set(lockKey, identifier, 'PX', ttlMs, 'NX');
      if (result === 'OK') {
        return identifier;
      }
    } catch (err) {
      // Return null on failure
    }
    return null;
  }

  async release(lockName, identifier) {
    const lockKey = `lock:${lockName}`;
    try {
      const currentVal = await redis.get(lockKey);
      if (currentVal === identifier) {
        await redis.del(lockKey);
        return true;
      }
    } catch (err) {
      // Return false on failure
    }
    return false;
  }
}

module.exports = new RedisLockManager();

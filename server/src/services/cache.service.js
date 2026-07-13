const { redis } = require('../utils/redis');

const DEFAULT_TTL = 60; // 1 minute

class CacheService {
  // Get cached data, or fetch and store
  async getOrSet(key, fetchFn, ttl = DEFAULT_TTL) {
    const cached = await redis.get(key);
    if (cached) {
      try { return JSON.parse(cached); } catch (e) { /* ignore */ }
    }
    const data = await fetchFn();
    if (data) {
      await redis.setex(key, ttl, JSON.stringify(data));
    }
    return data;
  }

  // Direct set
  async set(key, value, ttl = DEFAULT_TTL) {
    await redis.setex(key, ttl, JSON.stringify(value));
  }

  // Invalidate (delete) cache keys
  async invalidate(key) {
    await redis.del(key);
  }

  // Invalidate by pattern (use SCAN for production)
  async invalidatePattern(pattern) {
    const keys = await redis.keys(pattern);
    if (keys.length) await redis.del(keys);
  }
}

module.exports = new CacheService();
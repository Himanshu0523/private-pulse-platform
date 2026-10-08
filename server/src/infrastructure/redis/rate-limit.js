const { redis } = require('./client');

class RedisRateLimiter {
  async isAllowed(identifier, limit = 100, windowSeconds = 60) {
    const key = `ratelimit:${identifier}`;
    try {
      const current = await redis.incr(key);
      if (current === 1) {
        await redis.expire(key, windowSeconds);
      }
      return {
        allowed: current <= limit,
        remaining: Math.max(0, limit - current),
        count: current,
      };
    } catch (err) {
      return { allowed: true, remaining: limit, count: 0 };
    }
  }
}

module.exports = new RedisRateLimiter();

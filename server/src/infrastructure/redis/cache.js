const { redis } = require('./client');

class RedisCache {
  async get(key) {
    try {
      const data = await redis.get(`cache:${key}`);
      return data ? JSON.parse(data) : null;
    } catch (err) {
      return null;
    }
  }

  async set(key, value, ttlSeconds = 3600) {
    try {
      const stringified = JSON.stringify(value);
      if (ttlSeconds) {
        await redis.set(`cache:${key}`, stringified, 'EX', ttlSeconds);
      } else {
        await redis.set(`cache:${key}`, stringified);
      }
    } catch (err) {
      // Ignore cache failure
    }
  }

  async del(key) {
    try {
      await redis.del(`cache:${key}`);
    } catch (err) {
      // Ignore cache failure
    }
  }
}

module.exports = new RedisCache();

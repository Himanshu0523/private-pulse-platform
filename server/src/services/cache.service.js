const { redis } = require('../utils/redis');
const { randomUUID } = require('crypto');
const logger = require('../utils/logger'); 

const RELEASE_LOCK_SCRIPT = `
  if redis.call("get", KEYS[1]) == ARGV[1] then
    return redis.call("del", KEYS[1])
  else
    return 0
  end
`;

class CacheService {
  async getOrSet(key, fetchFn, ttl = 60) {
    const safeTtl = Math.max(1, ttl);
    const cached = await redis.get(key);
    
    if (cached) {
      try { return JSON.parse(cached); } 
      catch (err) { await redis.del(key); }
    }

    const lockKey = `lock:${key}`;
    const token = randomUUID();
    let acquired = false;

    try {
      acquired = await redis.set(lockKey, token, 'EX', 10, 'NX');

      if (!acquired) {
        const deadline = Date.now() + 5000;
        while (Date.now() < deadline) {
          await new Promise(r => setTimeout(r, 100));
          const result = await redis.get(key);
          if (result) {
            try { return JSON.parse(result); } 
            catch { await redis.del(key); }
          }
          if (!(await redis.exists(lockKey))) break;
        }
        return await fetchFn();
      }

      const data = await fetchFn();
      if (data !== undefined) {
        try {
          await redis.setex(key, safeTtl, JSON.stringify(data));
        } catch (err) {
          logger.error('Cache set failure', { key, err });
        }
      }
      return data;
    } finally {
      if (acquired) {
        try {
          await redis.eval(RELEASE_LOCK_SCRIPT, 1, lockKey, token);
        } catch (err) {
          logger.error('Lock release failure', { lockKey, err });
        }
      }
    }
  }

  async set(key, value, ttl = 60) {
    try {
      await redis.setex(key, Math.max(1, ttl), JSON.stringify(value));
    } catch (err) {
      logger.error('Cache set failure', { key, err });
    }
  }

  async invalidate(key) {
    try { await redis.del(key); } catch (err) { logger.error('Cache invalidate failure', { key, err }); }
  }

  async invalidatePattern(pattern) {
    let cursor = '0';
    do {
      try {
        const [newCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 500);
        cursor = newCursor;
        if (keys.length > 0) {
          for (let i = 0; i < keys.length; i += 500) {
            await redis.del(...keys.slice(i, i + 500));
          }
        }
      } catch (err) {
        logger.error('Pattern invalidation failure', { pattern, err });
        break;
      }
    } while (cursor !== '0');
  }
}

module.exports = new CacheService();
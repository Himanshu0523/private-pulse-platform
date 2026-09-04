// use ioredis for caching/presence
const Redis = require('ioredis');

const redisUrl = process.env.REDIS_URL || `redis://${process.env.REDIS_PASSWORD ? `:${process.env.REDIS_PASSWORD}@` : ''}${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`;

let redis;

if (process.env.DISABLE_REDIS === 'true') {
  // Dummy mock to prevent app crashes when it tries to use caching
  redis = {
    get: async () => null,
    set: async () => null,
    setex: async () => null,
    del: async () => null,
    on: () => {},
    quit: async () => {},
    eval: async () => null,
  };
} else {
  redis = new Redis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy(times) {
      if (times > 10) return null;
      return Math.min(times * 100, 3000);
    },
  });
}

module.exports = { redis };
// use ioredis for caching/presence
const Redis = require('ioredis');

const redisUrl = process.env.REDIS_URL || `redis://${process.env.REDIS_PASSWORD ? `:${process.env.REDIS_PASSWORD}@` : ''}${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`;

const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy(times) {
    // Stop retrying after 10 attempts to avoid consuming quotas rapidly
    if (times > 10) {
      return null;
    }
    // Exponential backoff
    return Math.min(times * 100, 3000);
  },
});

module.exports = { redis };
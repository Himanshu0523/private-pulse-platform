// use ioredis for caching/presence
const Redis = require('ioredis');

const redisUrl = process.env.REDIS_URL || `redis://${process.env.REDIS_PASSWORD ? `:${process.env.REDIS_PASSWORD}@` : ''}${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`;

let redis;

if (process.env.DISABLE_REDIS === 'true') {
  const dummyFn = async () => null;
  redis = new Proxy({}, {
    get: function(target, prop) {
      if (prop === 'pipeline' || prop === 'multi') {
        return () => new Proxy({}, {
          get: (t, p) => (p === 'exec' ? async () => [] : () => t)
        });
      }
      if (prop === 'scan') return async () => ['0', []];
      if (prop === 'hgetall') return async () => ({});
      if (prop === 'lrange') return async () => [];
      if (prop === 'lpop') return async () => [];
      if (prop === 'on' || prop === 'defineCommand') return () => {};
      return dummyFn;
    }
  });
} else {
  redis = new Redis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    // Keep-alive to prevent ECONNRESET on cloud Redis providers (Upstash, Redis.io, etc.)
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    connectTimeout: 10000,
    commandTimeout: 5000,
    reconnectOnError(err) {
      return err.message.includes('ECONNRESET') || err.message.includes('ETIMEDOUT');
    },
    retryStrategy(times) {
      if (times > 10) return null;
      return Math.min(times * 100, 3000);
    },
  });
}

module.exports = { redis };
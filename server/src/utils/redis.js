// use ioredis for caching/presence
const Redis = require('ioredis');

/**
 * Builds the Redis connection URL from environment variables.
 * Supports both REDIS_URL (full URI) and discrete REDIS_HOST/PORT/PASSWORD/TLS vars.
 * Upstash requires TLS — set REDIS_TLS=true and it will use rediss:// automatically.
 */
function buildRedisUrl() {
  let url = process.env.REDIS_URL;
  if (url) {
    // If it's an Upstash or TLS-enabled URL using redis:// instead of rediss://, fix protocol
    if ((process.env.REDIS_TLS === 'true' || url.includes('upstash.io')) && url.startsWith('redis://')) {
      url = url.replace(/^redis:\/\//, 'rediss://');
    }
    // Upstash requires explicit 'default' username when using ACL authentication
    if (url.includes('upstash.io') && url.includes('://:')) {
      url = url.replace('://:', '://default:');
    }
    return url;
  }

  const host = process.env.REDIS_HOST || 'localhost';
  const port = process.env.REDIS_PORT || 6379;
  const password = process.env.REDIS_PASSWORD;
  const username = process.env.REDIS_USERNAME || (password ? 'default' : '');
  const useTls = process.env.REDIS_TLS === 'true' || host.includes('upstash.io');

  const scheme = useTls ? 'rediss' : 'redis';
  const auth = password ? `${username}:${password}@` : '';
  return `${scheme}://${auth}${host}:${port}`;
}

function buildRedisOptions() {
  const url = process.env.REDIS_URL || '';
  const host = process.env.REDIS_HOST || '';
  const useTls = process.env.REDIS_TLS === 'true' || url.startsWith('rediss://') || url.includes('upstash.io') || host.includes('upstash.io');

  return {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    // TCP keep-alive probes every 10s — prevents idle-timeout disconnects from Upstash/Redis Cloud
    keepAlive: 10000,
    connectTimeout: 20000,
    commandTimeout: 20000,
    enableOfflineQueue: true,
    // Required for Upstash TLS — ignored on plain TCP connections
    ...(useTls ? { tls: { rejectUnauthorized: false } } : {}),
    reconnectOnError(err) {
      // Return true = reconnect AND retry the failed command
      const targetErrors = ['ECONNRESET', 'ETIMEDOUT', 'READONLY', 'ECONNREFUSED', 'EPIPE'];
      return targetErrors.some(target => err.message.includes(target) || err.code === target);
    },
    retryStrategy(times) {
      // Exponential backoff: 200ms, 400ms, ... capped at 2s
      return Math.min(times * 200, 2000);
    },
  };
}

let redis;

if (process.env.DISABLE_REDIS === 'true' || process.env.NODE_ENV === 'test') {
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
      if (prop === 'del') return async () => 1;
      if (prop === 'get') return async () => null;
      if (prop === 'set') return async () => 'OK';
      if (prop === 'ping') return async () => 'PONG';
      if (prop === 'on' || prop === 'defineCommand') return () => {};
      return dummyFn;
    }
  });
} else {
  redis = new Redis(buildRedisUrl(), buildRedisOptions());
  redis.on('error', (err) => {
    if (err?.code === 'ECONNRESET' || err?.code === 'EPIPE' || err?.message?.includes('ECONNRESET')) {
      console.warn('[Redis main] Peer reset connection. Auto-reconnecting...');
      return;
    }
    console.error('[Redis main] Error:', err);
  });
}

module.exports = { redis, buildRedisUrl, buildRedisOptions };
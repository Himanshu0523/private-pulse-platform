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
  const memoryStore = new Map();
  const setsStore = new Map();

  redis = {
    get: async (key) => memoryStore.get(key) || null,
    set: async (key, val, ...args) => {
      // Handle NX (only set if not exists)
      if (args.includes('NX') && memoryStore.has(key)) {
        return null;
      }
      memoryStore.set(key, val.toString());
      return 'OK';
    },
    del: async (key) => {
      const existed = memoryStore.delete(key) || setsStore.delete(key);
      return existed ? 1 : 0;
    },
    incr: async (key) => {
      const cur = parseInt(memoryStore.get(key) || '0', 10) + 1;
      memoryStore.set(key, cur.toString());
      return cur;
    },
    expire: async () => 1,
    sadd: async (key, val) => {
      if (!setsStore.has(key)) setsStore.set(key, new Set());
      setsStore.get(key).add(val.toString());
      return 1;
    },
    srem: async (key, val) => {
      if (!setsStore.has(key)) return 0;
      const res = setsStore.get(key).delete(val.toString());
      return res ? 1 : 0;
    },
    scard: async (key) => {
      if (!setsStore.has(key)) return 0;
      return setsStore.get(key).size;
    },
    ping: async () => 'PONG',
    scan: async () => ['0', []],
    hgetall: async () => ({}),
    lrange: async () => [],
    lpop: async () => [],
    on: () => {},
    defineCommand: () => {},
    pipeline: () => ({
      exec: async () => [],
      get: function() { return this; },
      set: function() { return this; },
      del: function() { return this; },
    }),
    multi: () => ({
      exec: async () => [],
      get: function() { return this; },
      set: function() { return this; },
      del: function() { return this; },
    }),
  };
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
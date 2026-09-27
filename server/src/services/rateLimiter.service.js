const crypto = require('crypto');
const { redis } = require('../utils/redis');

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * LUA SCRIPT: Redis-Backed Sliding Window Log (Atomic ZSET Throttler)
 * ─────────────────────────────────────────────────────────────────────────────
 * Performs sliding-window eviction, cardinality check, admission, reset
 * calculation, and TTL extension in a single atomic round-trip.
 *
 * KEYS[1]: Rate limit key (e.g. "rl:msg:user_123" or "rl:socket:ip_1.2.3.4")
 * ARGV[1]: Current timestamp in milliseconds (number)
 * ARGV[2]: Window size in milliseconds (number)
 * ARGV[3]: Maximum allowed requests in window (number)
 * ARGV[4]: Unique member identifier (string, e.g. "1710000000:abc1234")
 *
 * RETURNS:
 *   [0]: allowed (1 = allowed, 0 = throttled)
 *   [1]: remaining tokens/requests in current window
 *   [2]: resetMs (milliseconds until earliest token rolls off window)
 *   [3]: currentCount (total requests in current window)
 */
const LUA_SLIDING_WINDOW_SCRIPT = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local windowMs = tonumber(ARGV[2])
local maxRequests = tonumber(ARGV[3])
local member = ARGV[4]

local clearBefore = now - windowMs

-- 1. Remove expired timestamps strictly older than the sliding window boundary
redis.call('ZREMRANGEBYSCORE', key, '-inf', clearBefore)

-- 2. Count surviving requests in active sliding window
local currentCount = redis.call('ZCARD', key)

local allowed = 0
local remaining = 0
local resetMs = windowMs

if currentCount < maxRequests then
    -- Admitted: record current timestamp and unique member
    redis.call('ZADD', key, now, member)
    currentCount = currentCount + 1
    allowed = 1
    remaining = maxRequests - currentCount
else
    -- Throttled: token capacity exhausted
    allowed = 0
    remaining = 0
end

-- 3. Calculate exact reset delta using the oldest request timestamp in window
local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
if oldest and #oldest >= 2 then
    local oldestTimestamp = tonumber(oldest[2])
    resetMs = math.max(0, (oldestTimestamp + windowMs) - now)
else
    resetMs = windowMs
end

-- 4. Refresh key TTL: window duration in seconds + 5s safety margin
local ttlSeconds = math.ceil(windowMs / 1000) + 5
redis.call('EXPIRE', key, math.max(ttlSeconds, 1))

return { allowed, remaining, resetMs, currentCount }
`;

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * In-Memory Sliding Window Fallback Engine
 * ─────────────────────────────────────────────────────────────────────────────
 * Used when Redis is unreachable, disabled (DISABLE_REDIS=true), or in
 * lightweight local/test environments. Mimics the exact Redis ZSET Lua semantics.
 */
class InMemorySlidingWindow {
  constructor() {
    this.store = new Map();
    // Periodic garbage collection every 60 seconds
    this.cleanupTimer = setInterval(() => this.cleanup(), 60000);
    if (this.cleanupTimer.unref) this.cleanupTimer.unref();
  }

  consume(key, now, windowMs, maxRequests) {
    const clearBefore = now - windowMs;
    let list = this.store.get(key) || [];

    // Evict expired entries
    list = list.filter((ts) => ts > clearBefore);

    let allowed = false;
    let remaining = 0;
    let resetMs = windowMs;

    if (list.length < maxRequests) {
      list.push(now);
      allowed = true;
      remaining = maxRequests - list.length;
    } else {
      allowed = false;
      remaining = 0;
    }

    if (list.length > 0) {
      const oldestTimestamp = list[0];
      resetMs = Math.max(0, oldestTimestamp + windowMs - now);
    }

    this.store.set(key, list);

    return {
      allowed,
      remaining,
      resetMs,
      currentCount: list.length,
    };
  }

  cleanup() {
    const now = Date.now();
    for (const [key, list] of this.store.entries()) {
      const active = list.filter((ts) => now - ts < 3600000);
      if (active.length === 0) {
        this.store.delete(key);
      } else {
        this.store.set(key, active);
      }
    }
  }

  reset() {
    this.store.clear();
  }
}

const inMemoryFallback = new InMemorySlidingWindow();

/**
 * Atomically consumes a request token using the Redis Sliding Window Lua script.
 * Automatically falls back to high-performance in-memory sliding window if
 * Redis is disabled, down, or in test mode.
 *
 * @param {Object} params
 * @param {string} params.prefix - Logical group name (e.g. 'rl:http:msg', 'rl:socket:msg')
 * @param {string} params.identifier - Unique client identifier (userId, IP, API token)
 * @param {number} [params.windowMs=10000] - Sliding window duration in milliseconds
 * @param {number} [params.maxTokens=40] - Max requests permitted in the sliding window
 * @returns {Promise<{ allowed: boolean, remaining: number, resetMs: number, resetSeconds: number, resetTimestamp: number, currentCount: number }>}
 */
async function consumeRateLimit({
  prefix = 'rl:default',
  identifier = 'global',
  windowMs = 10000,
  maxTokens = 40,
}) {
  const key = `${prefix}:${identifier}`;
  const now = Date.now();
  const uniqueMember = `${now}:${crypto.randomBytes(6).toString('hex')}`;

  const isRedisDisabled =
    process.env.DISABLE_REDIS === 'true' ||
    process.env.NODE_ENV === 'test' ||
    !redis ||
    typeof redis.eval !== 'function';

  if (!isRedisDisabled) {
    try {
      // Execute the Lua script atomically on Redis
      const result = await redis.eval(
        LUA_SLIDING_WINDOW_SCRIPT,
        1,
        key,
        String(now),
        String(windowMs),
        String(maxTokens),
        uniqueMember
      );

      if (Array.isArray(result) && result.length >= 4) {
        const allowed = result[0] === 1;
        const remaining = Number(result[1]);
        const resetMs = Number(result[2]);
        const currentCount = Number(result[3]);
        const resetSeconds = Math.max(1, Math.ceil(resetMs / 1000));
        const resetTimestamp = Math.ceil((now + resetMs) / 1000);

        return {
          allowed,
          remaining: Math.max(0, remaining),
          resetMs,
          resetSeconds,
          resetTimestamp,
          currentCount,
        };
      }
    } catch (err) {
      console.warn(`[DistributedRateLimiter] Redis Lua evaluation warning for "${key}":`, err.message);
    }
  }

  // Seamless fallback to in-memory sliding window
  const memResult = inMemoryFallback.consume(key, now, windowMs, maxTokens);
  const resetSeconds = Math.max(1, Math.ceil(memResult.resetMs / 1000));
  const resetTimestamp = Math.ceil((now + memResult.resetMs) / 1000);

  return {
    allowed: memResult.allowed,
    remaining: Math.max(0, memResult.remaining),
    resetMs: memResult.resetMs,
    resetSeconds,
    resetTimestamp,
    currentCount: memResult.currentCount,
  };
}

module.exports = {
  LUA_SLIDING_WINDOW_SCRIPT,
  consumeRateLimit,
  inMemoryFallback,
};

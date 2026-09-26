const { rateLimit } = require('express-rate-limit');
const { redis } = require('../utils/redis');

/**
 * 1. Base Factory for Fixed-Window Rate Limiting (express-rate-limit)
 * Low CPU and memory overhead; ideal for stopping brute-force bots and registration spam.
 */
const createFixedLimiter = (options) => {
  const { max, limit, message, ...rest } = options;
  const configuredLimit = max || limit;
  const customMessage = message || 'Too many requests. Please try again later.';

  return rateLimit({
    windowMs: options.windowMs,
    limit: configuredLimit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      success: false,
      message: customMessage,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: customMessage,
      },
    },
    ...rest,
  });
};

/**
 * 2. Redis Sliding Window Log / Token Bucket Middleware
 * Ideal for bursty, real-time traffic (Chat Messaging, AI queries, Key Uploads).
 * Uses Redis Sorted Sets (ZSET) to prevent boundary spikes while allowing natural bursts.
 */
const createRedisSlidingLimiter = ({
  prefix = 'ratelimit',
  windowMs = 10000,
  maxTokens = 40,
  keyGenerator = (req) => req.user?._id?.toString() || req.ip,
  message = 'Rate limit exceeded. Please slow down.',
}) => {
  return async (req, res, next) => {
    // If Redis is disabled (e.g., CI/test environments), safely bypass
    if (process.env.DISABLE_REDIS === 'true' || process.env.NODE_ENV === 'test') {
      return next();
    }

    try {
      const identifier = keyGenerator(req);
      const key = `${prefix}:${identifier}`;
      const now = Date.now();
      const clearBefore = now - windowMs;
      const uniqueMember = `${now}:${Math.random().toString(36).substring(2, 9)}`;

      // Atomic multi-command pipeline on Redis
      const multi = redis.multi();
      multi.zremrangebyscore(key, 0, clearBefore); // Remove timestamps older than window
      multi.zadd(key, now, uniqueMember);         // Record current request timestamp
      multi.zcard(key);                           // Count requests in active window
      multi.pexpire(key, windowMs);               // Ensure auto-expiry of inactive keys

      const results = await multi.exec();
      if (!results || !results[2]) {
        return next();
      }

      const count = results[2][1];

      // Set standard IETF Draft-7 headers
      res.setHeader('RateLimit-Limit', maxTokens);
      res.setHeader('RateLimit-Remaining', Math.max(0, maxTokens - count));
      res.setHeader('RateLimit-Reset', Math.ceil(windowMs / 1000));

      if (count > maxTokens) {
        return res.status(429).json({
          success: false,
          message,
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message,
          },
        });
      }

      next();
    } catch (err) {
      // Fail-open: Redis latency or failure will not take down app traffic
      console.warn(`[RateLimiter] Redis error on ${prefix}:`, err.message);
      next();
    }
  };
};

module.exports = {
  createFixedLimiter,
  createRedisSlidingLimiter,

  // Fixed Window (Brute-Force & Credential Stuffing Defense)
  loginLimiter: createFixedLimiter({
    windowMs: 15 * 60 * 1000,
    max: 15,
    skipSuccessfulRequests: true, // Only failed attempts count toward lockout
    message: 'Too many login attempts. Please try again in 15 minutes.',
  }),

  registerLimiter: createFixedLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: 'Too many registration requests. Please try again in a few minutes.',
  }),

  passwordResetLimiter: createFixedLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: 'Too many password reset attempts. Please try again later.',
  }),

  // Sliding Window / Token Bucket (Permits natural typing bursts, smooths over 10s)
  messageLimiter: createRedisSlidingLimiter({
    prefix: 'rl:msg',
    windowMs: 10 * 1000,
    maxTokens: 40,
    message: 'You are sending messages too quickly. Please slow down.',
  }),

  // Sliding Window for AI (Absorbs double-clicks without window-boundary exploits)
  aiLimiter: createRedisSlidingLimiter({
    prefix: 'rl:ai',
    windowMs: 60 * 1000,
    maxTokens: 15,
    message: 'AI request limit reached. Please wait before asking again.',
  }),

  // Sliding Window for Cryptographic Public Keys (Protects DB writes across trailing 1 hour)
  keyUploadLimiter: createRedisSlidingLimiter({
    prefix: 'rl:key',
    windowMs: 60 * 60 * 1000,
    maxTokens: 5,
    message: 'Too many key uploads. Please try again in an hour.',
  }),

  // Fixed Window for File Upload URLs
  fileLimiter: createFixedLimiter({
    windowMs: 60 * 1000,
    max: 20,
    message: 'File upload rate limit reached. Please wait before uploading more files.',
  }),

  // Fixed Window for Search Queries
  searchLimiter: createFixedLimiter({
    windowMs: 60 * 1000,
    max: 30,
    message: 'Search query rate limit exceeded. Please wait a moment.',
  }),

  // Fixed Window for Webhooks Ingress
  webhookLimiter: createFixedLimiter({
    windowMs: 60 * 1000,
    max: 120,
    message: 'Webhook rate limit exceeded.',
  }),

  // Fixed Window for Global Baseline Protection
   generalLimiter: createFixedLimiter({
    windowMs: 60 * 1000,
    max: 120,
    message: 'Too many requests from this IP.',
  }),
};

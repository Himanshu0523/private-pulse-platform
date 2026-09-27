const { rateLimit } = require('express-rate-limit');
const { consumeRateLimit } = require('../services/rateLimiter.service');

/**
 * Helper to safely extract client IP considering proxies and load balancers.
 */
const getClientIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.connection?.remoteAddress || '127.0.0.1';
};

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
    legacyHeaders: true, // Emits X-RateLimit-* headers alongside Draft-7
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
 * 2. Distributed Redis Sliding Window Throttler (Lua Script Backed)
 *
 * Implements an atomic Sliding Window Log via Redis Sorted Sets (ZSET)
 * executed entirely within a Redis Lua script.
 *
 * Prevents window-edge burst exploits while allowing natural high-throughput
 * bursts for chat messaging, AI streaming queries, and cryptographic operations.
 *
 * Features:
 *  - Atomic evaluation: zero race conditions (TOCTOU safe)
 *  - Custom enterprise headers:
 *      X-RateLimit-Limit
 *      X-RateLimit-Remaining
 *      X-RateLimit-Reset (Unix timestamp in seconds)
 *      X-RateLimit-Reset-After (Seconds until reset)
 *  - IETF standard headers: RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset
 *  - HTTP 429 response with Retry-After header and ISO timestamp
 *  - Fail-open resilience: Redis connection latency never crashes app traffic
 */
const createRedisSlidingLimiter = ({
  prefix = 'rl:api',
  windowMs = 10000,
  maxTokens = 40,
  keyGenerator = (req) => req.user?._id?.toString() || req.user?.id?.toString() || getClientIp(req),
  message = 'Rate limit exceeded. Please slow down.',
  statusCode = 429,
  skip = () => false,
}) => {
  return async (req, res, next) => {
    if (skip(req)) {
      return next();
    }

    try {
      const identifier = keyGenerator(req);
      const result = await consumeRateLimit({
        prefix,
        identifier,
        windowMs,
        maxTokens,
      });

      const {
        allowed,
        remaining,
        resetSeconds,
        resetTimestamp,
        resetMs,
      } = result;

      // Custom headers (Enterprise / GitHub / Stripe convention)
      res.setHeader('X-RateLimit-Limit', maxTokens);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, remaining));
      res.setHeader('X-RateLimit-Reset', resetTimestamp);
      res.setHeader('X-RateLimit-Reset-After', resetSeconds);

      // IETF Draft-7 Standard headers
      res.setHeader('RateLimit-Limit', maxTokens);
      res.setHeader('RateLimit-Remaining', Math.max(0, remaining));
      res.setHeader('RateLimit-Reset', resetSeconds);

      if (!allowed) {
        res.setHeader('Retry-After', resetSeconds);
        return res.status(statusCode).json({
          success: false,
          message,
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message,
            retryAfter: resetSeconds,
            resetAt: new Date(Date.now() + resetMs).toISOString(),
          },
        });
      }

      next();
    } catch (err) {
      // Fail-open: Redis latency or unexpected error will not drop valid client requests
      console.warn(`[RateLimiter] Fail-open fallback triggered on ${prefix}:`, err.message);
      next();
    }
  };
};

/**
 * 3. Socket.IO Connection Handshake Limiter
 * Guards the gateway against connection bombing and socket DDoS attacks.
 */
const socketConnectionLimiter = ({
  windowMs = 60 * 1000,
  maxConnections = 60,
  prefix = 'rl:socket:conn',
} = {}) => {
  return async (socket, next) => {
    try {
      const clientIp =
        socket.handshake.headers['x-forwarded-for']?.split(',')[0].trim() ||
        socket.handshake.address ||
        '127.0.0.1';

      const result = await consumeRateLimit({
        prefix,
        identifier: clientIp,
        windowMs,
        maxTokens: maxConnections,
      });

      if (!result.allowed) {
        const err = new Error('Too many connection attempts. Please slow down.');
        err.data = {
          code: 'RATE_LIMIT_EXCEEDED',
          retryAfter: result.resetSeconds,
        };
        return next(err);
      }

      next();
    } catch (err) {
      // Fail-open for socket connections
      console.warn('[SocketRateLimiter] Handshake rate-limit check failed open:', err.message);
      next();
    }
  };
};

/**
 * 4. Helper for Socket.IO Event Throttling (e.g. sendMessage, typing, reaction)
 * Can be wrapped around any socket event handler.
 */
const createSocketRateLimiter = ({
  prefix = 'rl:socket:event',
  windowMs = 10000,
  maxTokens = 40,
  message = 'You are performing actions too quickly. Please slow down.',
}) => {
  return async (socket, callbackOrAck) => {
    const identifier = socket.userId || socket.handshake.address || socket.id;
    const result = await consumeRateLimit({
      prefix,
      identifier,
      windowMs,
      maxTokens,
    });

    if (!result.allowed) {
      const payload = {
        code: 'RATE_LIMIT_EXCEEDED',
        message,
        retryAfter: result.resetSeconds,
      };

      if (typeof callbackOrAck === 'function') {
        callbackOrAck({ error: payload });
      } else {
        socket.emit('chat:error', payload);
      }
      return false;
    }

    return true;
  };
};

module.exports = {
  createFixedLimiter,
  createRedisSlidingLimiter,
  consumeRateLimit,
  socketConnectionLimiter,
  createSocketRateLimiter,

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

const request = require('supertest');
const express = require('express');
const {
  LUA_SLIDING_WINDOW_SCRIPT,
  consumeRateLimit,
  inMemoryFallback,
} = require('../src/services/rateLimiter.service');
const {
  createRedisSlidingLimiter,
  socketConnectionLimiter,
  createSocketRateLimiter,
} = require('../src/middleware/rateLimiter');

describe('Distributed Sliding Window Rate Limiting & Lua Throttling', () => {
  beforeEach(() => {
    inMemoryFallback.reset();
  });

  describe('1. Lua Script Integrity & Syntax', () => {
    it('defines an atomic Lua script with sliding window ZSET primitives', () => {
      expect(LUA_SLIDING_WINDOW_SCRIPT).toBeDefined();
      expect(LUA_SLIDING_WINDOW_SCRIPT).toContain('ZREMRANGEBYSCORE');
      expect(LUA_SLIDING_WINDOW_SCRIPT).toContain('ZCARD');
      expect(LUA_SLIDING_WINDOW_SCRIPT).toContain('ZADD');
      expect(LUA_SLIDING_WINDOW_SCRIPT).toContain('ZRANGE');
      expect(LUA_SLIDING_WINDOW_SCRIPT).toContain('EXPIRE');
      expect(LUA_SLIDING_WINDOW_SCRIPT).toContain('clearBefore');
    });
  });

  describe('2. Sliding Window Log Algorithm (Atomic Throttling)', () => {
    it('allows requests within maxTokens limit and tracks remaining quota', async () => {
      const prefix = 'test:sliding';
      const identifier = 'user_alpha';
      const windowMs = 5000;
      const maxTokens = 3;

      // 1st request
      const r1 = await consumeRateLimit({ prefix, identifier, windowMs, maxTokens });
      expect(r1.allowed).toBe(true);
      expect(r1.remaining).toBe(2);
      expect(r1.currentCount).toBe(1);

      // 2nd request
      const r2 = await consumeRateLimit({ prefix, identifier, windowMs, maxTokens });
      expect(r2.allowed).toBe(true);
      expect(r2.remaining).toBe(1);
      expect(r2.currentCount).toBe(2);

      // 3rd request (last token)
      const r3 = await consumeRateLimit({ prefix, identifier, windowMs, maxTokens });
      expect(r3.allowed).toBe(true);
      expect(r3.remaining).toBe(0);
      expect(r3.currentCount).toBe(3);

      // 4th request (throttled)
      const r4 = await consumeRateLimit({ prefix, identifier, windowMs, maxTokens });
      expect(r4.allowed).toBe(false);
      expect(r4.remaining).toBe(0);
      expect(r4.resetSeconds).toBeGreaterThanOrEqual(1);
      expect(r4.resetTimestamp).toBeGreaterThan(Math.floor(Date.now() / 1000));
    });

    it('isolates different users and prefixes independently', async () => {
      const windowMs = 10000;
      const maxTokens = 2;

      // User A uses both tokens
      await consumeRateLimit({ prefix: 'test:iso', identifier: 'user_a', windowMs, maxTokens });
      await consumeRateLimit({ prefix: 'test:iso', identifier: 'user_a', windowMs, maxTokens });
      const userABlocked = await consumeRateLimit({ prefix: 'test:iso', identifier: 'user_a', windowMs, maxTokens });
      expect(userABlocked.allowed).toBe(false);

      // User B should still have full quota
      const userBAllowed = await consumeRateLimit({ prefix: 'test:iso', identifier: 'user_b', windowMs, maxTokens });
      expect(userBAllowed.allowed).toBe(true);
      expect(userBAllowed.remaining).toBe(1);

      // User A on a different prefix should not be blocked
      const userADiffPrefix = await consumeRateLimit({ prefix: 'test:other', identifier: 'user_a', windowMs, maxTokens });
      expect(userADiffPrefix.allowed).toBe(true);
    });

    it('rolls off expired timestamps when window elapses', async () => {
      const prefix = 'test:expiry';
      const identifier = 'user_beta';
      const windowMs = 200; // 200ms short window
      const maxTokens = 2;

      await consumeRateLimit({ prefix, identifier, windowMs, maxTokens });
      await consumeRateLimit({ prefix, identifier, windowMs, maxTokens });

      const blocked = await consumeRateLimit({ prefix, identifier, windowMs, maxTokens });
      expect(blocked.allowed).toBe(false);

      // Wait for window to expire
      await new Promise((resolve) => setTimeout(resolve, 250));

      const recovered = await consumeRateLimit({ prefix, identifier, windowMs, maxTokens });
      expect(recovered.allowed).toBe(true);
      expect(recovered.remaining).toBe(1);
    });
  });

  describe('3. HTTP Middleware & Header Specification', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(express.json());

      const testLimiter = createRedisSlidingLimiter({
        prefix: 'rl:test:http',
        windowMs: 5000,
        maxTokens: 2,
        keyGenerator: (req) => req.headers['x-test-user'] || 'anon',
        message: 'Rate limit exceeded. Please wait.',
      });

      app.get('/api/resource', testLimiter, (req, res) => {
        res.status(200).json({ success: true, data: 'payload' });
      });
    });

    it('attaches custom and standard rate-limit headers to HTTP responses', async () => {
      const res = await request(app)
        .get('/api/resource')
        .set('x-test-user', 'tester1');

      expect(res.status).toBe(200);
      expect(res.headers['x-ratelimit-limit']).toBe('2');
      expect(res.headers['x-ratelimit-remaining']).toBe('1');
      expect(res.headers['x-ratelimit-reset']).toBeDefined();
      expect(res.headers['x-ratelimit-reset-after']).toBeDefined();

      // IETF Draft-7 headers
      expect(res.headers['ratelimit-limit']).toBe('2');
      expect(res.headers['ratelimit-remaining']).toBe('1');
      expect(res.headers['ratelimit-reset']).toBeDefined();
    });

    it('returns HTTP 429 with Retry-After and structured error body on exhaustion', async () => {
      const user = 'spammer_99';

      // 1st request -> OK
      await request(app).get('/api/resource').set('x-test-user', user).expect(200);
      // 2nd request -> OK
      await request(app).get('/api/resource').set('x-test-user', user).expect(200);

      // 3rd request -> 429 Rate Limit Exceeded
      const res429 = await request(app)
        .get('/api/resource')
        .set('x-test-user', user);

      expect(res429.status).toBe(429);
      expect(res429.headers['retry-after']).toBeDefined();
      expect(res429.headers['x-ratelimit-remaining']).toBe('0');
      expect(res429.body).toEqual({
        success: false,
        message: 'Rate limit exceeded. Please wait.',
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Rate limit exceeded. Please wait.',
          retryAfter: expect.any(Number),
          resetAt: expect.any(String),
        },
      });
    });
  });

  describe('4. Socket.IO Connection & Event Throttling', () => {
    it('throttles socket connection handshake via socketConnectionLimiter', async () => {
      const limiter = socketConnectionLimiter({
        windowMs: 5000,
        maxConnections: 2,
        prefix: 'rl:test:socket:conn',
      });

      const mockSocket = {
        handshake: {
          headers: {},
          address: '192.168.1.100',
        },
      };

      let err1 = null;
      await limiter(mockSocket, (err) => { err1 = err; });
      expect(err1).toBeUndefined();

      let err2 = null;
      await limiter(mockSocket, (err) => { err2 = err; });
      expect(err2).toBeUndefined();

      // 3rd attempt exceeds maxConnections: 2
      let err3 = null;
      await limiter(mockSocket, (err) => { err3 = err; });
      expect(err3).toBeInstanceOf(Error);
      expect(err3.message).toContain('Too many connection attempts');
      expect(err3.data?.code).toBe('RATE_LIMIT_EXCEEDED');
    });

    it('throttles socket event actions via createSocketRateLimiter', async () => {
      const eventLimiter = createSocketRateLimiter({
        prefix: 'rl:test:socket:msg',
        windowMs: 5000,
        maxTokens: 1,
        message: 'Slow down message sending.',
      });

      const mockSocket = {
        userId: 'user_socket_7',
        emitted: [],
        emit(event, data) {
          this.emitted.push({ event, data });
        },
      };

      // 1st event -> allowed
      const allowed1 = await eventLimiter(mockSocket);
      expect(allowed1).toBe(true);
      expect(mockSocket.emitted.length).toBe(0);

      // 2nd event -> throttled, emits chat:error
      const allowed2 = await eventLimiter(mockSocket);
      expect(allowed2).toBe(false);
      expect(mockSocket.emitted.length).toBe(1);
      expect(mockSocket.emitted[0].event).toBe('chat:error');
      expect(mockSocket.emitted[0].data.code).toBe('RATE_LIMIT_EXCEEDED');
    });
  });
});

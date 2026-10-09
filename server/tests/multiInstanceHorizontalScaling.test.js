/**
 * Multi-Instance Horizontal Scaling Verification Test Suite
 * Validates cross-instance message routing, shared presence, unified Redis rate-limiting, and state isolation.
 */
const { EventEmitter } = require('events');
const redisPresence = require('../src/infrastructure/redis/presence');
const redisRateLimiter = require('../src/infrastructure/redis/rate-limit');
const redisCache = require('../src/infrastructure/redis/cache');
const redisLocks = require('../src/infrastructure/redis/locks');

describe('Multi-Instance Horizontal Scaling & Redis Coordination', () => {
  const mockUserId = 'user-horiz-test-01';
  const instanceASocketId = 'sock-inst-A-111';
  const instanceBSocketId = 'sock-inst-B-222';

  describe('1. Distributed Presence Coordination Across Instances', () => {
    it('coordinates multi-tab / multi-instance online status in shared Redis', async () => {
      // User connects tab 1 to Instance A
      await redisPresence.setUserOnline(mockUserId, instanceASocketId);
      let status = await redisPresence.getUserStatus(mockUserId);
      expect(status).toBe('online');

      // User connects tab 2 to Instance B
      await redisPresence.setUserOnline(mockUserId, instanceBSocketId);
      status = await redisPresence.getUserStatus(mockUserId);
      expect(status).toBe('online');

      // User closes tab 1 on Instance A (Instance B remains connected)
      await redisPresence.setUserOffline(mockUserId, instanceASocketId);
      status = await redisPresence.getUserStatus(mockUserId);
      expect(status).toBe('online');

      // User closes tab 2 on Instance B
      await redisPresence.setUserOffline(mockUserId, instanceBSocketId);
      status = await redisPresence.getUserStatus(mockUserId);
      expect(status).toBe('offline');
    });
  });

  describe('2. Unified Cross-Instance Distributed Rate Limiting', () => {
    it('enforces shared rate limit window when requests hit different instances', async () => {
      const rateLimitKey = `user-client-ip-${Date.now()}`;
      const limit = 5;

      // Instance A processes 3 requests
      const resA1 = await redisRateLimiter.isAllowed(rateLimitKey, limit, 60);
      const resA2 = await redisRateLimiter.isAllowed(rateLimitKey, limit, 60);
      const resA3 = await redisRateLimiter.isAllowed(rateLimitKey, limit, 60);
      expect(resA1.allowed).toBe(true);
      expect(resA2.allowed).toBe(true);
      expect(resA3.allowed).toBe(true);

      // Instance B processes 2 requests (reaches limit of 5)
      const resB1 = await redisRateLimiter.isAllowed(rateLimitKey, limit, 60);
      const resB2 = await redisRateLimiter.isAllowed(rateLimitKey, limit, 60);
      expect(resB1.allowed).toBe(true);
      expect(resB2.allowed).toBe(true);

      // Instance A receives 6th request — must be rejected by shared Redis state
      const resA4 = await redisRateLimiter.isAllowed(rateLimitKey, limit, 60);
      expect(resA4.allowed).toBe(false);

      // Instance B receives 7th request — must also be rejected
      const resB3 = await redisRateLimiter.isAllowed(rateLimitKey, limit, 60);
      expect(resB3.allowed).toBe(false);
    });
  });

  describe('3. Distributed Distributed Lock Coordination', () => {
    it('prevents concurrent job execution across multiple worker instances', async () => {
      const lockResource = `job-sync-task-${Date.now()}`;

      // Instance A acquires lock
      const lockA = await redisLocks.acquire(lockResource, 5000);
      expect(lockA).not.toBeNull();

      // Instance B attempts to acquire same lock simultaneously — must fail/wait
      const lockB = await redisLocks.acquire(lockResource, 5000);
      expect(lockB).toBeNull();

      // Instance A finishes and releases lock
      const released = await redisLocks.release(lockResource, lockA);
      expect(released).toBe(true);

      // Instance B can now acquire the lock
      const lockBAfter = await redisLocks.acquire(lockResource, 5000);
      expect(lockBAfter).not.toBeNull();
      await redisLocks.release(lockResource, lockBAfter);
    });
  });

  describe('4. Cross-Instance Cache Consistency', () => {
    it('propagates cached queries and invalidations across instances', async () => {
      const cacheKey = `conv-meta-${Date.now()}`;
      const data = { id: 'conv-101', name: 'General Engineering', members: 42 };

      // Instance A writes to cache
      await redisCache.set(cacheKey, data, 60);

      // Instance B reads from cache
      const cached = await redisCache.get(cacheKey);
      expect(cached).toEqual(data);

      // Instance B invalidates cache
      await redisCache.del(cacheKey);

      // Instance A reads from cache — should be null
      const postInvalidate = await redisCache.get(cacheKey);
      expect(postInvalidate).toBeNull();
    });
  });
});

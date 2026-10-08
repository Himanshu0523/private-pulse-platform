const { redis } = require('./client');

class RedisPresenceManager {
  async setUserOnline(userId, socketId) {
    try {
      await redis.sadd(`presence:user:${userId}:sockets`, socketId);
      await redis.set(`presence:user:${userId}:status`, 'online');
    } catch (err) {}
  }

  async setUserOffline(userId, socketId) {
    try {
      await redis.srem(`presence:user:${userId}:sockets`, socketId);
      const remaining = await redis.scard(`presence:user:${userId}:sockets`);
      if (remaining === 0) {
        await redis.set(`presence:user:${userId}:status`, 'offline');
      }
    } catch (err) {}
  }

  async getUserStatus(userId) {
    try {
      return (await redis.get(`presence:user:${userId}:status`)) || 'offline';
    } catch (err) {
      return 'offline';
    }
  }
}

module.exports = new RedisPresenceManager();

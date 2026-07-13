const { redis } = require('../utils/redis');

const PRESENCE_KEY = 'presence:users';
const TTL_SECONDS = 60; // 1 minute; clients should heartbeat every 30s

class PresenceService {
  // Set a user's presence status with optional metadata
  async setStatus(userId, status, metadata = {}) {
    const key = `${PRESENCE_KEY}:${userId}`;
    const data = {
      status, // 'online', 'offline', 'typing', 'recording', 'screenSharing', 'inMeeting'
      lastSeen: Date.now(),
      ...metadata,
    };
    // Store as hash
    await redis.hset(key, data);
    // Set expiry so the key disappears if user stops heartbeating
    await redis.expire(key, TTL_SECONDS);
    return data;
  }

  // Update a single field
  async updateField(userId, field, value) {
    const key = `${PRESENCE_KEY}:${userId}`;
    await redis.hset(key, field, value);
    await redis.expire(key, TTL_SECONDS);
  }

  // Get a user's presence (returns null if not found)
  async getUserStatus(userId) {
    const key = `${PRESENCE_KEY}:${userId}`;
    const data = await redis.hgetall(key);
    if (!data || Object.keys(data).length === 0) {
      return { status: 'offline', lastSeen: null };
    }
    // Convert lastSeen to number
    if (data.lastSeen) data.lastSeen = parseInt(data.lastSeen);
    return data;
  }

  // Get statuses for multiple users
  async getMultipleStatuses(userIds) {
    const pipeline = redis.pipeline();
    userIds.forEach(id => {
      pipeline.hgetall(`${PRESENCE_KEY}:${id}`);
    });
    const results = await pipeline.exec();
    return results.map((err, data) => {
      if (err || !data || Object.keys(data).length === 0) {
        return { status: 'offline', lastSeen: null };
      }
      if (data.lastSeen) data.lastSeen = parseInt(data.lastSeen);
      return data;
    });
  }

  // Heartbeat: refresh TTL and update lastSeen
  async heartbeat(userId) {
    const key = `${PRESENCE_KEY}:${userId}`;
    // Only update if key exists
    const exists = await redis.exists(key);
    if (exists) {
      await redis.hset(key, 'lastSeen', Date.now());
      await redis.expire(key, TTL_SECONDS);
      return true;
    }
    // If key doesn't exist, set user as online (maybe they reconnected)
    await this.setStatus(userId, 'online');
    return true;
  }

  // Mark user as offline (delete from Redis)
  async setOffline(userId) {
    const key = `${PRESENCE_KEY}:${userId}`;
    await redis.del(key);
  }

  // Helper: emit presence update via socket (called from outside)
}

module.exports = new PresenceService();
const { redis } = require('../utils/redis');

const HEARTBEAT_LUA_SCRIPT = `
  local key = KEYS[1]
  local timestamp = ARGV[1]
  local ttl = tonumber(ARGV[2])
  local onlineStatus = ARGV[3]

  local currentStatus = redis.call('HGET', key, 'status')
  if not currentStatus then
    redis.call('HSET', key, 'status', onlineStatus)
    redis.call('HSET', key, 'lastActive', timestamp)
    redis.call('EXPIRE', key, ttl)
    return 'ONLINE_INIT'
  else
    if currentStatus == 'typing' then
      redis.call('HSET', key, 'status', onlineStatus)
    end
    redis.call('HSET', key, 'lastActive', timestamp)
    redis.call('EXPIRE', key, ttl)
    return currentStatus
  end
`;

// Register the custom Lua script command in ioredis
redis.defineCommand('presenceHeartbeat', {
  numberOfKeys: 1,
  lua: HEARTBEAT_LUA_SCRIPT
});

const PRESENCE_KEY = 'presence:users';
const TTL_SECONDS = 60; // 1 minute (Active presence heartbeat)
const OFFLINE_TTL_SECONDS = 604800; // 7 days (Allows UI to show "Last seen 3 days ago")

const STATUS = Object.freeze({
  ONLINE: 'online',
  OFFLINE: 'offline',
  AWAY: 'away',
  BUSY: 'busy',
  TYPING: 'typing',
  RECORDING: 'recording',
  SCREEN_SHARING: 'screenSharing',
  IN_MEETING: 'inMeeting'
});

const VALID_STATUS = new Set(Object.values(STATUS));

class PresenceService {
  getKey(userId) {
    return `${PRESENCE_KEY}:${userId}`;
  }

  getTimestamp() {
    return new Date().toISOString();
  }

  validateUserId(userId) {
    if (!userId) throw new Error("Invalid userId");
  }

  async setStatus(userId, status, metadata = {}) {
    this.validateUserId(userId);
    
    if (!VALID_STATUS.has(status)) {
        throw new Error(`Invalid status: ${status}`);
    }
    
    const key = this.getKey(userId);
    
    // lastActive tracks server presence, lastSeen tracks UI disconnects
    const data = {
      status,
      lastActive: this.getTimestamp(),
      ...metadata,
    };

    // ✅ FIX: Only record a hard "lastSeen" timestamp when they actually log off
    if (status === STATUS.OFFLINE) {
        data.lastSeen = this.getTimestamp();
    }

    const pipeline = redis.pipeline();
    pipeline.hset(key, data);
    
    if (status === STATUS.OFFLINE) {
        pipeline.expire(key, OFFLINE_TTL_SECONDS);
    } else {
        pipeline.expire(key, TTL_SECONDS);
    }
    
    await pipeline.exec();
    return data;
  }

  async updateField(userId, field, value) {
    this.validateUserId(userId);
    await redis.hset(this.getKey(userId), field, value);
  }

  async getUserStatus(userId) {
    this.validateUserId(userId);
    const key = this.getKey(userId);
    const data = await redis.hgetall(key);
    
    if (!data || Object.keys(data).length === 0) {
      return { status: STATUS.OFFLINE, lastSeen: null, lastActive: null };
    }
    
    return data;
  }

  async getMultipleStatuses(userIds) {
    if (!Array.isArray(userIds) || !userIds.length) return {};

    const pipeline = redis.pipeline();
    userIds.forEach(id => {
      pipeline.hgetall(this.getKey(id));
    });
    
    const results = await pipeline.exec();
    const statuses = {};

    results.forEach((result, index) => {
      const id = userIds[index];
      
      const data = Array.isArray(result) ? result[1] : result;
      const err = Array.isArray(result) ? result[0] : null;

      if (err || !data || Object.keys(data).length === 0) {
        statuses[id] = { status: STATUS.OFFLINE, lastSeen: null, lastActive: null };
      } else {
        statuses[id] = data;
      }
    });

    return statuses;
  }

  async heartbeat(userId) {
    this.validateUserId(userId);
    const key = this.getKey(userId);
    
    await redis.presenceHeartbeat(
      key,
      this.getTimestamp(),
      TTL_SECONDS,
      STATUS.ONLINE
    );
    
    return true;
  }

  async setOffline(userId) {
    return this.setStatus(userId, STATUS.OFFLINE);
  }
}

module.exports = {
    presenceService: new PresenceService(),
    STATUS,
};
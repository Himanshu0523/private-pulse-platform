const { createAdapter } = require('@socket.io/redis-adapter');
const { getPubClient, getSubClient } = require('../../infrastructure/redis/client');

function setupRedisAdapter(io) {
  if (process.env.DISABLE_REDIS === 'true' || process.env.NODE_ENV === 'test') {
    return;
  }
  try {
    const pubClient = getPubClient();
    const subClient = getSubClient();
    if (pubClient && subClient) {
      io.adapter(createAdapter(pubClient, subClient));
    }
  } catch (err) {
    console.warn('[Realtime Redis Adapter] Failed to attach adapter:', err.message);
  }
}

module.exports = { setupRedisAdapter };

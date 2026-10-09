const mongoose = require('mongoose');
const { redis } = require('../infrastructure/redis/client');

exports.readiness = async (req, res) => {
  const dbOk = mongoose.connection.readyState === 1;
  let redisOk = false;

  try {
    const pingRes = await redis.ping();
    redisOk = pingRes === 'PONG' || !!pingRes;
  } catch (err) {
    redisOk = false;
  }

  const isReady = dbOk && redisOk;
  return res.status(isReady ? 200 : 503).json({
    ready: isReady,
    services: {
      mongodb: dbOk ? 'up' : 'down',
      redis: redisOk ? 'up' : 'down',
    },
  });
};

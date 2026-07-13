const mongoose = require('mongoose');
const { redis } = require('../utils/redis');

exports.healthCheck = async (req, res) => {
  const status = {
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    services: {},
  };

  // Check MongoDB
  try {
    const dbState = mongoose.connection.readyState;
    status.services.mongodb = dbState === 1 ? 'up' : 'down';
  } catch (err) {
    status.services.mongodb = 'down';
  }

  // Check Redis
  try {
    const redisPing = await redis.ping();
    status.services.redis = redisPing === 'PONG' ? 'up' : 'down';
  } catch (err) {
    status.services.redis = 'down';
  }

  // Overall status
  const allUp = Object.values(status.services).every(s => s === 'up');
  status.status = allUp ? 'healthy' : 'unhealthy';

  res.status(allUp ? 200 : 503).json(status);
};

// Detailed health (for readiness/liveness probes)
exports.liveness = (req, res) => {
  res.status(200).json({ status: 'alive' });
};

exports.readiness = async (req, res) => {
  const dbOk = mongoose.connection.readyState === 1;
  let redisOk = false;
  try {
    await redis.ping();
    redisOk = true;
  } catch (err) {}
  res.status(dbOk && redisOk ? 200 : 503).json({ ready: dbOk && redisOk });
};
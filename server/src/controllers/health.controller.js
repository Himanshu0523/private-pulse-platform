const mongoose = require('mongoose');
const { getPubClient } = require('../config/redis');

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

  // Check Redis Publisher Connection
  try {
    const redisClient = getPubClient();
    const redisPing = redisClient ? await redisClient.ping() : null;
    status.services.redis = redisPing === 'PONG' ? 'up' : 'down';
  } catch (err) {
    status.services.redis = 'down';
  }

  // Overall status
  const allUp = Object.values(status.services).every(s => s === 'up');
  status.status = allUp ? 'healthy' : 'unhealthy';

  res.status(allUp ? 200 : 503).json(status);
};

// Liveness probe (Kubernetes: Is the application container running?)
exports.liveness = (req, res) => {
  res.status(200).json({ status: 'alive' });
};

// Readiness probe (Kubernetes: Can the application accept traffic?)
exports.readiness = async (req, res) => {
  const dbOk = mongoose.connection.readyState === 1;
  let redisOk = false;
  
  try {
    const redisClient = getPubClient();
    if (redisClient) {
      const resPing = await redisClient.ping();
      redisOk = resPing === 'PONG';
    }
  } catch (err) {
    redisOk = false;
  }

  const isReady = dbOk && redisOk;
  res.status(isReady ? 200 : 503).json({ ready: isReady });
};
const mongoose = require('mongoose');
const { redis } = require('../infrastructure/redis/client');

exports.healthCheck = async (req, res) => {
  const start = Date.now();
  const checks = {};

  try {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      await mongoose.connection.db.admin().ping();
      checks.mongodb = { status: 'up' };
    } else {
      checks.mongodb = {
        status: mongoose.connection.readyState === 2 ? 'connecting' : 'down',
      };
    }
  } catch (err) {
    checks.mongodb = { status: 'down', message: err.message };
  }

  try {
    const pingRes = await redis.ping();
    checks.redis = { status: pingRes === 'PONG' || pingRes ? 'up' : 'down' };
  } catch (err) {
    checks.redis = { status: 'down', message: err.message };
  }

  const isHealthy = Object.values(checks).every((c) => c.status === 'up');
  const memoryUsage = process.memoryUsage();

  return res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    status: isHealthy ? 'healthy' : 'degraded',
    uptime: Math.floor(process.uptime()),
    latencyMs: Date.now() - start,
    timestamp: new Date().toISOString(),
    checks,
    system: {
      heapUsedMb: Math.round(memoryUsage.heapUsed / 1024 / 1024),
      rssMb: Math.round(memoryUsage.rss / 1024 / 1024),
      nodeVersion: process.version,
    },
  });
};

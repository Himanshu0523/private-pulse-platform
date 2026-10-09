const { redis, buildRedisUrl, buildRedisOptions } = require('../../utils/redis');
const configRedis = require('../../config/redis');

module.exports = {
  redis,
  buildRedisUrl,
  buildRedisOptions,
  initRedis: configRedis.initRedis,
  getRedis: () => redis,
  getRedisClient: () => redis,
  getPubClient: configRedis.getPubClient,
  getSubClient: configRedis.getSubClient,
};

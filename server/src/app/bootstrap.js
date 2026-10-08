const connectDB = require('../infrastructure/database/mongo').connectDB;
const { initRedis } = require('../infrastructure/redis/client');

async function bootstrap() {
  await connectDB();
  initRedis();
  console.log('[Bootstrap] Core infrastructure initialized');
}

module.exports = bootstrap;

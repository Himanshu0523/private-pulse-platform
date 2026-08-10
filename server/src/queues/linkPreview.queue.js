const { Queue } = require('bullmq');
const { redis } = require('../utils/redis'); // ioredis instance

const linkPreviewQueue = new Queue('linkPreviewQueue', { connection: redis });

module.exports = { linkPreviewQueue };
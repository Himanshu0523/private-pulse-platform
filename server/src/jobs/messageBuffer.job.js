const { flushMessageBuffer } = require('../services/messageBuffer.service');
const { redis } = require('../utils/redis');

let intervalId = null;

function startMessageBufferWorker(intervalMs = 3000) {
  if (intervalId) return;

  intervalId = setInterval(async () => {
    // Skip this tick if Redis is not ready — avoids EPIPE on a dead/reconnecting socket
    if (redis.status !== 'ready') {
      console.warn(`[Write-Behind Buffer] Skipping flush tick — Redis status: ${redis.status}`);
      return;
    }
    try {
      const flushedCount = await flushMessageBuffer();
      if (flushedCount > 0) {
        console.log(`⚡ [Write-Behind Buffer] Successfully flushed ${flushedCount} message(s) to MongoDB`);
      }
    } catch (err) {
      // Log as warn, not error — transient Redis drops are expected on cloud providers
      console.warn('⚠️ [Write-Behind Buffer] Flush tick failed (will retry on next interval):', err.message || err);
    }
  }, intervalMs);

  console.log(`🚀 Write-Behind Redis Message Buffer worker started (interval: ${intervalMs}ms)`);
}

function stopMessageBufferWorker() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

module.exports = {
  startMessageBufferWorker,
  stopMessageBufferWorker,
};

const { flushMessageBuffer } = require('../services/messageBuffer.service');

let intervalId = null;

function startMessageBufferWorker(intervalMs = 3000) {
  if (intervalId) return;

  intervalId = setInterval(async () => {
    try {
      const flushedCount = await flushMessageBuffer();
      if (flushedCount > 0) {
        console.log(`⚡ [Write-Behind Buffer] Successfully flushed ${flushedCount} message(s) to MongoDB`);
      }
    } catch (err) {
      console.error('❌ [Write-Behind Buffer] Error in batch writer worker:', err);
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

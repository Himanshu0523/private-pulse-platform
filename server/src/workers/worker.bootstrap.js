const { startIntegrationWorkers } = require('./integrationWorker');
const { startMessageQueueWorker } = require('../jobs/messageQueue.job');
const { startMessageBufferWorker } = require('../jobs/messageBuffer.job');

async function startWorkers() {
  console.log('[Worker Bootstrap] Starting worker processes...');
  if (process.env.DISABLE_REDIS !== 'true' && process.env.NODE_ENV !== 'test') {
    startIntegrationWorkers();
    startMessageQueueWorker();
    startMessageBufferWorker();
  }
  console.log('[Worker Bootstrap] Workers started successfully');
}

if (require.main === module) {
  startWorkers();
}

module.exports = startWorkers;

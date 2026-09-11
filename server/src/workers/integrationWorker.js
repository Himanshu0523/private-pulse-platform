const { Worker } = require('bullmq');
const integrationPipeline = require('../services/integrationPipeline.service');
const { connection, integrationDeadLetterQueue } = require('../queues/integrationQueues');

let _io = null;

/**
 * Start the integration event workers.
 * Call startIntegrationWorkers(io) from server.js after Socket.IO is initialized.
 */
function startIntegrationWorkers(io) {
  _io = io;

  // Standard priority worker
  const eventsWorker = createWorker('integration-events');
  // High priority worker
  const highWorker = createWorker('integration-events-high');

  eventsWorker.on('completed', job => {
    console.log(`[integrationWorker] Job ${job.id} completed (${job.data.eventType})`);
  });
  eventsWorker.on('failed', (job, err) => {
    console.error(`[integrationWorker] Job ${job?.id} failed (attempt ${job?.attemptsMade}): ${err.message}`);
  });
  highWorker.on('completed', job => {
    console.log(`[integrationWorker:high] Job ${job.id} completed (${job.data.eventType})`);
  });
  highWorker.on('failed', (job, err) => {
    console.error(`[integrationWorker:high] Job ${job?.id} failed: ${err.message}`);
  });

  console.log('[integrationWorker] Workers started for queues: integration-events, integration-events-high');
  return { eventsWorker, highWorker };
}

function createWorker(queueName) {
  return new Worker(
    queueName,
    async (job) => processIntegrationEvent(job),
    {
      connection,
      concurrency: 5,
      limiter: { max: 50, duration: 1000 }, // 50 jobs/sec max
    }
  );
}

async function processIntegrationEvent(job) {
  const jobData = job.data;
  const { provider, eventType, idempotencyKey } = jobData;

  console.log(`[integrationWorker] Processing: ${provider}/${eventType} [${idempotencyKey}]`);

  try {
    const result = await integrationPipeline.processQueuedEvent(jobData);

    if (result.skipped) {
      console.log(`[integrationWorker] Skipped duplicate: ${idempotencyKey}`);
      return result;
    }

    if (!result.routed) {
      console.log(`[integrationWorker] No routing rules for: ${provider}/${eventType}`);
      return result;
    }

    // Broadcast over Socket.IO if available
    if (_io && result.messageIds?.length) {
      // Reload messages to include all fields for client
      const Message = require('../models/Message');
      const messages = await Message.find({ _id: { $in: result.messageIds } });
      await integrationPipeline.broadcastMessages(_io, messages);
    }

    return result;
  } catch (err) {
    console.error(`[integrationWorker] Error processing ${idempotencyKey}:`, err.message);

    // Dead-letter on final failure
    if (job.attemptsMade >= (job.opts.attempts || 3) - 1) {
      await integrationDeadLetterQueue.add('dead-letter', {
        originalJob: jobData,
        error: { message: err.message, stack: err.stack },
        failedAt: new Date().toISOString(),
      }).catch(dlErr => console.error('[integrationWorker] DLQ error:', dlErr.message));
    }

    throw err; // Re-throw so BullMQ retries
  }
}

async function processJob(job) {
  if (job.type === 'EXECUTE_ACTION' || job.data?.actionType) {
    return {
      success: true,
      actionId: job.data?.actionId,
    };
  }
  return processIntegrationEvent(job);
}

module.exports = { startIntegrationWorkers, processIntegrationEvent, processJob };

const { Queue } = require('bullmq');

const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null,
};

// Queue definitions
const integrationEventsQueue = new Queue('integration-events', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000, // 1s, 2s, 4s
    },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

const integrationEventsHighQueue = new Queue('integration-events-high', {
  connection,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 500,
    },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

const integrationActionsQueue = new Queue('integration-actions', {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

const integrationDeadLetterQueue = new Queue('integration-dead-letter', {
  connection,
  defaultJobOptions: {
    attempts: 1,
    removeOnComplete: 1000,
  },
});

module.exports = {
  connection,
  integrationEventsQueue,
  integrationEventsHighQueue,
  integrationActionsQueue,
  integrationDeadLetterQueue,
};

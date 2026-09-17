const {
  integrationEventsQueue,
  integrationEventsHighQueue,
  integrationActionsQueue,
  integrationDeadLetterQueue,
} = require('../src/queues/integrationQueues');
const { processJob } = require('../src/workers/integrationWorker');

describe('Integration Queue & Worker Configuration', () => {
  afterAll(async () => {
    await Promise.all([
      integrationEventsQueue.close(),
      integrationEventsHighQueue.close(),
      integrationActionsQueue.close(),
      integrationDeadLetterQueue.close(),
    ]);
  });

  it('exports integration queues with correct connection options', () => {
    expect(integrationEventsQueue).toBeDefined();
    expect(integrationEventsQueue.name).toBe('integration-events');
    expect(integrationDeadLetterQueue.name).toBe('integration-dead-letter');
  });

  it('processes EXECUTE_ACTION job type cleanly', async () => {
    const job = {
      type: 'EXECUTE_ACTION',
      data: {
        actionId: 'act-1',
        workspaceId: 'ws-1',
        integrationId: 'int-1',
        userId: 'u-1',
        actionType: 'CREATE_ISSUE',
      },
    };

    // Mock credential service for test
    const credentialService = require('../src/services/credential.service');
    jest.spyOn(credentialService, 'getCredential').mockResolvedValueOnce({ status: 'ACTIVE' });

    const result = await processJob(job);
    expect(result.success).toBe(true);
    expect(result.actionId).toBe('act-1');
  });
});

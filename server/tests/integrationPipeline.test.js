/**
 * @file integrationPipeline.test.js
 * Unit tests for IntegrationPipelineService.
 */

jest.mock('../src/integrations/core/IntegrationRegistry');
jest.mock('../src/models/IntegrationRoutingRule');
jest.mock('../src/models/Message');
jest.mock('../src/queues/integrationQueues', () => ({
  integrationEventsQueue: { add: jest.fn().mockResolvedValue({ id: 'job-001' }) },
  integrationEventsHighQueue: { add: jest.fn().mockResolvedValue({ id: 'job-hpr-001' }) },
  integrationDeadLetterQueue: { add: jest.fn().mockResolvedValue({}) },
}));

const IntegrationRegistry = require('../src/integrations/core/IntegrationRegistry');
const IntegrationRoutingRule = require('../src/models/IntegrationRoutingRule');
const Message = require('../src/models/Message');
const { integrationEventsQueue, integrationEventsHighQueue } = require('../src/queues/integrationQueues');

// Load the service after mocks are in place
const integrationPipeline = require('../src/services/integrationPipeline.service');

const mockAdapter = {
  parseWebhook: jest.fn(),
  normalizeEvent: jest.fn(),
  generateIdempotencyKey: jest.fn(),
};

const mockWorkspaceIntegration = {
  _id: 'wi-001',
  workspaceId: { _id: 'ws-001' },
};

describe('IntegrationPipelineService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    IntegrationRegistry.getAdapter.mockReturnValue(mockAdapter);
  });

  describe('ingestWebhook()', () => {
    const baseSetup = (eventType = 'push') => {
      mockAdapter.parseWebhook.mockReturnValue({
        source: 'github',
        eventType,
        externalEventId: 'del-001',
        metadata: {},
      });
      mockAdapter.normalizeEvent.mockReturnValue({
        source: 'github',
        eventType,
        title: `${eventType} event`,
        repository: { fullName: 'acme/api', id: 999 },
      });
      mockAdapter.generateIdempotencyKey.mockReturnValue('github:del-001:abc123');
    };

    it('should enqueue to standard queue for non-priority events (push)', async () => {
      baseSetup('push');
      const result = await integrationPipeline.ingestWebhook({
        provider: 'github',
        body: { action: 'push' },
        headers: { 'x-github-event': 'push', 'x-github-delivery': 'del-001' },
        workspaceIntegration: mockWorkspaceIntegration,
      });

      expect(integrationEventsQueue.add).toHaveBeenCalledWith(
        'process-integration-event',
        expect.objectContaining({ idempotencyKey: 'github:del-001:abc123' }),
        expect.objectContaining({ jobId: 'github:del-001:abc123' })
      );
      expect(result.eventType).toBe('push');
      expect(result.jobId).toBe('job-001');
    });

    it('should enqueue to HIGH priority queue for pull_request.merged', async () => {
      baseSetup('pull_request.merged');
      await integrationPipeline.ingestWebhook({
        provider: 'github',
        body: {},
        headers: {},
        workspaceIntegration: mockWorkspaceIntegration,
      });

      expect(integrationEventsHighQueue.add).toHaveBeenCalled();
    });
  });

  describe('processQueuedEvent()', () => {
    const jobData = {
      provider: 'github',
      eventType: 'pull_request.opened',
      workspaceId: 'ws-001',
      integrationId: 'wi-001',
      rawPayload: { action: 'opened' },
      normalized: {
        source: 'github',
        eventType: 'pull_request.opened',
        title: 'PR #5 opened',
        description: 'A test PR',
        url: 'https://github.com/acme/api/pull/5',
        actor: { username: 'alice', avatarUrl: '', profileUrl: '' },
        status: 'OPEN',
        resource: { type: 'pull_request', id: 101, number: 5 },
        repository: { id: 999, name: 'api', fullName: 'acme/api' },
      },
      idempotencyKey: 'github:del-001:abc123',
    };

    it('should skip duplicate events', async () => {
      Message.findOne.mockResolvedValue({ _id: 'existing-msg' });

      const result = await integrationPipeline.processQueuedEvent(jobData);
      expect(result.skipped).toBe(true);
      expect(result.messageId.toString()).toBe('existing-msg');
    });

    it('should return routed=false when no routing rules found', async () => {
      Message.findOne.mockResolvedValue(null);
      IntegrationRoutingRule.find.mockResolvedValue([]);

      const result = await integrationPipeline.processQueuedEvent(jobData);
      expect(result.routed).toBe(false);
    });

    it('should create message and return messageIds for matching routing rule', async () => {
      Message.findOne.mockResolvedValue(null);
      IntegrationRoutingRule.find.mockResolvedValue([
        { channelId: 'ch-001', allowedEventTypes: [], isActive: true },
      ]);
      Message.create.mockResolvedValue({ _id: 'msg-001', conversation: 'ch-001' });

      const result = await integrationPipeline.processQueuedEvent(jobData);
      expect(result.routed).toBe(true);
      expect(result.messageIds).toContain('msg-001');
      expect(Message.create).toHaveBeenCalledWith(
        expect.objectContaining({
          conversation: 'ch-001',
          senderType: 'INTEGRATION',
          type: 'system',
        })
      );
    });

    it('should skip events filtered out by allowedEventTypes', async () => {
      Message.findOne.mockResolvedValue(null);
      IntegrationRoutingRule.find.mockResolvedValue([
        { channelId: 'ch-001', allowedEventTypes: ['push'], isActive: true },
      ]);

      const result = await integrationPipeline.processQueuedEvent(jobData);
      expect(result.routed).toBe(true);
      expect(result.messageIds).toHaveLength(0);
      expect(Message.create).not.toHaveBeenCalled();
    });
  });
});

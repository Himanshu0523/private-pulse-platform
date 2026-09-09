const mongoose = require('mongoose');
const integrationEventService = require('../src/services/integrationEvent.service');
const IntegrationEvent = require('../src/models/IntegrationEvent');

describe('Integration Event & Idempotency Engine', () => {
  const mockWorkspaceId = new mongoose.Types.ObjectId();
  const mockIntegrationId = new mongoose.Types.ObjectId();

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/pulse_test_db');
    }
  });

  afterAll(async () => {
    await IntegrationEvent.deleteMany({});
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  afterEach(async () => {
    await IntegrationEvent.deleteMany({});
  });

  it('generates consistent idempotency key from source, externalId and payload', () => {
    const key1 = integrationEventService.generateIdempotencyKey('github', 'delivery-100', { action: 'opened' });
    const key2 = integrationEventService.generateIdempotencyKey('github', 'delivery-100', { action: 'opened' });
    expect(key1).toBe(key2);
    expect(key1).toContain('github:delivery-100:');
  });

  it('creates event and detects duplicate payload on re-transmission', async () => {
    const eventData = {
      source: 'github',
      externalEventId: 'delivery-200',
      payload: { pull_request: { id: 1 } },
      workspaceId: mockWorkspaceId,
      integrationId: mockIntegrationId,
      eventType: 'pull_request.opened',
    };

    const firstResult = await integrationEventService.createEvent(eventData);
    expect(firstResult.isDuplicate).toBe(false);
    expect(firstResult.event._id).toBeDefined();

    const secondResult = await integrationEventService.createEvent(eventData);
    expect(secondResult.isDuplicate).toBe(true);
    expect(secondResult.event._id.toString()).toBe(firstResult.event._id.toString());
  });

  it('transitions state to DELIVERED when markProcessed is called', async () => {
    const eventData = {
      source: 'sentry',
      externalEventId: 'sentry-300',
      payload: { issue: { title: 'Crash' } },
      workspaceId: mockWorkspaceId,
      integrationId: mockIntegrationId,
      eventType: 'issue.created',
    };
    const { event } = await integrationEventService.createEvent(eventData);
    const processed = await integrationEventService.markProcessed(event._id, { status: 'ok' });

    expect(processed.status).toBe('DELIVERED');
    expect(processed.processedAt).toBeDefined();
  });
});

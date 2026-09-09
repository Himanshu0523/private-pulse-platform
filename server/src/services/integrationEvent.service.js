const crypto = require('crypto');
const IntegrationEvent = require('../models/IntegrationEvent');

class IntegrationEventService {
  /**
   * Compute idempotency key for event payload
   */
  generateIdempotencyKey(source, externalEventId, payload) {
    const contentHash = crypto
      .createHash('sha256')
      .update(typeof payload === 'string' ? payload : JSON.stringify(payload || {}))
      .digest('hex');
    return `${source}:${externalEventId}:${contentHash}`;
  }

  /**
   * Create new incoming event with idempotency check
   */
  async createEvent(eventData) {
    const { source, externalEventId, payload, workspaceId, integrationId, eventType, channelId, metadata } = eventData;

    const idempotencyKey = this.generateIdempotencyKey(source, externalEventId, payload);

    // Check duplicate by external ID or idempotency key
    const existing = await IntegrationEvent.findOne({
      $or: [
        { integrationId, externalEventId },
        { idempotencyKey }
      ]
    });

    if (existing) {
      return { event: existing, isDuplicate: true };
    }

    const event = new IntegrationEvent({
      workspaceId,
      integrationId,
      externalEventId,
      eventType,
      source,
      channelId: channelId || null,
      status: 'RECEIVED',
      receivedAt: new Date(),
      payload,
      idempotencyKey,
      metadata: metadata || {},
    });

    await event.save();
    return { event, isDuplicate: false };
  }

  /**
   * Retrieve event by ID
   */
  async getEvent(id) {
    return IntegrationEvent.findById(id);
  }

  /**
   * Transition state to PROCESSED / DELIVERED
   */
  async markProcessed(id, normalizedPayload = null) {
    const event = await IntegrationEvent.findById(id);
    if (!event) return null;

    event.status = 'DELIVERED';
    event.processedAt = new Date();
    event.deliveredAt = new Date();
    if (normalizedPayload) {
      event.normalizedPayload = normalizedPayload;
    }
    await event.save();
    return event;
  }

  /**
   * Mark event as FAILED with error context
   */
  async markFailed(id, errorObj) {
    const event = await IntegrationEvent.findById(id);
    if (!event) return null;

    const currentRetry = (event.error?.retryCount || 0) + 1;
    event.error = {
      errorType: errorObj.name || 'Error',
      message: errorObj.message || 'Processing error',
      stack: errorObj.stack || null,
      retryCount: currentRetry,
      lastErrorAt: new Date(),
    };

    if (currentRetry >= 3) {
      event.status = 'DEAD_LETTERED';
    } else {
      event.status = 'FAILED';
    }

    await event.save();
    return event;
  }

  /**
   * Mark event directly as DEAD_LETTERED
   */
  async markDeadLettered(id) {
    const event = await IntegrationEvent.findById(id);
    if (!event) return null;

    event.status = 'DEAD_LETTERED';
    await event.save();
    return event;
  }

  /**
   * Manual retry for dead-lettered/failed events
   */
  async retryEvent(id) {
    const event = await IntegrationEvent.findById(id);
    if (!event) return null;

    event.status = 'QUEUED';
    if (event.error) {
      event.error.retryCount = 0;
    }
    await event.save();
    return event;
  }

  /**
   * Query workspace events
   */
  async queryEvents(workspaceId, filters = {}) {
    const query = { workspaceId, ...filters };
    return IntegrationEvent.find(query).sort({ receivedAt: -1 }).limit(100);
  }
}

module.exports = new IntegrationEventService();

const IntegrationRegistry = require('../integrations/core/IntegrationRegistry');
const IntegrationRoutingRule = require('../models/IntegrationRoutingRule');
const Message = require('../models/Message');
const { integrationEventsQueue, integrationEventsHighQueue, integrationDeadLetterQueue } = require('../queues/integrationQueues');

/**
 * IntegrationPipelineService — orchestrates the full webhook processing pipeline.
 * Phase 1: ingest → normalize → idempotency → queue
 * Phase 2: dequeue → route → message → broadcast
 */
class IntegrationPipelineService {
  /**
   * Phase 1 (ingest-side): Called at webhook receipt.
   * Normalizes the event and enqueues it for async processing.
   * Always responds quickly (200 ms SLA).
   */
  async ingestWebhook({ provider, body, headers, workspaceIntegration }) {
    const adapter = IntegrationRegistry.getAdapter(provider);
    const parsed = adapter.parseWebhook(body, headers);
    const normalized = adapter.normalizeEvent(body, parsed.eventType);
    const idempotencyKey = adapter.generateIdempotencyKey(provider, parsed.externalEventId, body);

    // Build the job payload — no IntegrationEvent DB doc required yet
    const jobPayload = {
      provider,
      eventType: parsed.eventType,
      externalEventId: parsed.externalEventId,
      idempotencyKey,
      workspaceId: workspaceIntegration.workspaceId?._id?.toString()
        || workspaceIntegration.workspaceId?.toString(),
      integrationId: workspaceIntegration._id?.toString(),
      rawPayload: body,
      normalized,
      meta: parsed.metadata,
      enqueuedAt: new Date().toISOString(),
    };

    // High-priority queue for certain event types
    const highPriority = ['pull_request.opened', 'pull_request.merged', 'issues.opened'];
    const queue = highPriority.includes(parsed.eventType)
      ? integrationEventsHighQueue
      : integrationEventsQueue;

    const job = await queue.add('process-integration-event', jobPayload, {
      jobId: idempotencyKey, // BullMQ deduplication by job ID
      removeOnComplete: 100,
      removeOnFail: 500,
    });

    return { jobId: job.id, idempotencyKey, eventType: parsed.eventType };
  }

  /**
   * Phase 2 (worker-side): Called by the BullMQ worker.
   * Routes the normalized event to the correct channel and posts a message.
   */
  async processQueuedEvent(jobData) {
    const {
      provider,
      eventType,
      workspaceId,
      integrationId,
      rawPayload,
      normalized,
      idempotencyKey,
    } = jobData;

    // Idempotency check: skip if a message already exists for this key
    const existing = await Message.findOne({ 'integrationMeta.idempotencyKey': idempotencyKey });
    if (existing) {
      console.log(`[pipeline] Skipping duplicate event: ${idempotencyKey}`);
      return { skipped: true, messageId: existing._id };
    }

    // Find routing rule(s) for this workspace + integration + resource
    const routingRules = await this._findRoutingRules(workspaceId, integrationId, normalized, eventType);

    if (!routingRules.length) {
      console.log(`[pipeline] No routing rules for event: ${eventType} in workspace ${workspaceId}`);
      return { routed: false, eventType };
    }

    const messages = [];
    for (const rule of routingRules) {
      // Check event type filter
      if (rule.allowedEventTypes?.length && !rule.allowedEventTypes.includes(eventType)) {
        continue;
      }
      const msg = await this._createIntegrationMessage({ rule, normalized, idempotencyKey, rawPayload });
      messages.push(msg);
    }

    return { routed: true, messageIds: messages.map(m => m._id) };
  }

  // Broadcast integration messages over Socket.IO (called from worker with io handle)
  async broadcastMessages(io, messages) {
    for (const msg of messages) {
      const channelId = msg.conversation?.toString();
      if (channelId && io) {
        io.to(channelId).emit('receiveMessage', msg);
        io.to(channelId).emit('message', msg);
      }
    }
  }

  // ─── Private helpers 
  

  async _findRoutingRules(workspaceId, integrationId, normalized) {
    const query = {
      workspaceId,
      integrationId,
      isActive: true,
    };

    // Try to match by specific resource (e.g. repository full name or ID)
    if (normalized.repository?.fullName) {
      const specific = await IntegrationRoutingRule.find({
        ...query,
        externalResourceId: {
          $in: [
            normalized.repository.fullName,
            String(normalized.repository.id),
          ],
        },
      });
      if (specific.length) return specific;
    }

    // Fallback: wildcard rules (externalResourceId = '*')
    return IntegrationRoutingRule.find({ ...query, externalResourceId: '*' });
  }

  async _createIntegrationMessage({ rule, normalized, idempotencyKey, rawPayload }) {
    const text = this._renderMessageText(normalized);
    try {
      const msg = await Message.create({
        conversation: rule.channelId,
        senderType: 'INTEGRATION',
        type: 'system',
        text,
        integrationMeta: {
          provider: normalized.source,
          eventType: normalized.eventType,
          resource: normalized.resource,
          idempotencyKey,
          actor: normalized.actor,
          url: normalized.url,
          status: normalized.status,
          title: normalized.title,
          description: normalized.description,
          repository: normalized.repository,
          rawPayload: rawPayload ? JSON.stringify(rawPayload).substring(0, 1024) : undefined,
        },
      });
      return msg;
    } catch (err) {
      if (err.code === 11000) {
        console.warn(`[pipeline] Duplicate event insertion caught by E11000 index for key ${idempotencyKey}`);
        return await Message.findOne({ conversation: rule.channelId, 'integrationMeta.idempotencyKey': idempotencyKey });
      }
      throw err;
    }
  }

  _renderMessageText(normalized) {
    const actor = normalized.actor?.username ? `**${normalized.actor.username}**` : '';
    const title = normalized.title || normalized.eventType;
    const url = normalized.url ? ` — [View](${normalized.url})` : '';
    const desc = normalized.description ? `\n> ${normalized.description.replace(/\n/g, '\n> ')}` : '';
    return `${actor} · ${title}${url}${desc}`;
  }
}

module.exports = new IntegrationPipelineService();

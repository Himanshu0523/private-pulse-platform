const BaseAdapter = require('../core/BaseAdapter');

/**
 * GenericWebhookAdapter — Allows connecting arbitrary application webhooks (Jenkins, custom scripts, CI/CD pipelines).
 * Normalizes custom payloads best-effort into unified NormalizedEvent shape.
 */
class GenericWebhookAdapter extends BaseAdapter {
  constructor() {
    super();
    this.provider = 'generic';
    this.supportedEvents = ['webhook.event', 'custom.event', 'ping'];
    this.supportedActions = [];
  }

  /**
   * Signature verification for generic webhooks (validates secret header if configured).
   */
  verifyWebhook(rawBody, signature, secret) {
    if (!secret) return true;
    if (!signature) return false;
    const crypto = require('crypto');
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    return signature === expected || signature === `sha256=${expected}`;
  }

  /**
   * Parse generic headers into event descriptor.
   */
  parseWebhook(body, headers) {
    const eventType = headers['x-event-type'] || body.event || body.type || 'custom.event';
    return {
      source: 'generic',
      eventType,
      externalEventId: headers['x-webhook-id'] || `custom-${Date.now()}`,
      metadata: {
        headers,
      },
    };
  }

  /**
   * Normalize an arbitrary payload into the platform's unified NormalizedEvent shape.
   */
  normalizeEvent(rawPayload, eventType) {
    const title = rawPayload.title || rawPayload.subject || rawPayload.name || rawPayload.text?.substring(0, 50) || `Custom Webhook Event (${eventType})`;
    const description = rawPayload.description || rawPayload.message || rawPayload.details || (typeof rawPayload === 'object' ? JSON.stringify(rawPayload, null, 2).substring(0, 300) : String(rawPayload));
    const url = rawPayload.url || rawPayload.link || rawPayload.actionUrl || '';
    const status = (rawPayload.status || rawPayload.state || 'INFO').toUpperCase();

    return {
      source: 'generic',
      eventType: eventType || 'custom.event',
      externalEventId: rawPayload.id || `generic_${Date.now()}_${Math.random().toString(36).substring(7)}`,
      title,
      description,
      url,
      actor: {
        username: rawPayload.author || rawPayload.sender || rawPayload.user || 'Custom Integration',
        avatarUrl: rawPayload.avatarUrl || '',
        profileUrl: url,
      },
      timestamp: rawPayload.timestamp || new Date().toISOString(),
      status,
      resource: {
        type: 'generic_payload',
        id: rawPayload.id || null,
      },
      repository: {
        id: 'generic-app',
        name: rawPayload.service || rawPayload.appName || 'Custom Application',
        fullName: rawPayload.service || 'Custom Application',
        url,
      },
    };
  }
}

module.exports = new GenericWebhookAdapter();

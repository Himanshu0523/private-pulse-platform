// Phase 2 — BaseAdapter: Abstract contract for all integration providers
class BaseAdapter {
  constructor() {
    this.provider = null;
    this.supportedEvents = [];
    this.supportedActions = [];
  }

  /**
   * Verify an incoming webhook signature.
   * @param {Buffer|string} rawBody - Raw request body bytes
   * @param {string} signature - Signature header value
   * @param {string} secret - Workspace webhook secret
   * @returns {boolean}
   */
  // eslint-disable-next-line no-unused-vars
  verifyWebhook(rawBody, signature, secret) {
    throw new Error(`[${this.provider}] verifyWebhook() must be implemented`);
  }

  /**
   * Parse raw webhook headers + body into a structured event descriptor.
   * @param {Object} body - Parsed request body
   * @param {Object} headers - Request headers
   * @returns {{ eventType, externalEventId, workspaceId, integrationId, source, metadata }}
   */
  // eslint-disable-next-line no-unused-vars
  parseWebhook(body, headers) {
    throw new Error(`[${this.provider}] parseWebhook() must be implemented`);
  }

  /**
   * Normalize a raw provider payload into the platform's unified NormalizedEvent shape.
   * @param {Object} rawPayload
   * @param {string} eventType
   * @returns {NormalizedEvent}
   */
  // eslint-disable-next-line no-unused-vars
  normalizeEvent(rawPayload, eventType) {
    throw new Error(`[${this.provider}] normalizeEvent() must be implemented`);
  }

  /** Returns list of supported event type strings. */
  getSupportedEvents() {
    return this.supportedEvents;
  }

  /** Returns list of supported action type strings. */
  getSupportedActions() {
    return this.supportedActions;
  }

  /**
   * Generate a deterministic idempotency key for a given event.
   * Format: "{source}:{externalEventId}:{payloadHash16}"
   */
  generateIdempotencyKey(source, externalEventId, payload) {
    const crypto = require('crypto');
    const contentHash = crypto
      .createHash('sha256')
      .update(typeof payload === 'string' ? payload : JSON.stringify(payload || {}))
      .digest('hex')
      .substring(0, 16);
    return `${source}:${externalEventId}:${contentHash}`;
  }
}

module.exports = BaseAdapter;

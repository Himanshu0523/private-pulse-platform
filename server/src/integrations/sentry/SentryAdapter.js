const crypto = require('crypto');
const BaseAdapter = require('../core/BaseAdapter');

/**
 * SentryAdapter — Normalizes Sentry error & incident webhooks into the unified NormalizedEvent shape.
 * Demonstrates high abstraction quality: zero modifications required in core pipeline or queue workers!
 */
class SentryAdapter extends BaseAdapter {
  constructor() {
    super();
    this.provider = 'sentry';
    this.supportedEvents = [
      'issue.created',
      'issue.resolved',
      'issue.assigned',
      'event_alert',
    ];
    this.supportedActions = [
      'resolve_issue',
      'assign_issue',
    ];
  }

  /**
   * Verify HMAC-SHA256 signature from Sentry webhook.
   */
  verifyWebhook(rawBody, signature, secret) {
    if (!secret) return true; // Optional secret validation
    if (!signature) return false;

    const expected = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    try {
      const sigBuf = Buffer.from(signature);
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length) return false;
      return crypto.timingSafeEqual(sigBuf, expBuf);
    } catch {
      return false;
    }
  }

  /**
   * Parse Sentry headers into structured event descriptor.
   */
  parseWebhook(body, headers) {
    const resource = headers['sentry-hook-resource'] || 'issue';
    const action = body.action || 'created';
    const eventType = `${resource}.${action}`;

    return {
      source: 'sentry',
      eventType,
      externalEventId: headers['sentry-hook-delivery'] || `sentry-${Date.now()}`,
      metadata: {
        headers: {
          resource,
          timestamp: headers['sentry-hook-timestamp'],
        },
      },
    };
  }

  /**
   * Normalize a raw Sentry payload into unified NormalizedEvent shape.
   */
  normalizeEvent(rawPayload, eventType) {
    const issue = rawPayload.issue || {};
    const event = rawPayload.event || {};
    const isResolved = eventType === 'issue.resolved' || rawPayload.action === 'resolved';

    return {
      source: 'sentry',
      eventType,
      externalEventId: issue.id ? `sentry_${issue.id}` : `sentry_${Date.now()}`,
      title: isResolved
        ? `✅ [Incident Resolved] ${issue.title || event.title || 'Error Resolved'}`
        : `🚨 [Critical Incident] ${issue.title || event.title || 'Production Error Detected'}`,
      description: `Project: ${rawPayload.project_name || issue.project?.name || 'API'} | Environment: ${event.environment || 'production'}\nCulprit: ${issue.culprit || event.culprit || 'Unknown location'}`,
      url: issue.permalink || rawPayload.url || '',
      actor: {
        username: rawPayload.actor?.name || 'Sentry Monitor',
        avatarUrl: 'https://sentry-brand.storage.googleapis.com/sentry-glyph-black.png',
        profileUrl: issue.permalink || '',
      },
      timestamp: issue.firstSeen || new Date().toISOString(),
      status: isResolved ? 'RESOLVED' : 'CRITICAL',
      resource: {
        type: 'incident',
        id: issue.id || null,
        number: issue.shortId || null,
      },
      repository: {
        id: issue.project?.id || 'sentry-project',
        name: rawPayload.project_name || issue.project?.name || 'production-service',
        fullName: `${rawPayload.project_slug || 'app'}/${rawPayload.project_name || 'backend'}`,
        url: issue.permalink || '',
      },
    };
  }
}

module.exports = new SentryAdapter();

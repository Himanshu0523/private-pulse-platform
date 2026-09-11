const crypto = require('crypto');
const BaseAdapter = require('../core/BaseAdapter');

/**
 * EmailAdapter — Normalizes inbound emails (from SendGrid/Postmark inbound parse)
 * into the unified NormalizedEvent shape used by the integration pipeline.
 */
class EmailAdapter extends BaseAdapter {
  constructor() {
    super();
    this.provider = 'email';
    this.supportedEvents = ['email.received'];
    this.supportedActions = []; // Outbound email replies are Phase 6b
  }

  /**
   * Verify inbound email webhook authenticity.
   * SendGrid Inbound Parse uses Basic Auth or IP allowlisting.
   * For simplicity, we validate a shared secret header if configured.
   * @param {Buffer|string} rawBody
   * @param {string} signature - Value of x-email-webhook-secret header
   * @param {string} secret - Expected secret from env
   * @returns {boolean}
   */
  verifyWebhook(rawBody, signature, secret) {
    if (!secret) return true; // No secret configured = trust (dev mode)
    if (!signature) return false;
    return signature === secret;
  }

  /**
   * Parse inbound email fields into event descriptor.
   * SendGrid sends multipart form data with fields: to, from, subject, text, html, etc.
   * @param {Object} body - Parsed form fields
   * @param {Object} headers - Request headers
   * @returns {{ source, eventType, externalEventId, metadata }}
   */
  parseWebhook(body, headers) {
    // SendGrid includes an envelope field with parsed to/from
    let envelope = {};
    try {
      envelope = typeof body.envelope === 'string' ? JSON.parse(body.envelope) : (body.envelope || {});
    } catch {
      envelope = {};
    }

    const messageId = headers['message-id'] || body['Message-ID'] || `email-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    return {
      source: 'email',
      eventType: 'email.received',
      externalEventId: messageId,
      metadata: {
        from: body.from || envelope.from || '',
        to: body.to || (envelope.to && envelope.to[0]) || '',
        subject: body.subject || '(no subject)',
        envelope,
        headers,
      },
    };
  }

  /**
   * Normalize an inbound email into the platform's unified NormalizedEvent shape.
   * @param {Object} rawPayload - Form fields from SendGrid inbound parse
   * @param {string} eventType
   * @returns {NormalizedEvent}
   */
  normalizeEvent(rawPayload, eventType) {
    const from = rawPayload.from || '';
    const subject = rawPayload.subject || '(no subject)';
    const textBody = rawPayload.sanitizedText || rawPayload.text || '';
    const htmlBody = rawPayload.sanitizedHtml || rawPayload.html || '';

    // Extract sender email and display name
    const senderMatch = from.match(/^(?:"?([^"]*)"?\s)?<?([^\s>]+@[^\s>]+)>?$/);
    const senderName = senderMatch ? (senderMatch[1] || senderMatch[2]) : from;
    const senderEmail = senderMatch ? senderMatch[2] : from;

    // Generate gravatar URL from sender email
    const emailHash = crypto
      .createHash('md5')
      .update(senderEmail.toLowerCase().trim())
      .digest('hex');
    const gravatarUrl = `https://www.gravatar.com/avatar/${emailHash}?d=identicon&s=40`;

    // Count attachments
    const attachmentCount = parseInt(rawPayload.attachments || '0', 10);

    // Body preview (first 300 chars of plain text)
    const bodyPreview = textBody.length > 300
      ? textBody.substring(0, 300) + '…'
      : textBody;

    return {
      source: 'email',
      eventType: eventType || 'email.received',
      externalEventId: rawPayload.messageId || `email_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      title: subject,
      description: bodyPreview,
      url: '', // No URL for inbound emails
      actor: {
        username: senderName,
        avatarUrl: gravatarUrl,
        profileUrl: `mailto:${senderEmail}`,
      },
      timestamp: rawPayload.receivedAt || new Date().toISOString(),
      status: 'RECEIVED',
      resource: {
        type: 'email',
        id: rawPayload.messageId || null,
      },
      repository: {
        id: 'email-bridge',
        name: senderEmail,
        fullName: `Email from ${senderName}`,
        url: '',
      },
      // Extra email-specific fields
      emailMeta: {
        from: senderEmail,
        fromName: senderName,
        to: rawPayload.to || '',
        subject,
        htmlBody,
        textBody,
        attachmentCount,
        spfResult: rawPayload.spfResult || 'none',
        dkimResult: rawPayload.dkimResult || 'none',
        spamScore: rawPayload.spamScore || 0,
      },
    };
  }
}

module.exports = new EmailAdapter();

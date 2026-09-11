const emailBridgeService = require('../services/emailBridge.service');
const emailValidationService = require('../services/emailValidation.service');
const integrationPipeline = require('../services/integrationPipeline.service');
const WorkspaceIntegration = require('../models/WorkspaceIntegration');
const IntegrationCatalog = require('../models/IntegrationCatalog');
const ChannelEmailAddress = require('../models/ChannelEmailAddress');

/**
 * Handle inbound email from SendGrid Inbound Parse.
 * Route: POST /api/webhooks/email/inbound
 *
 * SendGrid posts multipart/form-data with fields:
 *   to, from, subject, text, html, envelope, SPF, dkim, spam_score, attachments, etc.
 *
 * We always return 200 to avoid SendGrid retries (fail-safe, silent drop).
 */
exports.handleInboundEmail = async (req, res) => {
  // Always return 200 immediately
  res.status(200).json({ received: true });

  try {
    const body = req.body;

    // 1. Extract recipient email address
    let recipientEmail = '';
    try {
      const envelope = typeof body.envelope === 'string' ? JSON.parse(body.envelope) : (body.envelope || {});
      recipientEmail = (envelope.to && envelope.to[0]) || body.to || '';
    } catch {
      recipientEmail = body.to || '';
    }

    // Clean up the recipient address (strip display name, keep email only)
    const emailMatch = recipientEmail.match(/<([^>]+)>/);
    if (emailMatch) {
      recipientEmail = emailMatch[1];
    }
    recipientEmail = recipientEmail.toLowerCase().trim();

    if (!recipientEmail) {
      console.warn('[emailWebhook] No recipient email found in inbound parse');
      return;
    }

    // 2. Resolve channel from email address
    const channelEmail = await emailBridgeService.resolveChannel(recipientEmail);
    if (!channelEmail) {
      console.log(`[emailWebhook] No active channel for recipient: ${recipientEmail} — silently dropping`);
      return;
    }

    // 3. Extract sender domain for policy check
    const senderEmail = body.from || '';
    const senderDomainMatch = senderEmail.match(/@([^\s>]+)/);
    const senderDomain = senderDomainMatch ? senderDomainMatch[1].toLowerCase() : '';

    // 4. Validate sender policy
    const policyResult = emailBridgeService.validateSenderPolicy(channelEmail, senderDomain);
    if (!policyResult.allowed) {
      console.log(`[emailWebhook] Sender domain rejected: ${policyResult.reason}`);
      await emailBridgeService.incrementStats(channelEmail.channelId, 'rejected');
      return;
    }

    // 5. Run email validation pipeline (SPF, DKIM, spam, sanitization)
    const validation = emailValidationService.validateInboundEmail(body, channelEmail.policy);
    if (!validation.isValid) {
      console.log(`[emailWebhook] Email rejected: ${validation.rejectionReasons.join(', ')}`);
      await emailBridgeService.incrementStats(channelEmail.channelId, 'rejected');
      return;
    }

    // 6. Enrich body with validation results for the adapter's normalizeEvent()
    body.sanitizedHtml = validation.sanitizedHtml;
    body.sanitizedText = validation.sanitizedText;
    body.spfResult = validation.spfResult;
    body.dkimResult = validation.dkimResult;
    body.spamScore = validation.spamScore;
    body.receivedAt = new Date().toISOString();
    body.messageId = body['Message-ID'] || `email-${Date.now()}`;

    // 7. Find workspace integration for email provider
    let workspaceIntegration = null;
    const catalogItem = await IntegrationCatalog.findOne({ key: 'email' });
    if (catalogItem) {
      workspaceIntegration = await WorkspaceIntegration.findOne({
        workspaceId: channelEmail.workspaceId,
        integrationId: catalogItem._id,
        status: 'ACTIVE',
      });
    }

    // If no formal workspace integration exists, create a synthetic one for the pipeline
    if (!workspaceIntegration) {
      workspaceIntegration = {
        _id: channelEmail._id,
        workspaceId: channelEmail.workspaceId,
        provider: 'email',
        status: 'ACTIVE',
      };
    }

    // 8. Ingest into the integration pipeline
    const result = await integrationPipeline.ingestWebhook({
      provider: 'email',
      body,
      headers: req.headers,
      workspaceIntegration,
      // Override the routing — we already know the channel
      targetChannelId: channelEmail.channelId,
    });

    // 9. Update stats
    await emailBridgeService.incrementStats(channelEmail.channelId, 'received');

    console.log(`[emailWebhook] Processed inbound email from ${senderEmail} → channel ${channelEmail.channelId} (job: ${result.jobId})`);
  } catch (err) {
    console.error('[emailWebhook] handleInboundEmail error:', err.message);
    // Don't throw — response already sent
  }
};

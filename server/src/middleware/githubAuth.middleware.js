const crypto = require('crypto');
const WorkspaceIntegration = require('../models/WorkspaceIntegration');
const AuditLog = require('../models/AuditLog');

/**
 * Resolves the WorkspaceIntegration from a GitHub webhook payload.
 * Tries (in order): installation ID → repository ID → repository full name.
 */
async function findWorkspaceIntegrationForGitHub(payload) {
  // 1. GitHub App: match by installation ID
  if (payload.installation?.id) {
    const wi = await WorkspaceIntegration.findOne({
      'configuration.installationId': String(payload.installation.id),
      status: 'ACTIVE',
    });
    if (wi) return wi;
  }

  // 2. Match by repository numeric ID
  if (payload.repository?.id) {
    const wi = await WorkspaceIntegration.findOne({
      'configuration.repositories': String(payload.repository.id),
      status: 'ACTIVE',
    });
    if (wi) return wi;
  }

  // 3. Match by repository full name (e.g. "acme/api")
  if (payload.repository?.full_name) {
    const wi = await WorkspaceIntegration.findOne({
      'configuration.repositories': payload.repository.full_name,
      status: 'ACTIVE',
    });
    if (wi) return wi;
  }

  return null;
}

/**
 * Middleware: verifies GitHub HMAC-SHA256 webhook signature.
 * Attaches req.workspaceIntegration on success.
 * Requires req.rawBody to be populated before express.json() parses the body.
 */
const verifyGitHubSignature = async (req, res, next) => {
  try {
    const signature = req.headers['x-hub-signature-256'];
    const deliveryId = req.headers['x-github-delivery'];
    const eventType = req.headers['x-github-event'];

    if (!signature) {
      await logSecurityFailure(req, 'MISSING_SIGNATURE', deliveryId, eventType);
      return res.status(401).json({ error: 'Missing X-Hub-Signature-256 header' });
    }

    if (!deliveryId) {
      return res.status(400).json({ error: 'Missing X-GitHub-Delivery header' });
    }

    // Resolve workspace: 1. From route param :integrationId (preferred for tenant isolation)
    let workspaceIntegration = null;
    if (req.params?.integrationId) {
      workspaceIntegration = await WorkspaceIntegration.findOne({
        _id: req.params.integrationId,
        status: 'ACTIVE',
      });
    }

    // Fallback: Resolve workspace from payload attributes
    if (!workspaceIntegration) {
      workspaceIntegration = await findWorkspaceIntegrationForGitHub(req.body || {});
    }

    if (!workspaceIntegration) {
      await logSecurityFailure(req, 'UNKNOWN_WORKSPACE', deliveryId, eventType);
      return res.status(404).json({ error: 'No active workspace integration found for this webhook' });
    }

    const secret = workspaceIntegration.configuration?.webhookSecret;
    if (!secret) {
      await logSecurityFailure(req, 'NO_SECRET_CONFIGURED', deliveryId, eventType);
      return res.status(500).json({ error: 'Webhook secret not configured for this integration' });
    }

    // Compute expected HMAC-SHA256 using raw body bytes
    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
    const expectedSig = 'sha256=' + crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    // Constant-time comparison to prevent timing attacks
    const sigBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSig);

    if (
      sigBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
    ) {
      await logSecurityFailure(req, 'INVALID_SIGNATURE', deliveryId, eventType);
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }

    // Attach resolved workspace integration to request
    req.workspaceIntegration = workspaceIntegration;
    next();
  } catch (err) {
    console.error('[githubAuth] Signature verification error:', err.message);
    res.status(500).json({ error: 'Webhook signature verification failed' });
  }
};

async function logSecurityFailure(req, type, deliveryId, eventType) {
  try {
    await AuditLog.create({
      action: `WEBHOOK_SECURITY_${type}`,
      entityType: 'webhook',
      entityId: deliveryId || 'unknown',
      metadata: {
        source: 'github',
        deliveryId,
        eventType,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.headers['user-agent'],
        timestamp: new Date(),
      },
    });
  } catch (e) {
    console.error('[githubAuth] Failed to log security event:', e.message);
  }
}

module.exports = { verifyGitHubSignature };

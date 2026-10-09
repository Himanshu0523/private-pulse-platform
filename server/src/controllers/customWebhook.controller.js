const crypto = require('crypto');
const WorkspaceIntegration = require('../models/WorkspaceIntegration');
const IntegrationCatalog = require('../models/IntegrationCatalog');
const integrationPipeline = require('../services/integrationPipeline.service');

/**
 * POST /api/integrations/custom-webhooks
 * Admin creates a new generic custom webhook for a workspace/channel.
 */
exports.createCustomWebhook = async (req, res, next) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { workspaceId, targetChannelId, name, description } = req.body;

    if (!workspaceId) {
      return res.status(400).json({ success: false, error: 'workspaceId is required' });
    }

    // High-entropy 64-character secret ID for unpredictable webhook URL (Phase 5.2)
    const secretId = crypto.randomBytes(32).toString('hex');
    const webhookSecret = crypto.randomBytes(24).toString('hex');

    let catalogItem = await IntegrationCatalog.findOne({ key: 'generic' });
    if (!catalogItem) {
      catalogItem = await IntegrationCatalog.create({
        key: 'generic',
        name: 'Custom Generic Webhook',
        description: 'Connect any application or script via custom webhook URL',
        provider: 'generic',
        icon: 'webhook',
        category: 'CUSTOM',
        status: 'ACTIVE',
        authType: 'WEBHOOK_SECRET',
        capabilities: {
          customWebhookSupported: true,
        },
      });
    }

    const connection = new WorkspaceIntegration({
      workspaceId,
      integrationId: catalogItem._id,
      connectedBy: userId,
      status: 'ACTIVE',
      healthStatus: 'HEALTHY',
      configuration: {
        customWebhookName: name || 'Custom Webhook',
        customWebhookDescription: description || '',
        secretId,
        webhookSecret,
        targetChannelId: targetChannelId || null,
      },
    });

    await connection.save();

    const host = req.get('host') || 'localhost:5000';
    const protocol = req.protocol || 'http';
    const webhookUrl = `${protocol}://${host}/api/webhooks/custom/${secretId}`;

    return res.status(201).json({
      success: true,
      webhook: {
        id: connection._id,
        name: connection.configuration.customWebhookName,
        secretId,
        webhookUrl,
        webhookSecret,
        status: connection.status,
        createdAt: connection.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/webhooks/custom/:secretId
 * Ingests incoming generic webhooks from external apps (Jenkins, cURL, scripts, etc.).
 */
exports.handleCustomWebhookIngress = async (req, res, next) => {
  // Return 200 OK immediately
  res.status(200).json({ success: true, message: 'Custom webhook accepted' });

  try {
    const { secretId } = req.params;
    const body = req.body;
    const headers = req.headers;

    // Resolve workspace integration via high-entropy secretId
    const connection = await WorkspaceIntegration.findOne({
      'configuration.secretId': secretId,
      status: 'ACTIVE',
    });

    if (!connection) {
      console.warn(`[customWebhook] Invalid or revoked secretId: ${secretId}`);
      return;
    }

    // Ingest into pipeline using GenericWebhookAdapter
    const result = await integrationPipeline.ingestWebhook({
      provider: 'generic',
      body,
      headers,
      workspaceIntegration: connection,
    });

    WorkspaceIntegration.findByIdAndUpdate(connection._id, {
      $set: { 'usage.lastWebhookAt': new Date() },
      $inc: { 'usage.totalEventsProcessed': 1 },
    }).catch(e => console.error('[customWebhook] Usage update error:', e.message));

    console.log(`[customWebhook] Enqueued job ${result.jobId} for custom webhook secret ${secretId}`);
  } catch (error) {
    console.error('[customWebhook] Ingress error:', error.message);
  }
};

/**
 * POST /api/integrations/custom-webhooks/:id/rotate
 * Regenerates the secretId URL to invalidate old leaked URLs immediately (Phase 5.5).
 */
exports.rotateCustomWebhookSecret = async (req, res, next) => {
  try {
    const { id } = req.params;

    const connection = await WorkspaceIntegration.findById(id);
    if (!connection) {
      return res.status(404).json({ success: false, error: 'Custom webhook integration not found' });
    }

    const newSecretId = crypto.randomBytes(32).toString('hex');
    connection.configuration.secretId = newSecretId;
    await connection.save();

    const host = req.get('host') || 'localhost:5000';
    const protocol = req.protocol || 'http';
    const newWebhookUrl = `${protocol}://${host}/api/webhooks/custom/${newSecretId}`;

    return res.status(200).json({
      success: true,
      message: 'Custom webhook URL secret rotated successfully. Old URL is now invalid.',
      newSecretId,
      newWebhookUrl,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/integrations/custom-webhooks/:id
 * Revokes / disables a custom webhook.
 */
exports.revokeCustomWebhook = async (req, res, next) => {
  try {
    const { id } = req.params;

    const connection = await WorkspaceIntegration.findById(id);
    if (!connection) {
      return res.status(404).json({ success: false, error: 'Custom webhook integration not found' });
    }

    connection.status = 'INACTIVE';
    await connection.save();

    return res.status(200).json({
      success: true,
      message: 'Custom webhook revoked successfully',
    });
  } catch (error) {
    next(error);
  }
};

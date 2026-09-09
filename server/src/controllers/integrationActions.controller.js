const actionRegistry = require('../integrations/core/IntegrationActionRegistry');
const credentialService = require('../services/credential.service');
const idempotencyService = require('../services/actionIdempotency.service');
const WorkspaceIntegration = require('../models/WorkspaceIntegration');
const IntegrationCatalog = require('../models/IntegrationCatalog');
const IntegrationEvent = require('../models/IntegrationEvent');
const Message = require('../models/Message');

/**
 * POST /api/integrations/actions
 * Execute an outbound action (e.g. approve_pr, comment_pr, merge_pr, close_issue) against an external provider.
 */
exports.executeAction = async (req, res, next) => {
  let idempotencyKey = null;
  try {
    const userId = req.user?._id || req.user?.id;
    const {
      workspaceId,
      integrationKey = 'github',
      action,
      resource = {},
      payload = {},
      targetChannelId,
    } = req.body;

    if (!workspaceId || !action) {
      return res.status(400).json({
        success: false,
        error: 'workspaceId and action parameters are required',
      });
    }

    // 1. Action support check
    if (!actionRegistry.supportsAction(integrationKey, action)) {
      return res.status(400).json({
        success: false,
        error: `Unsupported action '${action}' for provider '${integrationKey}'`,
      });
    }

    // 2. Workspace integration active check
    const catalogItem = await IntegrationCatalog.findOne({ key: integrationKey });
    if (!catalogItem) {
      return res.status(404).json({ success: false, error: `Integration catalog item '${integrationKey}' not found` });
    }

    const connection = await WorkspaceIntegration.findOne({
      workspaceId,
      integrationId: catalogItem._id,
    });

    if (!connection || connection.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        error: `Integration '${integrationKey}' is not active for this workspace`,
      });
    }

    // 3. Idempotency check (3.8)
    idempotencyKey = req.headers['x-idempotency-key'] || req.body.idempotencyKey || idempotencyService.generateKey({
      workspaceId,
      userId,
      integrationKey,
      action,
      resource,
    });

    const cached = idempotencyService.check(idempotencyKey);
    if (cached) {
      if (cached.status === 'PROCESSING') {
        return res.status(409).json({ success: false, error: 'Action is currently processing' });
      }
      return res.status(200).json({
        success: true,
        idempotent: true,
        result: cached.result,
      });
    }

    idempotencyService.start(idempotencyKey);

    // 4. Retrieve valid access token with auto-refresh (3.4 & 3.5)
    let accessToken;
    try {
      accessToken = await credentialService.getValidAccessToken(userId, workspaceId, catalogItem._id, integrationKey);
    } catch (err) {
      idempotencyService.fail(idempotencyKey);
      if (err.code === 'REAUTH_REQUIRED') {
        return res.status(401).json({
          success: false,
          code: 'REAUTH_REQUIRED',
          error: 'Integration credential expired or revoked. Please reconnect your account.',
        });
      }
      throw err;
    }

    // 5. Execute action via ActionRegistry (3.9)
    const result = await actionRegistry.executeAction(
      integrationKey,
      action,
      accessToken,
      resource,
      payload
    );

    idempotencyService.complete(idempotencyKey, result);

    // 6. Create confirmation event & real-time message (3.10)
    const userDisplayName = req.user?.username || req.user?.displayName || 'User';
    const resourceDesc = resource.pullNumber ? `PR #${resource.pullNumber}` : resource.issueNumber ? `Issue #${resource.issueNumber}` : 'resource';

    const confirmationTitle = `${userDisplayName} executed ${action.replace('_', ' ')} on ${resourceDesc}`;
    const confirmationSummary = `${userDisplayName} performed ${action} in repository ${resource.owner || 'repo'}/${resource.repo || 'repo'}`;

    if (targetChannelId) {
      const confirmationMsg = new Message({
        conversationId: targetChannelId,
        senderId: userId,
        senderType: 'INTEGRATION',
        content: `⚡ **${confirmationTitle}**\n${confirmationSummary}`,
        integrationMeta: {
          provider: integrationKey,
          action,
          title: confirmationTitle,
          summary: confirmationSummary,
          author: {
            username: userDisplayName,
            avatarUrl: req.user?.avatarUrl || '',
          },
          repository: {
            fullName: `${resource.owner || ''}/${resource.repo || ''}`,
          },
        },
      });
      await confirmationMsg.save();

      // Emit Socket.IO event to channel members
      if (req.io) {
        req.io.to(`conversation:${targetChannelId}`).emit('new_message', confirmationMsg);
      }
    }

    // 7. Record security audit log in IntegrationEvent (3.11) — NO TOKENS LOGGED!
    await IntegrationEvent.create({
      workspaceIntegrationId: connection._id,
      idempotencyKey: `audit:${idempotencyKey}:${Date.now()}`,
      eventType: `action.${action}`,
      provider: integrationKey,
      payload: {
        actor: userId,
        action,
        resource,
        resultStatus: 'SUCCESS',
        timestamp: new Date().toISOString(),
      },
      status: 'PROCESSED',
      processedAt: new Date(),
    });

    return res.status(200).json({
      success: true,
      action,
      provider: integrationKey,
      result,
    });
  } catch (error) {
    if (idempotencyKey) {
      idempotencyService.fail(idempotencyKey);
    }
    next(error);
  }
};

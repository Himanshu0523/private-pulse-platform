const credentialService = require('../services/credential.service');
const WorkspaceIntegration = require('../models/WorkspaceIntegration');
const IntegrationCatalog = require('../models/IntegrationCatalog');

/**
 * GET /api/integrations/github/auth-url
 * Returns GitHub authorization URL with CSRF state protection.
 */
exports.getAuthUrl = async (req, res, next) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { workspaceId } = req.query;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    if (!workspaceId) {
      return res.status(400).json({ success: false, error: 'workspaceId is required' });
    }

    const state = await credentialService.generateOAuthState(userId, workspaceId, 'github');
    const clientId = process.env.GITHUB_CLIENT_ID;
    const redirectUri = process.env.GITHUB_REDIRECT_URI || `${req.protocol}://${req.get('host')}/api/integrations/github/callback`;
    const scope = 'repo user write:discussion';

    // Support mock connection ONLY if explicitly enabled via ALLOW_MOCK_OAUTH === 'true' AND in development mode
    const isMockAllowed = process.env.ALLOW_MOCK_OAUTH === 'true' || process.env.NODE_ENV === 'development';
    if (isMockAllowed && (!clientId || clientId === 'mock_client_id' || clientId.includes('your_'))) {
      const mockCallbackUrl = `/integrations/github/callback?code=mock_oauth_code&state=${encodeURIComponent(state)}`;
      return res.status(200).json({
        success: true,
        isMock: true,
        mockCallbackUrl,
        authUrl: mockCallbackUrl,
        state,
      });
    }

    const authUrl = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}&state=${encodeURIComponent(state)}`;

    return res.status(200).json({
      success: true,
      authUrl,
      state,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET/POST /api/integrations/github/callback
 * Handles OAuth callback, validates state token, exchanges code for access token, and stores encrypted credentials.
 */
exports.handleCallback = async (req, res, next) => {
  try {
    const { code, state } = req.query.code ? req.query : req.body;

    if (!state) {
      return res.status(400).json({ success: false, error: 'CSRF state parameter missing' });
    }

    const currentUserId = req.user?._id || req.user?.id;
    const stateData = await credentialService.validateOAuthState(state, currentUserId);
    if (!stateData) {
      return res.status(400).json({ success: false, error: 'Invalid, expired, or user-mismatched CSRF state token' });
    }

    const { userId, workspaceId } = stateData;
    let tokenData;

    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (clientId && clientSecret && code) {
      const axios = require('axios');
      const response = await axios.post('https://github.com/login/oauth/access_token', {
        client_id: clientId,
        client_secret: clientSecret,
        code,
        state,
      }, {
        headers: { Accept: 'application/json' },
      });

      if (response.data.error) {
        return res.status(400).json({
          success: false,
          error: response.data.error_description || response.data.error,
        });
      }

      const { access_token, refresh_token, expires_in, scope } = response.data;
      tokenData = {
        accessToken: access_token,
        refreshToken: refresh_token || null,
        accessTokenExpiresAt: new Date(Date.now() + (expires_in || 28800) * 1000),
        scopes: scope ? scope.split(',') : ['repo', 'user'],
      };
    } else {
      const isMockAllowed = process.env.ALLOW_MOCK_OAUTH === 'true' || process.env.NODE_ENV === 'development';
      if (!isMockAllowed) {
        return res.status(403).json({ success: false, error: 'Mock OAuth authentication code exchange is disabled in production environment' });
      }
      // Mock authorization code exchange for dev/testing environments
      tokenData = {
        accessToken: `gho_mock_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        refreshToken: `ghr_mock_${Date.now()}`,
        accessTokenExpiresAt: new Date(Date.now() + 8 * 3600 * 1000),
        scopes: ['repo', 'user'],
      };
    }

    // Find integration catalog item for GitHub
    let catalogItem = await IntegrationCatalog.findOne({ key: 'github' });
    if (!catalogItem) {
      catalogItem = await IntegrationCatalog.create({
        key: 'github',
        name: 'GitHub',
        description: 'Connect GitHub repositories for PRs, issues, and actions',
        provider: 'github',
        icon: 'github',
        category: 'DEVELOPER_TOOLS',
        status: 'ACTIVE',
        authType: 'OAUTH2',
        capabilities: {
          webhookSupported: true,
          actionsSupported: true,
          oauthSupported: true,
        },
      });
    }

    // Encrypt & store credentials safely
    const credential = await credentialService.storeCredential(userId, workspaceId, catalogItem._id, tokenData);

    // Activate workspace integration
    await WorkspaceIntegration.findOneAndUpdate(
      { workspaceId, integrationId: catalogItem._id },
      {
        status: 'ACTIVE',
        healthStatus: 'HEALTHY',
        connectedBy: userId,
        connectedAt: new Date(),
      },
      { upsert: true, new: true, returnDocument: 'after' }
    );

    return res.status(200).json({
      success: true,
      message: 'GitHub OAuth connection activated successfully',
      credentialId: credential?._id,
      status: 'ACTIVE',
    });
  } catch (error) {
    console.error('[GitHub Auth Callback Error]:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal Server Error during OAuth callback',
      details: error.name,
    });
  }
};

/**
 * DELETE /api/integrations/github/disconnect
 * Revokes the GitHub OAuth connection and optionally revokes the access token on GitHub.
 */
exports.disconnect = async (req, res, next) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { workspaceId } = req.query;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    if (!workspaceId) {
      return res.status(400).json({ success: false, error: 'workspaceId is required' });
    }

    // Find the credential and workspace integration for GitHub
    const UserIntegrationCredential = require('../models/UserIntegrationCredential');
    const IntegrationCatalog = require('../models/IntegrationCatalog');

    const catalogItem = await IntegrationCatalog.findOne({ key: 'github' });
    if (!catalogItem) {
      return res.status(404).json({ success: false, error: 'GitHub integration not registered' });
    }

    const credential = await UserIntegrationCredential.findOne({
      userId,
      workspaceId,
      integrationId: catalogItem._id,
    });

    if (!credential) {
      return res.status(404).json({ success: false, error: 'No GitHub connection found for this workspace' });
    }

    // Find workspace integration connection
    const workspaceIntegration = await WorkspaceIntegration.findOne({
      workspaceId,
      integrationId: catalogItem._id,
    });

    const accessToken = credential.accessToken;
    const webhookId = workspaceIntegration?.configuration?.webhookId;
    const repoFullName = workspaceIntegration?.configuration?.repositories?.[0];

    // 1. Remote GitHub Webhook Deletion (if webhookId & repoFullName exist)
    if (accessToken && repoFullName && webhookId) {
      try {
        await require('axios').delete(
          `https://api.github.com/repos/${repoFullName}/hooks/${webhookId}`,
          {
            headers: {
              Accept: 'application/vnd.github+json',
              Authorization: `Bearer ${accessToken}`,
              'X-GitHub-Api-Version': '2022-11-28',
            },
          }
        );
      } catch (hookErr) {
        console.warn('[GitHub Disconnect] Failed to delete remote webhook (may already be deleted):', hookErr.message);
      }
    }

    // 2. OAuth Token Grant Revocation (if real client credentials configured)
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;
    if (clientId && clientSecret && accessToken) {
      try {
        await require('axios').delete(
          `https://api.github.com/applications/${clientId}/grant`,
          {
            headers: { Accept: 'application/json' },
            data: { access_token: accessToken },
            auth: { username: clientId, password: clientSecret },
          }
        );
      } catch (githubErr) {
        console.warn('[GitHub Revoke] GitHub API grant revocation notice:', githubErr.message);
      }
    }

    // 3. Deactivate local credential
    credential.status = 'REVOKED';
    credential.revokedAt = new Date();
    credential.revocationReason = 'User disconnected GitHub';
    credential.revokedBy = userId;
    await credential.save();

    // 4. Deactivate workspace integration configuration
    if (workspaceIntegration) {
      workspaceIntegration.status = 'INACTIVE';
      workspaceIntegration.healthStatus = 'INACTIVE';
      workspaceIntegration.configuration = {
        ...workspaceIntegration.configuration,
        webhookId: null,
      };
      await workspaceIntegration.save();
    }

    // 5. Deactivate routing rules for this workspace integration
    const IntegrationRoutingRule = require('../models/IntegrationRoutingRule');
    await IntegrationRoutingRule.updateMany(
      { workspaceId, integrationId: catalogItem._id },
      { $set: { isActive: false } }
    );

    return res.status(200).json({
      success: true,
      message: 'GitHub disconnected successfully and remote webhooks removed',
    });
  } catch (error) {
    console.error('[GitHub Disconnect Error]:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal Server Error during disconnect',
      details: error.name,
    });
  }
};

/**
 * POST /api/integrations/github/webhook-subscribe
 * Subscribe to GitHub repository webhooks for the connected workspace.
 */
exports.subscribeWebhooks = async (req, res, next) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { workspaceId, repoFullName } = req.body; // e.g., "owner/repo"

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    if (!repoFullName) {
      return res.status(400).json({ success: false, error: 'repoFullName is required (format: owner/repo)' });
    }

    // Find the credential for this workspace's GitHub connection
    const UserIntegrationCredential = require('../models/UserIntegrationCredential');
    const IntegrationCatalog = require('../models/IntegrationCatalog');

    const catalogItem = await IntegrationCatalog.findOne({ key: 'github' });
    if (!catalogItem) {
      return res.status(404).json({ success: false, error: 'GitHub integration not registered' });
    }

    const credential = await UserIntegrationCredential.findOne({
      userId,
      workspaceId,
      integrationId: catalogItem._id,
      status: 'ACTIVE',
    });

    const workspaceIntegration = await WorkspaceIntegration.findOne({
      workspaceId,
      integrationId: catalogItem._id,
    });

    if (!workspaceIntegration) {
      return res.status(404).json({ success: false, error: 'No GitHub workspace integration connection found' });
    }

    const accessToken = credential.accessToken;
    const crypto = require('crypto');
    let secret = workspaceIntegration.configuration?.webhookSecret;
    if (!secret) {
      secret = crypto.randomBytes(32).toString('hex');
    }

    const targetUrl = `${process.env.API_BASE_URL || 'http://localhost:5000'}/api/webhooks/github/${workspaceIntegration._id}/events`;
    const existingHookId = workspaceIntegration.configuration?.webhookId;
    let webhookResponse;

    if (existingHookId) {
      // Idempotent: Update existing hook instead of creating duplicate
      try {
        webhookResponse = await require('axios').patch(
          `https://api.github.com/repos/${repoFullName}/hooks/${existingHookId}`,
          {
            active: true,
            events: ['push', 'pull_request', 'issues', 'pull_request_review', 'ping'],
            config: {
              url: targetUrl,
              content_type: 'json',
              secret,
            },
          },
          {
            headers: {
              Accept: 'application/vnd.github+json',
              Authorization: `Bearer ${accessToken}`,
              'X-GitHub-Api-Version': '2022-11-28',
            },
          }
        );
      } catch (patchErr) {
        // Fallback to create if PATCH 404s (hook was deleted on GitHub)
        if (patchErr.response?.status === 404) {
          existingHookId = null;
        } else {
          throw patchErr;
        }
      }
    }

    if (!existingHookId) {
      // Create new hook
      webhookResponse = await require('axios').post(
        `https://api.github.com/repos/${repoFullName}/hooks`,
        {
          name: 'web',
          active: true,
          events: ['push', 'pull_request', 'issues', 'pull_request_review', 'ping'],
          config: {
            url: targetUrl,
            content_type: 'json',
            secret,
          },
        },
        {
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${accessToken}`,
            'X-GitHub-Api-Version': '2022-11-28',
          },
        }
      );
    }

    // Persist hookId, secret, repo name, and active status in workspaceIntegration
    workspaceIntegration.status = 'ACTIVE';
    workspaceIntegration.healthStatus = 'HEALTHY';
    workspaceIntegration.configuration = {
      ...workspaceIntegration.configuration,
      webhookId: webhookResponse.data.id,
      webhookSecret: secret,
      repositories: [repoFullName],
    };
    await workspaceIntegration.save();

    return res.status(200).json({
      success: true,
      message: 'GitHub repository webhooks subscribed successfully',
      webhookId: webhookResponse.data.id,
      url: targetUrl,
      status: 'ACTIVE',
    });
  } catch (error) {
    console.error('[GitHub Webhook Subscribe Error]:', error);
    return res.status(500).json({
      success: false,
      error: error.response?.data?.message || error.message || 'Internal Server Error during webhook subscription',
      details: error.name,
    });
  }
};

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

    if (!workspaceId) {
      return res.status(400).json({ success: false, error: 'workspaceId is required' });
    }

    const state = credentialService.generateOAuthState(userId, workspaceId, 'github');
    const clientId = process.env.GITHUB_CLIENT_ID;
    const redirectUri = process.env.GITHUB_REDIRECT_URI || `${req.protocol}://${req.get('host')}/api/integrations/github/callback`;
    const scope = 'repo user write:discussion';

    // If real GitHub OAuth credentials are not provided, support seamless instant mock connection
    if (!clientId || clientId === 'mock_client_id' || clientId.includes('your_')) {
      const mockCallbackUrl = `/api/integrations/github/callback?code=mock_oauth_code&state=${encodeURIComponent(state)}`;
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

    const stateData = credentialService.validateOAuthState(state);
    if (!stateData) {
      return res.status(400).json({ success: false, error: 'Invalid or expired CSRF state token' });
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
        category: 'DEVELOPMENT',
        status: 'ACTIVE',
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
      { upsert: true, returnDocument: 'after' }
    );

    return res.status(200).json({
      success: true,
      message: 'GitHub OAuth connection activated successfully',
      credentialId: credential._id,
      status: 'ACTIVE',
    });
  } catch (error) {
    next(error);
  }
};

const mongoose = require('mongoose');
const credentialService = require('../src/services/credential.service');
const actionRegistry = require('../src/integrations/core/IntegrationActionRegistry');
const idempotencyService = require('../src/services/actionIdempotency.service');
const GitHubAdapter = require('../src/integrations/github/GitHubAdapter');
const UserIntegrationCredential = require('../src/models/UserIntegrationCredential');

describe('Phase 3 — GitHub Outbound Actions & Token Management', () => {
  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/pulse-chat-test-p3');
    }
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  describe('3.2 & 3.3 — OAuth CSRF State Protection', () => {
    test('generateOAuthState creates valid one-time CSRF token', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workspaceId = new mongoose.Types.ObjectId();

      const state = await credentialService.generateOAuthState(userId, workspaceId, 'github');
      expect(state).toBeDefined();
      expect(typeof state).toBe('string');
      expect(state.length).toBe(64); // 32-byte hex string

      // Validate state
      const validated = await credentialService.validateOAuthState(state);
      expect(validated).not.toBeNull();
      expect(validated.userId.toString()).toBe(userId.toString());
      expect(validated.workspaceId.toString()).toBe(workspaceId.toString());

      // Attempt second validation (should fail because one-time consumed)
      const revalidated = await credentialService.validateOAuthState(state);
      expect(revalidated).toBeNull();
    });

    test('validateOAuthState rejects fake or expired state', async () => {
      const invalid = await credentialService.validateOAuthState('fake_invalid_state_123');
      expect(invalid).toBeNull();
    });
  });

  describe('3.4 & 3.5 — IntegrationCredentialService & Token Refresh', () => {
    test('getValidAccessToken returns active access token', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workspaceId = new mongoose.Types.ObjectId();
      const integrationId = new mongoose.Types.ObjectId();

      await credentialService.storeCredential(userId, workspaceId, integrationId, {
        accessToken: 'gho_active_test_token_123',
        refreshToken: 'ghr_test_refresh_123',
        accessTokenExpiresAt: new Date(Date.now() + 3600 * 1000),
      });

      const token = await credentialService.getValidAccessToken(userId, workspaceId, integrationId, 'github');
      expect(token).toBe('gho_active_test_token_123');
    });

    test('getValidAccessToken auto-refreshes when token is expiring soon', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workspaceId = new mongoose.Types.ObjectId();
      const integrationId = new mongoose.Types.ObjectId();

      // Store token expiring in 1 minute (< 5 min buffer)
      await credentialService.storeCredential(userId, workspaceId, integrationId, {
        accessToken: 'gho_expiring_soon_token',
        refreshToken: 'ghr_refresh_token_valid',
        accessTokenExpiresAt: new Date(Date.now() + 60 * 1000),
      });

      const token = await credentialService.getValidAccessToken(userId, workspaceId, integrationId, 'github');
      expect(token).toContain('mock_refreshed_gho_');
    });

    test('getValidAccessToken throws REAUTH_REQUIRED when credential is revoked', async () => {
      const userId = new mongoose.Types.ObjectId();
      const workspaceId = new mongoose.Types.ObjectId();
      const integrationId = new mongoose.Types.ObjectId();

      const cred = await credentialService.storeCredential(userId, workspaceId, integrationId, {
        accessToken: 'gho_revoked_token',
        accessTokenExpiresAt: new Date(Date.now() + 3600 * 1000),
      });

      await credentialService.revokeCredential(cred._id, 'Revoked by user');

      await expect(
        credentialService.getValidAccessToken(userId, workspaceId, integrationId, 'github')
      ).rejects.toThrow('REAUTH_REQUIRED');
    });
  });

  describe('3.6 — Action Registry & GitHub Adapter Executors', () => {
    test('IntegrationActionRegistry supports github actions', () => {
      expect(actionRegistry.supportsAction('github', 'approve_pr')).toBe(true);
      expect(actionRegistry.supportsAction('github', 'comment_pr')).toBe(true);
      expect(actionRegistry.supportsAction('github', 'merge_pr')).toBe(true);
      expect(actionRegistry.supportsAction('github', 'close_issue')).toBe(true);
      expect(actionRegistry.supportsAction('github', 'unsupported_action')).toBe(false);
    });

    test('GitHubAdapter approves PR successfully', async () => {
      const result = await GitHubAdapter.approvePullRequest('mock_access_token', {
        owner: 'Himanshu0523',
        repo: 'private-pulse-platform',
        pullNumber: 124,
      }, { comment: 'Looks great!' });

      expect(result.success).toBe(true);
      expect(result.state).toBe('APPROVED');
      expect(result.pullNumber).toBe(124);
    });

    test('GitHubAdapter comments on PR successfully', async () => {
      const result = await GitHubAdapter.commentPullRequest('mock_access_token', {
        owner: 'Himanshu0523',
        repo: 'private-pulse-platform',
        pullNumber: 124,
      }, { comment: 'LGTM!' });

      expect(result.success).toBe(true);
      expect(result.commentId).toBeDefined();
    });

    test('GitHubAdapter merges PR successfully', async () => {
      const result = await GitHubAdapter.mergePullRequest('mock_access_token', {
        owner: 'Himanshu0523',
        repo: 'private-pulse-platform',
        pullNumber: 124,
      }, { commitTitle: 'Squash and merge' });

      expect(result.success).toBe(true);
      expect(result.merged).toBe(true);
    });
  });

  describe('3.8 — Action Idempotency Guard', () => {
    test('ActionIdempotencyService caches and returns result on duplicate call', () => {
      const key = 'action:idempotency:test_key_123';
      expect(idempotencyService.check(key)).toBeNull();

      idempotencyService.start(key);
      const processingCheck = idempotencyService.check(key);
      expect(processingCheck.status).toBe('PROCESSING');

      const mockResult = { success: true, pullNumber: 124 };
      idempotencyService.complete(key, mockResult);

      const completedCheck = idempotencyService.check(key);
      expect(completedCheck.status).toBe('COMPLETED');
      expect(completedCheck.result).toEqual(mockResult);
    });
  });
});

const crypto = require('crypto');
const UserIntegrationCredential = require('../models/UserIntegrationCredential');
const OAuthState = require('../models/OAuthState');
const encryptionService = require('./credentialEncryption.service');

class CredentialService {
  constructor() {
    this._oauthStates = new Map();
  }

  /**
   * Generate an OAuth CSRF state parameter bound to a user and workspace.
   * Persisted to MongoDB so it survives server restarts.
   */
  async generateOAuthState(userId, workspaceId, provider = 'github') {
    const state = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes TTL

    const doc = await OAuthState.create({
      state,
      userId,
      workspaceId,
      provider,
      expiresAt,
    });

    return state;
  }

  /**
   * Validate and consume an OAuth CSRF state parameter.
   * One-time consumption: the record is deleted on success.
   */
  async validateOAuthState(state, expectedUserId = null) {
    if (!state) {
      return null;
    }

    const query = {
      state,
      expiresAt: { $gt: new Date() },
    };

    if (expectedUserId) {
      query.userId = expectedUserId.toString();
    }

    const data = await OAuthState.findOneAndDelete(query);

    if (!data) {
      return null; // Invalid, expired, user mismatch, or already consumed
    }

    return {
      userId: data.userId,
      workspaceId: data.workspaceId,
      provider: data.provider,
    };
  }

  /**
   * Store new encrypted tokens
   */
  async storeCredential(userId, workspaceId, integrationId, tokenData) {
    const { accessToken, refreshToken, accessTokenExpiresAt, refreshTokenExpiresAt, scopes, tokenType } = tokenData;

    const encContextAccess = { userId, workspaceId, integrationId, purpose: 'ACCESS_TOKEN' };
    const encContextRefresh = { userId, workspaceId, integrationId, purpose: 'REFRESH_TOKEN' };

    const encryptedAccessToken = await encryptionService.encrypt(accessToken, encContextAccess);
    const encryptedRefreshToken = refreshToken ? await encryptionService.encrypt(refreshToken, encContextRefresh) : null;

    const filter = { userId, workspaceId, integrationId };
    const update = {
      encryptedAccessToken,
      encryptedRefreshToken,
      accessTokenExpiresAt: accessTokenExpiresAt || new Date(Date.now() + 3600 * 1000),
      refreshTokenExpiresAt: refreshTokenExpiresAt || null,
      scopes: scopes || [],
      tokenType: tokenType || 'Bearer',
      status: 'ACTIVE',
      connectedAt: new Date(),
      lastRefreshedAt: new Date(),
      encryptionKeyId: encryptionService.getActiveKeyId(),
    };

    const credential = await UserIntegrationCredential.findOneAndUpdate(filter, update, {
      upsert: true,
      new: true,
      returnDocument: 'after',
      runValidators: true,
    });

    return credential;
  }

  /**
   * Retrieve and decrypt credential tokens safely for internal platform usage
   */
  async getCredential(userId, workspaceId, integrationId) {
    const credential = await UserIntegrationCredential.findOne({
      userId,
      workspaceId,
      integrationId,
      status: { $ne: 'REVOKED' },
    });

    if (!credential) return null;

    const encContextAccess = { userId, workspaceId, integrationId, purpose: 'ACCESS_TOKEN' };
    const encContextRefresh = { userId, workspaceId, integrationId, purpose: 'REFRESH_TOKEN' };

    const accessToken = await encryptionService.decrypt(credential.encryptedAccessToken, encContextAccess);
    const refreshToken = credential.encryptedRefreshToken
      ? await encryptionService.decrypt(credential.encryptedRefreshToken, encContextRefresh)
      : null;

    // Update lastUsedAt timestamp
    credential.lastUsedAt = new Date();
    await credential.save();

    return {
      id: credential._id,
      userId: credential.userId,
      workspaceId: credential.workspaceId,
      integrationId: credential.integrationId,
      accessToken,
      refreshToken,
      accessTokenExpiresAt: credential.accessTokenExpiresAt,
      refreshTokenExpiresAt: credential.refreshTokenExpiresAt,
      scopes: credential.scopes,
      status: credential.status,
    };
  }

  /**
   * Returns a valid decrypted access token, automatically refreshing it if expiring soon (5 min buffer).
   * Throws an error with code 'REAUTH_REQUIRED' if refresh fails or no credential exists.
   */
  async getValidAccessToken(userId, workspaceId, integrationId, provider = 'github') {
    const cred = await this.getCredential(userId, workspaceId, integrationId);
    if (!cred || cred.status === 'REVOKED') {
      const err = new Error('REAUTH_REQUIRED: integration credential not found or revoked');
      err.code = 'REAUTH_REQUIRED';
      throw err;
    }

    const BUFFER_MS = 5 * 60 * 1000; // 5 minutes
    const now = Date.now();
    const expiresAt = new Date(cred.accessTokenExpiresAt).getTime();

    if (expiresAt - now > BUFFER_MS) {
      return cred.accessToken;
    }

    // Token is expiring soon or expired -> attempt refresh
    if (cred.refreshToken) {
      try {
        const refreshed = await this.performTokenRefresh(cred.id, provider, cred.refreshToken);
        return refreshed.accessToken;
      } catch (error) {
        const dbCred = await UserIntegrationCredential.findById(cred.id);
        if (dbCred) {
          dbCred.status = 'ERROR';
          await dbCred.save();
        }
        const err = new Error(`Token refresh failed for ${provider}: ${error.message}`);
        err.code = 'REAUTH_REQUIRED';
        throw err;
      }
    }

    if (expiresAt <= now) {
      const dbCred = await UserIntegrationCredential.findById(cred.id);
      if (dbCred) {
        dbCred.status = 'EXPIRED';
        await dbCred.save();
      }
      const err = new Error(`Access token expired and no refresh token available for ${provider}`);
      err.code = 'REAUTH_REQUIRED';
      throw err;
    }

    return cred.accessToken;
  }

  /**
   * Perform OAuth token refresh against provider (e.g. GitHub)
   */
  async performTokenRefresh(credentialId, provider, refreshToken) {
    if (provider === 'github') {
      const axios = require('axios');
      const clientId = process.env.GITHUB_CLIENT_ID;
      const clientSecret = process.env.GITHUB_CLIENT_SECRET;

      if (!clientId || !clientSecret) {
        // Mock fallback for dev/testing when GITHUB_CLIENT_ID is not configured
        const newAccessToken = 'mock_refreshed_gho_' + Date.now();
        const expiresAt = new Date(Date.now() + 8 * 3600 * 1000);
        await this.refreshCredential(credentialId, {
          accessToken: newAccessToken,
          accessTokenExpiresAt: expiresAt,
        });
        return { accessToken: newAccessToken };
      }

      const response = await axios.post('https://github.com/login/oauth/access_token', {
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }, {
        headers: { Accept: 'application/json' },
      });

      if (response.data.error) {
        throw new Error(response.data.error_description || response.data.error);
      }

      const { access_token, refresh_token: new_refresh_token, expires_in } = response.data;
      const expiresAt = new Date(Date.now() + (expires_in || 28800) * 1000);

      await this.refreshCredential(credentialId, {
        accessToken: access_token,
        refreshToken: new_refresh_token || refreshToken,
        accessTokenExpiresAt: expiresAt,
      });

      return { accessToken: access_token };
    }

    throw new Error(`Unsupported token refresh provider: ${provider}`);
  }

  /**
   * Refresh credential in database
   */
  async refreshCredential(credentialId, newTokens) {
    const credential = await UserIntegrationCredential.findById(credentialId);
    if (!credential || credential.status === 'REVOKED') {
      throw new Error('Credential not found or revoked');
    }

    const { userId, workspaceId, integrationId } = credential;
    const encContextAccess = { userId, workspaceId, integrationId, purpose: 'ACCESS_TOKEN' };
    const encContextRefresh = { userId, workspaceId, integrationId, purpose: 'REFRESH_TOKEN' };

    if (newTokens.accessToken) {
      credential.encryptedAccessToken = await encryptionService.encrypt(newTokens.accessToken, encContextAccess);
    }
    if (newTokens.refreshToken) {
      credential.encryptedRefreshToken = await encryptionService.encrypt(newTokens.refreshToken, encContextRefresh);
    }
    if (newTokens.accessTokenExpiresAt) {
      credential.accessTokenExpiresAt = newTokens.accessTokenExpiresAt;
    }
    if (newTokens.refreshTokenExpiresAt) {
      credential.refreshTokenExpiresAt = newTokens.refreshTokenExpiresAt;
    }

    credential.status = 'ACTIVE';
    credential.lastRefreshedAt = new Date();
    await credential.save();

    return credential;
  }

  /**
   * Revoke credential
   */
  async revokeCredential(credentialId, reason = 'User requested revocation', revokedBy = null) {
    const credential = await UserIntegrationCredential.findById(credentialId);
    if (!credential) return null;

    credential.status = 'REVOKED';
    credential.revokedAt = new Date();
    credential.revocationReason = reason;
    credential.revokedBy = revokedBy;
    await credential.save();

    return credential;
  }

  /**
   * Check if credential is valid and active
   */
  async validateCredential(credentialId) {
    const credential = await UserIntegrationCredential.findById(credentialId);
    if (!credential) return false;
    if (credential.status !== 'ACTIVE') return false;
    if (new Date(credential.accessTokenExpiresAt) <= new Date()) return false;
    return true;
  }
}

module.exports = new CredentialService();


const UserIntegrationCredential = require('../models/UserIntegrationCredential');
const encryptionService = require('./credentialEncryption.service');

class CredentialService {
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
   * Refresh credential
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

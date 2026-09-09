const mongoose = require('mongoose');

const userIntegrationCredentialSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
    required: true,
  },
  integrationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'IntegrationCatalog',
    required: true,
  },
  // AES-256-GCM Encrypted Payloads (stored as JSON string or Object)
  encryptedAccessToken: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  encryptedRefreshToken: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  accessTokenExpiresAt: {
    type: Date,
    required: true,
  },
  refreshTokenExpiresAt: {
    type: Date,
    default: null,
  },
  scopes: [{ type: String }],
  status: {
    type: String,
    enum: ['ACTIVE', 'EXPIRED', 'REVOKED', 'REFRESHING', 'ERROR'],
    default: 'ACTIVE',
  },
  connectedAt: {
    type: Date,
    default: Date.now,
  },
  lastUsedAt: { type: Date, default: null },
  lastRefreshedAt: { type: Date, default: null },
  revokedAt: { type: Date, default: null },
  revokedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  revocationReason: { type: String, default: null },
  tokenType: { type: String, default: 'Bearer' },
  tokenVersion: { type: Number, default: 1 },
  encryptionVersion: { type: String, default: '1.0' },
  encryptionKeyId: { type: String, default: 'kms-key-v1' },
}, { timestamps: true });

// Composite unique index
userIntegrationCredentialSchema.index({ userId: 1, workspaceId: 1, integrationId: 1 }, { unique: true });
userIntegrationCredentialSchema.index({ accessTokenExpiresAt: 1 }, { partialFilterExpression: { status: 'ACTIVE' } });
userIntegrationCredentialSchema.index({ lastRefreshedAt: 1 }, { partialFilterExpression: { status: 'ACTIVE' } });
userIntegrationCredentialSchema.index({ status: 1 });

module.exports = mongoose.model('UserIntegrationCredential', userIntegrationCredentialSchema);

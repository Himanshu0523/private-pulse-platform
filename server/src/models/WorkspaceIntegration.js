const mongoose = require('mongoose');

const workspaceIntegrationSchema = new mongoose.Schema({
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
  status: {
    type: String,
    required: true,
    enum: ['PENDING', 'ACTIVE', 'INACTIVE', 'ERROR', 'REVOKED'],
    default: 'PENDING',
  },
  configuration: {
    webhookSecretHash: { type: String },
    webhookSecretVersion: { type: Number, default: 1 },
    installationId: { type: String },
    repositories: [{ type: String }],
    customSettings: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  connectedAt: {
    type: Date,
    default: Date.now,
  },
  connectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  usage: {
    lastWebhookAt: { type: Date, default: null },
    lastSuccessfulActionAt: { type: Date, default: null },
    totalEventsProcessed: { type: Number, default: 0 },
    totalActionsExecuted: { type: Number, default: 0 },
  },
  healthStatus: {
    type: String,
    enum: ['HEALTHY', 'DEGRADED', 'FAILED'],
    default: 'HEALTHY',
  },
  metadata: {
    connectionMethod: { type: String, default: 'DIRECT' },
    environment: { type: String, default: 'production' },
    version: { type: String, default: '1.0.0' },
  },
}, { timestamps: true });

// Composite unique index
workspaceIntegrationSchema.index({ workspaceId: 1, integrationId: 1 }, { unique: true });
workspaceIntegrationSchema.index({ workspaceId: 1, status: 1 });
workspaceIntegrationSchema.index({ healthStatus: 1 }, { partialFilterExpression: { healthStatus: { $in: ['DEGRADED', 'FAILED'] } } });
workspaceIntegrationSchema.index({ workspaceId: 1, 'usage.lastWebhookAt': -1 });

module.exports = mongoose.model('WorkspaceIntegration', workspaceIntegrationSchema);

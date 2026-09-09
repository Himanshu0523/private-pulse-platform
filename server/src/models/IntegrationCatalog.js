const mongoose = require('mongoose');

const integrationCatalogSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[a-z0-9-_]+$/, 'Key can only contain lowercase letters, numbers, hyphens, and underscores'],
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
  },
  provider: {
    type: String,
    required: true,
    trim: true,
  },
  icon: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    required: true,
    enum: ['DEVELOPER_TOOLS', 'MONITORING', 'PRODUCTIVITY', 'COMMUNICATION', 'CUSTOM'],
    default: 'DEVELOPER_TOOLS',
  },
  status: {
    type: String,
    required: true,
    enum: ['DRAFT', 'ACTIVE', 'COMING_SOON', 'DEPRECATED', 'RETIRED'],
    default: 'DRAFT',
  },
  capabilities: {
    webhookSupported: { type: Boolean, default: false },
    actionsSupported: { type: Boolean, default: false },
    oauthSupported: { type: Boolean, default: false },
    customWebhookSupported: { type: Boolean, default: false },
    emailBridgeSupported: { type: Boolean, default: false },
  },
  authType: {
    type: String,
    required: true,
    enum: ['OAUTH2', 'API_KEY', 'WEBHOOK_SECRET', 'GITHUB_APP'],
  },
  configurationSchema: {
    type: mongoose.Schema.Types.Mixed,
    default: { type: 'object', properties: {} },
  },
  metadata: {
    docsUrl: { type: String, default: '' },
    websiteUrl: { type: String, default: '' },
    supportUrl: { type: String, default: '' },
    version: { type: String, default: '1.0.0' },
  },
}, { timestamps: true });

// Capability validation rule
integrationCatalogSchema.pre('validate', function() {
  const caps = this.capabilities || {};
  const hasAtLeastOne = Object.values(caps).some(val => val === true);
  if (!hasAtLeastOne) {
    throw new Error('At least one capability must be enabled');
  }
  if (caps.customWebhookSupported && caps.oauthSupported) {
    throw new Error('Custom webhook and OAuth are mutually exclusive');
  }
  if (caps.emailBridgeSupported && !caps.webhookSupported) {
    throw new Error('Email bridge requires webhook support');
  }
});

// Indexes
integrationCatalogSchema.index({ status: 1, category: 1 });
integrationCatalogSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('IntegrationCatalog', integrationCatalogSchema);

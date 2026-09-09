const mongoose = require('mongoose');

const integrationRoutingRuleSchema = new mongoose.Schema({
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
  externalResourceType: {
    type: String,
    enum: ['repository', 'project', 'service', 'repository_branch'],
    required: true,
    default: 'repository',
  },
  // The external resource identifier (e.g. GitHub repo full_name or numeric ID)
  externalResourceId: {
    type: String,
    required: true,
  },
  // Target conversation/channel to post messages into
  channelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
  },
  // Optional: filter to specific event types (null = all events)
  allowedEventTypes: {
    type: [String],
    default: [],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
}, { timestamps: true });

// Compound unique index: one rule per resource per integration per workspace
integrationRoutingRuleSchema.index(
  { workspaceId: 1, integrationId: 1, externalResourceId: 1 },
  { unique: true }
);

// Index for fast active lookups during event processing
integrationRoutingRuleSchema.index({ workspaceId: 1, integrationId: 1, isActive: 1 });

module.exports = mongoose.model('IntegrationRoutingRule', integrationRoutingRuleSchema);

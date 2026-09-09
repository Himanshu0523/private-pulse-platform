const mongoose = require('mongoose');

const integrationEventSchema = new mongoose.Schema({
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
  externalEventId: {
    type: String,
    required: true,
  },
  eventType: {
    type: String,
    required: true,
  },
  source: {
    type: String,
    required: true,
  },
  channelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    default: null,
  },
  status: {
    type: String,
    enum: ['RECEIVED', 'VERIFIED', 'QUEUED', 'PROCESSING', 'ROUTED', 'DELIVERED', 'FAILED', 'DEAD_LETTERED'],
    default: 'RECEIVED',
  },
  receivedAt: {
    type: Date,
    default: Date.now,
  },
  processedAt: { type: Date, default: null },
  deliveredAt: { type: Date, default: null },
  payload: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  normalizedPayload: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  error: {
    errorType: { type: String },
    message: { type: String },
    stack: { type: String },
    retryCount: { type: Number },
    lastErrorAt: { type: Date },
  },
  metadata: {
    headers: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    deliveryAttempt: { type: Number, default: 1 },
  },
  idempotencyKey: {
    type: String,
    required: true,
  },
}, { timestamps: true });

// Composite unique index on integrationId + externalEventId
integrationEventSchema.index({ integrationId: 1, externalEventId: 1 }, { unique: true });
integrationEventSchema.index({ idempotencyKey: 1 });
integrationEventSchema.index({ workspaceId: 1, status: 1 });
integrationEventSchema.index({ receivedAt: -1 });
integrationEventSchema.index({ status: 1, createdAt: 1 }, { partialFilterExpression: { status: { $in: ['RECEIVED', 'QUEUED', 'PROCESSING'] } } });

module.exports = mongoose.model('IntegrationEvent', integrationEventSchema);

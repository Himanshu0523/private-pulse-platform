const mongoose = require('mongoose');

const complianceLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      enum: [
        'ACCOUNT_DELETED',
        'DATA_EXPORTED',
        'DATA_RETENTION_PURGE',
        'ENCRYPTION_MIGRATION',
        'SECURITY_TOKEN_REUSE_DETECTED',
      ],
      index: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null for system actions (e.g., auto-purge)
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    targetEmail: {
      type: String,
      default: null, // preserved after user deletion for audit trail
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      default: null,
    },
    userAgent: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // immutable — no updates allowed
  }
);

complianceLogSchema.index({ targetUser: 1, createdAt: -1 });
complianceLogSchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model('ComplianceLog', complianceLogSchema);

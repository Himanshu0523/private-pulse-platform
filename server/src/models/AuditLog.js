const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    // user is intentionally optional — pre-auth events (e.g. failed registration,
    // duplicate-key race conditions) are logged before a User document exists.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false, default: null },
    action: { type: String, required: true }, // e.g., 'LOGIN', 'LOGOUT', 'REGISTER_FAILED', 'PASSWORD_CHANGE', 'PROFILE_UPDATE', 'DELETE_ACCOUNT'
    ip: { type: String },
    userAgent: { type: String },
    details: { type: mongoose.Schema.Types.Mixed },
    success: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Sparse index: only indexes documents where `user` is set (skips null entries).
auditLogSchema.index({ user: 1, createdAt: -1 }, { sparse: true });
auditLogSchema.index({ action: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
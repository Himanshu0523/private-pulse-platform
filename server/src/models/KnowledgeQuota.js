const mongoose = require('mongoose');

const knowledgeQuotaSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: false,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    tier: {
      type: String,
      enum: ['free', 'paid'],
      default: 'free',
    },
    monthlyLimitBytes: {
      type: Number,
      default: 50 * 1024, // 50 KB Free tier limit
    },
    monthlyUsedBytes: {
      type: Number,
      default: 0,
    },
    currentMonth: {
      type: String,
      default: () => new Date().toISOString().substring(0, 7),
    },
    lastAutoRefreshedAt: {
      type: Date,
      default: Date.now,
    },
    autoRefreshIntervalDays: {
      type: Number,
      default: 7, // 7 days for paid tier
    },
  },
  { timestamps: true }
);

knowledgeQuotaSchema.index({ workspace: 1, currentMonth: 1 });
knowledgeQuotaSchema.index({ user: 1, currentMonth: 1 });

module.exports = mongoose.model('KnowledgeQuota', knowledgeQuotaSchema);

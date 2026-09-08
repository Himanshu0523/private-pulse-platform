/**
 * SearchQuery Model
 * Logs all user search operations for audit, analytics, and zero-result tracking.
 */
const mongoose = require('mongoose');

const searchQuerySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    queryText: {
      type: String,
      required: true,
    },
    searchType: {
      type: String,
      enum: ['text', 'semantic', 'advanced'],
      default: 'text',
    },
    filters: {
      type: Object,
      default: {},
    },
    resultsCount: {
      type: Number,
      default: 0,
    },
    responseTimeMs: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// TTL index to automatically purge search logs older than 90 days
searchQuerySchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

module.exports = mongoose.model('SearchQuery', searchQuerySchema);

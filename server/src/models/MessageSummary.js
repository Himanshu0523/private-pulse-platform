const mongoose = require('mongoose');

const messageSummarySchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    summaryText: {
      type: String,
      required: true,
    },
    messageCountAtSummary: {
      type: Number,
      default: 0,
    },
    lastMessageAt: {
      type: Date,
      default: null,
    },
    workspace: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Workspace',
  default: null, // can be null for legacy data
},
  },
  { timestamps: true }
);

module.exports = mongoose.model('MessageSummary', messageSummarySchema);

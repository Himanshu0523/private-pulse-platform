const mongoose = require('mongoose');

const channelEmailAddressSchema = new mongoose.Schema(
  {
    channelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      unique: true,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    emailAddress: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    addressHash: {
      type: String,
      required: true,
      unique: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },

    // Sender policy configuration
    policy: {
      allowedSenderDomains: {
        type: [String],
        default: [], // empty = allow all
      },
      blockedSenderDomains: {
        type: [String],
        default: [],
      },
      maxEmailSizeBytes: {
        type: Number,
        default: 10 * 1024 * 1024, // 10 MB
      },
      spamScoreThreshold: {
        type: Number,
        default: 5.0,
      },
    },

    // Usage statistics
    stats: {
      totalEmailsReceived: { type: Number, default: 0 },
      totalEmailsRejected: { type: Number, default: 0 },
      lastEmailAt: { type: Date, default: null },
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

// Fast lookup by email address hash
channelEmailAddressSchema.index({ addressHash: 1 });
// Active channels in a workspace
channelEmailAddressSchema.index({ workspaceId: 1, isActive: 1 });

module.exports = mongoose.model('ChannelEmailAddress', channelEmailAddressSchema);

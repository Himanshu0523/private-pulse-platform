const mongoose = require('mongoose');

const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Workspace name is required'],
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    logo: {
      type: String,
      default: null,
    },
    subscription: {
      type: {
        plan: { type: String, enum: ['free', 'pro', 'enterprise'], default: 'free' },
        status: { type: String, enum: ['active', 'past_due', 'canceled'], default: 'active' },
        expiresAt: Date,
      },
      default: { plan: 'free', status: 'active' },
    },
    settings: {
      aiEnabled: { type: Boolean, default: false },
      e2eeEnabled: { type: Boolean, default: false },
      retentionPolicy: { type: String, default: 'forever' },  // e.g. '30days'
      dataRegion: { type: String, enum: ['us', 'eu', 'apac'], default: 'us' },
      storageQuota: { type: Number, default: 5 * 1024 * 1024 * 1024 }, // 5GB
      meetingLimits: {
        maxParticipants: { type: Number, default: 10 },
      },
    },
  },
  { timestamps: true }
);

workspaceSchema.index({ owner: 1 });

module.exports = mongoose.model('Workspace', workspaceSchema);
const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['direct', 'group'],
    default: 'direct',
  },
  participants: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lastSeen: { type: Date, default: Date.now },    // for read receipts
  }],
  // group‑specific fields
  groupName: { type: String, trim: true },
  groupAvatar: { type: String, default: null },
  groupAdmins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  // last message preview
  lastMessage: {
    text: String,
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: Date,
  },
  // E2EE: whether messages in this conversation are encrypted
  isEncrypted: { type: Boolean, default: true },
  securityMode: {
    type: String,
    enum: ['E2EE_ONLY', 'SERVER_PROCESSED'],
    default: 'E2EE_ONLY',
  },
  securityModeChangedAt: { type: Date, default: Date.now },
  securityModeChangedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  securityModeHistory: [{
    from: { type: String, enum: ['E2EE_ONLY', 'SERVER_PROCESSED'] },
    to: { type: String, enum: ['E2EE_ONLY', 'SERVER_PROCESSED'] },
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reason: { type: String, default: '' },
  }],
  workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
    default: null, // can be null for legacy data
  },
  // Disappearing messages configuration (duration in seconds: 0 = off, 86400 = 24h, 604800 = 7d, 7776000 = 90d)
  disappearingMessagesDuration: { type: Number, default: 0 },
  // User specific settings (favorites, custom lists)
  favoritedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  userLists: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    listName: { type: String, trim: true }
  }],
}, { timestamps: true });


conversationSchema.index({ 'participants.user': 1, updatedAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
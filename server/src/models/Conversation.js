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
}, { timestamps: true });


conversationSchema.index({ 'participants.user': 1, updatedAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
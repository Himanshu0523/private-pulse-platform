const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  conversation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: ['text', 'image', 'video', 'file', 'audio', 'voice', 'system'],
    default: 'text',
  },
  text: { type: String, default: '' },
  fileUrl: { type: String, default: null },       // for media
  fileMeta: {
    originalName: String,
    size: Number,
    mimeType: String,
    duration: Number,     // for voice notes
  },
  // replies & edits
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
  editedAt: { type: Date, default: null },
  // statuses
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read'],
    default: 'sent',
  },
  // who has read this message (for group chats)
  readBy: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    readAt: { type: Date, default: Date.now },
  }],
  // reactions (optional)
  reactions: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    emoji: String,
  }],
  // mentions
  mentions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  isPinned: { type: Boolean, default: false },
  deletedFor: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    deletedAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

messageSchema.index({ conversation: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'friend_request',
        'friend_accepted',
        'new_message',
        'incoming_call',
        'missed_call',
        'mention',
        'group_invite',
        'thread_reply',
      ],
      required: true,
    },
    // Reference to the entity (e.g., Friend request ID, Message ID, Call ID)
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    // Sender / initiator
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Optional conversation for messages/calls
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
    },
    // Additional data (e.g., message snippet, group name)
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    read: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
    },
    delivered: {
      type: Boolean,
      default: false,
    },
    deliveredAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Index for sorting
notificationSchema.index({ recipient: 1, createdAt: -1 });4
notificationSchema.index({ read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
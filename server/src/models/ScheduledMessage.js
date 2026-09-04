const mongoose = require('mongoose');

const scheduledMessageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['text', 'image', 'video', 'file', 'audio', 'voice'],
      default: 'text',
    },
    text: {
      type: String,
      default: '',
    },
    fileUrl: {
      type: String,
      default: null,
    },
    fileMeta: {
      originalName: String,
      size: Number,
      mimeType: String,
      duration: Number,
    },
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    mentions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    // when the message should be sent (UTC)
    scheduledFor: {
      type: Date,
      required: [true, 'Scheduled time is required'],
      validate: {
        validator: function (value) {
          if (!this.isNew) return true;
          return value > new Date(); // must be in the future on creation
        },
        message: 'Scheduled time must be in the future',
      },
    },
    status: {
      type: String,
      enum: ['PENDING', 'SENT', 'CANCELLED', 'FAILED'],
      default: 'PENDING',
    },
    sentAt: Date,
    failureReason: String,
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    retryCount: { type: Number, default: 0 },
    maxRetries: { type: Number, default: 3 },
    nextRetryAt: Date,
    errorHistory: [
      {
        message: String,
        stack: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// Indexes for worker queries
scheduledMessageSchema.index({ status: 1, scheduledFor: 1 });
scheduledMessageSchema.index({ status: 1, nextRetryAt: 1 });

// TTL index: automatically remove sent/cancelled messages after 30 days
scheduledMessageSchema.index(
  { sentAt: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60, partialFilterExpression: { status: 'SENT' } }
);
scheduledMessageSchema.index(
  { updatedAt: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60, partialFilterExpression: { status: 'CANCELLED' } }
);

module.exports = mongoose.model('ScheduledMessage', scheduledMessageSchema);
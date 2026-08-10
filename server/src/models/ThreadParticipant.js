const mongoose = require('mongoose');

const threadParticipantSchema = new mongoose.Schema(
  {
    threadRoot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    lastReadMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    lastReadAt: {
      type: Date,
      default: Date.now,
    },
    isMuted: {
      type: Boolean,
      default: false,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

threadParticipantSchema.index({ threadRoot: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('ThreadParticipant', threadParticipantSchema);

const mongoose = require('mongoose');

const callSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    type: {
      type: String,
      enum: ['audio', 'video'],
      default: 'video',
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'missed', 'ended'],
      default: 'pending',
    },
    startedAt: {
      type: Date,
    },
    endedAt: {
      type: Date,
    },
    duration: {
      type: Number, // in seconds
      default: 0,
    },
    initiator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
    },
  },
  { timestamps: true }
);

// Indexes for fast queries
callSchema.index({ participants: 1  , createdAt: -1});
callSchema.index({ conversation: 1 , createdAt: -1});

module.exports = mongoose.model('Call', callSchema);
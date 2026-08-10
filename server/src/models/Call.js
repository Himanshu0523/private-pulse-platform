const mongoose = require('mongoose');

const callSchema = new mongoose.Schema(
  {
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
    },
    participants: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        joinedAt: {
          type: Date,
          default: null,
        },
        leftAt: {
          type: Date,
          default: null,
        },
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
      // required: true,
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

callSchema.index({ 'participants.user': 1, createdAt: -1 });
callSchema.index({ conversation: 1 , status: 1 });
callSchema.index({ conversation: 1, createdAt: -1 });

module.exports = mongoose.model('Call', callSchema);
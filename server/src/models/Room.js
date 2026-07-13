const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      uppercase: true,
      unique: true,
      trim: true,
      minlength: 8,
      maxlength: 8,
      index: true,
    },
    type: {
      type: String,
      enum: ['instant', 'personal', 'scheduled'], 
      default: 'instant',
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    participants: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        joinedAt: { type: Date, default: Date.now },
        isMuted: { type: Boolean, default: false },
        isVideoOff: { type: Boolean, default: false },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    maxParticipants: {
      type: Number,
      default: 50,
      min: 1,
      max: 200,
    },
    settings: {
      allowScreenShare: { type: Boolean, default: true },
      allowWhiteboard: { type: Boolean, default: true },
      allowChat: { type: Boolean, default: true },
      locked: { type: Boolean, default: false },
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

roomSchema.index({ 'participants.user': 1, _id: 1 }, { unique: true });

module.exports = mongoose.model('Room', roomSchema);
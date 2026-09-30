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
    title: {
      type: String,
      trim: true,
      default: 'Instant Meeting',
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
        handRaised: { type: Boolean, default: false },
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
      muteOnEntry: { type: Boolean, default: false },
      videoOffOnEntry: { type: Boolean, default: false },
      waitingRoom: { type: Boolean, default: false },
      passcode: { type: String, default: '' },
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
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      default: null, // can be null for legacy data
    },
  },
  { timestamps: true }
);

// Note: participant uniqueness per room is enforced in the application layer (joinRoom checks alreadyJoined).
// A MongoDB unique index on an array sub-document causes duplicate key errors when a user
// leaves and re-joins the same room.

module.exports = mongoose.model('Room', roomSchema);
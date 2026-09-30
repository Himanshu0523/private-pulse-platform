/**
 * ParticipantSession Domain Entity
 * 
 * Represents an active participant's media connection session within a Room and MediaSession.
 * Tracks participantGeneration independently from mediaGeneration.
 */

const { STATES } = require("../state/participant-session.state");
const { createGeneration } = require("./generations");

class ParticipantSession {
  constructor({
    id,
    roomId,
    userId,
    mediaSessionId,
    generation = createGeneration(),
    socketId,
    state = STATES.CONNECTING
  }) {
    if (!id) {
      throw new Error("ParticipantSession requires a unique id");
    }
    if (!roomId) {
      throw new Error("ParticipantSession requires a roomId");
    }
    if (!userId) {
      throw new Error("ParticipantSession requires a userId");
    }
    if (!mediaSessionId) {
      throw new Error("ParticipantSession requires a mediaSessionId");
    }

    this.id = id;
    this.roomId = roomId;
    this.userId = userId;
    this.mediaSessionId = mediaSessionId;
    this.generation = generation;
    this.socketId = socketId || null;

    this.state = state;

    this.joinedAt = new Date();
    this.lastSeenAt = new Date();
    this.disconnectedAt = null;
    this.expiresAt = null;
  }
}

module.exports = {
  ParticipantSession,
  PARTICIPANT_SESSION_STATES: STATES
};

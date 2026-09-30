/**
 * MediaSession Domain Entity
 * 
 * Represents the active media routing session attached to a Room.
 * Holds runtime/domain state (sfuNodeId, workerId, routerId, generation, state).
 * Does NOT contain raw Mediasoup Router objects or MongoDB models.
 */

const { STATES } = require("../state/media-session.state");
const { createGeneration } = require("./generations");

class MediaSession {
  constructor({
    id,
    roomId,
    generation = createGeneration(),
    state = STATES.CREATING,
    sfuNodeId = null,
    workerId = null,
    routerId = null
  }) {
    if (!id) {
      throw new Error("MediaSession requires a unique id");
    }
    if (!roomId) {
      throw new Error("MediaSession requires a roomId");
    }

    this.id = id;
    this.roomId = roomId;
    this.generation = generation;
    this.state = state;

    this.sfuNodeId = sfuNodeId;
    this.workerId = workerId;
    this.routerId = routerId;

    this.createdAt = new Date();
    this.updatedAt = new Date();
    this.endedAt = null;
  }
}

module.exports = {
  MediaSession,
  MEDIA_SESSION_STATES: STATES
};

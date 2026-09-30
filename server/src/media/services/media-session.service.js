/**
 * MediaSessionService
 * High-level orchestration for MediaSession & ParticipantSession lifecycles,
 * generation bumps, state transitions, and router binding.
 */

const { MediaSession, MEDIA_SESSION_STATES } = require('../domain/media-session');
const { ParticipantSession, PARTICIPANT_SESSION_STATES } = require('../domain/participant-session');
const { nextGeneration, isStaleGeneration, validateGeneration } = require('../domain/generations');
const { transition: transitionMediaState, STATES: MEDIA_STATES } = require('../state/media-session.state');
const { transition: transitionParticipantState, STATES: PARTICIPANT_STATES } = require('../state/participant-session.state');
const { MediaError, MEDIA_ERRORS } = require('../signaling/errors');
const sfuScheduler = require('./sfu-scheduler');

class MediaSessionService {
  constructor() {
    // Ephemeral runtime stores (will be backed by Redis in Stage C)
    this.mediaSessions = new Map(); // mediaSessionId -> MediaSession
    this.roomToMediaSession = new Map(); // roomId -> mediaSessionId
    this.participantSessions = new Map(); // participantSessionId -> ParticipantSession
    this.roomParticipants = new Map(); // roomId -> Set<participantSessionId>
  }

  /**
   * Retrieves or instantiates an active MediaSession for a Room.
   */
  async createOrGetMediaSession(roomId) {
    if (!roomId) {
      throw new MediaError(MEDIA_ERRORS.INVALID_REQUEST, "roomId is required");
    }

    const existingId = this.roomToMediaSession.get(roomId);
    if (existingId) {
      const existingSession = this.mediaSessions.get(existingId);
      if (existingSession && existingSession.state !== MEDIA_STATES.ENDED) {
        return existingSession;
      }
    }

    const id = `ms_${roomId}_${Date.now()}`;
    const mediaSession = new MediaSession({
      id,
      roomId,
      generation: 1,
      state: MEDIA_STATES.CREATING
    });

    this.mediaSessions.set(id, mediaSession);
    this.roomToMediaSession.set(roomId, id);

    // Allocate SFU Router
    await sfuScheduler.allocateRouter(mediaSession);

    return mediaSession;
  }

  /**
   * Creates a new ParticipantSession bound to a MediaSession.
   */
  async joinParticipant({ roomId, userId, socketId }) {
    if (!userId) {
      throw new MediaError(MEDIA_ERRORS.INVALID_REQUEST, "userId is required");
    }

    const mediaSession = await this.createOrGetMediaSession(roomId);

    const participantId = `ps_${userId}_${Date.now()}`;
    const participantSession = new ParticipantSession({
      id: participantId,
      roomId,
      userId,
      mediaSessionId: mediaSession.id,
      generation: 1,
      socketId,
      state: PARTICIPANT_STATES.CONNECTING
    });

    transitionParticipantState(participantSession, PARTICIPANT_STATES.ACTIVE);

    this.participantSessions.set(participantId, participantSession);

    if (!this.roomParticipants.has(roomId)) {
      this.roomParticipants.set(roomId, new Set());
    }
    this.roomParticipants.get(roomId).add(participantId);

    return {
      mediaSession,
      participantSession
    };
  }

  /**
   * Resumes a participant session after a temporary disconnect.
   */
  async resumeParticipant({ participantSessionId, socketId, participantGeneration }) {
    const session = this.participantSessions.get(participantSessionId);
    if (!session) {
      throw new MediaError(MEDIA_ERRORS.PARTICIPANT_SESSION_NOT_FOUND, "ParticipantSession not found");
    }

    if (session.state === PARTICIPANT_STATES.EXPIRED) {
      throw new MediaError(MEDIA_ERRORS.SESSION_EXPIRED, "ParticipantSession expired");
    }

    if (isStaleGeneration(session.generation, participantGeneration)) {
      throw new MediaError(MEDIA_ERRORS.STALE_PARTICIPANT_GENERATION, "Stale participant generation");
    }

    if (!validateGeneration(session.generation, participantGeneration)) {
      throw new MediaError(MEDIA_ERRORS.STALE_PARTICIPANT_GENERATION, "Mismatched participant generation");
    }

    session.socketId = socketId;
    if (session.state === PARTICIPANT_STATES.TEMPORARILY_DISCONNECTED || session.state === PARTICIPANT_STATES.RECOVERING) {
      transitionParticipantState(session, PARTICIPANT_STATES.ACTIVE);
    }

    const mediaSession = this.mediaSessions.get(session.mediaSessionId);
    return {
      mediaSession,
      participantSession: session
    };
  }

  /**
   * Temporarily marks a participant session as disconnected (grace window).
   */
  handleParticipantDisconnect(participantSessionId) {
    const session = this.participantSessions.get(participantSessionId);
    if (session && session.state === PARTICIPANT_STATES.ACTIVE) {
      transitionParticipantState(session, PARTICIPANT_STATES.TEMPORARILY_DISCONNECTED);
    }
    return session;
  }

  /**
   * Permanently leaves/expires a participant session.
   */
  async leaveParticipant(participantSessionId) {
    const session = this.participantSessions.get(participantSessionId);
    if (!session) return;

    if (session.state !== PARTICIPANT_STATES.EXPIRED) {
      transitionParticipantState(session, PARTICIPANT_STATES.EXPIRED);
    }

    const roomSet = this.roomParticipants.get(session.roomId);
    if (roomSet) {
      roomSet.delete(participantSessionId);
      if (roomSet.size === 0) {
        // Close empty MediaSession
        const mediaSession = this.mediaSessions.get(session.mediaSessionId);
        if (mediaSession) {
          await sfuScheduler.releaseRouter(mediaSession);
        }
      }
    }

    this.participantSessions.delete(participantSessionId);
  }

  /**
   * Recovers a MediaSession following a worker crash or failure event.
   * Bumps mediaGeneration and re-allocates SFU Router.
   */
  async recoverMediaSession(mediaSessionId) {
    const mediaSession = this.mediaSessions.get(mediaSessionId);
    if (!mediaSession) {
      throw new MediaError(MEDIA_ERRORS.MEDIA_SESSION_NOT_FOUND, "MediaSession not found");
    }

    transitionMediaState(mediaSession, MEDIA_STATES.RECOVERING);
    mediaSession.generation = nextGeneration(mediaSession.generation);

    // Re-allocate router
    await sfuScheduler.allocateRouter(mediaSession);

    return mediaSession;
  }

  getMediaSession(mediaSessionId) {
    return this.mediaSessions.get(mediaSessionId) || null;
  }

  getParticipantSession(participantSessionId) {
    return this.participantSessions.get(participantSessionId) || null;
  }
}

module.exports = new MediaSessionService();

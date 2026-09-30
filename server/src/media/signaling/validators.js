/**
 * Validation Pipeline for Signaling Requests
 * 
 * Strict execution order:
 * JWT / Authenticated User
 *   ↓
 * Room membership
 *   ↓
 * ParticipantSession
 *   ↓
 * participantGeneration
 *   ↓
 * MediaSession
 *   ↓
 * mediaGeneration
 *   ↓
 * Resource ownership
 *   ↓
 * Operation permission
 */

const { MEDIA_ERRORS, MediaError } = require("./errors");
const { validateGeneration, isStaleGeneration } = require("../domain/generations");
const { STATES: PARTICIPANT_STATES } = require("../state/participant-session.state");
const { STATES: MEDIA_STATES } = require("../state/media-session.state");

function validateAuthenticatedUser(context) {
  if (!context || !context.user || !context.user.id) {
    throw new MediaError(
      MEDIA_ERRORS.UNAUTHENTICATED,
      "User context is not authenticated"
    );
  }
  if (!context.socketId) {
    throw new MediaError(
      MEDIA_ERRORS.UNAUTHENTICATED,
      "Socket context is missing socketId"
    );
  }
  return context.user;
}

function validateRoomMembership(context, roomId, memberCheckFn) {
  if (!roomId) {
    throw new MediaError(MEDIA_ERRORS.INVALID_REQUEST, "roomId is required");
  }
  if (memberCheckFn && typeof memberCheckFn === "function") {
    const isMember = memberCheckFn(context.user.id, roomId);
    if (!isMember) {
      throw new MediaError(
        MEDIA_ERRORS.NOT_A_MEMBER,
        `User ${context.user.id} is not a member of room ${roomId}`
      );
    }
  }
}

function validateParticipantSession(participantSession) {
  if (!participantSession) {
    throw new MediaError(
      MEDIA_ERRORS.PARTICIPANT_SESSION_NOT_FOUND,
      "ParticipantSession does not exist"
    );
  }
  if (participantSession.state === PARTICIPANT_STATES.EXPIRED) {
    throw new MediaError(
      MEDIA_ERRORS.SESSION_EXPIRED,
      "ParticipantSession has expired"
    );
  }
  return participantSession;
}

function validateParticipantGeneration(participantSession, receivedGeneration) {
  if (receivedGeneration === null || receivedGeneration === undefined) {
    throw new MediaError(
      MEDIA_ERRORS.INVALID_REQUEST,
      "participantGeneration is required"
    );
  }

  if (isStaleGeneration(participantSession.generation, receivedGeneration)) {
    throw new MediaError(
      MEDIA_ERRORS.STALE_PARTICIPANT_GENERATION,
      `Stale participant generation: expected ${participantSession.generation}, received ${receivedGeneration}`
    );
  }

  if (!validateGeneration(participantSession.generation, receivedGeneration)) {
    throw new MediaError(
      MEDIA_ERRORS.STALE_PARTICIPANT_GENERATION,
      `Mismatched participant generation: expected ${participantSession.generation}, received ${receivedGeneration}`
    );
  }
}

function validateMediaSession(mediaSession) {
  if (!mediaSession) {
    throw new MediaError(
      MEDIA_ERRORS.MEDIA_SESSION_NOT_FOUND,
      "MediaSession does not exist"
    );
  }
  if (mediaSession.state === MEDIA_STATES.RECOVERING) {
    throw new MediaError(
      MEDIA_ERRORS.MEDIA_SESSION_RECOVERING,
      "MediaSession is currently undergoing recovery"
    );
  }
  if (mediaSession.state === MEDIA_STATES.ENDED) {
    throw new MediaError(
      MEDIA_ERRORS.MEDIA_SESSION_NOT_FOUND,
      "MediaSession has ended"
    );
  }
  return mediaSession;
}

function validateMediaGeneration(mediaSession, receivedGeneration) {
  if (receivedGeneration === null || receivedGeneration === undefined) {
    throw new MediaError(
      MEDIA_ERRORS.INVALID_REQUEST,
      "mediaGeneration is required"
    );
  }

  if (isStaleGeneration(mediaSession.generation, receivedGeneration)) {
    throw new MediaError(
      MEDIA_ERRORS.STALE_MEDIA_GENERATION,
      `Stale media generation: expected ${mediaSession.generation}, received ${receivedGeneration}`
    );
  }

  if (!validateGeneration(mediaSession.generation, receivedGeneration)) {
    throw new MediaError(
      MEDIA_ERRORS.STALE_MEDIA_GENERATION,
      `Mismatched media generation: expected ${mediaSession.generation}, received ${receivedGeneration}`
    );
  }
}

function validateResourceOwnership(resource, ownerParticipantSessionId, resourceType = "resource") {
  if (!resource) {
    const errorKey = `${resourceType.toUpperCase()}_NOT_FOUND`;
    throw new MediaError(
      MEDIA_ERRORS[errorKey] || MEDIA_ERRORS.INVALID_REQUEST,
      `${resourceType} not found`
    );
  }

  if (resource.participantSessionId !== ownerParticipantSessionId) {
    const errorKey = `${resourceType.toUpperCase()}_NOT_OWNED`;
    throw new MediaError(
      MEDIA_ERRORS[errorKey] || MEDIA_ERRORS.INVALID_REQUEST,
      `Participant does not own this ${resourceType}`
    );
  }
}

/**
 * Main validation pipeline function
 */
async function validateRequest(context, request, lookupServices = {}) {
  // 1. Authenticate user context
  const user = validateAuthenticatedUser(context);

  // 2. Validate room membership
  validateRoomMembership(context, request.roomId, lookupServices.isRoomMember);

  // 3. Validate participant session
  const participantSession = lookupServices.getParticipantSession
    ? await lookupServices.getParticipantSession(request.participantSessionId)
    : context.participantSession;
  validateParticipantSession(participantSession);

  // 4. Validate participant generation
  validateParticipantGeneration(
    participantSession,
    request.participantGeneration
  );

  // 5. Validate media session
  const mediaSession = lookupServices.getMediaSession
    ? await lookupServices.getMediaSession(request.mediaSessionId)
    : context.mediaSession;
  validateMediaSession(mediaSession);

  // 6. Validate media generation
  validateMediaGeneration(mediaSession, request.mediaGeneration);

  // 7. Validate resource ownership if request includes target resource
  if (request.payload && request.payload.transportId && lookupServices.getTransport) {
    const transport = await lookupServices.getTransport(request.payload.transportId);
    validateResourceOwnership(transport, participantSession.id, "transport");
  }

  if (request.payload && request.payload.producerId && lookupServices.getProducer) {
    const producer = await lookupServices.getProducer(request.payload.producerId);
    validateResourceOwnership(producer, participantSession.id, "producer");
  }

  if (request.payload && request.payload.consumerId && lookupServices.getConsumer) {
    const consumer = await lookupServices.getConsumer(request.payload.consumerId);
    validateResourceOwnership(consumer, participantSession.id, "consumer");
  }

  return {
    user,
    participantSession,
    mediaSession
  };
}

module.exports = {
  validateAuthenticatedUser,
  validateRoomMembership,
  validateParticipantSession,
  validateParticipantGeneration,
  validateMediaSession,
  validateMediaGeneration,
  validateResourceOwnership,
  validateRequest
};

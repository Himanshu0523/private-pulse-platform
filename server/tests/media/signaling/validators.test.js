const {
  validateAuthenticatedUser,
  validateRoomMembership,
  validateParticipantSession,
  validateParticipantGeneration,
  validateMediaSession,
  validateMediaGeneration,
  validateResourceOwnership,
  validateRequest
} = require("../../../src/media/signaling/validators");

const { MEDIA_ERRORS, MediaError } = require("../../../src/media/signaling/errors");
const { MediaSession } = require("../../../src/media/domain/media-session");
const { ParticipantSession } = require("../../../src/media/domain/participant-session");
const { STATES: MEDIA_STATES } = require("../../../src/media/state/media-session.state");
const { STATES: PARTICIPANT_STATES } = require("../../../src/media/state/participant-session.state");

describe("Validation Pipeline Contract Tests", () => {
  const validUser = { id: "user-101", username: "alice" };
  const validContext = { user: validUser, socketId: "socket-111" };

  const validMediaSession = new MediaSession({
    id: "media-1",
    roomId: "room-1",
    generation: 1,
    state: MEDIA_STATES.ACTIVE
  });

  const validParticipantSession = new ParticipantSession({
    id: "part-1",
    roomId: "room-1",
    userId: "user-101",
    mediaSessionId: "media-1",
    generation: 1,
    socketId: "socket-111",
    state: PARTICIPANT_STATES.ACTIVE
  });

  it("1. should reject unauthenticated users", () => {
    expect(() => validateAuthenticatedUser({})).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.UNAUTHENTICATED })
    );
    expect(() => validateAuthenticatedUser({ user: null, socketId: "s1" })).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.UNAUTHENTICATED })
    );
    expect(() => validateAuthenticatedUser({ user: validUser, socketId: null })).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.UNAUTHENTICATED })
    );
  });

  it("2. should reject non-room members", () => {
    const checkFn = (userId, roomId) => userId === "user-101" && roomId === "room-1";
    expect(() => validateRoomMembership(validContext, "room-99", checkFn)).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.NOT_A_MEMBER })
    );
  });

  it("3. should reject missing or expired participant sessions", () => {
    expect(() => validateParticipantSession(null)).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.PARTICIPANT_SESSION_NOT_FOUND })
    );

    const expiredSession = new ParticipantSession({
      id: "p-exp",
      roomId: "room-1",
      userId: "u-1",
      mediaSessionId: "m-1",
      state: PARTICIPANT_STATES.EXPIRED
    });
    expect(() => validateParticipantSession(expiredSession)).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.SESSION_EXPIRED })
    );
  });

  it("4. should reject stale participant generation", () => {
    expect(() => validateParticipantGeneration(validParticipantSession, null)).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.INVALID_REQUEST })
    );
    expect(() => validateParticipantGeneration(validParticipantSession, 0)).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.STALE_PARTICIPANT_GENERATION })
    );
    expect(() => validateParticipantGeneration(validParticipantSession, 2)).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.STALE_PARTICIPANT_GENERATION })
    );
  });

  it("5. should reject missing, recovering, or ended media sessions", () => {
    expect(() => validateMediaSession(null)).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.MEDIA_SESSION_NOT_FOUND })
    );

    const recoveringSession = new MediaSession({
      id: "m-rec",
      roomId: "r-1",
      state: MEDIA_STATES.RECOVERING
    });
    expect(() => validateMediaSession(recoveringSession)).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.MEDIA_SESSION_RECOVERING })
    );
  });

  it("6. should reject stale media generation", () => {
    expect(() => validateMediaGeneration(validMediaSession, null)).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.INVALID_REQUEST })
    );
    expect(() => validateMediaGeneration(validMediaSession, 0)).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.STALE_MEDIA_GENERATION })
    );
  });

  it("7. should reject non-owned resources", () => {
    const transport = { id: "tr-1", participantSessionId: "other-participant" };
    expect(() => validateResourceOwnership(transport, validParticipantSession.id, "transport")).toThrow(
      expect.objectContaining({ code: MEDIA_ERRORS.TRANSPORT_NOT_OWNED })
    );
  });

  it("8. should pass a fully valid request pipeline", async () => {
    const request = {
      requestId: "req-1",
      type: "ms:produce",
      roomId: "room-1",
      mediaSessionId: "media-1",
      mediaGeneration: 1,
      participantSessionId: "part-1",
      participantGeneration: 1,
      payload: { transportId: "tr-1", kind: "audio" }
    };

    const lookupServices = {
      isRoomMember: () => true,
      getParticipantSession: async () => validParticipantSession,
      getMediaSession: async () => validMediaSession,
      getTransport: async () => ({ id: "tr-1", participantSessionId: "part-1" })
    };

    const result = await validateRequest(validContext, request, lookupServices);
    expect(result.user).toEqual(validUser);
    expect(result.participantSession).toBe(validParticipantSession);
    expect(result.mediaSession).toBe(validMediaSession);
  });
});

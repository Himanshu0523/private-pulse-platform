const { ParticipantSession, PARTICIPANT_SESSION_STATES } = require("../../../src/media/domain/participant-session");

describe("ParticipantSession Domain Entity", () => {
  it("should create a valid ParticipantSession instance", () => {
    const session = new ParticipantSession({
      id: "part-1",
      roomId: "room-101",
      userId: "user-abc",
      mediaSessionId: "media-1",
      socketId: "socket-xyz"
    });

    expect(session.id).toBe("part-1");
    expect(session.roomId).toBe("room-101");
    expect(session.userId).toBe("user-abc");
    expect(session.mediaSessionId).toBe("media-1");
    expect(session.generation).toBe(1);
    expect(session.socketId).toBe("socket-xyz");
    expect(session.state).toBe(PARTICIPANT_SESSION_STATES.CONNECTING);
    expect(session.joinedAt).toBeInstanceOf(Date);
  });

  it("should throw error if required constructor fields are omitted", () => {
    expect(() => new ParticipantSession({ roomId: "r", userId: "u", mediaSessionId: "m" })).toThrow();
    expect(() => new ParticipantSession({ id: "p", userId: "u", mediaSessionId: "m" })).toThrow();
    expect(() => new ParticipantSession({ id: "p", roomId: "r", mediaSessionId: "m" })).toThrow();
    expect(() => new ParticipantSession({ id: "p", roomId: "r", userId: "u" })).toThrow();
  });
});

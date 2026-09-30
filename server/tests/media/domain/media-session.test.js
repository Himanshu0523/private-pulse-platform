const { MediaSession, MEDIA_SESSION_STATES } = require("../../../src/media/domain/media-session");

describe("MediaSession Domain Entity", () => {
  it("should create a valid MediaSession instance", () => {
    const session = new MediaSession({
      id: "media-1",
      roomId: "room-101"
    });

    expect(session.id).toBe("media-1");
    expect(session.roomId).toBe("room-101");
    expect(session.generation).toBe(1);
    expect(session.state).toBe(MEDIA_SESSION_STATES.CREATING);
    expect(session.sfuNodeId).toBeNull();
    expect(session.createdAt).toBeInstanceOf(Date);
    expect(session.endedAt).toBeNull();
  });

  it("should throw error if required fields are missing", () => {
    expect(() => new MediaSession({ roomId: "room-101" })).toThrow("MediaSession requires a unique id");
    expect(() => new MediaSession({ id: "media-1" })).toThrow("MediaSession requires a roomId");
  });
});

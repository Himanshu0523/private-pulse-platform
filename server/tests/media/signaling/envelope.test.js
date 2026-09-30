const { createEnvelope, parseEnvelope } = require("../../../src/media/signaling/envelope");
const { MESSAGE_TYPES } = require("../../../src/media/signaling/message-types");

describe("Signaling Envelope", () => {
  it("should create a valid signaling request envelope", () => {
    const envelope = createEnvelope({
      requestId: "req-123",
      type: MESSAGE_TYPES.MS_CREATE_TRANSPORT,
      roomId: "room-1",
      mediaSessionId: "media-1",
      mediaGeneration: 1,
      participantSessionId: "part-1",
      participantGeneration: 1,
      payload: { producing: true }
    });

    expect(envelope.requestId).toBe("req-123");
    expect(envelope.type).toBe("ms:create-transport");
    expect(envelope.roomId).toBe("room-1");
    expect(envelope.mediaSessionId).toBe("media-1");
    expect(envelope.mediaGeneration).toBe(1);
    expect(envelope.participantSessionId).toBe("part-1");
    expect(envelope.participantGeneration).toBe(1);
    expect(envelope.payload).toEqual({ producing: true });
  });

  it("should throw MediaError if required fields are missing", () => {
    expect(() =>
      createEnvelope({
        type: MESSAGE_TYPES.ROOM_JOIN,
        roomId: "r-1"
      })
    ).toThrow("requestId is required");

    expect(() =>
      createEnvelope({
        requestId: "req-1",
        type: "invalid:type",
        roomId: "r-1"
      })
    ).toThrow();
  });

  it("should parse incoming envelopes cleanly", () => {
    const raw = {
      requestId: "req-456",
      type: MESSAGE_TYPES.ROOM_JOIN,
      roomId: "room-2",
      payload: { passcode: "1234" }
    };
    const parsed = parseEnvelope(raw);
    expect(parsed.requestId).toBe("req-456");
    expect(parsed.payload).toEqual({ passcode: "1234" });
  });
});

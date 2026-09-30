const { MESSAGE_TYPES, isValidMessageType } = require("../../../src/media/signaling/message-types");

describe("Message Types Signaling", () => {
  it("should contain standard lifecycle events", () => {
    expect(MESSAGE_TYPES.ROOM_JOIN).toBe("room:join");
    expect(MESSAGE_TYPES.ROOM_RESUME).toBe("room:resume");
    expect(MESSAGE_TYPES.ROOM_LEAVE).toBe("room:leave");
    expect(MESSAGE_TYPES.MS_CREATE_TRANSPORT).toBe("ms:create-transport");
    expect(MESSAGE_TYPES.MS_PRODUCE).toBe("ms:produce");
    expect(MESSAGE_TYPES.MS_CONSUME).toBe("ms:consume");
  });

  it("should validate message types correctly", () => {
    expect(isValidMessageType("room:join")).toBe(true);
    expect(isValidMessageType("ms:produce")).toBe(true);
    expect(isValidMessageType("invalid:event")).toBe(false);
  });
});

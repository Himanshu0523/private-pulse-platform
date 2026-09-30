const { MEDIA_ERRORS, ERROR_ACTIONS, MediaError } = require("../../../src/media/signaling/errors");

describe("Media Errors Signaling", () => {
  it("should map error codes to machine-readable client actions", () => {
    expect(ERROR_ACTIONS[MEDIA_ERRORS.STALE_PARTICIPANT_GENERATION]).toBe("REJOIN");
    expect(ERROR_ACTIONS[MEDIA_ERRORS.STALE_MEDIA_GENERATION]).toBe("MEDIA_RESYNC");
    expect(ERROR_ACTIONS[MEDIA_ERRORS.SESSION_EXPIRED]).toBe("REJOIN");
    expect(ERROR_ACTIONS[MEDIA_ERRORS.NOT_A_MEMBER]).toBe("LEAVE");
    expect(ERROR_ACTIONS[MEDIA_ERRORS.MEDIA_SESSION_RECOVERING]).toBe("WAIT_AND_RETRY");
  });

  it("should instantiate MediaError with correct properties", () => {
    const err = new MediaError(
      MEDIA_ERRORS.STALE_PARTICIPANT_GENERATION,
      "Generation mismatch"
    );

    expect(err.code).toBe("STALE_PARTICIPANT_GENERATION");
    expect(err.action).toBe("REJOIN");
    expect(err.message).toBe("Generation mismatch");
  });
});

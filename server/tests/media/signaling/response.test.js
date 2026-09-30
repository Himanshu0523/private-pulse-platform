const { createSuccessResponse, createErrorResponse } = require("../../../src/media/signaling/response");
const { MEDIA_ERRORS } = require("../../../src/media/signaling/errors");

describe("Signaling Response Module", () => {
  it("should generate standardized success responses", () => {
    const res = createSuccessResponse("req-1", { transportId: "tr-999" });
    expect(res.requestId).toBe("req-1");
    expect(res.success).toBe(true);
    expect(res.data).toEqual({ transportId: "tr-999" });
    expect(res.error).toBeNull();
  });

  it("should generate standardized error responses with mapped actions", () => {
    const res = createErrorResponse(
      "req-2",
      MEDIA_ERRORS.STALE_PARTICIPANT_GENERATION,
      "Generation is stale"
    );

    expect(res.requestId).toBe("req-2");
    expect(res.success).toBe(false);
    expect(res.data).toBeNull();
    expect(res.error.code).toBe("STALE_PARTICIPANT_GENERATION");
    expect(res.error.action).toBe("REJOIN");
    expect(res.error.message).toBe("Generation is stale");
  });
});

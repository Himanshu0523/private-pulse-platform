const { STATES, transition, canTransition } = require("../../../src/media/state/participant-session.state");
const { ParticipantSession } = require("../../../src/media/domain/participant-session");

describe("ParticipantSession State Machine", () => {
  it("should allow valid participant lifecycle transitions", () => {
    expect(canTransition(STATES.CONNECTING, STATES.ACTIVE)).toBe(true);
    expect(canTransition(STATES.ACTIVE, STATES.TEMPORARILY_DISCONNECTED)).toBe(true);
    expect(canTransition(STATES.TEMPORARILY_DISCONNECTED, STATES.ACTIVE)).toBe(true);
    expect(canTransition(STATES.ACTIVE, STATES.EXPIRED)).toBe(true);
  });

  it("should prevent illegal transitions (e.g. EXPIRED -> ACTIVE)", () => {
    expect(canTransition(STATES.EXPIRED, STATES.ACTIVE)).toBe(false);
  });

  it("should execute valid transitions and update timestamps", () => {
    const session = new ParticipantSession({
      id: "part-1",
      roomId: "room-1",
      userId: "u-1",
      mediaSessionId: "m-1"
    });

    transition(session, STATES.ACTIVE);
    expect(session.state).toBe(STATES.ACTIVE);
    expect(session.disconnectedAt).toBeNull();

    transition(session, STATES.TEMPORARILY_DISCONNECTED);
    expect(session.state).toBe(STATES.TEMPORARILY_DISCONNECTED);
    expect(session.disconnectedAt).toBeInstanceOf(Date);

    transition(session, STATES.ACTIVE);
    expect(session.state).toBe(STATES.ACTIVE);
    expect(session.disconnectedAt).toBeNull();

    transition(session, STATES.EXPIRED);
    expect(session.state).toBe(STATES.EXPIRED);
    expect(session.expiresAt).toBeInstanceOf(Date);
  });
});

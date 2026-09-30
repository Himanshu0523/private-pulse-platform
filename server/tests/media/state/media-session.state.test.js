const { STATES, transition, canTransition } = require("../../../src/media/state/media-session.state");
const { MediaSession } = require("../../../src/media/domain/media-session");

describe("MediaSession State Machine", () => {
  it("should correctly validate allowed transitions", () => {
    expect(canTransition(STATES.CREATING, STATES.ACTIVE)).toBe(true);
    expect(canTransition(STATES.ACTIVE, STATES.RECOVERING)).toBe(true);
    expect(canTransition(STATES.RECOVERING, STATES.ACTIVE)).toBe(true);
    expect(canTransition(STATES.ACTIVE, STATES.ENDING)).toBe(true);
    expect(canTransition(STATES.ENDING, STATES.ENDED)).toBe(true);
  });

  it("should prevent illegal transitions (e.g. ENDED -> ACTIVE)", () => {
    expect(canTransition(STATES.ENDED, STATES.ACTIVE)).toBe(false);
    expect(canTransition(STATES.CREATING, STATES.RECOVERING)).toBe(false);
  });

  it("should transition state and update metadata", () => {
    const session = new MediaSession({ id: "media-1", roomId: "room-1" });

    transition(session, STATES.ACTIVE);
    expect(session.state).toBe(STATES.ACTIVE);

    transition(session, STATES.RECOVERING);
    expect(session.state).toBe(STATES.RECOVERING);

    transition(session, STATES.ACTIVE);
    expect(session.state).toBe(STATES.ACTIVE);

    transition(session, STATES.ENDING);
    transition(session, STATES.ENDED);
    expect(session.state).toBe(STATES.ENDED);
    expect(session.endedAt).toBeInstanceOf(Date);
  });

  it("should throw exception when attempting invalid transitions", () => {
    const session = new MediaSession({ id: "media-1", roomId: "room-1" });
    transition(session, STATES.ACTIVE);
    transition(session, STATES.ENDING);
    transition(session, STATES.ENDED);

    expect(() => transition(session, STATES.ACTIVE)).toThrow(
      "Invalid MediaSession transition: ENDED -> ACTIVE"
    );
  });
});

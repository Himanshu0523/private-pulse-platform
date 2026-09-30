const { PRODUCER_STATES, transition, canTransition } = require("../../../src/media/state/producer.state");

describe("Producer State Machine", () => {
  it("should validate producer transitions", () => {
    expect(canTransition(PRODUCER_STATES.ACTIVE, PRODUCER_STATES.PAUSED)).toBe(true);
    expect(canTransition(PRODUCER_STATES.PAUSED, PRODUCER_STATES.ACTIVE)).toBe(true);
    expect(canTransition(PRODUCER_STATES.ACTIVE, PRODUCER_STATES.CLOSED)).toBe(true);
    expect(canTransition(PRODUCER_STATES.PAUSED, PRODUCER_STATES.CLOSED)).toBe(true);
  });

  it("should reject illegal producer transitions", () => {
    expect(canTransition(PRODUCER_STATES.CLOSED, PRODUCER_STATES.ACTIVE)).toBe(false);
  });

  it("should transition producer state", () => {
    const producer = { state: PRODUCER_STATES.ACTIVE, updatedAt: new Date() };
    transition(producer, PRODUCER_STATES.PAUSED);
    expect(producer.state).toBe(PRODUCER_STATES.PAUSED);
  });
});

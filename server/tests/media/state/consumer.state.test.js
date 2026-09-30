const { CONSUMER_STATES, transition, canTransition } = require("../../../src/media/state/consumer.state");

describe("Consumer State Machine", () => {
  it("should validate consumer transitions", () => {
    expect(canTransition(CONSUMER_STATES.PAUSED, CONSUMER_STATES.ACTIVE)).toBe(true);
    expect(canTransition(CONSUMER_STATES.ACTIVE, CONSUMER_STATES.PAUSED)).toBe(true);
    expect(canTransition(CONSUMER_STATES.ACTIVE, CONSUMER_STATES.CLOSED)).toBe(true);
    expect(canTransition(CONSUMER_STATES.PAUSED, CONSUMER_STATES.CLOSED)).toBe(true);
  });

  it("should reject illegal consumer transitions", () => {
    expect(canTransition(CONSUMER_STATES.CLOSED, CONSUMER_STATES.ACTIVE)).toBe(false);
  });

  it("should transition consumer state", () => {
    const consumer = { state: CONSUMER_STATES.PAUSED, updatedAt: new Date() };
    transition(consumer, CONSUMER_STATES.ACTIVE);
    expect(consumer.state).toBe(CONSUMER_STATES.ACTIVE);
  });
});

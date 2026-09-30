const { TRANSPORT_STATES, transition, canTransition } = require("../../../src/media/state/transport.state");

describe("Transport State Machine", () => {
  it("should validate Mediasoup-aligned transport states", () => {
    expect(canTransition(TRANSPORT_STATES.NEW, TRANSPORT_STATES.CONNECTING)).toBe(true);
    expect(canTransition(TRANSPORT_STATES.CONNECTING, TRANSPORT_STATES.CONNECTED)).toBe(true);
    expect(canTransition(TRANSPORT_STATES.CONNECTED, TRANSPORT_STATES.DISCONNECTED)).toBe(true);
    expect(canTransition(TRANSPORT_STATES.DISCONNECTED, TRANSPORT_STATES.CONNECTED)).toBe(true);
    expect(canTransition(TRANSPORT_STATES.FAILED, TRANSPORT_STATES.CONNECTING)).toBe(true);
    expect(canTransition(TRANSPORT_STATES.CONNECTED, TRANSPORT_STATES.CLOSED)).toBe(true);
  });

  it("should prevent invalid transport state transitions", () => {
    expect(canTransition(TRANSPORT_STATES.CLOSED, TRANSPORT_STATES.CONNECTED)).toBe(false);
    expect(canTransition(TRANSPORT_STATES.NEW, TRANSPORT_STATES.CONNECTED)).toBe(false);
  });

  it("should update transport state", () => {
    const transport = { state: TRANSPORT_STATES.NEW, updatedAt: new Date() };
    transition(transport, TRANSPORT_STATES.CONNECTING);
    expect(transport.state).toBe(TRANSPORT_STATES.CONNECTING);

    transition(transport, TRANSPORT_STATES.CONNECTED);
    expect(transport.state).toBe(TRANSPORT_STATES.CONNECTED);
  });
});

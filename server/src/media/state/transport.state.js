/**
 * Transport State Machine
 * Uses Mediasoup-aligned transport state names:
 * new, connecting, connected, disconnected, failed, closed
 */

const TRANSPORT_STATES = Object.freeze({
  NEW: "new",
  CONNECTING: "connecting",
  CONNECTED: "connected",
  DISCONNECTED: "disconnected",
  FAILED: "failed",
  CLOSED: "closed"
});

const TRANSITIONS = Object.freeze({
  new: Object.freeze(["connecting", "failed", "closed"]),
  connecting: Object.freeze(["connected", "failed", "closed"]),
  connected: Object.freeze(["disconnected", "failed", "closed"]),
  disconnected: Object.freeze(["connected", "failed", "closed"]),
  failed: Object.freeze(["closed", "connecting"]),
  closed: Object.freeze([])
});

function canTransition(from, to) {
  if (!from || !to) return false;
  return TRANSITIONS[from]?.includes(to) ?? false;
}

function transition(transport, nextState) {
  if (!transport || typeof transport !== "object") {
    throw new Error("Invalid transport target provided for transition");
  }

  if (!canTransition(transport.state, nextState)) {
    throw new Error(
      `Invalid Transport transition: ${transport.state} -> ${nextState}`
    );
  }

  transport.state = nextState;
  transport.updatedAt = new Date();

  return transport;
}

module.exports = {
  TRANSPORT_STATES,
  TRANSITIONS,
  canTransition,
  transition
};

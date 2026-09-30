/**
 * Consumer State Machine
 * States: paused, active, closed
 */

const CONSUMER_STATES = Object.freeze({
  PAUSED: "paused",
  ACTIVE: "active",
  CLOSED: "closed"
});

const TRANSITIONS = Object.freeze({
  paused: Object.freeze(["active", "closed"]),
  active: Object.freeze(["paused", "closed"]),
  closed: Object.freeze([])
});

function canTransition(from, to) {
  if (!from || !to) return false;
  return TRANSITIONS[from]?.includes(to) ?? false;
}

function transition(consumer, nextState) {
  if (!consumer || typeof consumer !== "object") {
    throw new Error("Invalid consumer target provided for transition");
  }

  if (!canTransition(consumer.state, nextState)) {
    throw new Error(
      `Invalid Consumer transition: ${consumer.state} -> ${nextState}`
    );
  }

  consumer.state = nextState;
  consumer.updatedAt = new Date();

  return consumer;
}

module.exports = {
  CONSUMER_STATES,
  TRANSITIONS,
  canTransition,
  transition
};

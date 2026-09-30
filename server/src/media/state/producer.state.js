/**
 * Producer State Machine
 * States: active, paused, closed
 */

const PRODUCER_STATES = Object.freeze({
  ACTIVE: "active",
  PAUSED: "paused",
  CLOSED: "closed"
});

const TRANSITIONS = Object.freeze({
  active: Object.freeze(["paused", "closed"]),
  paused: Object.freeze(["active", "closed"]),
  closed: Object.freeze([])
});

function canTransition(from, to) {
  if (!from || !to) return false;
  return TRANSITIONS[from]?.includes(to) ?? false;
}

function transition(producer, nextState) {
  if (!producer || typeof producer !== "object") {
    throw new Error("Invalid producer target provided for transition");
  }

  if (!canTransition(producer.state, nextState)) {
    throw new Error(
      `Invalid Producer transition: ${producer.state} -> ${nextState}`
    );
  }

  producer.state = nextState;
  producer.updatedAt = new Date();

  return producer;
}

module.exports = {
  PRODUCER_STATES,
  TRANSITIONS,
  canTransition,
  transition
};

/**
 * MediaSession State Machine
 * Manages states and transition rules for a MediaSession.
 */

const STATES = Object.freeze({
  CREATING: "CREATING",
  ACTIVE: "ACTIVE",
  RECOVERING: "RECOVERING",
  ENDING: "ENDING",
  ENDED: "ENDED"
});

const TRANSITIONS = Object.freeze({
  CREATING: Object.freeze(["ACTIVE", "ENDING"]),
  ACTIVE: Object.freeze(["RECOVERING", "ENDING"]),
  RECOVERING: Object.freeze(["ACTIVE", "ENDING"]),
  ENDING: Object.freeze(["ENDED"]),
  ENDED: Object.freeze([])
});

function canTransition(from, to) {
  if (!from || !to) return false;
  return TRANSITIONS[from]?.includes(to) ?? false;
}

function transition(session, nextState) {
  if (!session || typeof session !== "object") {
    throw new Error("Invalid session target provided for transition");
  }

  if (!canTransition(session.state, nextState)) {
    throw new Error(
      `Invalid MediaSession transition: ${session.state} -> ${nextState}`
    );
  }

  session.state = nextState;
  session.updatedAt = new Date();

  if (nextState === STATES.ENDED) {
    session.endedAt = new Date();
  }

  return session;
}

module.exports = {
  STATES,
  TRANSITIONS,
  canTransition,
  transition
};

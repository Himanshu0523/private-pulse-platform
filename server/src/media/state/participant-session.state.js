/**
 * ParticipantSession State Machine
 * Manages states and transition rules for a ParticipantSession.
 */

const STATES = Object.freeze({
  CONNECTING: "CONNECTING",
  ACTIVE: "ACTIVE",
  TEMPORARILY_DISCONNECTED: "TEMPORARILY_DISCONNECTED",
  RECOVERING: "RECOVERING",
  EXPIRED: "EXPIRED"
});

const TRANSITIONS = Object.freeze({
  CONNECTING: Object.freeze(["ACTIVE", "EXPIRED"]),
  ACTIVE: Object.freeze(["TEMPORARILY_DISCONNECTED", "RECOVERING", "EXPIRED"]),
  TEMPORARILY_DISCONNECTED: Object.freeze(["ACTIVE", "RECOVERING", "EXPIRED"]),
  RECOVERING: Object.freeze(["ACTIVE", "EXPIRED"]),
  EXPIRED: Object.freeze([])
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
      `Invalid ParticipantSession transition: ${session.state} -> ${nextState}`
    );
  }

  session.state = nextState;
  session.updatedAt = new Date();

  if (nextState === STATES.TEMPORARILY_DISCONNECTED) {
    session.disconnectedAt = new Date();
  } else if (nextState === STATES.ACTIVE) {
    session.disconnectedAt = null;
  } else if (nextState === STATES.EXPIRED) {
    session.expiresAt = new Date();
  }

  return session;
}

module.exports = {
  STATES,
  TRANSITIONS,
  canTransition,
  transition
};

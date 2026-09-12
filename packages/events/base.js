const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();

const EVENT_VERSION = '1.0';

/**
 * Standard typed event wrapper for real-time Socket.IO and queue message transport.
 * Facilitates V1.5 to V2 contract sharing with Go services.
 */
const createEvent = (eventType, workspaceId, actorId, payload = {}) => ({
  eventId: uuidv4(),
  eventType,
  version: EVENT_VERSION,
  timestamp: new Date().toISOString(),
  workspaceId: workspaceId ? String(workspaceId) : null,
  actorId: actorId ? String(actorId) : null,
  payload,
});

module.exports = {
  createEvent,
  EVENT_VERSION,
};

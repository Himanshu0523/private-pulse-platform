/**
 * Signaling Message Types
 * Supported realtime media lifecycle and transport/stream operation events.
 */

const MESSAGE_TYPES = Object.freeze({
  ROOM_JOIN: "room:join",
  ROOM_RESUME: "room:resume",
  ROOM_LEAVE: "room:leave",

  MS_CREATE_TRANSPORT: "ms:create-transport",
  MS_CONNECT_TRANSPORT: "ms:connect-transport",

  MS_PRODUCE: "ms:produce",
  MS_CLOSE_PRODUCER: "ms:close-producer",

  MS_CONSUME: "ms:consume",
  MS_RESUME_CONSUMER: "ms:resume-consumer",
  MS_CLOSE_CONSUMER: "ms:close-consumer"
});

function isValidMessageType(type) {
  return Object.values(MESSAGE_TYPES).includes(type);
}

module.exports = {
  MESSAGE_TYPES,
  isValidMessageType
};

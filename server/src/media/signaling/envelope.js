/**
 * Signaling Envelope Factory and Validator
 * Ensures every incoming media signaling request strictly follows the contract.
 */

const { isValidMessageType } = require("./message-types");
const { MEDIA_ERRORS, MediaError } = require("./errors");

function createEnvelope({
  requestId,
  type,
  roomId,
  mediaSessionId = null,
  mediaGeneration = null,
  participantSessionId = null,
  participantGeneration = null,
  payload = {}
}) {
  if (!requestId) {
    throw new MediaError(MEDIA_ERRORS.INVALID_REQUEST, "requestId is required");
  }
  if (!type || !isValidMessageType(type)) {
    throw new MediaError(
      MEDIA_ERRORS.INVALID_REQUEST,
      `Invalid or missing message type: ${type}`
    );
  }
  if (!roomId) {
    throw new MediaError(MEDIA_ERRORS.INVALID_REQUEST, "roomId is required");
  }

  return {
    requestId,
    type,
    roomId,
    mediaSessionId,
    mediaGeneration,
    participantSessionId,
    participantGeneration,
    payload: payload || {}
  };
}

function parseEnvelope(rawRequest) {
  if (!rawRequest || typeof rawRequest !== "object") {
    throw new MediaError(
      MEDIA_ERRORS.INVALID_REQUEST,
      "Request envelope must be an object"
    );
  }

  // Ensure client-supplied userId or socketId fields are removed/ignored if passed in envelope payload
  const {
    requestId,
    type,
    roomId,
    mediaSessionId,
    mediaGeneration,
    participantSessionId,
    participantGeneration,
    payload
  } = rawRequest;

  return createEnvelope({
    requestId,
    type,
    roomId,
    mediaSessionId,
    mediaGeneration,
    participantSessionId,
    participantGeneration,
    payload
  });
}

module.exports = {
  createEnvelope,
  parseEnvelope
};

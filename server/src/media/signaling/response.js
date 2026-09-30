/**
 * Signaling Response Helper
 * Generates standardized success and error responses for socket callbacks.
 */

const { ERROR_ACTIONS } = require("./errors");

function createSuccessResponse(requestId, data = {}) {
  return {
    requestId,
    success: true,
    data,
    error: null
  };
}

function createErrorResponse(requestId, errorCode, message, extraPayload = {}) {
  const action = ERROR_ACTIONS[errorCode] || "REJECT";
  return {
    requestId,
    success: false,
    data: null,
    error: {
      code: errorCode,
      action,
      message: message || errorCode,
      ...extraPayload
    }
  };
}

module.exports = {
  createSuccessResponse,
  createErrorResponse
};

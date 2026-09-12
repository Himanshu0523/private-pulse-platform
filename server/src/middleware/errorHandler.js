const { logger } = require('../utils/logger');

class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_SERVER_ERROR', details = null) {
    super(message);
    this.status = statusCode;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, req, res, next) => {
  const requestId = req.id || req.requestId;
  const userId = req.user?.id || req.user?._id;

  let statusCode = err.status || err.statusCode || 500;
  let errorCode = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'Internal Server Error';
  let details = err.details || null;

  // Mongoose Validation Error
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    message = Object.values(err.errors).map(e => e.message).join(', ');
  }

  // Mongoose Duplicate Key Error (11000)
  if (err.code === 11000) {
    statusCode = 409;
    errorCode = 'RESOURCE_CONFLICT';
    const field = err.keyPattern ? Object.keys(err.keyPattern)[0] : 'field';
    message = `A resource with this ${field} already exists`;
  }

  // JWT Errors
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    errorCode = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    errorCode = 'INVALID_TOKEN';
    message = 'Invalid authentication token';
  }

  // Joi validation error
  if (err.isJoi) {
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    details = err.details?.map(d => d.message) || [];
    message = details.join(', ') || 'Validation error';
  }

  const errorLog = {
    message,
    code: errorCode,
    stack: err.stack,
    requestId,
    userId,
    method: req.method,
    url: req.originalUrl,
  };

  if (!err.isOperational && statusCode >= 500) {
    logger.error(`Unhandled Server Error: ${err.message}`, errorLog);
  } else {
    logger.warn(`Operational Error [${errorCode}]: ${message}`, { requestId, userId, url: req.originalUrl });
  }

  res.status(statusCode).json({
    success: false,
    message,
    error: {
      code: errorCode,
      message,
      ...(details ? { details } : {}),
    },
    requestId,
    timestamp: new Date().toISOString(),
  });
};

module.exports = errorHandler;
module.exports.AppError = AppError;
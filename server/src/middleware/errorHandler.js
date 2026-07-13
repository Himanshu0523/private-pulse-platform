const { logger } = require('../utils/logger');
const requestContext = require('../utils/requestContext');

const errorHandler = (err, req, res, next) => {
  const requestId = req.id || req.requestId;
  const userId = req.user?.id;
  const errorLog = {
    message: err.message,
    stack: err.stack,
    requestId,
    userId,
    method: req.method,
    url: req.originalUrl,
    body: req.body,
    params: req.params,
    query: req.query,
  };
  logger.error(`Error: ${err.message}`, errorLog);

  // Send consistent error response (do not leak internal details)
  const statusCode = err.status || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    requestId,
  });
};

module.exports = errorHandler;
const { logger } = require('../utils/logger');

const loggingMiddleware = (req, res, next) => {
  const start = Date.now();
  const { method, originalUrl, ip } = req;

  // Log request
  logger.info(`Incoming ${method} ${originalUrl}`, { ip });

  // Capture response finish
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    logger.info(`Outgoing ${method} ${originalUrl}`, {
      status: statusCode,
      duration: `${duration}ms`,
    });
  });

  next();
};

module.exports = loggingMiddleware;
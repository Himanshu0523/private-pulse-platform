const { logger } = require('../utils/logger');

const loggingMiddleware = (req, res, next) => {
  const start = Date.now();
  const { method, originalUrl, ip } = req;
  const requestId = req.id || req.requestId || 'unknown';

  // Log incoming request
  logger.info(`HTTP IN --> ${method} ${originalUrl}`, {
    requestId,
    method,
    url: originalUrl,
    ip,
    userAgent: req.headers['user-agent'],
  });

  // Capture response finish
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    const userId = req.user?._id || req.user?.id || 'anonymous';
    const workspaceId = req.workspace?._id || req.headers['x-workspace-id'] || null;

    const meta = {
      requestId,
      method,
      url: originalUrl,
      status: statusCode,
      durationMs: duration,
      userId,
      ...(workspaceId ? { workspaceId } : {}),
    };

    if (statusCode >= 500) {
      logger.error(`HTTP OUT <-- ${method} ${originalUrl} ${statusCode} (${duration}ms)`, meta);
    } else if (statusCode >= 400) {
      logger.warn(`HTTP OUT <-- ${method} ${originalUrl} ${statusCode} (${duration}ms)`, meta);
    } else {
      logger.info(`HTTP OUT <-- ${method} ${originalUrl} ${statusCode} (${duration}ms)`, meta);
    }
  });

  next();
};

module.exports = loggingMiddleware;
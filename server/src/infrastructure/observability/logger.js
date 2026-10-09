const { logger } = require('../../utils/logger');

module.exports = {
  logger,
  info: (msg, meta) => logger.info(msg, meta),
  error: (msg, meta) => logger.error(msg, meta),
  warn: (msg, meta) => logger.warn(msg, meta),
  debug: (msg, meta) => logger.debug(msg, meta),
};

const logger = require('./logger');

exports.instrument = (name, fn) => {
  return async (...args) => {
    const start = Date.now();
    try {
      const result = await fn(...args);
      logger.debug(`[Instrumentation] ${name} executed in ${Date.now() - start}ms`);
      return result;
    } catch (err) {
      logger.error(`[Instrumentation] ${name} failed after ${Date.now() - start}ms:`, err);
      throw err;
    }
  };
};

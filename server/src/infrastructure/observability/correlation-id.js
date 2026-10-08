const requestContext = require('../../utils/requestContext');

exports.getCorrelationId = () => {
  const ctx = requestContext.getStore();
  return ctx?.req?.id || ctx?.requestId || null;
};

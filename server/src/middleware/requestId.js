const { v4: uuidv4 } = require("uuid");

const requestIdMiddleware = (req, res, next) => {
  // Use existing X-Request-ID header or generate new
  const id = req.headers["x-request-id"] || uuidv4();
  req.id = id;
  req.requestId = id;
  res.setHeader("X-Request-ID", id);
  next();
};

module.exports = requestIdMiddleware;

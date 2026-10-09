const crypto = require('crypto');

class Tracing {
  generateTraceId() {
    return crypto.randomBytes(16).toString('hex');
  }

  generateSpanId() {
    return crypto.randomBytes(8).toString('hex');
  }
}

module.exports = new Tracing();

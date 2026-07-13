const logAction = require('../utils/logAction');

const auditMiddleware = async (req, res, next) => {
  // Capture start time for duration
  const start = Date.now();

  // Store original end function to intercept status
  const originalEnd = res.end;

  // Buffer for response body (if you want to log it, but can be omitted for performance)
  let responseBody = null;
  const originalJson = res.json;
  res.json = function (body) {
    responseBody = body;
    return originalJson.call(this, body);
  };

  // Proceed to next middleware
  next();

  // After response finishes, log the action
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { method, originalUrl, ip, user } = req;
    const status = res.statusCode;

    // Determine action type based on route
    let action = 'REQUEST';
    if (method === 'POST' && originalUrl.startsWith('/api/auth/login')) {
      action = 'LOGIN';
    } else if (method === 'POST' && originalUrl.startsWith('/api/auth/register')) {
      action = 'REGISTER';
    } else if (method === 'POST' && originalUrl.startsWith('/api/auth/logout')) {
      action = 'LOGOUT';
    } else if (method === 'PUT' || method === 'PATCH') {
      action = 'UPDATE';
    } else if (method === 'DELETE') {
      action = 'DELETE';
    } else if (method === 'GET') {
      // Only log GETs that are read‑only, skip static assets
      if (!originalUrl.startsWith('/uploads')) {
        action = 'READ';
      }
    }

    // Only log if we have a user (authenticated) or if it's an auth attempt
    if (user || originalUrl.includes('/auth')) {
      logAction(
        user?._id || 'anonymous',
        action,
        req,
        {
          method,
          url: originalUrl,
          status,
          duration: `${duration}ms`,
          ip,
          userAgent: req.headers['user-agent'],
          responseBody: process.env.NODE_ENV === 'development' ? responseBody : undefined,
        },
        status < 400
      );
    }
  });
};

module.exports = auditMiddleware;
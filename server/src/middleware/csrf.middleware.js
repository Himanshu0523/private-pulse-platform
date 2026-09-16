const crypto = require('crypto');

const CSRF_COOKIE_NAME = 'csrfToken';

const getCookieOptions = () => ({
  httpOnly: false, // Must be readable by client JS to set the X-CSRF-Token header
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/',
  maxAge: 24 * 60 * 60 * 1000, // 24 hours
});

/**
 * Ensures every incoming request has a valid CSRF cookie set and header exposed.
 */
const generateCsrfToken = (req, res, next) => {
  let token = req.cookies?.[CSRF_COOKIE_NAME];
  if (!token) {
    token = crypto.randomBytes(32).toString('hex');
    res.cookie(CSRF_COOKIE_NAME, token, getCookieOptions());
  }
  req.csrfToken = token;
  res.setHeader('X-CSRF-Token', token);
  next();
};

/**
 * Validates CSRF token on mutating HTTP methods (POST, PUT, PATCH, DELETE).
 */
const verifyCsrfToken = (req, res, next) => {
  // Safe methods do not mutate state
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Bypass webhooks, health checks, metrics, and public initial auth endpoints
  const path = req.path || req.originalUrl || '';
  if (
    path.startsWith('/api/webhooks') ||
    path.startsWith('/health') ||
    path.startsWith('/metrics') ||
    path === '/' ||
    path.startsWith('/api/csrf-token') ||
    path.startsWith('/api/auth/login') ||
    path.startsWith('/api/auth/register') ||
    path.startsWith('/api/auth/refresh') ||
    path.startsWith('/api/auth/forgot-password') ||
    path.startsWith('/api/auth/reset-password') ||
    path.startsWith('/api/auth/resend-verification') ||
    path.startsWith('/api/auth/passkeys/login-')
  ) {
    return next();
  }

  // Allow bypass in test mode if explicitly configured
  if (process.env.NODE_ENV === 'test' && req.headers['x-bypass-csrf'] === 'true') {
    return next();
  }

  const isBearerAuth = req.headers.authorization && req.headers.authorization.startsWith('Bearer ');
  const headerToken = req.headers['x-csrf-token'] || req.headers['csrf-token'];
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];

  // Pure API clients sending explicit Bearer JWT (browsers cannot forge cross-origin Authorization headers)
  if (isBearerAuth && !cookieToken) {
    return next();
  }

  if (!headerToken || !cookieToken) {
    return res.status(403).json({
      success: false,
      code: 'CSRF_TOKEN_MISSING',
      message: 'CSRF token missing from headers or cookies.',
    });
  }

  // Constant time comparison to prevent timing attacks
  try {
    const headerBuffer = Buffer.from(headerToken);
    const cookieBuffer = Buffer.from(cookieToken);

    if (
      headerBuffer.length !== cookieBuffer.length ||
      !crypto.timingSafeEqual(headerBuffer, cookieBuffer)
    ) {
      return res.status(403).json({
        success: false,
        code: 'CSRF_TOKEN_INVALID',
        message: 'CSRF token validation failed.',
      });
    }
  } catch (err) {
    return res.status(403).json({
      success: false,
      code: 'CSRF_TOKEN_INVALID',
      message: 'CSRF token validation error.',
    });
  }

  next();
};

module.exports = {
  generateCsrfToken,
  verifyCsrfToken,
  CSRF_COOKIE_NAME,
};

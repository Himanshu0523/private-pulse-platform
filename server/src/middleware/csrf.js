const crypto = require('crypto');

// Generate CSRF token and set cookie
const generateCsrfToken = (req, res, next) => {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie('csrfToken', token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });
  req.csrfToken = token;
  next();
};

// Verify CSRF token for non-GET requests
const verifyCsrf = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const tokenFromHeader = req.headers['x-csrf-token'];
  const tokenFromCookie = req.cookies.csrfToken;
  if (!tokenFromHeader || !tokenFromCookie || tokenFromHeader !== tokenFromCookie) {
    return res.status(403).json({ success: false, message: 'CSRF token invalid' });
  }
  next();
};

module.exports = { generateCsrfToken, verifyCsrf };
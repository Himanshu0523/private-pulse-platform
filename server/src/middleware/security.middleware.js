const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { redis } = require('../utils/redis'); // if using Redis store

// Helmet
const securityMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"], // adjust for your frontend
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  frameguard: { action: 'deny' },
});

// CORS – configure based on your frontend URL
const corsOptions = {
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true, // allow cookies
  optionsSuccessStatus: 200,
};
const corsMiddleware = cors(corsOptions);

// Rate limiting – general API
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
  // Use Redis store for distributed rate limiting (optional)
  // store: new RedisStore({ sendCommand: (...args) => redis.call(...args) }),
});

// Stricter rate limit for authentication endpoints (login, register)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // 10 attempts per 15 min
  skipSuccessfulRequests: true,
  message: { success: false, message: 'Too many authentication attempts, please try again later.' },
});

// Rate limit for password reset, etc.
const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  message: { success: false, message: 'Too many reset attempts, try again in an hour.' },
});

module.exports = {
  securityMiddleware,
  corsMiddleware,
  limiter,
  authLimiter,
  resetLimiter,
};
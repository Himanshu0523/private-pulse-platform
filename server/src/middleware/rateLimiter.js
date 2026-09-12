const { rateLimit } = require('express-rate-limit');

const createLimiter = (options) =>
  rateLimit({
    windowMs: options.windowMs,
    limit: options.max || options.limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      success: false,
      message: options.message || 'Too many requests. Please try again later.',
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: options.message || 'Too many requests. Please try again later.',
      },
    },
  });

module.exports = {
  loginLimiter: createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: 'Too many login attempts. Please try again in 15 minutes.',
  }),
  registerLimiter: createLimiter({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: 'Too many registration requests from this IP. Please try again in an hour.',
  }),
  passwordResetLimiter: createLimiter({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: 'Too many password reset attempts. Please try again later.',
  }),
  messageLimiter: createLimiter({
    windowMs: 10 * 1000,
    max: 40,
    message: 'You are sending messages too quickly. Please slow down.',
  }),
  fileLimiter: createLimiter({
    windowMs: 60 * 1000,
    max: 20,
    message: 'File upload rate limit reached. Please wait before uploading more files.',
  }),
  searchLimiter: createLimiter({
    windowMs: 60 * 1000,
    max: 30,
    message: 'Search query rate limit exceeded. Please wait a moment.',
  }),
  aiLimiter: createLimiter({
    windowMs: 60 * 1000,
    max: 15,
    message: 'AI request limit reached. Please wait before asking again.',
  }),
  webhookLimiter: createLimiter({
    windowMs: 60 * 1000,
    max: 120,
    message: 'Webhook rate limit exceeded.',
  }),
  generalLimiter: createLimiter({
    windowMs: 60 * 1000,
    max: 120,
    message: 'Too many requests from this IP.',
  }),
};

const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const express = require('express');

const requestIdMiddleware = require('../middleware/requestId');
const loggingMiddleware = require('../middleware/logging');
const requestContext = require('../utils/requestContext');
const perfTimingMiddleware = require('../middleware/perfTiming');
const { metricsMiddleware } = require('../utils/metrics');
const { generateCsrfToken, verifyCsrfToken } = require('../middleware/csrf.middleware');
const errorHandler = require('../middleware/errorHandler');

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://private-pulse-platform.vercel.app',
  process.env.CLIENT_URL,
].filter(Boolean);

function setupMiddleware(app) {
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const isAllowed =
          allowedOrigins.includes(origin) ||
          /^https:\/\/private-pulse-platform(-.*)?\.vercel\.app$/.test(origin);
        if (isAllowed) {
          callback(null, true);
        } else {
          console.error(`CORS blocked for origin: ${origin}`);
          callback(new Error(`CORS blocked for origin: ${origin}`));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      exposedHeaders: [
        'X-CSRF-Token',
        'x-csrf-token',
        'X-Request-Id',
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-RateLimit-Reset',
        'X-RateLimit-Reset-After',
        'RateLimit-Limit',
        'RateLimit-Remaining',
        'RateLimit-Reset',
        'Retry-After',
      ],
    })
  );

  app.use(requestIdMiddleware);

  app.use((req, res, next) => {
    req.io = req.app.get('io');
    next();
  });

  app.use((req, res, next) => {
    requestContext.run({ req }, next);
  });

  app.use(perfTimingMiddleware);
  app.use(loggingMiddleware);
  app.use(metricsMiddleware);

  app.use(helmet());
  app.use(compression());

  app.use('/api/webhooks', (req, _res, next) => {
    let data = [];
    req.on('data', (chunk) => data.push(chunk));
    req.on('end', () => {
      req.rawBody = Buffer.concat(data);
      next();
    });
    req.on('error', next);
  });

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(generateCsrfToken);
  app.use(verifyCsrfToken);
  app.use(morgan('dev'));
}

module.exports = {
  setupMiddleware,
  errorHandler,
};

const winston = require('winston');
const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();
const requestContext = require('./requestContext');

const requestIdFormat = winston.format((info) => {
  const store = (typeof requestContext.getStore === 'function') ? requestContext.getStore() : null;
  const req = store?.req;
  if (req) {
    info.requestId = req.id || req.requestId;
    info.userId = req.user?.id;
  }
  return info;
});

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    requestIdFormat(),
    winston.format.timestamp({ format: 'ISO' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  defaultMeta: { service: 'chat-service' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ level, message, timestamp, requestId, userId, ...meta }) => {
          const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
          return `${timestamp} [${level}] ${requestId ? `req=${requestId} ` : ''}${userId ? `user=${userId} ` : ''}${message}${metaStr}`;
        })
      ),
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
      format: winston.format.json(),
      maxsize: 10485760, // 10MB
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      format: winston.format.json(),
      maxsize: 10485760,
      maxFiles: 5,
    }),
  ],
});

const createChildLogger = (req) => {
  return logger.child({
    requestId: req.id || req.requestId,
    userId: req.user?.id,
  });
};

module.exports = { logger, createChildLogger };
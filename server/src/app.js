const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require('cookie-parser');
const compression = require('compression');

const {
  authModule,
  chatModule,
  callsModule,
  filesModule,
  aiModule,
  friendsModule,
  workspaceModule,
  knowledgeModule,
  webhooksModule,
  notificationsModule,
} = require('./modules');
const healthRoutes = require('./routes/health.routes');
const keyRoutes = require('./routes/key.routes');

const authMiddleware = require("./middleware/auth.middleware");
const auditMiddleware = require("./middleware/audit.middleware");
const requestContext = require('./utils/requestContext');
const requestIdMiddleware = require('./middleware/requestId');
const loggingMiddleware = require('./middleware/logging');
const errorHandler = require("./middleware/errorHandler");
const { metricsMiddleware, metricsHandler } = require('./utils/metrics');
const { generalLimiter } = require('./middleware/rateLimiter');

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://private-pulse-platform.vercel.app',
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without Origin header (e.g., curl, Postman, mobile apps)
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
    req.io = req.app.get("io");
    next();
});

app.use((req, res, next) => {
    requestContext.run({ req }, next);
});

const perfTimingMiddleware = require('./middleware/perfTiming');

app.use(perfTimingMiddleware);
app.use(loggingMiddleware);
app.use(metricsMiddleware);



app.use(helmet());
app.use(compression());

// ─── Raw Body capture (must run BEFORE express.json) ─────────────────────
// Required for HMAC-SHA256 webhook signature verification.
// Scoped only to /api/webhooks to avoid impacting other routes.
app.use('/api/webhooks', (req, _res, next) => {
  let data = [];
  req.on('data', chunk => data.push(chunk));
  req.on('end', () => {
    req.rawBody = Buffer.concat(data);
    next();
  });
  req.on('error', next);
});

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
const { generateCsrfToken, verifyCsrfToken } = require('./middleware/csrf.middleware');
app.use(generateCsrfToken);
app.use(verifyCsrfToken);
app.use(morgan("dev"));

app.use('/', healthRoutes);
app.use('/api', healthRoutes);
app.get('/metrics', metricsHandler);
app.get('/api/csrf-token', (req, res) => {
  return res.status(200).json({
    success: true,
    csrfToken: req.csrfToken,
  });
});

// Baseline rate limit for all API routes (specific routes apply stricter limits)
app.use('/api', generalLimiter);

app.use("/api/auth", authModule.routes);
app.use('/api/webhooks', webhooksModule.routes);
app.use('/api/integrations', require('./routes/integrationCatalog.routes'));
app.use('/api/docs', require('./routes/docs.routes'));

app.use('/api', authMiddleware, auditMiddleware);

app.use("/api/rooms", callsModule.roomRoutes);
app.use("/api/users", authModule.userRoutes);
app.use('/api/friends', friendsModule.routes);
app.use("/api/calls", callsModule.callRoutes);
app.use(require('./routes/temp'));
app.use("/api/conversations", chatModule.conversationRoutes);
app.use('/api/groups', chatModule.groupRoutes);
app.use('/api/webrtc', callsModule.webrtcRoutes);
app.use('/api/files', filesModule.routes);
app.use('/api/notifications', notificationsModule.notificationRoutes);
app.use('/api/presence', notificationsModule.presenceRoutes);
app.use('/api/keys', keyRoutes);
app.use('/api/ai', aiModule.routes);
app.use('/api/workspaces', workspaceModule.routes);
app.use('/api/workspaces/:workspaceId/integrations', require('./routes/workspaceIntegration.routes'));
app.use('/api/knowledge', knowledgeModule.routes);
app.use('/api/messages/:messageId/thread', chatModule.threadRoutes);
app.use('/api/messages', chatModule.scheduledMessageRoutes);
app.use("/api/messages", chatModule.messageRoutes);
app.use('/api/polls', chatModule.pollRoutes);
app.use('/api/compliance', require('./routes/compliance.routes'));
app.use('/api/search', require('./routes/search.routes'));

// Integration routing rules + event queries + GitHub Auth & Actions + Custom Webhooks (Phases 1-5)
app.use('/api/integrations', require('./routes/integrationRouting.routes'));
app.use('/api/integrations', require('./routes/integrationEvents.routes'));
app.use('/api/integrations', require('./routes/githubAuth.routes'));
app.use('/api/integrations', require('./routes/integrationActions.routes'));
app.use('/api/integrations', require('./routes/customWebhook.routes'));
// Email Bridge management API (Phase 6)
app.use('/api/integrations', require('./routes/emailBridge.routes'));


app.use('/uploads', express.static('uploads'));

app.use(errorHandler);

module.exports = app;
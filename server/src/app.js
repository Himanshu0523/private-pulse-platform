const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require('cookie-parser');
const compression = require('compression');

const authRoutes = require("./routes/auth.routes");
const roomRoutes = require("./routes/room.routes");
const userRoutes = require("./routes/user.routes");
const friendRoutes = require('./routes/friend.routes');
const messageRoutes = require("./routes/message.routes");
const groupsRoutes = require("./routes/group.routes")
const healthRoutes = require('./routes/health.routes');
const conversationRoutes = require('./routes/conversation.routes');
const webrtcRoutes = require('./routes/webrtc.routes');
const fileRoutes = require('./routes/file.routes');
const notificationRoutes = require('./routes/notification.routes');
const presenceRoutes = require('./routes/presence.routes');
const callRoutes = require('./routes/call.routes');
const aiRoutes = require('./routes/ai.routes');
const keyRoutes = require('./routes/key.routes');
const threadRoutes = require('./routes/thread.routes');
const workspaceRoutes = require('./routes/workspace.routes');
const knowledgeRoutes = require('./routes/knowledge.routes');
const pollRoutes = require('./routes/poll.routes');
const webhookRoutes = require('./routes/webhook.routes');

const authMiddleware = require("./middleware/auth.middleware");
const auditMiddleware = require("./middleware/audit.middleware");
const requestContext = require('./utils/requestContext');
const requestIdMiddleware = require('./middleware/requestId');
const loggingMiddleware = require('./middleware/logging');
const errorHandler = require("./middleware/errorHandler");
const { metricsMiddleware, metricsHandler } = require('./utils/metrics');

const app = express();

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
    allowedHeaders: ['Content-Type', 'Authorization'],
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
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("dev"));

app.use('/', healthRoutes);
app.use('/api', healthRoutes);
app.get('/metrics', metricsHandler);

app.use("/api/auth", authRoutes);
app.use('/api/webhooks', webhookRoutes);

app.use('/api', authMiddleware, auditMiddleware);

app.use("/api/rooms", roomRoutes);
app.use("/api/users", userRoutes);
app.use('/api/friends', friendRoutes);
app.use("/api/calls", callRoutes);
app.use(require('./routes/temp'));
app.use("/api/conversations", conversationRoutes);
app.use('/api/groups', groupsRoutes);
app.use('/api/webrtc', webrtcRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/presence', presenceRoutes);
app.use('/api/keys', keyRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/messages/:messageId/thread', threadRoutes);
app.use('/api/messages', require('./routes/scheduledMessage.routes'));
app.use("/api/messages", messageRoutes);
app.use('/api/polls', pollRoutes);

app.use('/uploads', express.static('uploads'));

app.use(errorHandler);

module.exports = app;
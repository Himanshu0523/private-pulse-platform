require("dotenv").config();

// Global catch for unhandled socket & TCP stream resets — MUST be registered at top of entry point
process.on("uncaughtException", (err) => {
  if (err?.code === 'ECONNRESET' || err?.code === 'ETIMEDOUT' || err?.code === 'EPIPE' || err?.syscall === 'read' || err?.syscall === 'write') {
    console.warn('[Process Warning] Handled uncaught TCP ECONNRESET read/write event:', err.message);
    return; // Suppress crash & raw stack trace
  }
  console.error("Uncaught Exception:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  if (reason && (reason.code === 'ECONNRESET' || reason.code === 'EPIPE' || reason.code === 'ETIMEDOUT' || reason.message?.includes('ECONNRESET'))) {
    console.warn('[Process Warning] Handled unhandled Promise ECONNRESET rejection:', reason.message || reason);
    return;
  }
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

const http = require("http");
const { Server } = require("socket.io");
const express = require("express");
const mongoose = require("mongoose");
const { startMessageQueueWorker } = require("./jobs/messageQueue.job");
const { startMessageBufferWorker } = require("./jobs/messageBuffer.job");
const { startIntegrationWorkers } = require("./workers/integrationWorker");

const app = require("./app");
const connectDB = require("./config/db");
const { initRedis, getRedisClient } = require("./config/redis");
const jwtUtils = require("./utils/jwt");
const User = require("./models/User");

const setupChatSocket  = require("./socket/chat.socket");
const registerThreadHandlers = require("./socket/thread.socket");
const mediasoupHandlers = require("./socket/mediasoup.handlers");
const mediasoupManager = require("./mediasoup/manager");
const whiteboardHandlers = require("./socket/whiteboard.handlers");
const setupPresenceSocket = require("./socket/presence.socket");
const callSocket = require("./socket/call.socket");
const workspaceSocket = require("./socket/workspace.socket");

const { registerTranscriptHandlers } = require("./socket/transcript.socket");

const server = http.createServer(app);

// Attach a socket-level error handler to every raw TCP connection.
// Render's health-checker (Go-http-client) sends a probe then abruptly
// closes the socket — without this, Node emits an unhandled ECONNRESET.
server.on('connection', (socket) => {
  socket.on('error', (err) => {
    if (err?.code === 'ECONNRESET' || err?.code === 'EPIPE') return; // benign LB/probe close
    console.warn('[HTTP Socket] Unexpected socket error:', err.message);
  });
});

// Set keepAliveTimeout slightly below Render's load-balancer idle timeout (75s).
// This prevents the LB from closing sockets that Node still considers alive,
// which is what generates the recurring ECONNRESET probe noise.
server.keepAliveTimeout = 65000;  // 65s (LB timeout is ~75s)
server.headersTimeout = 66000;    // must be > keepAliveTimeout

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "https://private-pulse-platform.vercel.app",
  process.env.CLIENT_URL
].filter(Boolean);

const io = new Server(server, {
  connectionStateRecovery: {
    // 3-minute in-memory buffer of room events for state recovery
    maxDisconnectionDuration: 3 * 60 * 1000,
    // Fast-Path: skip middlewares upon instant session recovery handshake
    skipMiddlewares: true,
  },
  cors: {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const isAllowed =
        allowedOrigins.includes(origin) ||
        /^https:\/\/private-pulse-platform(-.*)?\.vercel\.app$/.test(origin);
      if (isAllowed) {
        callback(null, true);
      } else {
        callback(new Error("CORS blocked by Socket.io"));
      }
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    credentials: true,
  },
});

const { setIO } = require("./socket");
setIO(io);

// Start Link Preview Worker (Requires Redis)
if (process.env.DISABLE_REDIS !== "true") {
  require("./worker/linkPreview.worker");
} else {
  console.warn("⚠️ Redis is disabled: Link Preview Worker skipped.");
}

app.set("io", io);

// Database & Redis 
connectDB();

if (process.env.DISABLE_REDIS !== "true") {
  initRedis();
  
  // Integrate Redis Adapter for Socket.IO horizontal scaling
  const { createAdapter } = require("@socket.io/redis-adapter");
  const { getPubClient, getSubClient } = require("./config/redis");
  const pubClient = getPubClient();
  const subClient = getSubClient();

  Promise.all([
    new Promise((res) => { if (pubClient.status === 'ready') return res(); pubClient.once('ready', res); setTimeout(res, 5000); }),
    new Promise((res) => { if (subClient.status === 'ready') return res(); subClient.once('ready', res); setTimeout(res, 5000); }),
  ]).then(() => {
    io.adapter(createAdapter(pubClient, subClient));
    console.log("✅ Socket.IO Redis Adapter initialized successfully");
  }).catch((err) => {
    console.warn("⚠️ Redis Adapter initialization delayed:", err.message || err);
  });
} else {
  console.warn("⚠️ Redis is disabled: Socket.IO running in single-node mode.");
}

const { socketConnectionLimiter } = require("./middleware/rateLimiter");

// 1. Gateway-Tier Socket Connection Throttling (DDoS / Flood Defense)
io.use(socketConnectionLimiter({ windowMs: 60 * 1000, maxConnections: 60 }));

// 2. Fast-Path Socket Authentication 
io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth.token ||
      socket.handshake.headers.authorization?.split(" ")[1];

    if (!token) {
      return next(new Error("Authentication failed"));
    }

    const decoded = jwtUtils.verifyAccessToken(token);
    // Fast-Path: Assign socket.userId immediately from JWT payload
    socket.userId = decoded.id.toString();

    // Async DB user populate with non-blocking fallback
    try {
      const user = await User.findById(decoded.id).select("-password");
      if (user) {
        socket.user = user;
      }
    } catch (dbErr) {
      console.warn("[Socket Auth] Fast-path DB query fallback:", dbErr.message);
    }

    next();
  } catch (err) {
    next(new Error("Invalid token"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.userId;

  // 1. Join personal room
  socket.join(`user:${userId}`);

  // 2. Presence (online, heartbeat, typing, etc.)
  setupPresenceSocket(socket, io);

  // 3. MediaSoup SFU (Handles ALL video/audio calls now)
  mediasoupHandlers(socket, io);

  // 4. Chat & messages
  setupChatSocket(io, socket);

  startMessageQueueWorker(io);

  // 4.5 Thread messages
  registerThreadHandlers(io, socket);

  // 5. Whiteboard
  whiteboardHandlers(socket, io);

  // 6. Call history (start/accept/reject/end)
  callSocket(socket, io);

  // 6.5 WebRTC Mesh Room Signaling
  require("./socket/room.socket")(socket, io);

  // 6.6 AI Live Transcription & Action Items Extraction
  registerTranscriptHandlers(io, socket);

  // 6.7 Workspace scoping
  workspaceSocket(socket, io);

  // 7. Manual room join
  socket.on("join-user-room", () => {
    socket.join(`user:${socket.userId}`);
  });
});

// Start Server
const PORT = process.env.PORT || 5000;

async function startServer() {
  // Initialize mediasoup gracefully — if it fails (e.g. binary incompatible
  // with host kernel/GLIBC), the server still starts without video calling.
  try {
    await mediasoupManager.init();
    console.log("mediasoup worker initialized");
  } catch (error) {
    // Log the full error so we can see the real worker crash reason
    // (missing lib, port bind failure, etc.) — not just "code:1".
    // Set DEBUG=mediasoup* in Render env vars for even more detail.
    console.warn("[MediasoupManager] WARNING: Failed to initialize mediasoup workers.");
    console.warn("[MediasoupManager] Worker exit details:", error.message || error);
    if (error.stack) console.warn("[MediasoupManager] Stack:", error.stack.split('\n').slice(0,4).join(' | '));
    console.warn("[MediasoupManager] TIP: Set DEBUG=mediasoup* env var to see full worker stderr.");
    console.warn("[MediasoupManager] Common causes on Render: missing libatomic1, UDP port range blocked (40000-49999), glibc mismatch.");
    console.warn("[MediasoupManager] Server will start WITHOUT WebRTC video/audio calling support.");
    console.warn("[MediasoupManager] All other features (chat, auth, presence, etc.) remain fully operational.");
  }

  try {
    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      startMessageBufferWorker(3000);
      startCleanupUnverifiedUsersJob();

      // Warm SMTP connection pool in the background so the first signup
      // does NOT pay the full TCP+TLS+AUTH handshake cost (~300-800ms).
      const emailService = require('./services/email.service');
      emailService.getTransporter().catch((e) =>
        console.warn('[Startup] Email pool warm-up notice:', e.message)
      );

      // Start BullMQ integration event workers (GitHub, Sentry, Email, Custom)
      if (process.env.DISABLE_REDIS !== 'true') {
        startIntegrationWorkers(io);
        console.log('✅ Integration event workers started (queues: integration-events, integration-events-high)');
      }
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();

// Graceful Shutdown Handler
const { stopMessageBufferWorker } = require("./jobs/messageBuffer.job");
const { flushMessageBuffer } = require("./services/messageBuffer.service");
const { startCleanupUnverifiedUsersJob, stopCleanupUnverifiedUsersJob } = require("./jobs/cleanupUnverifiedUsers.job");

const gracefulShutdown = async (signal) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  stopMessageBufferWorker();
  stopCleanupUnverifiedUsersJob();
  try {
    const flushed = await flushMessageBuffer();
    if (flushed > 0) console.log(`[Shutdown] Flushed ${flushed} buffered message(s) to MongoDB`);
  } catch (e) {
    console.error("[Shutdown] Error flushing buffer:", e);
  }

  // 1. Stop accepting new HTTP requests
  server.close(async () => {
    console.log("HTTP server closed.");

    try {
      // 2. Close MediaSoup worker
      if (mediasoupManager.worker) {
        await mediasoupManager.worker.close();
        console.log("MediaSoup worker closed.");
      }

      // 3. Close Database connections
      await mongoose.connection.close(false);
      console.log("MongoDB connection closed.");

      // 4. Close Redis clients cleanly
      const pubClient = getPubClient();
      const subClient = getSubClient();
      if (pubClient) await pubClient.quit();
      if (subClient) await subClient.quit();
      console.log("Redis connections closed.");

      console.log("Graceful shutdown complete.");
      process.exit(0);
    } catch (err) {
      console.error("Error during graceful shutdown:", err);
      process.exit(1);
    }
  });

  // Force close server after 10 seconds if connections hang
  setTimeout(() => {
    console.error("Could not close connections in time, forcefully shutting down");
    process.exit(1);
  }, 10000);
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

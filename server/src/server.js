require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const express = require("express");

const app = require("./app");
const connectDB = require("./config/db");
const { initRedis } = require("./config/redis");
const jwtUtils = require("./utils/jwt");
const User = require("./models/User");

const setupChatSocket  = require("./socket/chat.socket");
const signaling = require("./services/signaling");
const mediasoupHandlers = require("./socket/mediasoup.handlers");
const mediasoupManager = require("./mediasoup/manager");
const whiteboardHandlers = require("./socket/whiteboard.handlers");
const setupPresenceSocket = require("./socket/presence.socket");
const callSocket = require("./socket/call.socket");

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [
      process.env.CLIENT_URL || "http://localhost:5173",
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:5174",
      "http://127.0.0.1:5174"
    ],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

app.set("io", io);

//  Database & Redis 
connectDB();
initRedis();

//  Socket Authentication 
io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth.token ||
      socket.handshake.headers.authorization?.split(" ")[1];

    if (!token) {
      return next(new Error("Authentication failed"));
    }

    const decoded = jwtUtils.verifyAccessToken(token);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return next(new Error("User not found"));
    }

    socket.user = user;
    socket.userId = user._id.toString();
    next();
  } catch (err) {
    next(new Error("Invalid token"));
  }
});

// Socket event handlers
require('./services/socketHandler')(io);

//  Socket Event Handlers
io.on("connection", (socket) => {
  const userId = socket.userId;

  // 1. Join personal room
  socket.join(`user:${userId}`);

  // 2. Presence (online, heartbeat, typing, etc.)
  setupPresenceSocket(socket, io);

  // 3. WebRTC signaling (1-to-1)
  signaling(io, socket);

  // 4. mediasoup SFU
  mediasoupHandlers(socket, io);

  // 5. Chat & messages
  setupChatSocket(io, socket);

  // 6. Whiteboard
  whiteboardHandlers(socket, io);

  // 7. Call history (start/accept/reject/end)
  callSocket(socket, io);

  // 8. Manual room join (optional)
  socket.on("join-user-room", () => {
    socket.join(`user:${socket.userId}`);
  });
});

//  Start Server
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await mediasoupManager.init();
    console.log("mediasoup worker initialized");

    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();

//  Graceful Shutdown ----------
process.on("SIGINT", async () => {
  console.log("Shutting down gracefully...");
  await mediasoupManager.worker?.close();
  server.close(() => {
    console.log("Server closed");
    process.exit(0);
  });
});

//  Unhandled Rejections & Exceptions ----------
process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection:", err);
  // Optionally log with Winston
  const { logger } = require("./utils/logger");
  logger.error("Unhandled Rejection:", err);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  const { logger } = require("./utils/logger");
  logger.error("Uncaught Exception:", err);
  process.exit(1);
});
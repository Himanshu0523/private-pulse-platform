const { redis, pub, sub } = require('../utils/redis');

// Active call rooms: { roomId: { participants: Set, offer: ... } }
const activeCalls = new Map();

const setupSignalingSocket = (io) => {
  io.on('connection', (socket) => {
    const userId = socket.userId;

    
    // Join a call room
    socket.on('joinRoom', async ({ roomId, roomType }) => {
      // roomId can be conversationId or a custom call ID
      // Verify user is part of the conversation (if using conversationId)
      // For simplicity, we'll allow any room.
      socket.join(roomId);
      socket.callRoom = roomId; // store room for later use

      // Add user to active call participants
      if (!activeCalls.has(roomId)) {
        activeCalls.set(roomId, { participants: new Set() });
      }
      activeCalls.get(roomId).participants.add(userId);

      // Notify others in room that a user joined
      socket.to(roomId).emit('userJoined', { userId, socketId: socket.id });

      // Send list of existing participants to the new user
      const participants = Array.from(activeCalls.get(roomId).participants);
      socket.emit('participants', { participants });
    });

    // Leave a call room
    socket.on('leaveRoom', ({ roomId }) => {
      socket.leave(roomId);
      if (activeCalls.has(roomId)) {
        activeCalls.get(roomId).participants.delete(userId);
        if (activeCalls.get(roomId).participants.size === 0) {
          activeCalls.delete(roomId);
        }
      }
      socket.to(roomId).emit('userLeft', { userId });
    });

    // WebRTC Offer (from caller to all others or a specific target)
    socket.on('offer', ({ roomId, targetUserId, offer }) => {
      // For 1-to-1: targetUserId provided; for group: broadcast to all in room except sender
      if (targetUserId) {
        const targetSocket = getSocketId(targetUserId);
        if (targetSocket) {
          io.to(targetSocket).emit('offer', { userId, offer });
        } else {
          // Possibly store offline offer? Not needed for real-time calls.
          socket.emit('error', { message: 'User is offline' });
        }
      } else {
        // Broadcast to room (group call)
        socket.to(roomId).emit('offer', { userId, offer });
      }
    });

    // WebRTC Answer (from callee to caller)
    socket.on('answer', ({ roomId, targetUserId, answer }) => {
      const targetSocket = getSocketId(targetUserId);
      if (targetSocket) {
        io.to(targetSocket).emit('answer', { userId, answer });
      }
    });

    // ICE Candidate exchange
    socket.on('iceCandidate', ({ roomId, targetUserId, candidate }) => {
      if (targetUserId) {
        const targetSocket = getSocketId(targetUserId);
        if (targetSocket) {
          io.to(targetSocket).emit('iceCandidate', { userId, candidate });
        }
      } else {
        // Broadcast to room
        socket.to(roomId).emit('iceCandidate', { userId, candidate });
      }
    });

    // Handle disconnection: if user was in a call, notify others
    socket.on('disconnect', () => {
      // Cleanup active call rooms
      for (const [roomId, data] of activeCalls.entries()) {
        if (data.participants.has(userId)) {
          data.participants.delete(userId);
          if (data.participants.size === 0) {
            activeCalls.delete(roomId);
          } else {
            // Notify others that user left
            io.to(roomId).emit('userLeft', { userId });
          }
        }
      }
    });

    // Helper: get socket id for a user (if online) - need to maintain mapping
    // We can use the activeUsers map from chat.socket.js, or use Redis.
    const getSocketId = (userId) => {
      // This should be imported from chat.socket.js or a shared map
      // We'll assume we have a global activeUsers Map.
      return activeUsers.get(userId);
    };
  });
};

module.exports = setupSignalingSocket;
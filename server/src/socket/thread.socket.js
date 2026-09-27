const ThreadService = require('../services/thread.service');
const Message = require('../models/Message');
const NotificationService = require('../services/notification.service');
const { consumeRateLimit } = require('../services/rateLimiter.service');


module.exports = (io, socket) => {
  // Join a thread room (to receive real‑time updates)
  socket.on('thread:join', async ({ threadId }) => {
    if (!threadId) return;
    // Validate the thread exists and user has access
    try {
      const rootMessage = await Message.findById(threadId)
        .select('conversation')
        .populate('conversation', 'participants');
      if (!rootMessage) return;

      const userId = socket.user.id;
      const isParticipant = rootMessage.conversation.participants.some(
        p => p.user.toString() === userId.toString()
      );
      if (!isParticipant) return;

      const roomName = `thread:${threadId}`;
      socket.join(roomName);
      console.log(`User ${userId} joined room ${roomName}`);
    } catch (err) {
      console.error('thread:join error', err);
    }
  });

  // Leave a thread room
  socket.on('thread:leave', ({ threadId }) => {
    if (threadId) {
      socket.leave(`thread:${threadId}`);
    }
  });

  // Send a new reply in a thread 
  socket.on('thread:reply', async (data, callback) => {
    try {
      const {
        threadId,
        text,
        fileUrl,
        fileMeta,
        mentions,
        parentMessageId,
      } = data;
      const senderId = socket.user.id;
      
      // Sliding Window Throttling (40 messages per 10s per user)
      const rateLimit = await consumeRateLimit({
        prefix: 'rl:socket:msg',
        identifier: senderId,
        windowMs: 10 * 1000,
        maxTokens: 40,
      });

      if (!rateLimit.allowed) {
        const errorPayload = {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'You are sending messages too quickly. Please slow down.',
          retryAfter: rateLimit.resetSeconds,
        };
        if (typeof callback === 'function') {
          return callback({ error: errorPayload });
        }
        socket.emit('chat:error', errorPayload);
        return;
      }

      // Use existing service to create reply
      const reply = await ThreadService.createReply({
        rootMessageId: threadId,
        senderId,
        text,
        fileUrl,
        fileMeta,
        mentions,
        parentMessageId,
      });

      // Broadcast the new reply to everyone in the thread room (including sender)
      io.to(`thread:${threadId}`).emit('thread:newReply', reply);

      // Update reply count on the root message for everyone in the conversation
      const rootMessage = await Message.findById(threadId).select('conversation replyCount lastReplyAt');
      io.to(`conversation:${rootMessage.conversation}`).emit('thread:updateCount', {
        threadId: threadId,
        replyCount: rootMessage.replyCount,
        lastReplyAt: rootMessage.lastReplyAt,
      });

      // Acknowledge back to sender
      if (callback) callback({ success: true, data: reply });
    } catch (err) {
      console.error('thread:reply error', err);
      if (callback) callback({ success: false, error: err.message });
    }
  });

  // Typing indicator inside a thread
  socket.on('thread:typing', ({ threadId, isTyping }) => {
    if (!threadId) return;
    const roomName = `thread:${threadId}`;
    socket.to(roomName).emit('thread:typing', {
      userId: socket.user.id,
      displayName: socket.user.displayName,
      isTyping,
    });
  });

  // Mark all replies in a thread as read
  socket.on('thread:read', async ({ threadId }) => {
    if (!threadId) return;
    try {
      const userId = socket.user.id;
      const result = await ThreadService.markThreadRead(threadId, userId);
      if (result.modifiedCount > 0) {
        // Notify other participants that this user has read the thread
        io.to(`thread:${threadId}`).emit('thread:readUpdated', {
          threadId,
          userId,
        });
      }
    } catch (err) {
      console.error('thread:read error', err);
    }
  });
};
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const { pub, sub } = require('../utils/redis');
const notificationService = require('../services/notification.service');
const presenceService = require('../services/presence.service');
const mongoose = require('mongoose');

// --- Global State ---
const activeUsers = new Map(); // userId -> socketId
const callRooms = new Map();   // conversationId -> Set(userId)
let redisListenerAttached = false;

/**
 * 1. Redis Listener (Registered Once)
 * Listens on user-specific channels and forwards to the correct socket.
 */
const attachRedisListener = (io) => {
  if (redisListenerAttached) return;
  redisListenerAttached = true;

  sub.on('message', (channel, message) => {
    if (!channel.startsWith('user:')) return;
    const userId = channel.split(':')[1];
    const socketId = activeUsers.get(userId);
    if (!socketId) return;

    try {
      const { event, payload } = JSON.parse(message);
      io.to(socketId).emit(event, payload);
    } catch (err) {
      console.error('Redis message parse error:', err);
    }
  });
};

/**
 * 2. Helper: Extract mentions from message content
 */
const extractMentions = (content) => {
  // Find @username patterns (assuming usernames are alphanumeric + underscores)
  const matches = content.match(/@(\w+)/g);
  if (!matches) return [];
  return matches.map(m => m.slice(1));
};

/**
 * 3. Setup Chat Socket
 */
const setupChatSocket = async (io, socket) => {
  // Attach Redis listener once
  attachRedisListener(io);

  const userId = socket.userId;
  if (!userId) return;

    // --- Presence ---
    activeUsers.set(userId, socket.id);
    await User.findByIdAndUpdate(userId, { status: 'online', lastSeen: new Date() });
    await sub.subscribe(`user:${userId}`);

    // Join personal room for notifications
    socket.join(`user:${userId}`);

    // --- CHAT LOGIC ---

    socket.on('join-chat', async (conversationId) => {
      try {
        const conv = await Conversation.findById(conversationId);
        if (!conv || !conv.participants.some(id => id.toString() === userId)) {
          socket.emit('error', { message: 'Not authorized to join this chat.' });
          return;
        }
        socket.join(conversationId);
      } catch (err) {
        console.error('join-chat error:', err);
      }
    });

    socket.on('leave-chat', (conversationId) => {
      socket.leave(conversationId);
    });

    socket.on('sendMessage', async ({ conversationId, content, replyTo }) => {
      try {
        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.participants.some(id => id.toString() === userId)) {
          socket.emit('error', { message: 'Not authorized to send messages here.' });
          return;
        }

        // Create message
        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          content,
          replyTo: replyTo || null,
        });
        await message.populate('sender', 'displayName email avatar');

        // Update conversation
        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message._id,
          lastMessageAt: new Date(),
        });

        // Broadcast to conversation room
        io.to(conversationId).emit('receiveMessage', message);
        socket.emit('messageSent', { messageId: message._id, status: 'sent' });

        // --- Notify participants and handle mentions ---
        const participants = conversation.participants.map(id => id.toString());
        const senderId = userId.toString();

        // Send real-time notifications to all other participants via Redis
        for (const pId of participants) {
          if (pId === senderId) continue;
          await pub.publish(`user:${pId}`, JSON.stringify({
            event: 'receiveMessage',
            payload: message,
          }));
        }

        // --- Create notifications for new messages and mentions ---
        for (const pId of participants) {
          if (pId === senderId) continue;
          await notificationService.createNotification({
            recipient: pId,
            type: 'new_message',
            referenceId: message._id,
            from: userId,
            conversation: conversationId,
            payload: {
              snippet: content.length > 100 ? content.substring(0, 100) + '...' : content,
              messageId: message._id,
            },
            io, // Will emit via socket (but we already sent via Redis for cross-server)
          });
        }

        // --- Handle mentions ---
        const mentionedUsernames = extractMentions(content);
        if (mentionedUsernames.length > 0) {
          // Find mentioned users by displayName (case-insensitive)
          const mentionedUsers = await User.find({
            displayName: { $in: mentionedUsernames.map(name => new RegExp('^' + name + '$', 'i')) },
          });
          const mentionedIds = mentionedUsers.map(u => u._id.toString());
          for (const uid of mentionedIds) {
            if (uid === senderId) continue;
            // Check if user is in conversation
            if (!participants.includes(uid)) continue;
            await notificationService.createNotification({
              recipient: uid,
              type: 'mention',
              referenceId: message._id,
              from: userId,
              conversation: conversationId,
              payload: {
                snippet: content,
                messageId: message._id,
              },
              io,
            });
          }
        }

      } catch (err) {
        console.error('sendMessage error:', err);
        socket.emit('error', { message: 'Failed to send message.' });
      }
    });

    // Delivery receipts
    socket.on('messageDelivered', async ({ messageId }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg) return;
        if (msg.sender.toString() !== userId) {
          msg.status = 'delivered';
          msg.deliveredAt = new Date();
          await msg.save();
          // Notify sender via Redis
          await pub.publish(`user:${msg.sender}`, JSON.stringify({
            event: 'messageDelivered',
            payload: { messageId: msg._id },
          }));
        }
      } catch (err) { console.error('messageDelivered error:', err); }
    });

    socket.on('messageSeen', async ({ messageId }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg) return;
        if (msg.sender.toString() !== userId) {
          msg.status = 'read';
          msg.readAt = new Date();
          await msg.save();
          // Notify sender via Redis
          await pub.publish(`user:${msg.sender}`, JSON.stringify({
            event: 'messageSeen',
            payload: { messageId: msg._id },
          }));
        }
      } catch (err) { console.error('messageSeen error:', err); }
    });

    // Typing indicators
    socket.on('typing', ({ conversationId }) => {
      socket.to(conversationId).emit('typing', { userId, conversationId });
    });

    socket.on('stopTyping', ({ conversationId }) => {
      socket.to(conversationId).emit('stopTyping', { userId, conversationId });
    });

    // --- WEBRTC SIGNALING ---

    socket.on('joinCall', async ({ conversationId }) => {
      try {
        const conv = await Conversation.findById(conversationId);
        if (!conv || !conv.participants.some(id => id.toString() === userId)) {
          socket.emit('error', { message: 'Not authorized to join this call.' });
          return;
        }

        socket.join(`call:${conversationId}`);
        if (!callRooms.has(conversationId)) callRooms.set(conversationId, new Set());
        callRooms.get(conversationId).add(userId);

        const userInfo = await User.findById(userId).select('displayName email avatar');
        socket.to(`call:${conversationId}`).emit('userJoined', { userId, user: userInfo });

        // Send existing participants list to the joining user
        const existing = Array.from(callRooms.get(conversationId)).filter(id => id !== userId);
        socket.emit('callParticipants', { participants: existing });
      } catch (err) { console.error('joinCall error:', err); }
    });

    socket.on('leaveCall', ({ conversationId }) => {
      socket.leave(`call:${conversationId}`);
      if (callRooms.has(conversationId)) {
        callRooms.get(conversationId).delete(userId);
        if (callRooms.get(conversationId).size === 0) callRooms.delete(conversationId);
      }
      socket.to(`call:${conversationId}`).emit('userLeft', { userId });
    });

    // Signaling relays (Offer, Answer, ICE)
    socket.on('offer', ({ conversationId, offer, targetUserId }) => {
      if (targetUserId) {
        const targetSocketId = activeUsers.get(targetUserId);
        if (targetSocketId) {
          io.to(targetSocketId).emit('offer', { from: userId, offer });
        }
      } else {
        socket.to(`call:${conversationId}`).emit('offer', { from: userId, offer });
      }
    });

    socket.on('answer', ({ conversationId, answer, targetUserId }) => {
      if (targetUserId) {
        const targetSocketId = activeUsers.get(targetUserId);
        if (targetSocketId) {
          io.to(targetSocketId).emit('answer', { from: userId, answer });
        }
      } else {
        socket.to(`call:${conversationId}`).emit('answer', { from: userId, answer });
      }
    });

    socket.on('iceCandidate', ({ conversationId, candidate, targetUserId }) => {
      if (targetUserId) {
        const targetSocketId = activeUsers.get(targetUserId);
        if (targetSocketId) {
          io.to(targetSocketId).emit('iceCandidate', { from: userId, candidate });
        }
      } else {
        socket.to(`call:${conversationId}`).emit('iceCandidate', { from: userId, candidate });
      }
    });

    // Media control events (mute, video toggle, camera switch)
    socket.on('audioMute', ({ conversationId, muted }) => {
      socket.to(`call:${conversationId}`).emit('userAudioMute', { userId, muted });
    });

    socket.on('videoMute', ({ conversationId, muted }) => {
      socket.to(`call:${conversationId}`).emit('userVideoMute', { userId, muted });
    });

    socket.on('videoToggle', ({ conversationId, enabled }) => {
      socket.to(`call:${conversationId}`).emit('userVideoToggle', { userId, enabled });
    });

    socket.on('cameraSwitched', ({ conversationId, deviceId }) => {
      socket.to(`call:${conversationId}`).emit('userCameraSwitched', { userId, deviceId });
    });

    // --- CLEANUP on DISCONNECT ---
    // socket.on('disconnect', async () => {
    //   activeUsers.delete(userId);
    //   await User.findByIdAndUpdate(userId, { status: 'offline', lastSeen: new Date() });
    //   await sub.unsubscribe(`user:${userId}`);

    //   // Leave all call rooms and notify
    //   for (const [conversationId, participants] of callRooms) {
    //     if (participants.has(userId)) {
    //       participants.delete(userId);
    //       io.to(`call:${conversationId}`).emit('userLeft', { userId });
    //       if (participants.size === 0) callRooms.delete(conversationId);
    //     }
    //   }
    // });

    socket.on('disconnect', async () => {
      try {
        // 1. Basic user cleanup
        if (userId) {
          activeUsers.delete(userId);
          await User.findByIdAndUpdate(userId, { status: 'offline', lastSeen: new Date() }).catch(err => 
            console.error('Failed to update status on disconnect:', err)
          );

          // 2. Redis cleanup with error handling
          try {
            await sub.unsubscribe(`user:${userId}`);
          } catch (redisErr) {
            console.error(`Failed to unsubscribe from user:${userId}:`, redisErr);
          }
        }

        // 3. Leave all call rooms and notify
        for (const [conversationId, participants] of callRooms) {
          if (participants.has(userId)) {
            participants.delete(userId);
            io.to(`call:${conversationId}`).emit('userLeft', { userId });
            
            if (participants.size === 0) {
              callRooms.delete(conversationId);
            }
          }
        }
      } catch (err) {
        // Catch-all for any unexpected errors during disconnect
        console.error('Error during disconnect process:', err);
      }
    });
};

module.exports = setupChatSocket;
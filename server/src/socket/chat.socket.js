const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const { pub, sub } = require('../utils/redis');
const notificationService = require('../services/notification.service');

// --- Global State ---
const activeUsers = new Map(); // userId -> Set<socketId>
const callRooms = new Map();   // conversationId -> Set(userId)
let redisListenerAttached = false;

const attachRedisListener = (io) => {
  if (redisListenerAttached) return;
  redisListenerAttached = true;

  sub.on('message', (channel, message) => {
    if (!channel.startsWith('user:')) return;
    const userId = channel.split(':')[1];
    
    const userSockets = activeUsers.get(userId);
    if (!userSockets) return;

    try {
      const { event, payload } = JSON.parse(message);
      // Emit to ALL open tabs/devices for this user
      userSockets.forEach(socketId => {
        io.to(socketId).emit(event, payload);
      });
    } catch (err) {
      console.error('Redis message parse error:', err);
    }
  });
};

const extractMentions = (content) => {
  if (!content || typeof content !== 'string') return [];
  const matches = content.match(/@(\w+)/g);
  if (!matches) return [];
  return matches.map(m => m.slice(1));
};

const setupChatSocket = async (io, socket) => {
  attachRedisListener(io);

  const userId = socket.userId;
  if (!userId) return;

    // --- Presence ---
    let userSockets = activeUsers.get(userId);
    if (!userSockets) {
      userSockets = new Set();
      activeUsers.set(userId, userSockets);
      await sub.subscribe(`user:${userId}`);
      await User.findByIdAndUpdate(userId, { status: 'online', lastSeen: new Date() }).catch(console.error);
    }
    userSockets.add(socket.id);

    socket.join(`user:${userId}`);

    // --- CHAT LOGIC ---
    socket.on("join-chat", async (conversationId) => {
      try {
        const conv = await Conversation.findById(conversationId);
    
        if (!conv || !conv.participants.some(p => p.user.toString() === userId)) {
          socket.emit("chat:error", { message: "Not authorized to join this chat." });
          return;
        }
        socket.join(conversationId);
      } catch (err) {
        console.error("join-chat error:", err);
      }
    });

    socket.on("leave-chat", (conversationId) => {
      socket.leave(conversationId);
    });

    socket.on('sendMessage', async ({ conversationId, content, text: msgText, replyTo }) => {
      try {
        // Support both `content` and `text` from the client for flexibility
        const messageText = msgText || content || '';

        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.participants.some(p => p.user.toString() === userId)) {
          socket.emit('chat:error', { message: 'Not authorized to send messages here.' });
          return;
        }

        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          text: messageText,
          type: 'text',
          replyTo: replyTo || null,
        });
        await message.populate('sender', 'displayName email avatar');

        // Update conversation's embedded lastMessage object (matches schema)
        conversation.lastMessage = {
          text: messageText.length > 100 ? messageText.substring(0, 100) + '...' : messageText,
          sender: userId,
          createdAt: message.createdAt,
        };
        await conversation.save();

        // Broadcast to all users in this conversation room
        io.to(conversationId).emit('receiveMessage', message);
        socket.emit('messageSent', { messageId: message._id, status: 'sent' });

        const participants = conversation.participants.map(p => p.user.toString());
        const senderId = userId.toString();

        const deliveryPromises = participants
          .filter(pId => pId !== senderId)
          .map(async (pId) => {
            // 1. Publish to Redis for cross-process delivery
            await pub.publish(`user:${pId}`, JSON.stringify({
              event: 'receiveMessage',
              payload: message,
            }));
            
            // 2. Create Notification
            await notificationService.createNotification({
              recipient: pId,
              type: 'new_message',
              referenceId: message._id,
              from: userId,
              conversation: conversationId,
              payload: {
                snippet: messageText.length > 100 ? messageText.substring(0, 100) + '...' : messageText,
                messageId: message._id,
              },
              io, 
            });
          });

        await Promise.all(deliveryPromises);

        // --- Handle mentions ---
        const mentionedUsernames = extractMentions(messageText);
        if (mentionedUsernames.length > 0) {
          const mentionedUsers = await User.find({
            displayName: { $in: mentionedUsernames.map(name => new RegExp('^' + name + '$', 'i')) },
          });
          
          const mentionPromises = mentionedUsers
            .map(u => u._id.toString())
            .filter(uid => uid !== senderId && participants.includes(uid))
            .map(uid => notificationService.createNotification({
              recipient: uid,
              type: 'mention',
              referenceId: message._id,
              from: userId,
              conversation: conversationId,
              payload: { snippet: messageText, messageId: message._id },
              io,
            }));

          await Promise.all(mentionPromises);
        }

      } catch (err) {
        console.error('sendMessage error:', err);
        socket.emit('chat:error', { message: 'Failed to send message.' });
      }
    });

    socket.on('messageDelivered', async ({ messageId }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg || msg.sender.toString() === userId) return;
        
        msg.status = 'delivered';
        msg.deliveredAt = new Date();
        await msg.save();
        
        await pub.publish(`user:${msg.sender}`, JSON.stringify({
          event: 'messageDelivered',
          payload: { messageId: msg._id },
        }));
      } catch (err) { console.error('messageDelivered error:', err); }
    });

    socket.on('messageSeen', async ({ messageId }) => {
      try {
        const msg = await Message.findById(messageId);
        if (!msg || msg.sender.toString() === userId) return;
        
        msg.status = 'read';
        msg.readAt = new Date();
        await msg.save();
        
        await pub.publish(`user:${msg.sender}`, JSON.stringify({
          event: 'messageSeen',
          payload: { messageId: msg._id },
        }));
      } catch (err) { console.error('messageSeen error:', err); }
    });

    socket.on('typing', ({ conversationId }) => {
      socket.to(conversationId).emit('typing', { userId, conversationId });
    });

    socket.on('stopTyping', ({ conversationId }) => {
      socket.to(conversationId).emit('stopTyping', { userId, conversationId });
    });

    // --- CALL UI CONTROLS ---
    socket.on('joinCall', async ({ conversationId }) => {
      try {
        const conv = await Conversation.findById(conversationId);
        if (!conv || !conv.participants.some(p => p.user.toString() === userId)) {
          socket.emit('chat:error', { message: 'Not authorized to join this call.' });
          return;
        }

        socket.join(`call:${conversationId}`);
        if (!callRooms.has(conversationId)) callRooms.set(conversationId, new Set());
        callRooms.get(conversationId).add(userId);

        const userInfo = await User.findById(userId).select('displayName email avatar');
        socket.to(`call:${conversationId}`).emit('userJoined', { userId, user: userInfo });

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

    socket.on('audioMute', ({ conversationId, muted }) => socket.to(`call:${conversationId}`).emit('userAudioMute', { userId, muted }));
    socket.on('videoMute', ({ conversationId, muted }) => socket.to(`call:${conversationId}`).emit('userVideoMute', { userId, muted }));
    socket.on('videoToggle', ({ conversationId, enabled }) => socket.to(`call:${conversationId}`).emit('userVideoToggle', { userId, enabled }));
    socket.on('cameraSwitched', ({ conversationId, deviceId }) => socket.to(`call:${conversationId}`).emit('userCameraSwitched', { userId, deviceId }));

    // --- CLEANUP ---
    socket.on('disconnect', async () => {
      try {
        // Only unsubscribe from Redis when ALL tabs for this user are closed
        if (userId) {
          const sockets = activeUsers.get(userId);
          if (sockets) {
            sockets.delete(socket.id);
            
            if (sockets.size === 0) {
              activeUsers.delete(userId);
              await User.findByIdAndUpdate(userId, { status: 'offline', lastSeen: new Date() }).catch(err => console.error(err));
              
              try {
                await sub.unsubscribe(`user:${userId}`);
              } catch (redisErr) {
                console.error(`Failed to unsubscribe from user:${userId}:`, redisErr);
              }
            }
          }
        }

        for (const [conversationId, participants] of callRooms) {
          if (participants.has(userId)) {
            participants.delete(userId);
            io.to(`call:${conversationId}`).emit('userLeft', { userId });
            if (participants.size === 0) callRooms.delete(conversationId);
          }
        }
      } catch (err) {
        console.error('Error during disconnect process:', err);
      }
    });
};

module.exports = setupChatSocket;
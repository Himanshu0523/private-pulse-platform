const mongoose = require('mongoose');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const Poll = require('../models/Poll');
const notificationService = require('../services/notification.service');
const messageBufferService = require('../services/messageBuffer.service');
const { redis } = require('../utils/redis');
const { validateEncryptedPayloadObject } = require('../middleware/e2e.middleware');
const { extractUrls } = require('../utils/urlExtractor');
const { enqueueOrProcessPreview } = require('../queues/linkPreview.queue');
const { consumeRateLimit } = require('../services/rateLimiter.service');

// --- Global State ---
const callRooms = new Map();   // conversationId -> Set(userId)

const extractMentions = (content) => {
  if (!content || typeof content !== 'string') return [];
  const matches = content.match(/@(\w+)/g);
  if (!matches) return [];
  return matches.map(m => m.slice(1));
};

const setupChatSocket = async (io, socket) => {
  const userId = socket.userId;
  if (!userId) return;

  // --- Presence ---
  try {
    const activeSockets = await io.in(`user:${userId}`).fetchSockets();
    if (activeSockets.length <= 1) {
      await User.findByIdAndUpdate(userId, { status: 'online', lastSeen: new Date() }).catch(console.error);
    }
  } catch (err) {
    console.error('Error checking active sockets on connect:', err);
  }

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

  // ---------------------------
  //   MODIFIED sendMessage HANDLER (E2EE‑ready)
  // ---------------------------
  socket.on('sendMessage', async ({ 
    conversationId, 
    content, 
    text: msgText, 
    type,
    poll,
    pollId,
    fileUrl,
    fileMeta,
    replyTo,
    preview,
    tempId,        // Client-generated temp ID for optimistic UI reconciliation
    clientMessageId, // Client-generated UUIDv4 for deduplication gate
    // E2EE fields
    isEncrypted,
    ciphertext,
    encryptedKey,
    iv,
    keyIv,
    algorithm,
    keyVersion,
    senderPublicKeyJwk 
  }) => {
    try {
      const dedupId = clientMessageId || tempId;
      if (dedupId) {
        try {
          const isNew = await redis.set(`msg:id:${dedupId}`, '1', 'EX', 60, 'NX');
          if (!isNew) {
            console.warn(`[Deduplication Gate] Duplicate socket message discarded: ${dedupId}`);
            socket.emit('messageSent', { tempId: tempId || null, clientMessageId: dedupId, status: 'duplicate_acknowledged' });
            return;
          }
        } catch (dedupErr) {
          console.error('[Deduplication Gate] Redis check failed:', dedupErr.message);
        }
      }

      // Sliding Window Throttling (40 messages per 10s per user)
      const rateLimit = await consumeRateLimit({
        prefix: 'rl:socket:msg',
        identifier: userId,
        windowMs: 10 * 1000,
        maxTokens: 40,
      });

      if (!rateLimit.allowed) {
        socket.emit('chat:error', {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'You are sending messages too quickly. Please slow down.',
          retryAfter: rateLimit.resetSeconds,
        });
        return;
      }

      const messageText = msgText || content || '';

      const conversation = await Conversation.findById(conversationId);
      if (!conversation || !conversation.participants.some(p => p.user.toString() === userId)) {
        socket.emit('chat:error', { message: 'Not authorized to send messages here.' });
        return;
      }

      const isEnc = isEncrypted === true || isEncrypted === 'true';

      // If the conversation requires encryption, the client MUST send encrypted data
      if (conversation.isEncrypted && !isEnc) {
        socket.emit('chat:error', { message: 'This conversation requires end-to-end encryption.' });
        return;
      }

      // Validate encrypted payload if present
      if (isEnc) {
        validateEncryptedPayloadObject({ 
          isEncrypted, 
          ciphertext, 
          encryptedKey, 
          iv, 
          keyIv, 
          algorithm, 
          senderPublicKeyJwk 
        });
      }

      const messageId = new mongoose.Types.ObjectId();
      const senderUser = await User.findById(userId).select('displayName email avatar').lean();

      const messageData = {
        _id: messageId,
        conversation: conversationId,
        sender: senderUser ? {
          _id: userId.toString(),
          displayName: senderUser.displayName || '',
          email: senderUser.email || '',
          avatar: senderUser.avatar || '',
        } : { _id: userId.toString(), displayName: '', email: '', avatar: '' },
        type: type || 'text',
        poll: poll || pollId || null,
        fileUrl: fileUrl || null,
        fileMeta: fileMeta || null,
        replyTo: replyTo || null,
        isEncrypted: !!isEncrypted,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (isEncrypted) {
        // Store base64 strings directly (schema uses String type)
        messageData.ciphertext   = ciphertext;
        messageData.encryptedKey = encryptedKey;
        messageData.iv           = iv;
        messageData.keyIv        = keyIv;
        messageData.algorithm    = algorithm;
        messageData.keyVersion   = keyVersion;
        messageData.senderPublicKeyJwk = senderPublicKeyJwk;
        messageData.text         = '';   // no plaintext
        if (preview) messageData.preview = preview;
      } else {
        messageData.text = messageText;
        if (preview) messageData.preview = preview;
      }

      const message = await messageBufferService.pushMessageToBuffer(messageData);

      // *** URL PREVIEW DETECTION ***
      if (!isEncrypted && messageText) {
        const urls = extractUrls(messageText);
        if (urls.length > 0) {
          const firstUrl = urls[0];
          message.preview = { status: 'PENDING', url: firstUrl };
          await message.save();
          try {
            await enqueueOrProcessPreview({
              messageId: message._id.toString(),
              url: firstUrl,
              conversationId: conversationId,
            });
          } catch (qErr) {
            console.error('Failed to trigger link preview:', qErr.message);
          }
        }
      }
      // *** END ***

      // Update conversation's embedded lastMessage object
      conversation.lastMessage = {
        text: isEncrypted 
          ? '🔒 Encrypted message' 
          : (messageText.length > 100 ? messageText.substring(0, 100) + '...' : messageText),
        sender: userId,
        createdAt: message.createdAt,
      };
      await conversation.save();

      console.log("ROOM EMIT", message._id);

      // Broadcast to all users in this conversation room
      const room = io.sockets.adapter.rooms.get(conversationId);
      console.log("ROOM MEMBERS:", room ? [...room] : []);
      
      io.to(conversationId).emit('receiveMessage', message);
      // Echo tempId back so the sender client can reconcile its optimistic message
      socket.emit('messageSent', { messageId: message._id, tempId: tempId || null, status: 'sent' });

      const participants = conversation.participants.map(p => p.user.toString());
      const senderId = userId.toString();

      // --- Notifications and individual emits ---
      const deliveryPromises = participants
        .filter(pId => pId !== senderId)
        .map(async (pId) => {
          io.to(`user:${pId}`).emit('receiveMessage', message);
          
          await notificationService.createNotification({
            recipient: pId,
            type: 'new_message',
            referenceId: message._id,
            from: userId,
            conversation: conversationId,
            payload: {
              snippet: isEncrypted 
                ? '🔒 Encrypted message' 
                : (messageText.length > 100 ? messageText.substring(0, 100) + '...' : messageText),
              messageId: message._id,
            },
            io, 
          });
        });

      await Promise.all(deliveryPromises);

      // --- Handle mentions (disabled for encrypted messages) ---
      if (!isEncrypted) {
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
      }

    } catch (err) {
      console.error('sendMessage error:', err);
      socket.emit('chat:error', { message: 'Failed to send message.' });
    }
  });

  // --- Original message status handlers (unchanged) ---
  socket.on('messageDelivered', async ({ messageId }) => {
    try {
      const msg = await Message.findById(messageId);
      if (!msg || msg.sender.toString() === userId) return;
      
      msg.status = 'delivered';
      msg.deliveredAt = new Date();
      await msg.save();
      
      io.to(`user:${msg.sender}`).emit('messageDelivered', { messageId: msg._id });
    } catch (err) { console.error('messageDelivered error:', err); }
  });

  socket.on('messageSeen', async ({ messageId }) => {
    try {
      const msg = await Message.findById(messageId);
      if (!msg || msg.sender.toString() === userId) return;
      
      msg.status = 'read';
      msg.readAt = new Date();
      await msg.save();
      
      io.to(`user:${msg.sender}`).emit('messageSeen', { messageId: msg._id });
    } catch (err) { console.error('messageSeen error:', err); }
  });

  socket.on('typing', ({ conversationId }) => {
    socket.to(conversationId).emit('typing', { userId, conversationId });
  });

  socket.on('stopTyping', ({ conversationId }) => {
    socket.to(conversationId).emit('stopTyping', { userId, conversationId });
  });

  // --- CALL UI CONTROLS (unchanged) ---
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
      if (userId) {
        let isUserStillActive = false;
        try {
          const activeSockets = await io.in(`user:${userId}`).fetchSockets();
          isUserStillActive = activeSockets.length > 0;
        } catch (fetchErr) {
          // If Redis adapter is reconnecting or down, fallback to local room check
          const localRoom = io.sockets.adapter.rooms.get(`user:${userId}`);
          isUserStillActive = Boolean(localRoom && localRoom.size > 0);
        }

        if (!isUserStillActive) {
          await User.findByIdAndUpdate(userId, { status: 'offline', lastSeen: new Date() }).catch(err => console.error(err));
        }
      }
    } catch (statusErr) {
      console.error('Error during disconnect status update:', statusErr);
    }

    try {
      for (const [conversationId, participants] of callRooms) {
        if (participants.has(userId)) {
          participants.delete(userId);
          io.to(`call:${conversationId}`).emit('userLeft', { userId });
          if (participants.size === 0) callRooms.delete(conversationId);
        }
      }
    } catch (callErr) {
      console.error('Error during disconnect call room cleanup:', callErr);
    }
  });

  //  POLL: REAL-TIME VOTE 
  socket.on('poll:vote', async ({ pollId, optionIds }) => {
    try {
      const poll = await Poll.findById(pollId);
      if (!poll || poll.isClosed) return;
      if (poll.endsAt && new Date() > poll.endsAt) { poll.isClosed = true; await poll.save(); return; }

      // Verify user is a conversation participant
      const conv = await Conversation.findById(poll.conversation).lean();
      if (!conv || !conv.participants.some(p => p.user.toString() === userId)) return;

      // Clear this user's previous votes
      poll.options.forEach(opt => {
        opt.votes = opt.votes.filter(v => v.toString() !== userId);
      });

      // Cast new vote(s)
      const ids = Array.isArray(optionIds) ? optionIds : [optionIds];
      const toVote = poll.allowMultiple ? ids : [ids[0]];
      toVote.forEach(optId => {
        const opt = poll.options.id(optId);
        if (opt) opt.votes.push(userId);
      });
      await poll.save();

      const updated = await Poll.findById(pollId)
        .populate('creator', 'displayName username avatarUrl')
        .lean({ virtuals: true });

      // Broadcast live update to the full conversation room
      io.to(poll.conversation.toString()).emit('poll:updated', updated);
    } catch (err) {
      console.error('poll:vote socket error:', err);
    }
  });

  socket.on('poll:close', async ({ pollId }) => {
    try {
      const poll = await Poll.findById(pollId);
      if (!poll) return;
      if (poll.creator.toString() !== userId) return;
      poll.isClosed = true;
      await poll.save();
      io.to(poll.conversation.toString()).emit('poll:updated', { ...poll.toJSON(), isClosed: true });
    } catch (err) {
      console.error('poll:close socket error:', err);
    }
  });
};

module.exports = setupChatSocket;
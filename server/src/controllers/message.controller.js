const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const { redis } = require('../utils/redis');

// Send a message (text or media)
exports.sendMessage = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const {
      conversationId,
      text,
      type = 'text',
      replyTo,
      duration,
      clientMessageId,
      // NOTE: isEncrypted intentionally omitted — normalized below
      ciphertext,
      encryptedKey,
      iv,
      keyIv,
      algorithm,
      keyVersion,
      senderPublicKeyJwk,
    } = req.body;
    
    if (!conversationId) return res.status(400).json({ message: 'Conversation ID required' });

    if (clientMessageId) {
      try {
        const isNew = await redis.set(`msg:id:${clientMessageId}`, '1', 'EX', 60, 'NX');
        if (!isNew) {
          console.warn(`[Deduplication Gate] Duplicate REST message discarded: ${clientMessageId}`);
          return res.status(200).json({ status: 'duplicate_acknowledged', message: 'Message already processed' });
        }
      } catch (dedupErr) {
        console.error('[Deduplication Gate] REST Redis check failed:', dedupErr.message);
      }
    }

    const conv = await Conversation.findById(conversationId);
    if (!conv) return res.status(404).json({ message: 'Conversation not found' });
    
    // STRICT SCHEMA: Check membership using Mongoose .equals()
    if (!conv.participants.some(p => p.user.equals(currentUserId))) {
      return res.status(403).json({ message: 'Not a participant in this conversation' });
    }

    // Normalize isEncrypted to strict boolean (handles FormData string values)
    const isEncrypted = req.body.isEncrypted === true || req.body.isEncrypted === 'true';

    // If the conversation is encrypted, enforce E2EE payloads
    if (conv.isEncrypted && !isEncrypted) {
      return res.status(400).json({ message: 'This conversation requires end-to-end encryption.' });
    }

    let parsedSenderPublicKeyJwk = senderPublicKeyJwk;
    if (typeof senderPublicKeyJwk === 'string' && senderPublicKeyJwk.trim()) {
      try {
        parsedSenderPublicKeyJwk = JSON.parse(senderPublicKeyJwk);
      } catch (e) {
        console.error('Failed to parse senderPublicKeyJwk:', e);
      }
    }

    const msgData = {
      conversation: conversationId,
      sender: currentUserId,
      type,
      text: isEncrypted ? '' : text,
      replyTo: replyTo || null,
      isEncrypted: !!isEncrypted,
    };

    if (req.body.preview) msgData.preview = req.body.preview;

    if (isEncrypted) {
      msgData.ciphertext = ciphertext;
      msgData.encryptedKey = encryptedKey;
      msgData.iv = iv;
      msgData.keyIv = keyIv;
      msgData.algorithm = algorithm || 'AES-GCM';
      msgData.keyVersion = keyVersion;
      msgData.senderPublicKeyJwk = parsedSenderPublicKeyJwk;
    }

    // Handle file upload (if any)
    // Cloudinary: req.file.path = full URL; Local disk: req.file.filename = filename only
    if (req.file) {
      msgData.fileUrl = req.file.path || `/uploads/${req.file.filename}`;
      msgData.fileMeta = {
        originalName: req.file.originalname,
        size: req.file.size || req.file.bytes || 0,
        mimeType: req.file.mimetype,
      };
      if (type === 'voice' && duration) msgData.fileMeta.duration = duration;
    }

    const message = await Message.create(msgData);
    await message.populate('sender', 'displayName email avatar');

    // *** URL PREVIEW DETECTION ***
    const { extractUrls } = require('../utils/urlExtractor');
    const { enqueueOrProcessPreview } = require('../queues/linkPreview.queue');
    if (!isEncrypted && text) {
      const urls = extractUrls(text);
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
          console.error('Failed to trigger link preview job:', qErr.message);
        }
      }
    }
    // *** END ***

    // Update conversation's last message embedded object
    conv.lastMessage = {
      text: isEncrypted
        ? '🔒 Encrypted message'
        : (type === 'text' ? text : `${type} message`),
      sender: currentUserId,
      createdAt: message.createdAt,
    };
    await conv.save();

    res.status(201).json(message);
  } catch (err) {
    console.error("Send Message Error:", err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// Get messages for a conversation (with cursor and offset pagination)
exports.getMessages = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const { convId } = req.params;
    const { page, limit = 20, before, after } = req.query;
    const cap = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

    // SECURITY FIX: Verify user is actually in this conversation before returning messages
    const conv = await Conversation.findById(convId);
    if (!conv || !conv.participants.some(p => p.user.equals(currentUserId))) {
      return res.status(403).json({ message: 'Not authorized to view these messages' });
    }

    // Build the query object so it can be shared by both find() and countDocuments()
    const query = {
      conversation: convId,
      deletedFor: { $not: { $elemMatch: { user: currentUserId } } },
    };

    // Cursor-based filter
    if (before || after) {
      query._id = {};
      if (before) query._id.$lt = before;
      if (after) query._id.$gt = after;
    }

    let messages;
    let hasMore = false;

    if (before || after) {
      // Fetch 1 extra to check hasMore
      const raw = await Message.find(query)
        .sort({ _id: before ? -1 : 1 })
        .limit(cap + 1)
        .populate('sender', 'displayName email avatar')
        .populate('replyTo')
        .lean();

      hasMore = raw.length > cap;
      if (hasMore) raw.pop();
      messages = before ? raw.reverse() : raw;
    } else {
      // Fallback to offset pagination
      const pageNum = Math.max(parseInt(page, 10) || 1, 1);
      const skip = (pageNum - 1) * cap;

      messages = await Message.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(cap)
        .populate('sender', 'displayName email avatar')
        .populate('replyTo')
        .lean();

      messages = messages.reverse();
    }

    const total = await Message.countDocuments({
      conversation: convId,
      deletedFor: { $not: { $elemMatch: { user: currentUserId } } },
    });

    res.status(200).json({
      messages,
      pagination: { 
        page: parseInt(page, 10) || 1, 
        limit: cap, 
        totalPages: Math.ceil(total / cap), 
        total,
        hasMore,
        nextCursor: messages.length > 0 ? messages[messages.length - 1]._id : null,
        prevCursor: messages.length > 0 ? messages[0]._id : null,
      },
    });
  } catch (err) {
    console.error("Get Messages Error:", err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// Mark messages as read (update status)
exports.markAsRead = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const { conversationId } = req.body;
    
    if (!conversationId) return res.status(400).json({ message: 'Conversation ID required' });

    await Message.updateMany(
      { conversation: conversationId, sender: { $ne: currentUserId }, status: { $ne: 'read' } },
      { $set: { status: 'read' }, $addToSet: { readBy: { user: currentUserId, readAt: new Date() } } }
    );
    
    // Also update participant's lastSeen inside the conversation object
    await Conversation.updateOne(
      { _id: conversationId, 'participants.user': currentUserId },
      { $set: { 'participants.$.lastSeen': new Date() } }
    );
    
    res.status(200).json({ success: true });
  } catch (err) {
    console.error("Mark As Read Error:", err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// Delete message for self (soft delete) or for everyone (if sender)
exports.deleteMessage = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const { msgId } = req.params;
    
    const msg = await Message.findById(msgId);
    if (!msg) return res.status(404).json({ message: 'Message not found' });

    if (req.query.mode === 'everyone') {
      if (!msg.sender.equals(currentUserId)) {
        return res.status(403).json({ message: 'Only the sender can delete for everyone' });
      }
      msg.text = 'This message was deleted';
      msg.fileUrl = null;
      msg.deletedFor = [];  // clear
      await msg.save();
    } else {
      // delete for self only
      if (!msg.deletedFor.some(d => d.user.equals(currentUserId))) {
        msg.deletedFor.push({ user: currentUserId });
        await msg.save();
      }
    }
    res.status(200).json({ success: true });
  } catch (err) {
    console.error("Delete Message Error:", err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// Edit a text message
exports.editMessage = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const { msgId } = req.params;
    const { text } = req.body;

    const msg = await Message.findById(msgId);
    if (!msg) return res.status(404).json({ message: 'Message not found' });

    if (!msg.sender.equals(currentUserId)) {
      return res.status(403).json({ message: 'Only the sender can edit this message' });
    }

    if (msg.type !== 'text') {
      return res.status(400).json({ message: 'Only text messages can be edited' });
    }

    // Validation: prevent empty messages
    if (!text || text.trim() === '') {
      return res.status(400).json({ message: 'Message text cannot be empty' });
    }

    msg.text = text.trim();
    msg.editedAt = new Date();
    await msg.save();

    res.status(200).json(msg);
  } catch (err) {
    console.error("Edit Message Error:", err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// Toggle Pin/Unpin a message
exports.togglePinMessage = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const { msgId } = req.params;
    
    const msg = await Message.findById(msgId);
    if (!msg) return res.status(404).json({ message: 'Message not found' });

    const conv = await Conversation.findById(msg.conversation);
    if (!conv || !conv.participants.some(p => p.user.equals(currentUserId))) {
      return res.status(403).json({ message: 'Not a participant in this conversation' });
    }

    msg.isPinned = !msg.isPinned;
    await msg.save();

    res.status(200).json({ success: true, isPinned: msg.isPinned, message: msg });
  } catch (err) {
    console.error("Toggle Pin Message Error:", err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// Forward a message to another conversation
exports.forwardMessage = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const { msgId } = req.params;
    const { targetConversationId } = req.body;

    const originalMsg = await Message.findById(msgId);
    if (!originalMsg) return res.status(404).json({ message: 'Original message not found' });

    const targetConv = await Conversation.findById(targetConversationId);
    if (!targetConv) return res.status(404).json({ message: 'Target conversation not found' });

    if (!targetConv.participants.some(p => p.user.equals(currentUserId))) {
      return res.status(403).json({ message: 'Not a participant in the target conversation' });
    }

    const forwardedMsg = await Message.create({
      conversation: targetConversationId,
      sender: currentUserId,
      type: originalMsg.type,
      text: originalMsg.text,
      fileUrl: originalMsg.fileUrl,
      fileMeta: originalMsg.fileMeta,
    });

    await forwardedMsg.populate('sender', 'displayName email avatar');

    targetConv.lastMessage = {
      text: originalMsg.type === 'text' ? originalMsg.text : `${originalMsg.type} message`,
      sender: currentUserId,
      createdAt: forwardedMsg.createdAt,
    };
  
    await targetConv.save();

    res.status(201).json(forwardedMsg);
  } catch (err) {
    console.error("Forward Message Error:", err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

const { enqueueOrProcessPreview } = require('../queues/linkPreview.queue');

exports.retryPreview = async (req, res) => {
  try {
    const { msgId } = req.params;
    const message = await Message.findById(msgId);
    if (!message || !message.preview?.url) {
      return res.status(400).json({ message: 'No valid URL preview to retry' });
    }

    message.preview.status = 'PENDING';
    await message.save();

    await enqueueOrProcessPreview({
      messageId: message._id.toString(),
      url: message.preview.url,
      conversationId: message.conversation.toString(),
    });

    res.json({ success: true, message: 'Preview regeneration triggered' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const { generatePreview } = require('../services/preview.service');

exports.parseUrlMetadata = async (req, res) => {
  try {
    const url = req.query.url || req.body.url;
    if (!url) return res.status(400).json({ message: 'URL required' });
    const preview = await generatePreview(url);
    res.json({ success: true, preview });
  } catch (err) {
    console.warn('parseUrlMetadata failed:', err.message);
    const url = req.query.url || req.body.url || '';
    res.json({
      success: true,
      preview: {
        status: 'FAILED',
        url,
        title: url,
        description: '',
        image: '',
        favicon: '',
        siteName: '',
        provider: 'generic',
      },
    });
  }
};
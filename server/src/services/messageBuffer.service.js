const mongoose = require('mongoose');
const { redis } = require('../utils/redis');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

const QUEUE_KEY = 'chat:buffer:queue';
const CONV_BUFFER_PREFIX = 'chat:buffer:conv:';

/**
 * Pushes a new message to the Redis write-behind buffer.
 * Pre-generated `_id` must be attached to messageData.
 */
async function pushMessageToBuffer(messageData) {
  try {
    const formattedMsg = {
      ...messageData,
      _id: messageData._id.toString(),
      conversation: (messageData.conversation._id || messageData.conversation).toString(),
      sender: messageData.sender
        ? (typeof messageData.sender === 'object' && messageData.sender !== null
            ? {
                _id: (messageData.sender._id || messageData.sender).toString(),
                displayName: messageData.sender.displayName || '',
                email: messageData.sender.email || '',
                avatar: messageData.sender.avatar || '',
              }
            : messageData.sender.toString())
        : null,
      senderType: messageData.senderType || 'USER',
      aiCopilotMeta: messageData.aiCopilotMeta || null,
      // Blind search index — carry the client-generated HMAC hashes through the buffer
      blindIndexes: Array.isArray(messageData.blindIndexes) ? messageData.blindIndexes : [],
      workspace: messageData.workspace ? messageData.workspace.toString() : null,
      createdAt: messageData.createdAt ? new Date(messageData.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: messageData.updatedAt ? new Date(messageData.updatedAt).toISOString() : new Date().toISOString(),
    };

    const jsonStr = JSON.stringify(formattedMsg);
    const convKey = `${CONV_BUFFER_PREFIX}${formattedMsg.conversation}`;

    const pipeline = redis.pipeline();
    pipeline.rpush(QUEUE_KEY, jsonStr);
    pipeline.rpush(convKey, jsonStr);
    pipeline.expire(convKey, 300); // 5 minute safety TTL

    await pipeline.exec();
    return formattedMsg;
  } catch (err) {
    console.error('Error pushing message to Redis write-behind buffer:', err);
    throw err;
  }
}

/**
 * Retrieves all unpersisted messages for a specific conversation from Redis.
 */
async function getBufferedMessages(conversationId) {
  try {
    const convKey = `${CONV_BUFFER_PREFIX}${conversationId}`;
    const rawItems = await redis.lrange(convKey, 0, -1);
    if (!rawItems || rawItems.length === 0) return [];

    return rawItems
      .map(item => {
        try {
          return JSON.parse(item);
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean);
  } catch (err) {
    console.error(`Error getting buffered messages for conversation ${conversationId}:`, err);
    return [];
  }
}

/**
 * Flushes buffered messages from Redis to MongoDB in a single bulkWrite.
 */
async function flushMessageBuffer(batchSize = 500) {
  try {
    let rawItems = [];

    // Try LPOP with count (Redis 6.2+) or fallback
    try {
      const popped = await redis.lpop(QUEUE_KEY, batchSize);
      if (popped) {
        rawItems = Array.isArray(popped) ? popped : [popped];
      }
    } catch (err) {
      const pipeline = redis.pipeline();
      for (let i = 0; i < batchSize; i++) {
        pipeline.lpop(QUEUE_KEY);
      }
      const results = await pipeline.exec();
      for (const [pErr, val] of results) {
        if (!pErr && val) rawItems.push(val);
      }
    }

    if (rawItems.length === 0) return 0;

    const messages = rawItems
      .map(item => {
        try {
          return JSON.parse(item);
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean);

    if (messages.length === 0) return 0;

    // Build MongoDB Message insertOne operations
    const bulkOps = messages.map(msg => ({
      insertOne: {
        document: {
          _id: new mongoose.Types.ObjectId(msg._id),
          conversation: new mongoose.Types.ObjectId(msg.conversation),
          sender: msg.sender
            ? new mongoose.Types.ObjectId(typeof msg.sender === 'object' ? msg.sender._id : msg.sender)
            : null,
          senderType: msg.senderType || 'USER',
          aiCopilotMeta: msg.aiCopilotMeta || null,
          type: msg.type || 'text',
          text: msg.text || '',
          replyTo: msg.replyTo ? new mongoose.Types.ObjectId(msg.replyTo) : null,
          isEncrypted: !!msg.isEncrypted,
          ciphertext: msg.ciphertext || null,
          encryptedKey: msg.encryptedKey || null,
          iv: msg.iv || null,
          keyIv: msg.keyIv || null,
          algorithm: msg.algorithm || null,
          keyVersion: msg.keyVersion || null,
          senderPublicKeyJwk: msg.senderPublicKeyJwk || null,
          fileUrl: msg.fileUrl || null,
          fileMeta: msg.fileMeta || null,
          preview: msg.preview || null,
          status: msg.status || 'sent',
          // Blind search indexes — persisted from the buffer payload
          blindIndexes: Array.isArray(msg.blindIndexes) ? msg.blindIndexes : [],
          workspace: msg.workspace ? new mongoose.Types.ObjectId(msg.workspace) : null,
          createdAt: msg.createdAt ? new Date(msg.createdAt) : new Date(),
          updatedAt: msg.updatedAt ? new Date(msg.updatedAt) : new Date(),
        },
      },
    }));

    await Message.bulkWrite(bulkOps, { ordered: false });

    // Track last messages and flushed IDs per conversation
    const convLastMessages = new Map();
    const flushedIdsByConv = new Map();

    for (const msg of messages) {
      const convId = msg.conversation.toString();
      const senderId = typeof msg.sender === 'object' ? msg.sender._id : msg.sender;

      convLastMessages.set(convId, {
        text: msg.isEncrypted
          ? '🔒 Encrypted message'
          : (msg.type === 'text' ? (msg.text || '').substring(0, 100) : `${msg.type} message`),
        sender: new mongoose.Types.ObjectId(senderId),
        createdAt: msg.createdAt ? new Date(msg.createdAt) : new Date(),
      });

      if (!flushedIdsByConv.has(convId)) {
        flushedIdsByConv.set(convId, new Set());
      }
      flushedIdsByConv.get(convId).add(msg._id.toString());
    }

    // Update Conversation lastMessage in bulk
    if (convLastMessages.size > 0) {
      const convOps = Array.from(convLastMessages.entries()).map(([convId, lastMsg]) => ({
         updateOne: {
           filter: { _id: new mongoose.Types.ObjectId(convId) },
           update: { $set: { lastMessage: lastMsg } },
         },
      }));
      await Conversation.bulkWrite(convOps, { ordered: false });
    }

    // Clean up flushed items from conversation-specific Redis lists
    for (const [convId, flushedIdsSet] of flushedIdsByConv.entries()) {
      const convKey = `${CONV_BUFFER_PREFIX}${convId}`;
      const currentItems = await redis.lrange(convKey, 0, -1);
      if (currentItems && currentItems.length > 0) {
        const remaining = currentItems.filter(itemStr => {
          try {
            const parsed = JSON.parse(itemStr);
            return !flushedIdsSet.has(parsed._id.toString());
          } catch (e) {
            return false;
          }
        });

        await redis.del(convKey);
        if (remaining.length > 0) {
          await redis.rpush(convKey, ...remaining);
          await redis.expire(convKey, 300);
        }
      }
    }

    return messages.length;
  } catch (err) {
    console.error('Error during flushMessageBuffer execution:', err);
    return 0;
  }
}

module.exports = {
  pushMessageToBuffer,
  getBufferedMessages,
  flushMessageBuffer,
};

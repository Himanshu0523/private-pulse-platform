const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const notificationService = require('./notification.service');

class ThreadService {
  /**
   * Create a new thread reply under `rootMessageId`.
   * - Validates that the root message exists and is not itself a reply.
   * - Ensures the sender is a participant in the conversation.
   * - Updates the root's replyCount and lastReplyAt atomically.
   */
  async createReply({ rootMessageId, senderId, text, fileUrl, fileMeta, mentions, parentMessageId }) {
    // 1. Fetch root message and conversation in parallel
    const rootMessage = await Message.findById(rootMessageId).populate('conversation');
    if (!rootMessage) throw new Error('Root message not found');
    if (rootMessage.isThreadReply) throw new Error('Cannot start a thread on a reply message');

    const conversation = rootMessage.conversation;
    // 2. Verify sender is a participant
    const isParticipant = conversation.participants.some(
      p => p.user.toString() === senderId.toString()
    );
    if (!isParticipant) throw new Error('You are not a participant in this conversation');

    // 3. If parentMessageId provided, verify it belongs to the same thread
    if (parentMessageId) {
      const parentMsg = await Message.findById(parentMessageId);
      if (!parentMsg || parentMsg.threadRoot?.toString() !== rootMessageId.toString()) {
        throw new Error('Invalid parent message for this thread');
      }
    }

    // 4. Create the reply message
    const reply = await Message.create({
      conversation: conversation._id,
      sender: senderId,
      type: fileUrl ? 'file' : 'text', // adjust as needed
      text: text || '',
      fileUrl,
      fileMeta,
      mentions: mentions || [],
      isThreadReply: true,
      threadRoot: rootMessage._id,
      parentMessage: parentMessageId || rootMessage._id,
      // no replyTo (thread replies are separate)
    });

    // 5. Atomically update root's replyCount and lastReplyAt
    await Message.findByIdAndUpdate(rootMessage._id, {
      $inc: { replyCount: 1 },
      $set: { lastReplyAt: new Date() },
    });

    // 6. Notify original root message sender if replier is someone else
    if (rootMessage.sender && rootMessage.sender.toString() !== senderId.toString()) {
      notificationService.createNotification({
        recipient: rootMessage.sender,
        type: 'thread_reply',
        referenceId: reply._id,
        from: senderId,
        conversation: conversation._id,
        payload: {
          threadRoot: rootMessage._id,
          snippet: text ? text.substring(0, 100) : 'Sent a reply attachment',
        },
      }).catch(err => console.error('Failed to create thread reply notification:', err));
    }

    return reply.populate('sender', 'displayName avatar');
  }

  /**
   * Get paginated thread replies for a root message.
   * Cursor‑based pagination using `before` (ISO date) for infinite scroll.
   */
  async getReplies({ rootMessageId, limit = 20, before }) {
    const query = {
      threadRoot: rootMessageId,
      isThreadReply: true,
    };
    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }

    const replies = await Message.find(query)
      .sort({ createdAt: 1 }) // chronological
      .limit(limit)
      .populate('sender', 'displayName avatar')
      .populate('parentMessage', 'text sender') // optional for context
      .lean();

    const hasMore = replies.length === limit;
    // Extract next cursor (the earliest createdAt from this batch)
    const nextCursor = hasMore ? replies[replies.length - 1].createdAt : null;

    return { replies, hasMore, nextCursor };
  }

  /**
   * Get thread info (the root message + aggregated reply count / last activity)
   */
  async getThreadInfo(rootMessageId) {
    const root = await Message.findById(rootMessageId)
      .select('text sender replyCount lastReplyAt createdAt fileUrl fileMeta')
      .populate('sender', 'displayName avatar')
      .lean();
    if (!root) throw new Error('Message not found');
    return root;
  }

  /**
   * Mark all thread replies as read for a given user.
   */
  async markThreadRead(rootMessageId, userId) {
    const root = await Message.findById(rootMessageId);
    if (!root) throw new Error('Thread not found');

    // Find all thread replies that the user hasn't read yet
    const unreadReplies = await Message.find({
      threadRoot: rootMessageId,
      isThreadReply: true,
      'readBy.user': { $ne: userId },
    });

    if (unreadReplies.length === 0) return { modifiedCount: 0 };

    const now = new Date();
    const bulkOps = unreadReplies.map(msg => ({
      updateOne: {
        filter: { _id: msg._id },
        update: { $push: { readBy: { user: userId, readAt: now } } },
      },
    }));

    const result = await Message.bulkWrite(bulkOps);
    return { modifiedCount: result.modifiedCount };
  }
}

module.exports = new ThreadService();
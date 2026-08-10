const ScheduledMessage = require('../models/ScheduledMessage');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');

// Configurable limits
const MAX_SCHEDULE_DAYS_AHEAD = 30;          // can't schedule more than 30 days in advance
const MAX_PENDING_PER_USER = 20;             // max pending scheduled messages per user
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 10000;

class ScheduledMessageService {
  /**
   * Create a new scheduled message
   */
  async createScheduledMessage({
    conversationId,
    senderId,
    type = 'text',
    text = '',
    fileUrl = null,
    fileMeta = null,
    replyTo = null,
    mentions = [],
    scheduledFor,
  }) {
    // 1. Validate conversation exists
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) throw new Error('Conversation not found');

    // 2. Validate user is participant
    const isParticipant = conversation.participants.some(
      p => p.user.toString() === senderId.toString()
    );
    if (!isParticipant) throw new Error('You are not a participant in this conversation');

    // 3. Validate content
    if (!text && !fileUrl) throw new Error('Message content cannot be empty');

    // 4. Validate scheduled time
    const now = new Date();
    const maxDate = new Date(now.getTime() + MAX_SCHEDULE_DAYS_AHEAD * 24 * 60 * 60 * 1000);
    if (scheduledFor <= now) throw new Error('Scheduled time must be in the future');
    if (scheduledFor > maxDate) throw new Error(`Cannot schedule more than ${MAX_SCHEDULE_DAYS_AHEAD} days ahead`);

    // 5. Check pending limit
    const pendingCount = await ScheduledMessage.countDocuments({
      sender: senderId,
      status: 'PENDING',
    });
    if (pendingCount >= MAX_PENDING_PER_USER) {
      throw new Error(`You have reached the maximum of ${MAX_PENDING_PER_USER} pending scheduled messages`);
    }

    // 6. Create scheduled message
    const scheduledMessage = await ScheduledMessage.create({
      conversation: conversationId,
      sender: senderId,
      type,
      text,
      fileUrl,
      fileMeta,
      replyTo,
      mentions,
      scheduledFor,
    });

    return scheduledMessage.populate('sender', 'displayName email avatar');
  }

  /**
   * Get scheduled messages for a user or conversation, with pagination
   */
  async getScheduledMessages({ userId, conversationId, status = 'PENDING', page = 1, limit = 20 }) {
    const query = {};
    if (userId) query.sender = userId;
    if (conversationId) query.conversation = conversationId;
    if (status) query.status = status;

    const skip = (page - 1) * limit;

    const [messages, total] = await Promise.all([
      ScheduledMessage.find(query)
        .populate('sender', 'displayName email avatar')
        .populate('conversation', 'groupName type participants')
        .sort({ scheduledFor: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ScheduledMessage.countDocuments(query),
    ]);

    return {
      messages,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /**
   * Update a scheduled message (only allowed for sender, only if PENDING)
   */
  async updateScheduledMessage(messageId, senderId, updates) {
    const scheduledMessage = await ScheduledMessage.findById(messageId);
    if (!scheduledMessage) throw new Error('Scheduled message not found');
    if (scheduledMessage.sender.toString() !== senderId.toString()) throw new Error('Not authorized');
    if (scheduledMessage.status !== 'PENDING') throw new Error('Only pending messages can be edited');

    const allowedFields = ['text', 'fileUrl', 'fileMeta', 'replyTo', 'mentions', 'scheduledFor'];
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        scheduledMessage[field] = updates[field];
      }
    }

    // Re-validate scheduled time if updated
    if (updates.scheduledFor) {
      const now = new Date();
      if (updates.scheduledFor <= now) throw new Error('Scheduled time must be in the future');
      const maxDate = new Date(now.getTime() + MAX_SCHEDULE_DAYS_AHEAD * 24 * 60 * 60 * 1000);
      if (updates.scheduledFor > maxDate) throw new Error(`Cannot schedule more than ${MAX_SCHEDULE_DAYS_AHEAD} days ahead`);
    }

    await scheduledMessage.save();
    return scheduledMessage.populate('sender', 'displayName email avatar');
  }

  /**
   * Cancel a scheduled message (only sender, only if PENDING)
   */
  async cancelScheduledMessage(messageId, senderId) {
    const scheduledMessage = await ScheduledMessage.findById(messageId);
    if (!scheduledMessage) throw new Error('Scheduled message not found');
    if (scheduledMessage.sender.toString() !== senderId.toString()) throw new Error('Not authorized');
    if (scheduledMessage.status !== 'PENDING') throw new Error('Only pending messages can be cancelled');

    scheduledMessage.status = 'CANCELLED';
    scheduledMessage.cancelledBy = senderId;
    await scheduledMessage.save();
    return scheduledMessage;
  }

  /**
   * Process a single pending scheduled message. Returns the live message or null.
   * On failure, increments retry and schedules next attempt.
   */
  async processScheduledMessage(messageId) {
    const scheduledMessage = await ScheduledMessage.findById(messageId);
    if (!scheduledMessage || scheduledMessage.status !== 'PENDING') return null;

    // 1. Pre-conditions
    const conversation = await Conversation.findById(scheduledMessage.conversation);
    if (!conversation) {
      return this._markFailed(scheduledMessage, 'Conversation deleted', false);
    }
    const isParticipant = conversation.participants.some(
      p => p.user.toString() === scheduledMessage.sender.toString()
    );
    if (!isParticipant) {
      return this._markFailed(scheduledMessage, 'User removed from conversation', false);
    }

    // 2. Create live message
    try {
      const liveMessage = await Message.create({
        conversation: scheduledMessage.conversation,
        sender: scheduledMessage.sender,
        type: scheduledMessage.type,
        text: scheduledMessage.text,
        fileUrl: scheduledMessage.fileUrl,
        fileMeta: scheduledMessage.fileMeta,
        replyTo: scheduledMessage.replyTo,
        mentions: scheduledMessage.mentions,
      });

      scheduledMessage.status = 'SENT';
      scheduledMessage.sentAt = new Date();
      scheduledMessage.retryCount = (scheduledMessage.retryCount || 0) + 1;
      await scheduledMessage.save();

      return liveMessage.populate('sender', 'displayName email avatar');
    } catch (err) {
      // 3. Temporary failure → retry
      return this._handleFailure(scheduledMessage, err);
    }
  }

  /**
   * Handle temporary errors: increment retry, push to errorHistory, schedule retry.
   */
  async _handleFailure(scheduledMessage, error) {
    scheduledMessage.retryCount = (scheduledMessage.retryCount || 0) + 1;
    scheduledMessage.errorHistory.push({
      message: error.message,
      stack: error.stack,
      timestamp: new Date(),
    });

    if (scheduledMessage.retryCount >= (scheduledMessage.maxRetries || MAX_RETRIES)) {
      scheduledMessage.status = 'FAILED';
      scheduledMessage.failureReason = `Max retries exceeded: ${error.message}`;
      await scheduledMessage.save();
      return null;
    }

    const delay = BASE_DELAY_MS * Math.pow(2, scheduledMessage.retryCount - 1);
    const jitter = Math.floor(Math.random() * 5000);
    scheduledMessage.nextRetryAt = new Date(Date.now() + delay + jitter);
    await scheduledMessage.save();
    return null;
  }

  /**
   * Mark as permanently failed (no retry).
   */
  async _markFailed(scheduledMessage, reason, retryable = true) {
    if (retryable) {
      return this._handleFailure(scheduledMessage, new Error(reason));
    }
    scheduledMessage.status = 'FAILED';
    scheduledMessage.failureReason = reason;
    scheduledMessage.errorHistory.push({
      message: reason,
      timestamp: new Date(),
    });
    await scheduledMessage.save();
    return null;
  }

  /**
   * Find due messages (PENDING and scheduledFor <= now or nextRetryAt <= now)
   */
  async getDueMessages(limit = 50) {
    return ScheduledMessage.find({
      status: 'PENDING',
      $or: [
        { nextRetryAt: { $exists: false }, scheduledFor: { $lte: new Date() } },
        { nextRetryAt: { $lte: new Date() } },
      ],
    })
      .limit(limit)
      .sort({ scheduledFor: 1 });
  }

  /**
   * Retry failed messages
   */
  async retryFailedMessages() {
    const failed = await ScheduledMessage.find({ status: 'FAILED' })
      .sort({ scheduledFor: 1 })
      .limit(10);
    for (const msg of failed) {
      msg.status = 'PENDING';
      msg.retryCount = 0;
      msg.nextRetryAt = undefined;
      await msg.save();
    }
    return failed.length;
  }
}

module.exports = new ScheduledMessageService();
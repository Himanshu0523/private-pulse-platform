const scheduledMessageService = require('../services/scheduledMessage.service');

/**
 * POST /api/messages/schedule
 * Create a new scheduled message
 */
exports.createScheduledMessage = async (req, res, next) => {
  try {
    const senderId = req.user._id || req.user.id; // from auth middleware
    const { conversationId, type, text, fileUrl, fileMeta, replyTo, mentions, scheduledFor } = req.body;

    const scheduled = await scheduledMessageService.createScheduledMessage({
      conversationId,
      senderId,
      type,
      text,
      fileUrl,
      fileMeta,
      replyTo,
      mentions,
      scheduledFor: new Date(scheduledFor),
    });

    res.status(201).json({ success: true, data: scheduled });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/messages/scheduled
 * Get all scheduled messages for the current user (default: pending)
 */
exports.getScheduledMessages = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { status = 'PENDING', page = 1, limit = 20 } = req.query;

    const result = await scheduledMessageService.getScheduledMessages({
      userId,
      status,
      page: parseInt(page),
      limit: parseInt(limit),
    });

    res.json({ success: true, data: result.messages, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/messages/scheduled/:conversationId
 * Get scheduled messages for a specific conversation
 */
exports.getConversationScheduledMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { status = 'PENDING', page = 1, limit = 20 } = req.query;

    const result = await scheduledMessageService.getScheduledMessages({
      conversationId,
      status,
      page: parseInt(page),
      limit: parseInt(limit),
    });

    res.json({ success: true, data: result.messages, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/messages/scheduled/:id
 * Update a scheduled message (only sender, only if PENDING)
 */
exports.updateScheduledMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const senderId = req.user._id || req.user.id;
    const updates = req.body;

    const updated = await scheduledMessageService.updateScheduledMessage(id, senderId, updates);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/messages/scheduled/:id
 * Cancel a scheduled message (only sender, only if PENDING)
 */
exports.cancelScheduledMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const senderId = req.user._id || req.user.id;

    const cancelled = await scheduledMessageService.cancelScheduledMessage(id, senderId);
    res.json({ success: true, data: cancelled });
  } catch (err) {
    next(err);
  }
};
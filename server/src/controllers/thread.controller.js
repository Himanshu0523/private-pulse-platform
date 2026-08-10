const threadService = require('../services/thread.service');

/**
 * POST /messages/:messageId/thread
 * Create a thread reply
 */
exports.createReply = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const senderId = req.user._id || req.user.id;
    const { text, fileUrl, fileMeta, mentions, parentMessageId } = req.body;

    const reply = await threadService.createReply({
      rootMessageId: messageId,
      senderId,
      text,
      fileUrl,
      fileMeta,
      mentions,
      parentMessageId,
    });

    res.status(201).json({ success: true, data: reply });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /messages/:messageId/thread
 * Fetch paginated thread replies
 */
exports.getReplies = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const { limit = 20, before } = req.query;

    const result = await threadService.getReplies({
      rootMessageId: messageId,
      limit: parseInt(limit),
      before,
    });

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /messages/:messageId/thread/info
 * Return the root message with thread metadata
 */
exports.getThreadInfo = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const info = await threadService.getThreadInfo(messageId);
    res.json({ success: true, data: info });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /messages/:messageId/thread/read
 * Mark all replies as read for current user
 */
exports.markThreadRead = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id || req.user.id;
    const result = await threadService.markThreadRead(messageId, userId);
    res.json({ success: true, modifiedCount: result.modifiedCount });
  } catch (err) {
    next(err);
  }
};
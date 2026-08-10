const Message = require('../models/Message');

/**
 * Middleware verifying that the user has permission to access a message thread.
 */
async function verifyThreadAccess(req, res, next) {
  try {
    const messageId = req.params.messageId || req.body.messageId;
    if (!messageId) {
      return res.status(400).json({ success: false, message: 'Message ID is required' });
    }

    const message = await Message.findById(messageId).populate('conversation');
    if (!message) {
      return res.status(404).json({ success: false, message: 'Thread root message not found' });
    }

    const userId = req.user?._id || req.user?.id;
    const isParticipant = message.conversation?.participants?.some(
      (p) => String(p.user || p) === String(userId)
    );

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Access denied to this conversation thread' });
    }

    req.threadRootMessage = message;
    next();
  } catch (error) {
    console.error('Thread auth middleware error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
}

module.exports = { verifyThreadAccess };

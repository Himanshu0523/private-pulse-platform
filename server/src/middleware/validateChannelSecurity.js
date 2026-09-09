const Conversation = require('../models/Conversation');

/**
 * Middleware enforcing E2EE security rules for incoming webhooks & integration actions.
 * If target channel is E2EE_ONLY, integrations/webhooks are strictly prohibited.
 */
async function validateChannelSecurity(req, res, next) {
  try {
    const channelId = req.params.channelId || req.body.channelId || req.query.channelId;

    if (!channelId) {
      return next();
    }

    const conversation = await Conversation.findById(channelId);
    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Target conversation/channel not found' });
    }

    if (conversation.securityMode === 'E2EE_ONLY' || conversation.isEncrypted) {
      return res.status(403).json({
        success: false,
        error: 'Integration events not allowed in E2EE channel',
        code: 'E2EE_VIOLATION',
        details: 'Channel is in E2EE_ONLY mode. Change channel security mode to SERVER_PROCESSED to enable integrations.',
      });
    }

    next();
  } catch (error) {
    next(error);
  }
}

module.exports = validateChannelSecurity;

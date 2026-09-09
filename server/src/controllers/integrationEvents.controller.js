const Message = require('../models/Message');

/**
 * GET /api/integrations/events/:messageId
 * Fetch a single integration event message for frontend card rendering.
 */
exports.getEventMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const msg = await Message.findById(messageId)
      .select('senderType integrationMeta integrationEvent text createdAt conversation');

    if (!msg || msg.senderType !== 'INTEGRATION') {
      return res.status(404).json({ message: 'Integration event message not found' });
    }

    return res.status(200).json({ event: msg });
  } catch (err) {
    console.error('[integrationEvents] getEventMessage error:', err);
    return res.status(500).json({ message: 'Failed to fetch event', error: err.message });
  }
};

/**
 * GET /api/integrations/events?workspaceId=&provider=&status=&limit=20
 * List integration events for a workspace dashboard.
 */
exports.listEvents = async (req, res) => {
  try {
    const { workspaceId, provider, status, limit = 20, before } = req.query;

    if (!workspaceId) {
      return res.status(400).json({ message: 'workspaceId is required' });
    }

    const query = {
      senderType: 'INTEGRATION',
      workspace: workspaceId,
    };

    if (provider) query['integrationMeta.provider'] = provider;
    if (status) query['integrationMeta.status'] = status;
    if (before) query.createdAt = { $lt: new Date(before) };

    const events = await Message.find(query)
      .select('senderType integrationMeta text createdAt conversation')
      .sort({ createdAt: -1 })
      .limit(Math.min(parseInt(limit, 10) || 20, 100));

    return res.status(200).json({ events });
  } catch (err) {
    console.error('[integrationEvents] listEvents error:', err);
    return res.status(500).json({ message: 'Failed to fetch events', error: err.message });
  }
};

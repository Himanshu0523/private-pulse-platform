const { presenceService } = require('../services/presence.service');

const updatePresence = async (req, res, next) => {
  if (req.user && req.user._id) {
    // Asynchronously update lastSeen (don't wait)
    presenceService.heartbeat(req.user._id).catch(err => console.error('Presence heartbeat error:', err));
  }
  next();
};

module.exports = updatePresence;
const { presenceService } = require('../services/presence.service');

exports.getUserPresence = async (req, res) => {
  try {
    const { userId } = req.params;
    // Optionally, check if the requesting user is friends with the target
    const status = await presenceService.getUserStatus(userId);
    return res.status(200).json({ success: true, ...status });
  } catch (error) {
    console.error('Get presence error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

exports.getFriendsPresence = async (req, res) => {
  try {
    // Assume req.user.friends list is available (from Friend model)
    // We'll get friend IDs from the request (or from the user's friends list)
    const { friendIds } = req.body; // or query
    if (!friendIds || !Array.isArray(friendIds)) {
      return res.status(400).json({ success: false, message: 'friendIds array required.' });
    }
    const statuses = await presenceService.getMultipleStatuses(friendIds);
    const result = friendIds.reduce((acc, id, index) => {
      acc[id] = statuses[index];
      return acc;
    }, {});
    return res.status(200).json({ success: true, presence: result });
  } catch (error) {
    console.error('Get friends presence error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};
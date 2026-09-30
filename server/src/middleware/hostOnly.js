const Room = require('../models/Room');

exports.hostOnly = async (req, res, next) => {
  try {
    
    const roomCode = req.params.roomCode?.toUpperCase();
    if (!roomCode) return res.status(400).json({ message: 'Room code is required' });

    const room = await Room.findOne({ roomCode, isActive: true });
    if (!room) return res.status(404).json({ message: 'Active room not found' });

    if (room.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the host can perform this action' });
    }

    req.room = room;
    next();
  } catch (error) {
    console.error('Host authorization error:', error);
    res.status(500).json({ message: 'Authorization check failed' });
  }
};
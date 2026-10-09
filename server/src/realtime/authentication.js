const jwtUtils = require('../utils/jwt');
const User = require('../models/User');

async function authenticateSocket(socket, next) {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers?.authorization?.split(' ')[1];
    if (!token) {
      return next(new Error('Authentication token missing'));
    }
    const decoded = jwtUtils.verifyAccessToken(token);
    if (!decoded || !decoded.userId) {
      return next(new Error('Invalid token'));
    }
    const user = await User.findById(decoded.userId).select('_id displayName email role status avatar');
    if (!user) {
      return next(new Error('User not found'));
    }
    socket.user = user;
    next();
  } catch (err) {
    next(new Error('Authentication failed: ' + err.message));
  }
}

module.exports = { authenticateSocket };

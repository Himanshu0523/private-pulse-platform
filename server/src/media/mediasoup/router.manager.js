const mediasoupManager = require('../../mediasoup/manager');

module.exports = {
  getOrCreateRoom: (roomId) => mediasoupManager.getOrCreateRoom(roomId),
  closeRoom: (roomId) => mediasoupManager.closeRoom(roomId),
};

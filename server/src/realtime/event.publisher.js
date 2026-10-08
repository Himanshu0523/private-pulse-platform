const { getIO } = require('../socket');

class EventPublisher {
  publishToRoom(room, event, payload) {
    const io = getIO();
    if (io) {
      io.to(room).emit(event, payload);
    }
  }

  publishToUser(userId, event, payload) {
    const io = getIO();
    if (io) {
      io.to(`user:${userId}`).emit(event, payload);
    }
  }

  publishGlobal(event, payload) {
    const io = getIO();
    if (io) {
      io.emit(event, payload);
    }
  }
}

module.exports = new EventPublisher();

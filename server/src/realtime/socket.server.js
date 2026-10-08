const { setIO, getIO } = require('../socket');
const { setupRedisAdapter } = require('./adapters/redis.adapter');
const connectionManager = require('./connection.manager');

function initializeSocketServer(io) {
  setIO(io);
  setupRedisAdapter(io);

  io.on('connection', (socket) => {
    if (socket.user?._id) {
      connectionManager.addConnection(socket.user._id, socket);
      socket.join(`user:${socket.user._id}`);
    }

    socket.on('disconnect', () => {
      if (socket.user?._id) {
        connectionManager.removeConnection(socket.user._id, socket);
      }
    });
  });

  return io;
}

module.exports = {
  initializeSocketServer,
  getIO,
};

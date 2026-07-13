const Room = require('../models/Room');

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`User ${socket.userId} connected`);

    // Join a room's socket channel
    socket.on('join-room', async (roomCode) => {
      socket.join(roomCode);

      // Notify others that a user joined (broadcast to everyone except sender)
      socket.to(roomCode).emit('user-joined', {
        userId: socket.userId,
        timestamp: Date.now(),
      });

      const room = await Room.findOne({ roomCode }).populate('participants.user', 'displayName email');
      if (room) {
        io.to(roomCode).emit('room-updated', room); // update all participants
      }
    });

    // Leave room channel
    socket.on('leave-room', async (roomCode) => {
      socket.leave(roomCode);
      const room = await Room.findOne({ roomCode }).populate('host', 'displayName email').populate('participants.user', 'displayName email');
      if (room) {
        io.to(roomCode).emit('room-updated', room);
      }
    });

    // Host controls changes – the client emits this after a successful PUT request
    socket.on('host-controls-changed', (roomCode, updatedSettings) => {
      socket.to(roomCode).emit('room-settings-updated', updatedSettings);
    });

    socket.on('disconnect', () => {
      console.log(`User ${socket.userId} disconnected`);
    });
  });
};
module.exports = (socket, io) => {
  // WebRTC Mesh Signaling Handlers
  socket.on("room:join", (data) => {
    if (!data || !data.roomId) return;
    const { roomId } = data;
    socket.join(roomId);
    
    // Notify others in the room that a user has joined
    socket.to(roomId).emit("room:user-joined", { userId: socket.userId });
    
    // Store roomId on socket for disconnect cleanup
    if(!socket.roomsList) {
      socket.roomsList = new Set();
    }
    socket.roomsList.add(roomId);
    
    console.log(`User ${socket.userId} joined room ${roomId}`);
  });

  socket.on("room:signal", (data) => {
    if (!data || !data.to || !data.signal) return;
    const { to, signal } = data;
    // Send signal to a specific user.
    // The recipient user is joined to their own room `user:${userId}` in server.js
    io.to(`user:${to}`).emit("room:signal", {
      from: socket.userId,
      signal
    });
  });

  // Handle explicit room leave if needed
  socket.on("room:leave", (data) => {
    if (!data || !data.roomId) return;
    const { roomId } = data;
    socket.leave(roomId);
    socket.to(roomId).emit("room:user-left", { userId: socket.userId });
    if(socket.roomsList) {
      socket.roomsList.delete(roomId);
    }
  });

  socket.on("disconnect", () => {
    // If the socket disconnects, we need to notify all rooms they were in
    if(socket.roomsList) {
      socket.roomsList.forEach(roomId => {
        socket.to(roomId).emit("room:user-left", { userId: socket.userId });
      });
    }
  });
};

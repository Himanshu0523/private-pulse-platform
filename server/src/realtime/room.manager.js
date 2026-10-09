class RoomManager {
  joinRoom(socket, roomName) {
    socket.join(roomName);
  }

  leaveRoom(socket, roomName) {
    socket.leave(roomName);
  }
}

module.exports = new RoomManager();

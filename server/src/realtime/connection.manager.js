class ConnectionManager {
  constructor() {
    this.userSocketsMap = new Map();
  }

  addConnection(userId, socket) {
    const key = userId.toString();
    if (!this.userSocketsMap.has(key)) {
      this.userSocketsMap.set(key, new Set());
    }
    this.userSocketsMap.get(key).add(socket.id);
  }

  removeConnection(userId, socket) {
    const key = userId.toString();
    if (this.userSocketsMap.has(key)) {
      const set = this.userSocketsMap.get(key);
      set.delete(socket.id);
      if (set.size === 0) {
        this.userSocketsMap.delete(key);
      }
    }
  }

  getUserSockets(userId) {
    const key = userId.toString();
    return this.userSocketsMap.get(key) || new Set();
  }

  isUserOnline(userId) {
    const key = userId.toString();
    return this.userSocketsMap.has(key) && this.userSocketsMap.get(key).size > 0;
  }
}

module.exports = new ConnectionManager();

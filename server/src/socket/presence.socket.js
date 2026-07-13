const presenceService = require('../services/presence.service');

module.exports = (socket, io) => {
  const userId = socket.userId;

  // 1. On connection, set user as online
  presenceService.setStatus(userId, 'online', { socketId: socket.id });

  // 2. Heartbeat every 30 seconds
  const heartbeatInterval = setInterval(async () => {
    await presenceService.heartbeat(userId);
  }, 30000);

  // 3. Handle manual status updates from client
  socket.on('presence:update', async ({ status, metadata }) => {
    const allowed = ['online', 'away', 'busy', 'typing', 'recording', 'screenSharing', 'inMeeting'];
    if (!allowed.includes(status)) return;
    await presenceService.setStatus(userId, status, metadata);
    // Broadcast to friends or relevant rooms (optional)
    // We'll let clients fetch presence via API or via friend-list updates
  });

  // 4. Typing indicator (short-lived)
  socket.on('presence:typing', async ({ conversationId }) => {
    // Set typing status with TTL shorter? We'll just set and clear after 3 seconds.
    await presenceService.setStatus(userId, 'typing', { conversationId });
    // Automatically revert to 'online' after 3 seconds unless another typing event
    setTimeout(async () => {
      const current = await presenceService.getUserStatus(userId);
      if (current.status === 'typing') {
        await presenceService.setStatus(userId, 'online');
      }
    }, 3000);
  });

  // 5. On disconnect
  socket.on('disconnect', async () => {
    clearInterval(heartbeatInterval);
    // Set offline
    await presenceService.setOffline(userId);
    // Notify friends (optional)
  });
};
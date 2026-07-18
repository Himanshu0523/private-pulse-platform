const {presenceService} = require('../services/presence.service');

const activePresenceSockets = new Map(); // userId -> Set<socketId>
const typingTimeouts = new Map(); // userId -> timeoutId

// ✅ FIX 6: Global Set for fast, memory-efficient lookups
const ALLOWED_STATUS = new Set([
  'online',
  'away',
  'busy',
  'recording',
  'screenSharing',
  'inMeeting'
]);

module.exports = (socket, io) => {
  const userId = socket.userId;
  if (!userId) return;

  let userSockets = activePresenceSockets.get(userId);
  if (!userSockets) {
    userSockets = new Set();
    activePresenceSockets.set(userId, userSockets);
    presenceService.setStatus(userId, 'online', { socketId: socket.id }).catch(console.error);
  }
  userSockets.add(socket.id);

  // ✅ FIX 4: Safety check for disconnected sockets + Try/Catch
  const heartbeatInterval = setInterval(async () => {
    if (!socket.connected) return;
    try {
        await presenceService.heartbeat(userId);
    } catch (err) {
        console.error('Heartbeat error:', err);
    }
  }, 30000);

  socket.on('presence:update', async ({ status, metadata }) => {
    if (!ALLOWED_STATUS.has(status)) return;
    try {
        await presenceService.setStatus(userId, status, metadata);
    } catch (err) {
        console.error('Status update error:', err);
    }
  });

  socket.on('presence:typing', async ({ conversationId }) => {
    try {
        await presenceService.setStatus(userId, 'typing', { conversationId });

        if (typingTimeouts.has(userId)) {
          clearTimeout(typingTimeouts.get(userId));
        }

        const timeout = setTimeout(async () => {
          try {
              const current = await presenceService.getUserStatus(userId);
              if (current && current.status === 'typing') {
                await presenceService.setStatus(userId, 'online');
              }
          } catch (err) {
              console.error('Typing reset error:', err);
          } finally {
              typingTimeouts.delete(userId);
          }
        }, 3000);

        typingTimeouts.set(userId, timeout);
    } catch (err) {
        console.error('Presence typing error:', err);
    }
  });

  socket.on('disconnect', async () => {
    clearInterval(heartbeatInterval);

    // ✅ FIX 5: Prevent memory leaks from lingering timeout objects
    if (typingTimeouts.has(userId)) {
        clearTimeout(typingTimeouts.get(userId));
        typingTimeouts.delete(userId);
    }

    const sockets = activePresenceSockets.get(userId);
    if (sockets) {
      sockets.delete(socket.id);
      if (sockets.size === 0) {
        activePresenceSockets.delete(userId);
        // ✅ FIX 7: Safe offline toggle
        try {
            await presenceService.setOffline(userId);
        } catch (err) {
            console.error('Error setting offline status:', err);
        }
      }
    }
  });
};
const Room = require('../models/Room');
const EVENTS = require('../constants/socketEvents');

/**
 * Room Socket Handlers
 * 
 * Handles:
 *   - Basic room join/leave/disconnect (mesh signaling)
 *   - Participant management (mute, remove, hand-raise, lower-hand, mute-all)
 * 
 * All participant management actions update the MongoDB Room document
 * and broadcast changes to all connected clients in the room.
 */
module.exports = (socket, io) => {
  const userId = socket.userId;

  // ─── BASIC ROOM JOIN/LEAVE (Mesh signaling, kept for compatibility) ────────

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
    io.to(`user:${to}`).emit("room:signal", {
      from: socket.userId,
      signal
    });
  });

  socket.on("room:leave", (data) => {
    if (!data || !data.roomId) return;
    const { roomId } = data;
    socket.leave(roomId);
    socket.to(roomId).emit("room:user-left", { userId: socket.userId });
    if(socket.roomsList) {
      socket.roomsList.delete(roomId);
    }
  });

  // ─── PARTICIPANT MANAGEMENT ─────────────────────────────────────────────────

  /**
   * Helper: Verify that the requesting socket user is the host of the room.
   * Returns { room, error } — if error is set, the caller should abort.
   */
  async function getHostRoom(roomCode) {
    if (!roomCode) return { error: 'roomCode is required' };
    const room = await Room.findOne({ roomCode: roomCode.toUpperCase(), isActive: true })
      .populate('host', '_id')
      .populate('participants.user', 'displayName email avatar');
    if (!room) return { error: 'Room not found' };
    if (room.host._id.toString() !== userId) return { error: 'Only the host can perform this action', room };
    return { room };
  }

  /**
   * Broadcast the updated room document to all participants in the room.
   * Sends the full participant list + host info so clients can refresh their state.
   */
  function broadcastRoomUpdate(roomCode, room) {
    const payload = {
      participants: room.participants,
      host: room.host,
    };
    io.to(roomCode).emit(EVENTS.ROOM_UPDATED, payload);
  }

  // ─── 1. MUTE PARTICIPANT (host only) ──────────────────────────────────────

  socket.on(EVENTS.MUTE_PARTICIPANT, async ({ roomCode, userId: targetUserId }) => {
    try {
      const { room, error } = await getHostRoom(roomCode);
      if (error) {
        console.warn(`[room:mute] Denied: ${error} (by ${userId})`);
        return;
      }

      // Find and toggle mute status in the participant array
      const participant = room.participants.find(
        p => p.user._id.toString() === targetUserId
      );
      if (!participant) {
        console.warn(`[room:mute] User ${targetUserId} not found in room ${roomCode}`);
        return;
      }

      participant.isMuted = true;
      await room.save();

      // Broadcast updated roster to all participants
      broadcastRoomUpdate(roomCode, room);

      // Notify the muted user directly so they can disable their mic track
      io.to(`user:${targetUserId}`).emit(EVENTS.FORCED_MUTE, {
        roomCode,
        mutedBy: userId,
      });

      console.log(`[room:mute] Host ${userId} muted ${targetUserId} in ${roomCode}`);
    } catch (err) {
      console.error('[room:mute] Error:', err.message);
    }
  });

  // ─── 2. REMOVE PARTICIPANT (host only) ────────────────────────────────────

  socket.on(EVENTS.REMOVE_PARTICIPANT, async ({ roomCode, userId: targetUserId }) => {
    try {
      const { room, error } = await getHostRoom(roomCode);
      if (error) {
        console.warn(`[room:remove] Denied: ${error} (by ${userId})`);
        return;
      }

      // Can't remove yourself (the host) via this action
      if (targetUserId === userId) {
        console.warn(`[room:remove] Host tried to remove themselves`);
        return;
      }

      // Remove the participant from the DB document
      room.participants = room.participants.filter(
        p => p.user._id.toString() !== targetUserId
      );
      await room.save();

      // Broadcast updated roster to all remaining participants
      broadcastRoomUpdate(roomCode, room);

      // Notify the removed user directly so their client can redirect them
      io.to(`user:${targetUserId}`).emit(EVENTS.FORCED_REMOVE, {
        roomCode,
        removedBy: userId,
      });

      console.log(`[room:remove] Host ${userId} removed ${targetUserId} from ${roomCode}`);
    } catch (err) {
      console.error('[room:remove] Error:', err.message);
    }
  });

  // ─── 3. RAISE HAND (any participant) ──────────────────────────────────────

  socket.on(EVENTS.RAISE_HAND, async (roomCode) => {
    try {
      if (!roomCode) return;

      const room = await Room.findOne({ roomCode: roomCode.toUpperCase(), isActive: true })
        .populate('participants.user', 'displayName email avatar')
        .populate('host', '_id');
      if (!room) return;

      // The handRaised field may not exist in the schema yet —
      // we set it at runtime on the subdocument and persist via $set
      const participant = room.participants.find(
        p => p.user._id.toString() === userId
      );
      if (!participant) return;

      // Toggle hand raise using a direct update for flexibility
      await Room.updateOne(
        { _id: room._id, 'participants.user': participant.user._id },
        { $set: { 'participants.$.handRaised': true } }
      );

      // Broadcast the hand raise to all participants in the room
      io.to(roomCode).emit(EVENTS.HAND_RAISED, {
        userId,
        displayName: participant.user.displayName,
      });

      console.log(`[room:hand] ${userId} raised hand in ${roomCode}`);
    } catch (err) {
      console.error('[room:raiseHand] Error:', err.message);
    }
  });

  // ─── 4. LOWER HAND (host can lower anyone, user can lower own) ────────────

  socket.on(EVENTS.LOWER_HAND, async ({ roomCode, userId: targetUserId }) => {
    try {
      if (!roomCode) return;

      const room = await Room.findOne({ roomCode: roomCode.toUpperCase(), isActive: true })
        .populate('host', '_id');
      if (!room) return;

      // Either the host or the user themselves can lower their hand
      const isHost = room.host._id.toString() === userId;
      const isSelf = targetUserId === userId;
      if (!isHost && !isSelf) {
        console.warn(`[room:lowerHand] Denied: ${userId} tried to lower ${targetUserId}'s hand`);
        return;
      }

      await Room.updateOne(
        { _id: room._id, 'participants.user': targetUserId },
        { $set: { 'participants.$.handRaised': false } }
      );

      io.to(roomCode).emit(EVENTS.HAND_LOWERED, {
        userId: targetUserId,
      });

      console.log(`[room:hand] ${userId} lowered ${targetUserId}'s hand in ${roomCode}`);
    } catch (err) {
      console.error('[room:lowerHand] Error:', err.message);
    }
  });

  // ─── 5. MUTE ALL (host only) ──────────────────────────────────────────────

  socket.on(EVENTS.MUTE_ALL, async (roomCode) => {
    try {
      const { room, error } = await getHostRoom(roomCode);
      if (error) {
        console.warn(`[room:muteAll] Denied: ${error}`);
        return;
      }

      // Set all non-host participants to muted
      room.participants.forEach(p => {
        if (p.user._id.toString() !== userId) {
          p.isMuted = true;
        }
      });
      await room.save();

      // Broadcast updated roster
      broadcastRoomUpdate(roomCode, room);

      // Notify each non-host participant individually
      room.participants.forEach(p => {
        const pid = p.user._id.toString();
        if (pid !== userId) {
          io.to(`user:${pid}`).emit(EVENTS.FORCED_MUTE, {
            roomCode,
            mutedBy: userId,
          });
        }
      });

      console.log(`[room:muteAll] Host ${userId} muted all in ${roomCode}`);
    } catch (err) {
      console.error('[room:muteAll] Error:', err.message);
    }
  });

  // ─── DISCONNECT CLEANUP ───────────────────────────────────────────────────

  socket.on("disconnect", () => {
    if(socket.roomsList) {
      socket.roomsList.forEach(roomId => {
        socket.to(roomId).emit("room:user-left", { userId: socket.userId });
      });
    }
  });
};

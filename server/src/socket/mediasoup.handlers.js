const mediasoupManager = require('../mediasoup/manager');
const EVENTS = require('../constants/socketEvents');

/**
 * Multi-user Mediasoup signaling handler.
 * 
 * Flow for each participant:
 *   1. ms:joinRoom        → Join/create SFU room, get router capabilities + existing producers
 *   2. ms:createTransport → Create send + recv WebRTC transports (called twice)
 *   3. ms:connectTransport→ Complete DTLS handshake for each transport
 *   4. ms:produce         → Start sending audio/video/screen → broadcast newProducer to room
 *   5. ms:consume         → Subscribe to another participant's producer
 *   6. ms:resumeConsumer  → Unpause a consumer after the client is ready
 *   7. ms:closeProducer   → Stop sending a specific track
 *   8. ms:leaveRoom       → Graceful room exit
 *   9. disconnect         → Cleanup on socket disconnect
 */
module.exports = (socket, io) => {
  const userId = socket.userId; // Set by auth middleware in server.js
  const user = socket.user ? {
    id: socket.userId,
    displayName: socket.user.displayName,
    avatar: socket.user.avatar,
  } : null;

  // ─── 1. JOIN ROOM ───────────────────────────────────────────────────────────
  socket.on(EVENTS.MS_JOIN_ROOM, async ({ roomId }, callback) => {
    try {
      if (!roomId) throw new Error('roomId is required');

      const room = await mediasoupManager.getOrCreateRoom(roomId);

      // Track which room this socket belongs to
      socket.msRoomId = roomId;

      // Join the Socket.IO room so broadcasts (socket.to) work
      socket.join(roomId);

      // Register participant with user object for display purposes
      mediasoupManager.addParticipant(roomId, socket.id, user);

      // Get the router's RTP capabilities for the client Device
      const routerRtpCapabilities = room.router.rtpCapabilities;

      // Collect existing producers so the new joiner can consume them
      const existingProducers = mediasoupManager.getExistingProducers(roomId, socket.id);

      // Collect current participant list for roster display
      const participants = mediasoupManager.getRoomParticipants(roomId);

      // Notify everyone ELSE in the room that a new participant joined
      socket.to(roomId).emit(EVENTS.MS_PARTICIPANT_JOINED, {
        socketId: socket.id,
        userId,
        user,
      });

      console.log(`[ms:joinRoom] ${userId} (${socket.id}) joined room ${roomId} | ${participants.length} participants`);

      callback({
        routerRtpCapabilities,
        existingProducers,
        participants,
      });
    } catch (err) {
      console.error('[ms:joinRoom] Error:', err.message);
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  // ─── 2. CREATE WEBRTC TRANSPORT ─────────────────────────────────────────────
  // BUG FIX: must destructure first arg properly; when client omits data, callback
  // lands as first argument. We handle both cases below.
  socket.on(EVENTS.MS_CREATE_TRANSPORT, async (data, callback) => {
    // Normalise: client may pass { direction } or omit payload entirely
    if (typeof data === 'function') { callback = data; data = {}; }
    try {
      const roomId = socket.msRoomId;
      if (!roomId) throw new Error('Not in a room. Call ms:joinRoom first.');
      
      const transport = await mediasoupManager.createWebRtcTransport(roomId, socket.id);
      
      callback({
        id: transport.id,
        iceParameters: transport.iceParameters,
        iceCandidates: transport.iceCandidates,
        dtlsParameters: transport.dtlsParameters,
      });
    } catch (err) {
      console.error('[ms:createTransport] Error:', err.message);
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  // ─── 3. CONNECT TRANSPORT (DTLS handshake) ─────────────────────────────────
  socket.on(EVENTS.MS_CONNECT_TRANSPORT, async ({ transportId, dtlsParameters }, callback) => {
    try {
      const roomId = socket.msRoomId;
      const participant = mediasoupManager.getParticipant(roomId, socket.id);
      if (!participant) throw new Error('Participant not found');

      const transport = (participant.transports || []).find(t => t.id === transportId);
      if (!transport) throw new Error('Transport not found');

      try {
        await transport.connect({ dtlsParameters });
      } catch (connectErr) {
        if (connectErr.message && connectErr.message.includes('already called')) {
          console.log(`[ms:connectTransport] Transport ${transportId} already connecting/connected, ignoring duplicate connect call`);
          if (typeof callback === 'function') callback({ success: true });
          return;
        }
        throw connectErr;
      }

      if (typeof callback === 'function') callback({ success: true });
    } catch (err) {
      console.error('[ms:connectTransport] Error:', err.message);
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  // ─── 4. PRODUCE (start sending a track) ─────────────────────────────────────
  socket.on(EVENTS.MS_PRODUCE, async ({ transportId, kind, rtpParameters, screen = false }, callback) => {
    try {
      const roomId = socket.msRoomId;
      const participant = mediasoupManager.getParticipant(roomId, socket.id);
      if (!participant) throw new Error('Participant not found');

      const transport = (participant.transports || []).find(t => t.id === transportId);
      if (!transport) throw new Error('Transport not found');

      const producer = await transport.produce({ kind, rtpParameters });
      producer.screen = screen; // Tag screen-share producers

      // BUG FIX: Use mediasoupManager.addProducer() for consistent auto-cleanup wiring.
      // Previously the handler manually pushed to participant.producers bypassing manager
      // auto-cleanup hooks (which remove producer on 'close'), causing zombie producers.
      mediasoupManager.addProducer(roomId, socket.id, producer);

      producer.on('transportclose', () => {
        producer.close();
      });

      // Broadcast to ALL other participants in the room
      socket.to(roomId).emit(EVENTS.MS_NEW_PRODUCER, {
        producerId: producer.id,
        kind,
        socketId: socket.id,
        userId,
        user: participant.user,
        screen,
      });

      console.log(`[ms:produce] ${userId} produced ${kind}${screen ? ' (screen)' : ''} → ${producer.id}`);

      callback({ id: producer.id });
    } catch (err) {
      console.error('[ms:produce] Error:', err.message);
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  // ─── 5. CONSUME (subscribe to a remote producer) ────────────────────────────
  socket.on(EVENTS.MS_CONSUME, async ({ producerId, transportId, rtpCapabilities }, callback) => {
    try {
      const roomId = socket.msRoomId;
      const room = mediasoupManager.getRoom(roomId);
      if (!room) throw new Error('Room not found');

      const participant = mediasoupManager.getParticipant(roomId, socket.id);
      if (!participant) throw new Error('Participant not found');

      const transport = (participant.transports || []).find(t => t.id === transportId);
      if (!transport) throw new Error('Transport not found');

      // Find the producer across all other participants
      let producer = null;
      let producerSocketId = null;
      for (const [sid, p] of room.participants) {
        if (sid === socket.id) continue;
        const found = (p.producers || []).find(prod => prod.id === producerId);
        if (found) {
          producer = found;
          producerSocketId = sid;
          break;
        }
      }
      if (!producer) throw new Error('Producer not found');

      if (!room.router.canConsume({ producerId: producer.id, rtpCapabilities })) {
        throw new Error('Cannot consume: incompatible RTP capabilities');
      }

      const consumer = await transport.consume({
        producerId: producer.id,
        rtpCapabilities,
        paused: true, // Start paused; client will resume after setup
      });

      if (!participant.consumers) participant.consumers = [];
      participant.consumers.push(consumer);

      consumer.on('transportclose', () => {
        consumer.close();
        participant.consumers = participant.consumers.filter(c => c.id !== consumer.id);
      });

      consumer.on('producerclose', () => {
        consumer.close();
        participant.consumers = participant.consumers.filter(c => c.id !== consumer.id);
        // Notify the consuming client that this producer is gone
        socket.emit(EVENTS.MS_PRODUCER_CLOSED, { producerId, consumerId: consumer.id });
      });

      callback({
        consumerId: consumer.id,
        producerId: producer.id,
        kind: consumer.kind,
        rtpParameters: consumer.rtpParameters,
        producerSocketId,
        screen: !!producer.screen,
      });
    } catch (err) {
      console.error('[ms:consume] Error:', err.message);
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  // ─── 6. RESUME CONSUMER ─────────────────────────────────────────────────────
  socket.on(EVENTS.MS_RESUME_CONSUMER, async ({ consumerId }, callback) => {
    try {
      const roomId = socket.msRoomId;
      const participant = mediasoupManager.getParticipant(roomId, socket.id);
      if (!participant) throw new Error('Participant not found');

      const consumer = (participant.consumers || []).find(c => c.id === consumerId);
      if (!consumer) throw new Error('Consumer not found');

      await consumer.resume();
      if (typeof callback === 'function') callback({ success: true });
    } catch (err) {
      console.error('[ms:resumeConsumer] Error:', err.message);
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  // ─── 7. CLOSE PRODUCER (stop a specific track) ──────────────────────────────
  socket.on(EVENTS.MS_CLOSE_PRODUCER, async ({ producerId }, callback) => {
    try {
      const roomId = socket.msRoomId;
      const participant = mediasoupManager.getParticipant(roomId, socket.id);
      if (!participant) throw new Error('Participant not found');

      const producer = (participant.producers || []).find(p => p.id === producerId);
      if (producer) {
        const isScreen = !!producer.screen;
        producer.close();
        participant.producers = participant.producers.filter(p => p.id !== producerId);

        // Notify everyone so they can clean up their consumers
        socket.to(roomId).emit(EVENTS.MS_PRODUCER_CLOSED, {
          producerId,
          socketId: socket.id,
          screen: isScreen,
        });

        if (isScreen) {
          socket.to(roomId).emit(EVENTS.MS_SCREEN_SHARE_STOPPED, {
            socketId: socket.id,
            producerId,
          });
        }
      }
      if (typeof callback === 'function') callback({ success: true });
    } catch (err) {
      console.error('[ms:closeProducer] Error:', err.message);
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  // ─── 8. LEAVE ROOM (graceful) ───────────────────────────────────────────────
  // BUG FIX: client calls socket.emit(EVENTS.MS_LEAVE_ROOM, {}) — when no data
  // payload is provided by old clients, callback becomes the first argument.
  socket.on(EVENTS.MS_LEAVE_ROOM, async (data, callback) => {
    // Normalise: handle both socket.emit('ms:leaveRoom') and socket.emit('ms:leaveRoom', {})
    if (typeof data === 'function') { callback = data; }
    try {
      await cleanupSocket(socket, io);
      if (typeof callback === 'function') callback({ success: true });
    } catch (err) {
      console.error('[ms:leaveRoom] Error:', err.message);
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  // ─── 9. GET ROOM INFO ───────────────────────────────────────────────────────
  socket.on(EVENTS.MS_GET_ROOM_INFO, async (_, callback) => {
    try {
      const roomId = socket.msRoomId;
      if (!roomId) throw new Error('Not in a room');

      const participants = mediasoupManager.getRoomParticipants(roomId);
      const existingProducers = mediasoupManager.getExistingProducers(roomId, socket.id);

      if (typeof callback === 'function') {
        callback({ participants, existingProducers });
      }
    } catch (err) {
      console.error('[ms:getRoomInfo] Error:', err.message);
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  // ─── 10. SET PREFERRED LAYERS (Simulcast / Quality control) ─────────────────
  socket.on(EVENTS.MS_SET_PREFERRED_LAYERS, async ({ consumerId, spatialLayer, temporalLayer }, callback) => {
    try {
      const roomId = socket.msRoomId;
      const participant = mediasoupManager.getParticipant(roomId, socket.id);
      if (!participant) throw new Error('Participant not found');

      const consumer = (participant.consumers || []).find(c => c.id === consumerId);
      if (!consumer) throw new Error('Consumer not found');

      await consumer.setPreferredLayers({ spatialLayer, temporalLayer });
      if (typeof callback === 'function') callback({ success: true });
    } catch (err) {
      console.error('[ms:setPreferredLayers] Error:', err.message);
      if (typeof callback === 'function') callback({ error: err.message });
    }
  });

  // ─── 11. DISCONNECT CLEANUP ─────────────────────────────────────────────────
  socket.on('disconnect', async () => {
    await cleanupSocket(socket, io);
  });
};

/**
 * Shared cleanup logic for both graceful leave and disconnect.
 * Closes all transports/producers/consumers, removes participant from room,
 * and broadcasts the departure + removed producer IDs to remaining peers.
 */
async function cleanupSocket(socket, io) {
  const roomId = socket.msRoomId;
  if (!roomId) return;

  const room = mediasoupManager.getRoom(roomId);
  if (!room) return;

  // Collect producer IDs BEFORE cleanup so we can tell others what to remove
  const producerIds = mediasoupManager.getProducerIds(roomId, socket.id);
  const departingUserId = socket.userId;

  // Close all transports/producers/consumers for this participant
  mediasoupManager.removeParticipant(roomId, socket.id);

  // Leave the Socket.IO room
  socket.leave(roomId);
  socket.msRoomId = null;

  // Broadcast departure to remaining participants
  io.to(roomId).emit(EVENTS.MS_PARTICIPANT_LEFT, {
    socketId: socket.id,
    userId: departingUserId,
    producerIds,
  });

  console.log(`[ms:cleanup] ${departingUserId} (${socket.id}) left room ${roomId} | removed ${producerIds.length} producers`);
}
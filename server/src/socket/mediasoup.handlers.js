const mediasoupManager = require ('../mediasoup/manager');

module.exports = (socket, io) => {
  // JOIN ROOM (create/join a room)
  socket.on ('joinMediasoupRoom', async ({roomId}, callback) => {
    try {
      const room = await mediasoupManager.getOrCreateRoom (roomId);
      // Store roomId on socket for cleanup
      socket.roomId = roomId;

      // Send back router RTP capabilities so client can negotiate
      const routerRtpCapabilities = room.router.rtpCapabilities;

      callback ({routerRtpCapabilities});
    } catch (err) {
      callback ({error: err.message});
    }
  });

  //  CREATE TRANSPORT (WebRTC)
  socket.on ('createWebRtcTransport', async (_, callback) => {
    try {
      const roomId = socket.roomId;

      if (!roomId) throw new Error ('Not in a room');
      const transport = await mediasoupManager.createWebRtcTransport (
        roomId,
        socket.id
      );
      // Send transport parameters to client
      callback ({
        id: transport.id,
        iceParameters: transport.iceParameters,
        iceCandidates: transport.iceCandidates,
        dtlsParameters: transport.dtlsParameters,
      });
    } catch (err) {
      callback ({error: err.message});
    }
  });

  //  CONNECT TRANSPORT (DTLS)
  socket.on (
    'connectWebRtcTransport',
    async ({transportId, dtlsParameters}, callback) => {
      try {
        const roomId = socket.roomId;
        if (!roomId) throw new Error ('Not in a room');

        const room = mediasoupManager.getRoom (roomId);
        if (!room) throw new Error ('Room not found');

        const participant = mediasoupManager.getParticipant (roomId, socket.id);
        if (!participant) throw new Error ('Participant not found');

        const transport = participant.transports.find (
          t => t.id === transportId
        );
        if (!transport) throw new Error ('Transport not found');

        await transport.connect ({dtlsParameters});

        callback ({success: true});
      } catch (err) {
        callback ({error: err.message});
      }
    }
  );

    //  PRODUCE (send media)
    socket.on(
    'produce',
    async ({ transportId, kind, rtpParameters, screen = false }, callback) => { // 1. Accept the screen flag
        try {
        const roomId = socket.roomId;
        if (!roomId) throw new Error('Not in a room');

        const room = mediasoupManager.getRoom(roomId);
        const participant = mediasoupManager.getParticipant(roomId, socket.id);
        if (!participant) throw new Error('Participant not found');

        const transport = participant.transports.find(
            t => t.id === transportId
        );
        if (!transport) throw new Error('Transport not found');

        const producer = await transport.produce({ kind, rtpParameters });

        // 2. Attach the screen flag to the producer object
        producer.screen = screen || false;

        // Store producer
        participant.producers.push(producer);

        // 3. Notify other participants, including the screen flag
        socket.to(roomId).emit('newProducer', {
            producerId: producer.id,
            kind,
            socketId: socket.id,
            screen: producer.screen // <--- Added to payload
        });

        callback({ producerId: producer.id });
        } catch (err) {
        callback({ error: err.message });
        }
    }
    );

  //  CONSUME (receive media)
  socket.on ('consume', async ({producerId, transportId}, callback) => {
    try {
      const roomId = socket.roomId;
      if (!roomId) throw new Error ('Not in a room');
      const room = mediasoupManager.getRoom (roomId);
      const participant = mediasoupManager.getParticipant (roomId, socket.id);
      if (!participant) throw new Error ('Participant not found');

      const transport = participant.transports.find (t => t.id === transportId);
      if (!transport) throw new Error ('Transport not found');

      // Find the producer (owned by another participant) in the same room
      let producer = null;
      for (const [sid, p] of room.participants) {
        if (sid === socket.id) continue;
        const found = p.producers.find (prod => prod.id === producerId);
        if (found) {
          producer = found;
          break;
        }
      }
      if (!producer) throw new Error ('Producer not found');

      const consumer = await transport.consume ({
        producerId: producer.id,
        rtpCapabilities: transport.rtpCapabilities, // from client's routerRtpCapabilities
      });

      // Send consumer parameters to client
      callback ({
        consumerId: consumer.id,
        producerId: producer.id,
        kind: consumer.kind,
        rtpParameters: consumer.rtpParameters,
      });
    } catch (err) {
      callback ({error: err.message});
    }
  });

  // RESUME CONSUMER (start receiving)
  socket.on ('resumeConsumer', async ({consumerId}, callback) => {
    try {
      const roomId = socket.roomId;
      if (!roomId) throw new Error ('Not in a room');
      const room = mediasoupManager.getRoom (roomId);
      const participant = mediasoupManager.getParticipant (roomId, socket.id);
      if (!participant) throw new Error ('Participant not found');

      // We need to find the consumer; we didn't store consumers in participant, but we can store them in a map or look up from transport.
      // For simplicity, we'll store consumers per participant.
      // Let's add a 'consumers' array to participant.
      if (!participant.consumers) participant.consumers = [];
      const consumer = participant.consumers.find (c => c.id === consumerId);
      if (!consumer) throw new Error ('Consumer not found');

      await consumer.resume ();
      callback ({success: true});
    } catch (err) {
      callback ({error: err.message});
    }
  });

  //  CLOSE PRODUCER (stop sending)
  socket.on ('closeProducer', async ({producerId}, callback) => {
    try {
      const roomId = socket.roomId;
      const participant = mediasoupManager.getParticipant (roomId, socket.id);
      if (!participant) throw new Error ('Participant not found');

      const producer = participant.producers.find (p => p.id === producerId);
      if (producer) {
        await producer.close ();
        participant.producers = participant.producers.filter (
          p => p.id !== producerId
        );
      }
      callback ({success: true});
    } catch (err) {
      callback ({error: err.message});
    }
  });

  //  CLEANUP ON DISCONNECT
  socket.on ('disconnect', async () => {
    const roomId = socket.roomId;
    if (!roomId) return;

    const room = mediasoupManager.getRoom (roomId);
    if (!room) return;

    const participant = room.participants.get (socket.id);

    if (participant) {
      // Close all producers
      for (const producer of participant.producers) {
        await producer.close ();
      }
      // Close all transports
      for (const transport of participant.transports) {
        await transport.close ();
      }
      room.participants.delete (socket.id);
      // If room empty, optionally delete router

      if (room.participants.size === 0) {
        // Close router and remove room
        // room.router.close();
        // mediasoupManager.rooms.delete(roomId);
      }
    }
    // Notify others that socket left
    socket.to (roomId).emit ('participantLeft', {socketId: socket.id});
    });

  socket.on ('startScreenShare', async ({transportId}, callback) => {
    try {
    const roomId = socket.roomId;
    if (!roomId) throw new Error ('Not in a room');

    const participant = mediasoupManager.getParticipant (roomId, socket.id);
    if (!participant) throw new Error ('Participant not found');

    const transport = participant.transports.find (t => t.id === transportId);
    if (!transport) throw new Error ('Transport not found');

    callback ({success: true});
    } catch (error) {
    callback ({error: err.message});
    }
  });

  socket.on (
    'produce',
    async ({transportId, kind, rtpParameters, screen = false}, callback) => {
      try {
        const roomId = socket.roomId;
        if (!roomId) throw new Error ('Not in a room');

        const participant = mediasoupManager.getParticipant (roomId, socket.id);
        const transport = participant.transports.find (
          t => t.id === transportId
        );
        if (!transport) throw new Error ('Transport not found');

        // Create the producer
        const producer = await transport.produce ({kind, rtpParameters});

        // Attach the screen flag to the producer object for later tracking
        producer.screen = screen;

        // Add to participant state
        participant.producers.push (producer);

        // Set up producer events (e.g., if it closes)
        producer.on ('transportclose', () => {
          producer.close ();
          participant.producers = participant.producers.filter (
            p => p.id !== producer.id
          );
        });

        // Notify other participants
        socket.to (roomId).emit ('newProducer', {
          producerId: producer.id,
          kind,
          socketId: socket.id,
          screen, // Pass this to the frontend so they know which component to render
        });

        callback ({id: producer.id});
      } catch (err) {
        console.error ('Produce error:', err);
        callback ({error: err.message});
      }
    }
  );

  //  Start screen sharing permission check
  socket.on ('startScreenShare', async ({transportId}, callback) => {
    try {
      const roomId = socket.roomId;
      const participant = mediasoupManager.getParticipant (roomId, socket.id);
      if (!participant) throw new Error ('Participant not found');

      // Verify transport exists
      const transport = participant.transports.find (t => t.id === transportId);
      if (!transport) throw new Error ('Transport not found');

      // Respond success so the client knows they are authorized to call 'produce'
      callback ({success: true});
    } catch (err) {
      callback ({error: err.message});
    }
  });

  // Stop screen sharing
  socket.on ('stopScreenShare', async ({producerId}, callback) => {
    try {
      const roomId = socket.roomId;
      const participant = mediasoupManager.getParticipant (roomId, socket.id);
      if (!participant) throw new Error ('Participant not found');

      // Find and close the specific screen producer
      const producer = participant.producers.find (
        p => p.id === producerId && p.screen === true
      );

      if (producer) {
        await producer.close ();
        participant.producers = participant.producers.filter (
          p => p.id !== producerId
        );

        // Tell everyone to remove the screen-share view
        socket
          .to (roomId)
          .emit ('screenShareStopped', {socketId: socket.id, producerId});
        callback ({success: true});
      } else {
        throw new Error ('Screen producer not found');
      }
    } catch (err) {
      callback ({error: err.message});
    }
  });
};

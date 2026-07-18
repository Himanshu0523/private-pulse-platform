const mediasoup = require('mediasoup');
const config = require('./config');

class MediasoupManager {
  constructor() {
    this.worker = null;
    this.rooms = new Map(); // roomId -> { router, participants, lastActivity }

    // Periodic cleanup of empty rooms
    this.cleanupTimer = setInterval(() => {
      for (const [roomId , room] of this.rooms) {
        if (room.participants.size === 0 && Date.now() - room.lastActivity > 60000) {
          room.router.close();
          this.rooms.delete(roomId);
          console.log('Room cleaned up (idle):', roomId);
        }
      }
    }, 60000);
  }

  async init() {
    this.worker = await mediasoup.createWorker({
      rtcMinPort: config.worker.rtcMinPort,
      rtcMaxPort: config.worker.rtcMaxPort,
      logLevel: config.worker.logLevel,
    });
    console.log('mediasoup worker created');

    this.worker.on('died', () => {
      console.error('mediasoup worker died');
      clearInterval(this.cleanupTimer);
      setTimeout(() => {
        process.exit(1);
      }, 2000);
    });
  }

  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  getParticipant(roomId, socketId) {
    const room = this.getRoom(roomId);
    return room ? room.participants.get(socketId) || null : null;
  }
  
  /**
   * Add a participant to a room, tracking their userId for display purposes.
   * @param {string} roomId 
   * @param {string} socketId 
   * @param {object} [user] - The authenticated user object (for labelling in UI)
   */
  addParticipant(roomId, socketId, user = null) {
    const room = this.getRoom(roomId);
    if (!room) return;

    if (!room.participants.has(socketId)) {
      room.participants.set(socketId , {
        user,
        transports: [],
        producers: [],
        consumers: []
      });
    }
    room.lastActivity = Date.now();
  }

  removeParticipant(roomId , socketId) {
    const room = this.getRoom(roomId);
    if (!room) return;

    const participant = room.participants.get(socketId);
    if (participant) {
        // Iterate over shallow copies to prevent array mutation skipping bugs
        for (const producer of [...(participant.producers || [])]) producer.close();
        for (const consumer of [...(participant.consumers || [])]) consumer.close();
        for (const transport of [...(participant.transports || [])]) transport.close();
    }

    room.participants.delete(socketId);
    room.lastActivity = Date.now();

    if (room.participants.size === 0) {
      room.router.close();
      this.rooms.delete(roomId);
    }
  }
  
  async getOrCreateRoom(roomId) {
    let room = this.getRoom(roomId);
    if (room) {
      room.lastActivity = Date.now();
      return room;
    }

    const router = await this.worker.createRouter({
      mediaCodecs: config.router.mediaCodecs,
    });

    room = { router, participants: new Map(), lastActivity: Date.now() };
    this.rooms.set(roomId, room);
    return room;
  }

  async createWebRtcTransport(roomId, socketId) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error('Room not found');
    room.lastActivity = Date.now();

    const { router } = room;

    const transport = await router.createWebRtcTransport({
      listenIps: config.webRtcTransport.listenIps,
      enableUdp: config.webRtcTransport.enableUdp,
      enableTcp: config.webRtcTransport.enableTcp,
      preferUdp: config.webRtcTransport.preferUdp,
      initialAvailableOutgoingBitrate: config.webRtcTransport.initialAvailableOutgoingBitrate,
    });

    transport.on("dtlsstatechange", (state) => {
        if (state === "closed" || state === "failed") {
            transport.close();
        }
    });

    transport.on("close", () => {
        console.log("Transport closed:", transport.id);
        this.removeTransport(roomId, socketId, transport.id);
    });

    // Ensure participant entry exists (will not overwrite if already there)
    this.addParticipant(roomId, socketId);
    const participant = room.participants.get(socketId);
    participant.transports.push(transport);

    return transport;
  }

  removeTransport(roomId, socketId, transportId) {
      const room = this.getRoom(roomId);
      if (!room) return;
      room.lastActivity = Date.now();

      const participant = room.participants.get(socketId);
      if (participant) {
          participant.transports = participant.transports.filter(t => t.id !== transportId);
      }
  }

  removeProducer(roomId, socketId, producerId) {
      const room = this.getRoom(roomId);
      if (!room) return;
      room.lastActivity = Date.now();

      const participant = room.participants.get(socketId);
      if (participant) {
          participant.producers = participant.producers.filter(p => p.id !== producerId);
      }
  }

  removeConsumer(roomId, socketId, consumerId) {
      const room = this.getRoom(roomId);
      if (!room) return;
      room.lastActivity = Date.now();

      const participant = room.participants.get(socketId);
      if (participant) {
          participant.consumers = participant.consumers.filter(c => c.id !== consumerId);
      }
  }

  addProducer(roomId, socketId, producer) {
      const participant = this.getParticipant(roomId, socketId);
      if (!participant) return;
      
      participant.producers.push(producer);
      
      producer.on("close", () => {
          this.removeProducer(roomId, socketId, producer.id);
      });
  }

  addConsumer(roomId, socketId, consumer) {
      const participant = this.getParticipant(roomId, socketId);
      if (!participant) return;
      
      participant.consumers.push(consumer);
      
      consumer.on("close", () => {
          this.removeConsumer(roomId, socketId, consumer.id);
      });
  }

  /**
   * Get all existing producers in a room EXCEPT from a specific socket.
   * Used when a new participant joins and needs to consume everyone else's streams.
   * Returns: [{ producerId, kind, socketId, userId, screen }]
   */
  getExistingProducers(roomId, excludeSocketId) {
    const room = this.getRoom(roomId);
    if (!room) return [];

    const producers = [];
    for (const [socketId, participant] of room.participants) {
      if (socketId === excludeSocketId) continue;
      for (const producer of (participant.producers || [])) {
        producers.push({
          producerId: producer.id,
          kind: producer.kind,
          socketId,
          userId: participant.user?._id?.toString() || participant.user?.id,
          user: participant.user,
          screen: !!producer.screen,
        });
      }
    }
    return producers;
  }

  /**
   * Get the list of participants currently in a room (socketId + userId).
   * Returns: [{ socketId, userId }]
   */
  getRoomParticipants(roomId) {
    const room = this.getRoom(roomId);
    if (!room) return [];

    const list = [];
    for (const [socketId, participant] of room.participants) {
      list.push({ socketId, userId: participant.user?._id?.toString() || participant.user?.id, user: participant.user });
    }
    return list;
  }

  /**
   * Get all producer IDs for a given socket in a room.
   * Used when a participant disconnects to notify others which producers to remove.
   */
  getProducerIds(roomId, socketId) {
    const participant = this.getParticipant(roomId, socketId);
    if (!participant) return [];
    return (participant.producers || []).map(p => p.id);
  }
}

module.exports = new MediasoupManager();
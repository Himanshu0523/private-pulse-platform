const mediasoup = require('mediasoup');
const config = require('./config');

class MediasoupManager {
  constructor() {
    this.workers = []; // Array of worker objects: { worker, activeRoutersCount, portMin, portMax }
    this.nextWorkerIdx = 0;
    this.rooms = new Map(); // roomId -> { router, workerIdx, participants: Map, lastActivity: number }

    // Periodic cleanup of idle rooms (60s inactivity)
    this.cleanupTimer = setInterval(() => {
      this.cleanupIdleRooms();
    }, 60000);
  }

  /**
   * Initialize worker pool based on available CPU cores.
   * Partitions RTC port ranges per worker to prevent port binding conflicts.
   */
  async init() {
    if (process.env.DISABLE_MEDIASOUP === 'true') {
      console.log('[MediasoupManager] WebRTC Media SFU worker disabled via DISABLE_MEDIASOUP=true (running in signaling/API mode).');
      return;
    }

    const numWorkers = config.numWorkers;
    const minPort = config.worker.rtcMinPort;
    const maxPort = config.worker.rtcMaxPort;
    const portRangePerWorker = Math.floor((maxPort - minPort + 1) / numWorkers);

    console.log(`[MediasoupManager] Initializing ${numWorkers} C++ workers across CPU cores...`);

    for (let i = 0; i < numWorkers; i++) {
      const workerMinPort = minPort + i * portRangePerWorker;
      const workerMaxPort = workerMinPort + portRangePerWorker - 1;

      const workerObj = await this.createWorkerInstance(i, workerMinPort, workerMaxPort);
      this.workers.push(workerObj);
    }

    console.log(`[MediasoupManager] Multi-worker SFU Pool initialized successfully (${this.workers.length} workers).`);
  }

  /**
   * Spawns a single C++ worker process with error and crash monitoring.
   */
  async createWorkerInstance(index, minPort, maxPort) {
    const worker = await mediasoup.createWorker({
      rtcMinPort: minPort,
      rtcMaxPort: maxPort,
      logLevel: config.worker.logLevel,
      logTags: config.worker.logTags,
    });

    const workerObj = {
      index,
      worker,
      activeRoutersCount: 0,
      minPort,
      maxPort,
    };

    console.log(`  -> Worker #${index} spawned (PID: ${worker.pid}) [Ports: ${minPort}-${maxPort}]`);

    worker.on('died', (error) => {
      console.error(`[MediasoupManager] CRITICAL: Worker #${index} (PID: ${worker.pid}) died! Error:`, error);
      // Attempt auto-respawn after brief cooldown
      setTimeout(async () => {
        try {
          console.log(`[MediasoupManager] Respawning Worker #${index}...`);
          const newWorkerObj = await this.createWorkerInstance(index, minPort, maxPort);
          this.workers[index] = newWorkerObj;
        } catch (err) {
          console.error(`[MediasoupManager] Failed to respawn Worker #${index}:`, err);
        }
      }, 2000);
    });

    return workerObj;
  }

  /**
   * Selects the next available worker using round-robin / least-loaded distribution.
   */
  getNextWorker() {
    if (this.workers.length === 0) {
      throw new Error('No Mediasoup workers available');
    }

    // Filter out workers whose C++ process died
    const activeWorkers = this.workers.filter(w => !w.worker.closed);
    if (activeWorkers.length === 0) {
      throw new Error('All Mediasoup C++ workers are offline');
    }

    // Least loaded worker selection
    activeWorkers.sort((a, b) => a.activeRoutersCount - b.activeRoutersCount);
    const selectedWorker = activeWorkers[0];
    return selectedWorker;
  }

  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  getParticipant(roomId, socketId) {
    const room = this.getRoom(roomId);
    return room ? room.participants.get(socketId) || null : null;
  }

  /**
   * Retrieve or instantiate a Mediasoup Router for a given room.
   */
  async getOrCreateRoom(roomId) {
    let room = this.getRoom(roomId);
    if (room) {
      room.lastActivity = Date.now();
      return room;
    }

    const workerObj = this.getNextWorker();
    const router = await workerObj.worker.createRouter({
      mediaCodecs: config.router.mediaCodecs,
    });

    workerObj.activeRoutersCount++;

    room = {
      router,
      workerIndex: workerObj.index,
      participants: new Map(),
      lastActivity: Date.now(),
    };

    this.rooms.set(roomId, room);
    console.log(`[MediasoupManager] Room created: ${roomId} on Worker #${workerObj.index} (Router ID: ${router.id})`);
    return room;
  }

  /**
   * Add participant socket tracking.
   */
  addParticipant(roomId, socketId, user = null) {
    const room = this.getRoom(roomId);
    if (!room) return;

    if (!room.participants.has(socketId)) {
      room.participants.set(socketId, {
        user,
        transports: [],
        producers: [],
        consumers: [],
      });
    }
    room.lastActivity = Date.now();
  }

  removeParticipant(roomId, socketId) {
    const room = this.getRoom(roomId);
    if (!room) return;

    const participant = room.participants.get(socketId);
    if (participant) {
      for (const producer of [...(participant.producers || [])]) producer.close();
      for (const consumer of [...(participant.consumers || [])]) consumer.close();
      for (const transport of [...(participant.transports || [])]) transport.close();
    }

    room.participants.delete(socketId);
    room.lastActivity = Date.now();

    if (room.participants.size === 0) {
      this.closeRoom(roomId);
    }
  }

  closeRoom(roomId) {
    const room = this.getRoom(roomId);
    if (!room) return;

    room.router.close();
    if (this.workers[room.workerIndex]) {
      this.workers[room.workerIndex].activeRoutersCount = Math.max(0, this.workers[room.workerIndex].activeRoutersCount - 1);
    }

    this.rooms.delete(roomId);
    console.log(`[MediasoupManager] Room closed and cleaned up: ${roomId}`);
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
      minimumAvailableOutgoingBitrate: config.webRtcTransport.minimumAvailableOutgoingBitrate,
      maxSctpMessageSize: config.webRtcTransport.maxSctpMessageSize,
    });

    transport.on('dtlsstatechange', (state) => {
      if (state === 'closed' || state === 'failed') {
        transport.close();
      }
    });

    transport.on('close', () => {
      this.removeTransport(roomId, socketId, transport.id);
    });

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

    producer.on('close', () => {
      this.removeProducer(roomId, socketId, producer.id);
    });
  }

  addConsumer(roomId, socketId, consumer) {
    const participant = this.getParticipant(roomId, socketId);
    if (!participant) return;

    participant.consumers.push(consumer);

    consumer.on('close', () => {
      this.removeConsumer(roomId, socketId, consumer.id);
    });
  }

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

  getRoomParticipants(roomId) {
    const room = this.getRoom(roomId);
    if (!room) return [];

    const list = [];
    for (const [socketId, participant] of room.participants) {
      list.push({ socketId, userId: participant.user?._id?.toString() || participant.user?.id, user: participant.user });
    }
    return list;
  }

  getProducerIds(roomId, socketId) {
    const participant = this.getParticipant(roomId, socketId);
    if (!participant) return [];
    return (participant.producers || []).map(p => p.id);
  }

  cleanupIdleRooms() {
    for (const [roomId, room] of this.rooms) {
      if (room.participants.size === 0 && Date.now() - room.lastActivity > 60000) {
        this.closeRoom(roomId);
      }
    }
  }
}

module.exports = new MediasoupManager();
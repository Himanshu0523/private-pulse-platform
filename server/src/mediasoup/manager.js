const mediasoup = require('mediasoup');
const config = require('./config');

class MediasoupManager {
  constructor() {
    this.worker = null;
    this.rooms = new Map(); // roomId -> { router, participants: Map(socketId -> { transports, producers }) }
  }

  async init() {
    this.worker = await mediasoup.createWorker({
      rtcMinPort: config.worker.rtcMinPort,
      rtcMaxPort: config.worker.rtcMaxPort,
      logLevel: config.worker.logLevel,
    });
    console.log('mediasoup worker created');
    // worker.on('died', () => process.exit(1));
  }

  // Create or get a room
  async getOrCreateRoom(roomId) {
    if (this.rooms.has(roomId)) {
      return this.rooms.get(roomId);
    }
    // Create a router for the room
    const router = await this.worker.createRouter({
      mediaCodecs: [
        {
          kind: 'audio',
          mimeType: 'audio/opus',
          clockRate: 48000,
          channels: 2,
        },
        {
          kind: 'video',
          mimeType: 'video/VP8',
          clockRate: 90000,
          parameters: { 'x-google-start-bitrate': 1000 },
        },
      ],
    });
    const room = { router, participants: new Map() };
    this.rooms.set(roomId, room);
    return room;
  }

  // Create a WebRTC transport for a participant
  async createWebRtcTransport(roomId, socketId) {
    const room = this.rooms.get(roomId);
    if (!room) throw new Error('Room not found');

    const { router } = room;
    const transport = await router.createWebRtcTransport({
      listenIps: config.webRtcTransport.listenIps,
      enableUdp: config.webRtcTransport.enableUdp,
      enableTcp: config.webRtcTransport.enableTcp,
      preferUdp: config.webRtcTransport.preferUdp,
      initialAvailableOutgoingBitrate: config.webRtcTransport.initialAvailableOutgoingBitrate,
    });

    // Store transport in participant data
    if (!room.participants.has(socketId)) {
      room.participants.set(socketId, { transports: [], producers: [] });
    }
    const participant = room.participants.get(socketId);
    participant.transports.push(transport);

    return transport;
  }

  // Get room and participant data
  getRoom(roomId) { return this.rooms.get(roomId); }

  getParticipant(roomId, socketId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    return room.participants.get(socketId) || null;
  }
}

module.exports = new MediasoupManager();
    
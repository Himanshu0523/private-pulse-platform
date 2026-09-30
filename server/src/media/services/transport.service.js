/**
 * TransportService
 * Wraps Mediasoup WebRtcTransport creation and lifecycle with state machine integration.
 */

const sfuScheduler = require('./sfu-scheduler');
const { transition, TRANSPORT_STATES } = require('../state/transport.state');
const { MediaError, MEDIA_ERRORS } = require('../signaling/errors');

class TransportService {
  constructor() {
    // Map: transportId -> { id, participantSessionId, mediaSessionId, direction, state, rtcTransport }
    this.transports = new Map();
  }

  /**
   * Creates a new WebRtcTransport bound to a ParticipantSession.
   */
  async createTransport({ participantSession, mediaSession, direction = 'send' }) {
    if (!participantSession || !mediaSession) {
      throw new MediaError(MEDIA_ERRORS.INVALID_REQUEST, "ParticipantSession and MediaSession are required");
    }

    const router = sfuScheduler.getRouter(mediaSession.id);
    if (!router) {
      throw new MediaError(MEDIA_ERRORS.MEDIA_SESSION_NOT_FOUND, "Router not allocated for MediaSession");
    }

    const rtcTransport = await router.createWebRtcTransport({
      listenIps: [
        {
          ip: process.env.MEDIASOUP_LISTEN_IP || '127.0.0.1',
          announcedIp: process.env.ANNOUNCED_IP || null
        }
      ],
      enableUdp: true,
      enableTcp: true,
      preferUdp: true
    });

    const transportRecord = {
      id: rtcTransport.id,
      participantSessionId: participantSession.id,
      mediaSessionId: mediaSession.id,
      direction,
      state: TRANSPORT_STATES.NEW,
      updatedAt: new Date(),
      rtcTransport,
      iceParameters: rtcTransport.iceParameters,
      iceCandidates: rtcTransport.iceCandidates,
      dtlsParameters: rtcTransport.dtlsParameters
    };

    // Monitor DTLS state changes
    rtcTransport.on('dtlsstatechange', (dtlsState) => {
      if (dtlsState === 'connecting' && transportRecord.state === TRANSPORT_STATES.NEW) {
        transition(transportRecord, TRANSPORT_STATES.CONNECTING);
      } else if (dtlsState === 'connected') {
        transition(transportRecord, TRANSPORT_STATES.CONNECTED);
      } else if (dtlsState === 'failed') {
        transition(transportRecord, TRANSPORT_STATES.FAILED);
      } else if (dtlsState === 'closed') {
        transition(transportRecord, TRANSPORT_STATES.CLOSED);
      }
    });

    this.transports.set(rtcTransport.id, transportRecord);
    return transportRecord;
  }

  /**
   * Connects transport DTLS parameters from client.
   */
  async connectTransport({ transportId, participantSessionId, dtlsParameters }) {
    const record = this.transports.get(transportId);
    if (!record) {
      throw new MediaError(MEDIA_ERRORS.TRANSPORT_NOT_FOUND, "Transport not found");
    }
    if (record.participantSessionId !== participantSessionId) {
      throw new MediaError(MEDIA_ERRORS.TRANSPORT_NOT_OWNED, "Transport not owned by participant");
    }

    if (record.state === TRANSPORT_STATES.NEW) {
      transition(record, TRANSPORT_STATES.CONNECTING);
    }

    await record.rtcTransport.connect({ dtlsParameters });
    transition(record, TRANSPORT_STATES.CONNECTED);

    return record;
  }

  getTransport(transportId) {
    return this.transports.get(transportId) || null;
  }

  closeTransport(transportId) {
    const record = this.transports.get(transportId);
    if (record) {
      if (record.state !== TRANSPORT_STATES.CLOSED) {
        transition(record, TRANSPORT_STATES.CLOSED);
      }
      record.rtcTransport.close();
      this.transports.delete(transportId);
    }
  }
}

module.exports = new TransportService();

const mediasoupManager = require('../../../src/mediasoup/manager');
const mediaSessionService = require('../../../src/media/services/media-session.service');
const transportService = require('../../../src/media/services/transport.service');
const producerConsumerService = require('../../../src/media/services/producer-consumer.service');

describe('Stage B — Single-Node Vertical Slice Integration Test', () => {
  beforeAll(async () => {
    await mediasoupManager.init();
  });

  afterAll(async () => {
    if (mediasoupManager.cleanupTimer) {
      clearInterval(mediasoupManager.cleanupTimer);
    }
  });

  it('should execute complete single-node flow: JOIN -> Transport -> Connect -> Produce -> Consume -> LEAVE', async () => {
    const roomId = 'room-vertical-slice-1';

    // 1. Participant A Joins Room
    const { mediaSession: mediaSessionA, participantSession: participantA } =
      await mediaSessionService.joinParticipant({
        roomId,
        userId: 'user-producer-1',
        socketId: 'sock-prod-1'
      });

    expect(mediaSessionA.state).toBe('ACTIVE');
    expect(participantA.state).toBe('ACTIVE');
    expect(mediaSessionA.generation).toBe(1);
    expect(participantA.generation).toBe(1);

    // 2. Create Send Transport for Participant A
    const sendTransportA = await transportService.createTransport({
      participantSession: participantA,
      mediaSession: mediaSessionA,
      direction: 'send'
    });

    expect(sendTransportA.id).toBeDefined();
    expect(sendTransportA.state).toBe('new');

    // 3. Connect Send Transport (Simulate DTLS handshake)
    await transportService.connectTransport({
      transportId: sendTransportA.id,
      participantSessionId: participantA.id,
      dtlsParameters: {
        role: 'server',
        fingerprints: [
          {
            algorithm: 'sha-256',
            value: '00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF'
          }
        ]
      }
    });

    expect(sendTransportA.state).toBe('connected');

    // 4. Produce Audio Track from Participant A
    const producerA = await producerConsumerService.produce({
      transportId: sendTransportA.id,
      participantSession: participantA,
      mediaSession: mediaSessionA,
      kind: 'audio',
      rtpParameters: {
        mid: '0',
        codecs: [
          {
            mimeType: 'audio/opus',
            payloadType: 111,
            clockRate: 48000,
            channels: 2
          }
        ],
        headerExtensions: [],
        encodings: [{ ssrc: 11111111 }]
      }
    });

    expect(producerA.id).toBeDefined();
    expect(producerA.state).toBe('active');

    // 5. Participant B Joins Same Room
    const { mediaSession: mediaSessionB, participantSession: participantB } =
      await mediaSessionService.joinParticipant({
        roomId,
        userId: 'user-consumer-1',
        socketId: 'sock-cons-1'
      });

    expect(mediaSessionB.id).toBe(mediaSessionA.id);

    // 6. Create Recv Transport for Participant B
    const recvTransportB = await transportService.createTransport({
      participantSession: participantB,
      mediaSession: mediaSessionB,
      direction: 'recv'
    });

    await transportService.connectTransport({
      transportId: recvTransportB.id,
      participantSessionId: participantB.id,
      dtlsParameters: {
        role: 'server',
        fingerprints: [
          {
            algorithm: 'sha-256',
            value: '00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF'
          }
        ]
      }
    });

    // 7. Consume Producer A on Recv Transport B
    const rtpCapabilitiesB = {
      codecs: [
        {
          mimeType: 'audio/opus',
          kind: 'audio',
          preferredPayloadType: 111,
          clockRate: 48000,
          channels: 2
        }
      ],
      headerExtensions: []
    };

    const consumerB = await producerConsumerService.consume({
      transportId: recvTransportB.id,
      producerId: producerA.id,
      participantSession: participantB,
      mediaSession: mediaSessionB,
      rtpCapabilities: rtpCapabilitiesB
    });

    expect(consumerB.id).toBeDefined();
    expect(consumerB.state).toBe('paused'); // Started paused

    // 8. Resume Consumer B
    await producerConsumerService.resumeConsumer(consumerB.id, participantB.id);
    expect(consumerB.state).toBe('active');

    // 9. Leave Participants & Teardown
    await mediaSessionService.leaveParticipant(participantA.id);
    await mediaSessionService.leaveParticipant(participantB.id);

    expect(mediaSessionService.getMediaSession(mediaSessionA.id).state).toBe('ENDED');
  });
});

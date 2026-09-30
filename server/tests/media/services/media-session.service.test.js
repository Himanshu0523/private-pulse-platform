const mediasoupManager = require('../../../src/mediasoup/manager');
const mediaSessionService = require('../../../src/media/services/media-session.service');

describe('MediaSession Service', () => {
  beforeAll(async () => {
    await mediasoupManager.init();
  });

  afterAll(async () => {
    if (mediasoupManager.cleanupTimer) {
      clearInterval(mediasoupManager.cleanupTimer);
    }
  });

  it('should manage participant join and session creation', async () => {
    const result = await mediaSessionService.joinParticipant({
      roomId: 'room-svc-1',
      userId: 'user-alice',
      socketId: 'sock-1'
    });

    expect(result.mediaSession).toBeDefined();
    expect(result.participantSession).toBeDefined();
    expect(result.participantSession.userId).toBe('user-alice');
    expect(result.participantSession.state).toBe('ACTIVE');
    expect(result.mediaSession.state).toBe('ACTIVE');
  });

  it('should handle temporary disconnect and resume with generation check', async () => {
    const { participantSession } = await mediaSessionService.joinParticipant({
      roomId: 'room-svc-2',
      userId: 'user-bob',
      socketId: 'sock-2'
    });

    mediaSessionService.handleParticipantDisconnect(participantSession.id);
    expect(participantSession.state).toBe('TEMPORARILY_DISCONNECTED');

    // Resume with valid generation
    const resumed = await mediaSessionService.resumeParticipant({
      participantSessionId: participantSession.id,
      socketId: 'sock-2-new',
      participantGeneration: 1
    });

    expect(resumed.participantSession.state).toBe('ACTIVE');
    expect(resumed.participantSession.socketId).toBe('sock-2-new');
  });

  it('should reject resume with stale generation', async () => {
    const { participantSession } = await mediaSessionService.joinParticipant({
      roomId: 'room-svc-3',
      userId: 'user-charlie',
      socketId: 'sock-3'
    });

    await expect(
      mediaSessionService.resumeParticipant({
        participantSessionId: participantSession.id,
        socketId: 'sock-3-new',
        participantGeneration: 0
      })
    ).rejects.toThrow('Stale participant generation');
  });
});

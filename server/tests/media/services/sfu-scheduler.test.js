const mediasoupManager = require('../../../src/mediasoup/manager');
const sfuScheduler = require('../../../src/media/services/sfu-scheduler');
const { MediaSession } = require('../../../src/media/domain/media-session');

describe('SFU Scheduler Service', () => {
  beforeAll(async () => {
    await mediasoupManager.init();
  });

  afterAll(async () => {
    if (mediasoupManager.cleanupTimer) {
      clearInterval(mediasoupManager.cleanupTimer);
    }
  });

  it('should allocate a Router for a new MediaSession', async () => {
    const session = new MediaSession({ id: 'm-sched-1', roomId: 'room-sched-1' });
    const router = await sfuScheduler.allocateRouter(session);

    expect(router).toBeDefined();
    expect(router.id).toBeDefined();
    expect(session.sfuNodeId).toBe('node-local');
    expect(session.workerId).toBeDefined();
    expect(session.routerId).toBe(router.id);
    expect(session.state).toBe('ACTIVE');
  });

  it('should release Router cleanly when MediaSession ends', async () => {
    const session = new MediaSession({ id: 'm-sched-2', roomId: 'room-sched-2' });
    await sfuScheduler.allocateRouter(session);
    expect(sfuScheduler.getRouter(session.id)).toBeDefined();

    await sfuScheduler.releaseRouter(session);
    expect(sfuScheduler.getRouter(session.id)).toBeNull();
    expect(session.state).toBe('ENDED');
  });
});

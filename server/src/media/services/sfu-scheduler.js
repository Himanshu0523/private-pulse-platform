/**
 * SFU Scheduler (Single-Node Engine)
 * 
 * Responsible for worker allocation and Mediasoup Router binding for MediaSession entities.
 */

const mediasoupManager = require('../../mediasoup/manager');
const { transition, STATES } = require('../state/media-session.state');

class SFUScheduler {
  constructor() {
    // Map: mediaSessionId -> { router, workerIndex }
    this.activeRouters = new Map();
  }

  /**
   * Allocates a Mediasoup Router for a given MediaSession entity.
   */
  async allocateRouter(mediaSession) {
    if (!mediaSession || !mediaSession.id) {
      throw new Error("Invalid MediaSession provided for router allocation");
    }

    // Check if router already allocated for this session
    if (this.activeRouters.has(mediaSession.id)) {
      return this.activeRouters.get(mediaSession.id).router;
    }

    // Allocate from MediasoupManager (least-loaded worker selection)
    const roomContainer = await mediasoupManager.getOrCreateRoom(mediaSession.roomId);
    const router = roomContainer.router;

    this.activeRouters.set(mediaSession.id, {
      router,
      workerIndex: roomContainer.workerIndex
    });

    mediaSession.sfuNodeId = "node-local";
    mediaSession.workerId = `worker-${roomContainer.workerIndex}`;
    mediaSession.routerId = router.id;

    if (mediaSession.state === STATES.CREATING || mediaSession.state === STATES.RECOVERING) {
      transition(mediaSession, STATES.ACTIVE);
    }

    return router;
  }

  /**
   * Retrieves an active Mediasoup Router instance by mediaSessionId.
   */
  getRouter(mediaSessionId) {
    const entry = this.activeRouters.get(mediaSessionId);
    return entry ? entry.router : null;
  }

  /**
   * Releases and closes the Router assigned to a MediaSession.
   */
  async releaseRouter(mediaSession) {
    if (!mediaSession || !mediaSession.id) return;

    const entry = this.activeRouters.get(mediaSession.id);
    if (entry) {
      this.activeRouters.delete(mediaSession.id);
    }

    mediasoupManager.closeRoom(mediaSession.roomId);

    if (mediaSession.state !== STATES.ENDED && mediaSession.state !== STATES.ENDING) {
      transition(mediaSession, STATES.ENDING);
      transition(mediaSession, STATES.ENDED);
    }
  }
}

module.exports = new SFUScheduler();

const mediasoupManager = require('../../mediasoup/manager');

module.exports = {
  init: () => mediasoupManager.init(),
  getWorker: () => mediasoupManager.getLeastLoadedWorker(),
  getWorkers: () => mediasoupManager.workers,
};

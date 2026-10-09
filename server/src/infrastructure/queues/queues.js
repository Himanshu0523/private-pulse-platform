const integrationQueues = require('../../queues/integrationQueues');
const linkPreviewQueue = require('../../queues/linkPreview.queue');

module.exports = {
  ...integrationQueues,
  linkPreviewQueue,
};

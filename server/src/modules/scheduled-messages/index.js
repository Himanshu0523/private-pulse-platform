const scheduledMessageController = require('./interfaces/scheduled-message.controller');
const scheduledMessageRoutes = require('./interfaces/scheduled-message.routes');

module.exports = {
  interfaces: {
    scheduledMessageController,
    scheduledMessageRoutes,
  },
};

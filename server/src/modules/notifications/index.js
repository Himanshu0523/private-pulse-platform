const notificationController = require('./interfaces/notification.controller');
const notificationRoutes = require('./interfaces/notification.routes');
const Notification = require('../../models/Notification');

module.exports = {
  interfaces: {
    notificationController,
    notificationRoutes,
  },
  infrastructure: {
    notificationModel: Notification,
  },
};

const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const notificationController = require('../controllers/notification.controller');
const {
  validateNotificationId,
  validateNotificationQuery,
} = require('../validators/notification.validator');

router.use(authMiddleware);

router.get('/', validateNotificationQuery, notificationController.getNotifications);
router.patch('/:notificationId/read', validateNotificationId, notificationController.markAsRead);
router.patch('/mark-all-read', notificationController.markAllAsRead);
router.get('/unread-count', notificationController.getUnreadCount);

module.exports = router;
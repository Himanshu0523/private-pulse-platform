const notificationService = require('../services/notification.service');

exports.getNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const result = await notificationService.getUserNotifications(req.user._id, parseInt(page), parseInt(limit));
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error('Get notifications error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const notification = await notificationService.markAsRead(notificationId, req.user._id);
    return res.status(200).json({ success: true, notification });
  } catch (error) {
    console.error('Mark as read error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Internal Server Error.' });
  }
};

exports.markAllAsRead = async (req, res) => {
  try {
    await notificationService.markAllAsRead(req.user._id);
    return res.status(200).json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    console.error('Mark all read error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

exports.getUnreadCount = async (req, res) => {
  try {
    const count = await notificationService.getUnreadCount(req.user._id);
    return res.status(200).json({ success: true, count });
  } catch (error) {
    console.error('Unread count error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

exports.deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const result = await notificationService.deleteNotification(notificationId, req.user._id);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Delete notification error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Internal Server Error.' });
  }
};

exports.clearNotifications = async (req, res) => {
  try {
    const { filter = 'all' } = req.query; // 'all' | 'read'
    const result = await notificationService.clearNotifications(req.user._id, filter);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Clear notifications error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

exports.toggleNotificationRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const notification = await notificationService.toggleNotificationRead(notificationId, req.user._id);
    return res.status(200).json({ success: true, notification });
  } catch (error) {
    console.error('Toggle notification error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Internal Server Error.' });
  }
};

exports.createTestNotification = async (req, res) => {
  try {
    const { type = 'system', title, message, url, provider } = req.body;
    const io = req.app.get('io');
    
    const notification = await notificationService.createNotification({
      recipient: req.user._id,
      type,
      from: req.user._id,
      payload: {
        title: title || 'Pulse System Notification',
        message: message || 'This is a live test notification generated from your activity stream.',
        url: url || '/notifications',
        provider: provider || (type === 'github_event' ? 'github' : type === 'integration_event' ? 'plugin' : undefined)
      },
      io,
      force: true
    });

    return res.status(201).json({ success: true, notification });
  } catch (error) {
    console.error('Create test notification error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Internal Server Error.' });
  }
};
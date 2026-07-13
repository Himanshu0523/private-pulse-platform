const Notification = require('../models/Notification');

class NotificationService {
  // Create a notification and emit via socket
  async createNotification({
    recipient,
    type,
    referenceId,
    from,
    conversation,
    payload = {},
    io,
    socketId, // optionally send directly to a socket
  }) {
    // Save to DB
    const notification = await Notification.create({
      recipient,
      type,
      referenceId,
      from,
      conversation,
      payload,
    });

    // Populate sender info for client
    const populated = await Notification.findById(notification._id)
      .populate('from', 'displayName email avatar')
      .populate('conversation', 'groupName isGroup participants')
      .lean();

    // Emit real-time event to recipient
    if (io) {
      const room = `user:${recipient}`; // we can use user-specific room
      io.to(room).emit('new-notification', populated);
    }

    // If a specific socket ID is provided, send directly
    if (socketId && io) {
      io.to(socketId).emit('new-notification', populated);
    }

    return populated;
  }

  // Mark a notification as read
  async markAsRead(notificationId, userId) {
    const notification = await Notification.findOne({ _id: notificationId, recipient: userId });
    if (!notification) throw new Error('Notification not found or unauthorized');
    notification.read = true;
    notification.readAt = new Date();
    await notification.save();
    return notification;
  }

  // Mark all notifications as read for a user
  async markAllAsRead(userId) {
    await Notification.updateMany(
      { recipient: userId, read: false },
      { read: true, readAt: new Date() }
    );
    return { success: true };
  }

  // Get unread count
  async getUnreadCount(userId) {
    return await Notification.countDocuments({ recipient: userId, read: false });
  }

  // Get notifications with pagination
  async getUserNotifications(userId, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [notifications, total] = await Promise.all([
      Notification.find({ recipient: userId })
        .populate('from', 'displayName email avatar')
        .populate('conversation', 'groupName isGroup')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments({ recipient: userId }),
    ]);
    return { notifications, total, page, limit, pages: Math.ceil(total / limit) };
  }
}

module.exports = new NotificationService();
const Notification = require('../models/Notification');
const User = require('../models/User');
const { isInDND } = require('./notificationDigest.service');

class NotificationService {
  /**
   * Create and emit a notification, respecting user preferences.
   *
   * @param {Object} options
   * @param {string} options.recipient - user ID
   * @param {string} options.type - e.g., 'new_message', 'mention', 'incoming_call'
   * @param {string} options.referenceId - related message/call ID
   * @param {string} options.from - sender ID
   * @param {string} options.conversation - conversation ID (if applicable)
   * @param {Object} options.payload - additional data (snippet, messageId, etc.)
   * @param {Object} options.io - Socket.IO instance
   * @param {string} options.socketId - optional direct socket
   * @param {boolean} options.force - ignore DND/mute and always emit (for critical alerts)
   */
  async createNotification({
    recipient,
    type,
    referenceId,
    from,
    conversation,
    payload = {},
    io,
    socketId,
    force = false,
  }) {
    // 1. Always save the notification
    const notification = await Notification.create({
      recipient,
      type,
      referenceId,
      from,
      conversation,
      payload,
    });

    const populated = await Notification.findById(notification._id)
      .populate('from', 'displayName email avatar')
      .populate('conversation', 'groupName isGroup participants')
      .lean();

    // 2. Determine if we should suppress real‑time delivery
    let shouldEmit = true;
    if (!force) {
      try {
        const user = await User.findById(recipient).select('settings.notifications').lean();
        if (user) {
          const prefs = user.settings?.notifications;

          // Check muted conversations (only for message‑related types)
          if (
            conversation &&
            ['new_message', 'mention', 'thread_reply'].includes(type) &&
            prefs?.mutedConversations?.some(
              id => id.toString() === conversation.toString()
            )
          ) {
            shouldEmit = false;
          }

          // Check DND (unless keyword match or type is 'mention' or 'thread_reply')
          if (shouldEmit && prefs?.dnd?.enabled && isInDND(user)) {
            // Bypass DND if keyword alert is triggered
            const keywords = prefs.keywords || [];
            const snippet = (payload.snippet || '').toLowerCase();
            const hasKeyword = keywords.some(k => snippet.includes(k));

            if (!hasKeyword && type !== 'mention' && type !== 'thread_reply') {
              shouldEmit = false;
            }
          }
        }
      } catch (err) {
        // If user fetch fails, we still emit (better to err on delivery side)
        console.error('Notification preference check failed:', err);
      }
    }

    // 3. Emit if allowed (or forced)
    if (shouldEmit && io) {
      const room = `user:${recipient}`;
      io.to(room).emit('new-notification', populated);
      if (socketId) {
        io.to(socketId).emit('new-notification', populated);
      }
    }

    return populated;
  }

  // ... keep all existing methods unchanged ...
  async markAsRead(notificationId, userId) {
    const notification = await Notification.findOne({ _id: notificationId, recipient: userId });
    if (!notification) throw new Error('Notification not found or unauthorized');
    notification.read = true;
    notification.readAt = new Date();
    await notification.save();
    return notification;
  }

  async markAllAsRead(userId) {
    await Notification.updateMany(
      { recipient: userId, read: false },
      { read: true, readAt: new Date() }
    );
    return { success: true };
  }

  async getUnreadCount(userId) {
    return await Notification.countDocuments({ recipient: userId, read: false });
  }

  async getUserNotifications(userId, page = 1, limit = 50) {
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

  async deleteNotification(notificationId, userId) {
    const notification = await Notification.findOneAndDelete({ _id: notificationId, recipient: userId });
    if (!notification) throw new Error('Notification not found or unauthorized');
    return { success: true, message: 'Notification deleted.' };
  }

  async clearNotifications(userId, filter = 'all') {
    const query = { recipient: userId };
    if (filter === 'read') {
      query.read = true;
    }
    await Notification.deleteMany(query);
    return { success: true, message: `All ${filter} notifications cleared.` };
  }

  async toggleNotificationRead(notificationId, userId) {
    const notification = await Notification.findOne({ _id: notificationId, recipient: userId });
    if (!notification) throw new Error('Notification not found or unauthorized');
    notification.read = !notification.read;
    notification.readAt = notification.read ? new Date() : null;
    await notification.save();
    return notification;
  }
}

module.exports = new NotificationService();
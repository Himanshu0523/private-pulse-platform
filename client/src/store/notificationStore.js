import { create } from 'zustand';
import apiClient from '@/services/axios';

export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async () => {
    set({ isLoading: true });
    try {
      const { data } = await apiClient.get('/notifications');
      const notifications = data.notifications || data || [];
      set({ notifications, isLoading: false });
      return notifications;
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
      set({ isLoading: false });
      return [];
    }
  },

  fetchUnreadCount: async () => {
    try {
      const { data } = await apiClient.get('/notifications/unread-count');
      const count = data.unreadCount ?? data.count ?? 0;
      set({ unreadCount: count });
      return count;
    } catch (err) {
      console.error('Failed to fetch unread count:', err);
      return 0;
    }
  },

  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    }));
  },

  markAsRead: async (notificationId) => {
    try {
      await apiClient.patch(`/notifications/${notificationId}/read`);
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n._id === notificationId ? { ...n, read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (err) {
      console.error('Failed to mark notification read:', err);
    }
  },

  markAllAsRead: async () => {
    try {
      await apiClient.patch('/notifications/mark-all-read');
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
        unreadCount: 0,
      }));
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
    }
  },
}));

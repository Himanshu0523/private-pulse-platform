import apiClient from '@/services/axios'

export const getNotifications = async ({ page = 1, limit = 20 }) => {
  const { data } = await apiClient.get('/notifications', { params: { page, limit } })
  return data   // { notifications, pagination }
}

export const getUnreadCount = async () => {
  const { data } = await apiClient.get('/notifications/unread-count')
  return data.count
}

export const markAsRead = async (notificationId) => {
  const { data } = await apiClient.patch(`/notifications/${notificationId}/read`)
  return data
}

export const markAllAsRead = async () => {
  const { data } = await apiClient.patch('/notifications/mark-all-read')
  return data
}

export const toggleNotificationRead = async (notificationId) => {
  const { data } = await apiClient.patch(`/notifications/${notificationId}/toggle-read`)
  return data
}

export const deleteNotification = async (notificationId) => {
  const { data } = await apiClient.delete(`/notifications/${notificationId}`)
  return data
}

export const clearNotifications = async (filter = 'all') => {
  const { data } = await apiClient.delete('/notifications', { params: { filter } })
  return data
}

export const createTestNotification = async (payload) => {
  const { data } = await apiClient.post('/notifications/test', payload)
  return data
}
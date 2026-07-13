import { useEffect } from 'react'
import { getSocket } from '@/services/socket'
import { useNotificationStore } from '../store/notificationStore'

export function useNotificationSocket() {
  const incrementUnread = useNotificationStore((s) => s.incrementUnread)

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return

    socket.on('new-notification', (notification) => {
      // Increment unread count
      incrementUnread()
      // Optionally show a toast (we already have toast context, but careful with duplication)
    })

    return () => {
      socket.off('new-notification')
    }
  }, [incrementUnread])
}
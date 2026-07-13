import { useQuery } from '@tanstack/react-query'
import { getUnreadCount } from '../api/notifications'
import { useNotificationStore } from '../store/notificationStore'
import { useEffect } from 'react'

export function useUnreadCount() {
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount)

  const query = useQuery({
    queryKey: ['unreadCount'],
    queryFn: getUnreadCount,
    refetchInterval: 30000, // poll every 30s as fallback
  })

  useEffect(() => {
    if (query.data !== undefined) {
      setUnreadCount(query.data)
    }
  }, [query.data, setUnreadCount])

  return query.data ?? 0
}
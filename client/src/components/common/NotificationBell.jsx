import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useNotificationStore } from '@/features/notifications/store/notificationStore'

export default function NotificationBell() {
  const unreadCount = useNotificationStore((s) => s.unreadCount)

  return (
    <Link to="/notifications" className="relative p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
      <Bell className="w-5 h-5" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </Link>
  )
}
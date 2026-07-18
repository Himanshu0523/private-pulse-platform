import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useNotificationStore } from '@/features/notifications/store/notificationStore'

export default function NotificationBell() {
  const unreadCount = useNotificationStore((s) => s.unreadCount)

  return (
    <Link 
      to="/notifications" 
      className="relative rounded-xl p-2 text-muted transition hover:bg-surface2 hover:text-text"
    >
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white ring-2 ring-surface">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </Link>
  )
}
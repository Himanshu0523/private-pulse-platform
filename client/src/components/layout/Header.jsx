import { Menu } from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import ThemeToggle from '@/components/common/ThemeToggle'
import ProfileMenu from '@/components/common/ProfileMenu'
import NotificationBell from '@/components/common/NotificationBell'
import { useNotificationSocket } from '@/features/notifications/hooks/useNotificationSocket'
import { useUnreadCount } from '@/features/notifications/hooks/useUnreadCount'


export default function Header() {
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)

  // Initialize real-time socket listener and fetch unread count
  useNotificationSocket()
  useUnreadCount()

  return (
    <header className="bg-white dark:bg-gray-800 border-b px-4 py-3 flex items-center justify-between md:justify-end">
      <button className="md:hidden" onClick={toggleSidebar}>
        <Menu className="w-6 h-6" />
      </button>
      <div className="flex items-center gap-4">
        <NotificationBell />
        <ThemeToggle />
        <ProfileMenu />
      </div>
    </header>
  )
}
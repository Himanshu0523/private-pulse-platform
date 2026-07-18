import { Menu } from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import ThemeToggle from '@/components/common/ThemeToggle'
import ProfileMenu from '@/components/common/ProfileMenu'
import NotificationBell from '@/components/common/NotificationBell'
import { useNotificationSocket } from '@/features/notifications/hooks/useNotificationSocket'
import { useUnreadCount } from '@/features/notifications/hooks/useUnreadCount'

export default function Header() {
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)

  useNotificationSocket()
  useUnreadCount()

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-surface/80 px-4 py-3 backdrop-blur-xl md:justify-end">
      <button
        className="rounded-xl p-2 text-text transition-colors hover:bg-surface2 md:hidden"
        onClick={toggleSidebar}
      >
        <Menu className="h-6 w-6" />
      </button>
      <div className="flex items-center gap-4">
        <NotificationBell />
        <ThemeToggle />
        <ProfileMenu />
      </div>
    </header>
  )
}
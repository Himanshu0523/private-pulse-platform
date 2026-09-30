import { Menu } from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import ThemeToggle from '@/components/common/ThemeToggle'
import ProfileMenu from '@/components/common/ProfileMenu'
import NotificationBell from '@/components/common/NotificationBell'
import { useNotificationSocket } from '@/features/notifications/hooks/useNotificationSocket'
import { useUnreadCount } from '@/features/notifications/hooks/useUnreadCount'
import { SmartSearch } from '@/features/search/components/SmartSearch'
import Logo from '@/components/common/Logo'
import { Link } from 'react-router-dom';

import E2eeStatusHeader from '@/components/common/E2eeStatusHeader'

export default function Header() {
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)

  useNotificationSocket()
  useUnreadCount()

  return (
    <header className="sticky top-0 z-40 h-14 flex items-center justify-between border-b border-[var(--pulse-border-subtle)] bg-[var(--pulse-bg-secondary)]/90 px-3 sm:px-4 backdrop-blur-md overflow-visible text-[var(--pulse-text-primary)]">
      <div className="flex items-center gap-2 sm:gap-4 h-full">
        <Link to="/" className="relative z-10 w-16 sm:w-20 h-full flex items-center">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none">
            <Logo imageSize="w-20 h-20 sm:w-24 sm:h-24" className="pointer-events-auto" />
          </div>
        </Link>
        <button
          className="rounded-[10px] p-2 text-[var(--pulse-text-primary)] transition-colors hover:bg-[var(--pulse-surface-hover)] md:hidden shrink-0"
          onClick={toggleSidebar}
          aria-label="Toggle Menu"
        >
          <Menu className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>
      </div>
      <div className="flex items-center gap-1.5 sm:gap-3 md:gap-4 shrink-0">
        <SmartSearch />
        <NotificationBell />
        <E2eeStatusHeader />
        <ThemeToggle />
        <ProfileMenu />
      </div>
    </header>
  )
}
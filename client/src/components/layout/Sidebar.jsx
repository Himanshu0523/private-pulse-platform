import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  MessageSquare,
  Video,
  Users,
  Bell,
  FolderOpen,
  DoorOpenIcon,
  Phone,
  ShieldOff,
} from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import Logo from '@/components/common/Logo' // Added the Logo import

const links = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/chat', icon: MessageSquare, label: 'Chat' },
  { to: '/friends', icon: Users, label: 'Friends' },
  { to: '/files', icon: FolderOpen, label: 'Files' },
  { to: '/calls', icon: Phone, label: 'Calls' },
  { to: '/rooms', icon: DoorOpenIcon, label: 'Rooms' },
  { to: '/notifications', icon: Bell, label: 'Notifications' },
  { to: '/friends/blocked', icon: ShieldOff, label: 'Blocked' },
]

export default function Sidebar() {
  const { sidebarOpen, setSidebarOpen } = useUIStore()

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`
          fixed md:static inset-y-0 left-0 z-50 w-64 bg-surface border-r border-border backdrop-blur-xl p-5 transform transition-all duration-300
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
        `}
      >
        <div className="px-2">
          <Logo imageSize="h-15 w-48"/>
        </div>
        <nav className="space-y-1">
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/friends'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-primary/15 border border-primary/30 text-primary shadow-lg shadow-primary/10"
                    : "text-muted hover:bg-surface2 hover:text-text"
                }`
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}
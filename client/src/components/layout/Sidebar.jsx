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

const links = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/chat', icon: MessageSquare, label: 'Chat' },
  { to: '/friends', icon: Users, label: 'Friends' },
  { to: '/files', icon: FolderOpen, label: 'Files' },
  { to: '/calls/history', icon: Phone, label: 'Calls' },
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
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`
          fixed md:static inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 border-r p-4 
          transform transition-transform duration-200
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0
        `}
      >
        <div className="text-xl font-bold mb-6 px-2">CollabApp</div>
        <nav className="space-y-1">
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 dark:bg-gray-700'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}
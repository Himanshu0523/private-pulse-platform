import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useLogout } from '@/features/auth/hooks/useLogout'
import { User, Settings, LogOut, Smile, Blocks } from 'lucide-react'
import UserStatusModal from '@/components/ui/UserStatusModal'

const STATUS_COLOR_MAP = {
  online: 'bg-emerald-500',
  away: 'bg-amber-500',
  busy: 'bg-rose-500',
  offline: 'bg-slate-400',
}

export default function ProfileMenu() {
  const [open, setOpen] = useState(false)
  const [showStatusModal, setShowStatusModal] = useState(false)
  const menuRef = useRef(null)
  const user = useAuthStore((s) => s.user)
  const logoutMutation = useLogout()

  const currentStatus = user?.status || 'online'
  const statusColor = STATUS_COLOR_MAP[currentStatus] || STATUS_COLOR_MAP.online

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <>
      <div className="relative shrink-0" ref={menuRef}>
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-surface2 transition-colors relative"
          aria-label="User profile menu"
        >
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm font-semibold shadow-sm overflow-hidden">
              {user?.avatar ? (
                <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                user?.displayName?.charAt(0)?.toUpperCase() || 'U'
              )}
            </div>
            <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ${statusColor} ring-2 ring-surface`} />
          </div>
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-56 bg-surface border border-border/80 rounded-xl shadow-xl py-1.5 z-[60] text-text backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="px-4 py-2 border-b border-border/80 mb-1">
              <p className="text-sm font-semibold truncate text-text">{user?.displayName || 'User'}</p>
              <p className="text-xs text-muted truncate mb-1">{user?.email}</p>
              {user?.customStatus && (
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-[11px] text-primary truncate max-w-full">
                  <span>{user.customStatus}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setOpen(false)
                setShowStatusModal(true)
              }}
              className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-text hover:bg-surface2 transition-colors"
            >
              <Smile className="w-4 h-4 text-primary" />
              <div className="flex-1 text-left flex items-center justify-between">
                <span>Set Status</span>
                <span className={`w-2 h-2 rounded-full ${statusColor}`} />
              </div>
            </button>

            <Link
              to="/profile"
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-text hover:bg-surface2 transition-colors"
              onClick={() => setOpen(false)}
            >
              <User className="w-4 h-4 text-muted" /> Profile
            </Link>

            <Link
              to="/settings"
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-text hover:bg-surface2 transition-colors"
              onClick={() => setOpen(false)}
            >
              <Settings className="w-4 h-4 text-muted" /> Settings
            </Link>

            <Link
              to="/integrations"
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-text hover:bg-surface2 transition-colors"
              onClick={() => setOpen(false)}
            >
              <Blocks className="w-4 h-4 text-muted" /> Integrations
            </Link>

            <div className="my-1 border-t border-border/80" />

            <button
              onClick={() => {
                setOpen(false)
                logoutMutation.mutate()
              }}
              className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-500 hover:bg-surface2 transition-colors font-medium"
            >
              <LogOut className="w-4 h-4" /> Log out
            </button>
          </div>
        )}
      </div>

      <UserStatusModal
        isOpen={showStatusModal}
        onClose={() => setShowStatusModal(false)}
      />
    </>
  )
}
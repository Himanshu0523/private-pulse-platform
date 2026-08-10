import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useLogout } from '@/features/auth/hooks/useLogout'
import { User, Settings, LogOut } from 'lucide-react'

export default function ProfileMenu() {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const user = useAuthStore((s) => s.user)
  const logoutMutation = useLogout()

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
    <div className="relative shrink-0" ref={menuRef}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-surface2 transition-colors"
        aria-label="User profile menu"
      >
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm font-semibold shadow-sm">
          {user?.displayName?.charAt(0)?.toUpperCase() || 'U'}
        </div>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-52 bg-surface border border-border rounded-xl shadow-xl py-1.5 z-[60] text-text backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
          <div className="px-4 py-2 border-b border-border mb-1">
            <p className="text-sm font-semibold truncate text-text">{user?.displayName || 'User'}</p>
            <p className="text-xs text-muted truncate">{user?.email}</p>
          </div>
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
          <div className="my-1 border-t border-border" />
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
  )
}
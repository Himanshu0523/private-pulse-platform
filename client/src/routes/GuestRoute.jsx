import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import Spinner from '@/components/ui/Spinner'

export function GuestRoute() {
  const { user, isLoading } = useAuthStore()
  if (isLoading) return <div className="flex h-screen w-full items-center justify-center bg-slate-50 dark:bg-slate-950"><Spinner size="lg" /></div>
  return !user ? <Outlet /> : <Navigate to="/dashboard" replace />
}
import { useAuthStore } from '@/store/authStore'
import { useNavigate } from 'react-router-dom'
import ProfileCard from '@/features/profile/components/ProfileCard'
import { Spinner } from '@/components/ui/Spinner'
import { ArrowLeft } from 'lucide-react'

export default function MyProfilePage() {
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()

  if (!user) return <Spinner center />

  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 animate-fadeInUp">
      <div className="flex items-center gap-3.5 mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-[10px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] hover:bg-[var(--pulse-surface-hover)] transition-colors shrink-0 cursor-pointer"
          title="Go Back"
        >
          <ArrowLeft className="h-4 w-4 text-[var(--pulse-text)]" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--pulse-text)]">Your Profile</h1>
          <p className="text-xs sm:text-sm text-[var(--pulse-text-secondary)] mt-0.5">
            How others see you on Pulse
          </p>
        </div>
      </div>
      <ProfileCard user={user} isOwn />
    </div>
  )
}
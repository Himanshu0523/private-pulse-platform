import { useParams, useNavigate } from 'react-router-dom'
import { useUserProfile } from '@/features/profile/hooks/useProfile'
import ProfileCard from '@/features/profile/components/ProfileCard'
import { useBlockUser } from '@/features/friends/hooks/useBlockUser'
import { Button } from '@/components/ui/Button'
import Spinner from '@/components/ui/Spinner'
import { useState } from 'react'
import { ArrowLeft, ShieldOff, ShieldCheck } from 'lucide-react'

export default function UserProfilePage() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { data: user, isLoading, error } = useUserProfile(userId)
  const { blockUser, unblockUser } = useBlockUser()
  const [isBlocked, setIsBlocked] = useState(false)

  if (isLoading) {
    return (
      <div className="flex h-64 w-full items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  if (error || !user) {
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-12 text-center">
        <div className="text-5xl mb-4">🔍</div>
        <h2 className="text-xl font-bold text-[var(--pulse-text)] mb-2">Person not found</h2>
        <p className="text-sm text-[var(--pulse-text-secondary)] mb-6">
          This profile may have been removed or the link might be wrong.
        </p>
        <Button variant="outline" onClick={() => navigate(-1)}>
          Go back
        </Button>
      </div>
    )
  }

  const handleBlockToggle = () => {
    if (isBlocked) {
      unblockUser(user._id)
      setIsBlocked(false)
    } else {
      blockUser(user._id)
      setIsBlocked(true)
    }
  }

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
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--pulse-text)]">
            {user.displayName}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--pulse-text-secondary)] mt-0.5">
            Member profile
          </p>
        </div>
      </div>

      <ProfileCard user={user} isOwn={false} />

      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={handleBlockToggle}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            isBlocked
              ? 'text-[var(--pulse-text-secondary)] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] hover:bg-[var(--pulse-surface-hover)]'
              : 'text-rose-500 border border-rose-500/30 bg-rose-500/5 hover:bg-rose-500/10'
          }`}
        >
          {isBlocked ? (
            <>
              <ShieldCheck className="w-3.5 h-3.5" />
              Unblock {user.displayName}
            </>
          ) : (
            <>
              <ShieldOff className="w-3.5 h-3.5" />
              Block {user.displayName}
            </>
          )}
        </button>
      </div>
    </div>
  )
}
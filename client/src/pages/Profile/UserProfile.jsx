import { useParams } from 'react-router-dom'
import { useUserProfile } from '@/features/profile/hooks/useProfile'
import ProfileCard from '@/features/profile/components/ProfileCard'
import { useBlockUser } from '@/features/friends/hooks/useBlockUser'
import { Button } from '@/components/ui/Button'
import Spinner from '@/components/ui/Spinner'
import { useState } from 'react'

export default function UserProfilePage() {
  const { userId } = useParams()
  const { data: user, isLoading, error } = useUserProfile(userId)
  const { blockUser, unblockUser } = useBlockUser()
  const [isBlocked, setIsBlocked] = useState(false) // We could fetch block status, but for simplicity toggle

  if (isLoading) return <div className="flex h-64 w-full items-center justify-center"><Spinner size="lg" /></div>
  if (error || !user) return <div className="text-center py-12 text-rose-500 font-medium">User not found.</div>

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
    <div className="py-8">
      <ProfileCard user={user} isOwn={false} />
      <div className="text-center mt-4">
        <Button
          variant={isBlocked ? 'outline' : 'secondary'}
          onClick={handleBlockToggle}
        >
          {isBlocked ? 'Unblock User' : 'Block User'}
        </Button>
      </div>
    </div>
  )
}
import { useParams } from 'react-router-dom'
import { useUserProfile } from '@/features/profile/hooks/useProfile'
import ProfileCard from '@/features/profile/components/ProfileCard'
import { useBlockUser } from '@/features/friends/hooks/useBlockUser'
import { Button } from '@/components/ui/Button'
import { useState } from 'react'

export default function UserProfilePage() {
  const { userId } = useParams()
  const { data: user, isLoading, error } = useUserProfile(userId)
  const { blockUser, unblockUser } = useBlockUser()
  const [isBlocked, setIsBlocked] = useState(false) // We could fetch block status, but for simplicity toggle

  if (isLoading) return <div>Loading...</div>
  if (error || !user) return <div className="text-red-500">User not found.</div>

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
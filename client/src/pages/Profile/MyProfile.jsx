import { useAuthStore } from '@/store/authStore'
import ProfileCard from '@/features/profile/components/ProfileCard'

export default function MyProfilePage() {
  const user = useAuthStore((s) => s.user)

  if (!user) return <div>Loading...</div>

  return (
    <div className="py-8">
      <ProfileCard user={user} isOwn />
    </div>
  )
}
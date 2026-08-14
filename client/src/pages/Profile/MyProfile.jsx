import { useAuthStore } from '@/store/authStore'
import ProfileCard from '@/features/profile/components/ProfileCard'
import { Spinner } from '@/components/ui/Spinner'

export default function MyProfilePage() {
  const user = useAuthStore((s) => s.user)

  if (!user) return <Spinner center />

  return (
    <div className="py-8">
      <ProfileCard user={user} isOwn />
    </div>
  )
}
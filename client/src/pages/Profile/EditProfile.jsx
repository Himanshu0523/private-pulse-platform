import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import EditProfileForm from '@/features/profile/components/EditProfileForm'
import AvatarUpload from '@/features/profile/components/AvatarUpload'

export default function EditProfilePage() {
  const navigate = useNavigate()

  return (
    <div className="py-8 space-y-8 max-w-md mx-auto px-4">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] hover:bg-[var(--pulse-surface-hover)] transition-colors cursor-pointer"
          title="Go Back"
        >
          <ArrowLeft className="h-5 w-5 text-[var(--pulse-text)]" />
        </button>
        <h1 className="text-2xl font-bold text-[var(--pulse-text)]">Edit Profile</h1>
      </div>
      <AvatarUpload />
      <EditProfileForm />
    </div>
  )
}
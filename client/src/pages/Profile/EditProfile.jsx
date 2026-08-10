import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import EditProfileForm from '@/features/profile/components/EditProfileForm'
import AvatarUpload from '@/features/profile/components/AvatarUpload'

export default function EditProfilePage() {
  const navigate = useNavigate()

  return (
    <div className="py-8 space-y-8 max-w-md mx-auto">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Go Back"
        >
          <ArrowLeft className="h-5 w-5 text-text" />
        </button>
        <h1 className="text-2xl font-bold">Edit Profile</h1>
      </div>
      <AvatarUpload />
      <EditProfileForm />
    </div>
  )
}
import EditProfileForm from '@/features/profile/components/EditProfileForm'
import AvatarUpload from '@/features/profile/components/AvatarUpload'

export default function EditProfilePage() {
  return (
    <div className="py-8 space-y-8">
      <AvatarUpload />
      <EditProfileForm />
    </div>
  )
}
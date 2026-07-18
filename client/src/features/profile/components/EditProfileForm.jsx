import { useForm } from 'react-hook-form'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useUpdateProfile } from '../hooks/useUpdateProfile'
import { useAuthStore } from '@/store/authStore'

export default function EditProfileForm() {
  const user = useAuthStore((s) => s.user)
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      displayName: user?.displayName || '',
      bio: user?.bio || '',
    },
  })
  const updateMutation = useUpdateProfile()

  const onSubmit = (data) => {
    console.log("Subitting: " , data)
    updateMutation.mutate(data)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-md mx-auto">
      <Input
        label="Display Name"
        {...register('displayName', { required: 'Display name is required' })}
        error={errors.displayName?.message}
      />
      <div>
        <label className="block text-sm font-medium mb-1">Bio</label>
        <textarea
          {...register('bio')}
          className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          rows={3}
          maxLength={200}
        />
      </div>
      <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
        {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
      </Button>
    </form>
  )
}
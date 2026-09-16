import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useUpdateProfile } from '../hooks/useUpdateProfile'
import { useAuthStore } from '@/store/authStore'
import DeleteAccountModal from './DeleteAccountModal'
import { Trash2 } from 'lucide-react'

export default function EditProfileForm() {
  const user = useAuthStore((s) => s.user)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      displayName: user?.displayName || '',
      bio: user?.bio || '',
    },
  })
  const updateMutation = useUpdateProfile()

  const onSubmit = (data) => {
    console.log("Submitting: " , data)
    updateMutation.mutate(data)
  }

  return (
    <div className="space-y-6 max-w-md mx-auto">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Display Name"
          {...register('displayName', { required: 'Display name is required' })}
          error={errors.displayName?.message}
        />
        <div>
          <label className="block text-sm font-medium mb-1">Bio</label>
          <textarea
            {...register('bio')}
            className="w-full border rounded-xl px-3 py-2 text-sm bg-background text-text border-border/80 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
            rows={3}
            maxLength={200}
          />
        </div>
        <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
          {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
        </Button>
      </form>

      {/* Danger Zone */}
      <Card className="p-4 border-rose-500/20 bg-rose-500/5">
        <h4 className="text-xs font-semibold mb-1.5 flex items-center gap-1.5 text-rose-500">
          <Trash2 size={14} />
          Danger Zone
        </h4>
        <p className="text-xs text-muted mb-3">
          Permanently delete your account and all associated messages, files, and data.
        </p>
        <button
          type="button"
          onClick={() => setShowDeleteModal(true)}
          className="px-3.5 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs font-medium transition-colors"
        >
          Delete Account
        </button>
      </Card>

      <DeleteAccountModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
      />
    </div>
  )
}
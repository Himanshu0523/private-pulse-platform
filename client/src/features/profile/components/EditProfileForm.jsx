import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useUpdateProfile } from '../hooks/useUpdateProfile'
import { useAuthStore } from '@/store/authStore'
import DeleteAccountModal from './DeleteAccountModal'
import { Trash2, User, FileText } from 'lucide-react'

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
    updateMutation.mutate(data)
  }

  return (
    <div className="space-y-6 max-w-md mx-auto">
      <Card className="p-5">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-2 rounded-xl bg-[var(--pulse-primary)]/10 text-[var(--pulse-primary)] shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--pulse-text)]">Your details</h3>
            <p className="text-xs text-[var(--pulse-text-secondary)]">This is how people see you across Pulse</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Display name"
            placeholder="How should people address you?"
            {...register('displayName', { required: 'A display name is required' })}
            error={errors.displayName?.message}
          />
          <div>
            <label className="block text-sm font-medium text-[var(--pulse-text)] mb-1.5">
              Bio <span className="text-[var(--pulse-text-secondary)] font-normal text-xs">(optional)</span>
            </label>
            <textarea
              {...register('bio')}
              placeholder="A short line about what you do or your role..."
              className="w-full border rounded-xl px-3.5 py-2.5 text-sm bg-[var(--pulse-background,var(--pulse-surface))] text-[var(--pulse-text)] border-[var(--pulse-border-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--pulse-primary)]/40 focus:border-[var(--pulse-primary)] placeholder:text-[var(--pulse-text-secondary)] resize-none transition-colors"
              rows={3}
              maxLength={200}
            />
            <p className="text-xs text-[var(--pulse-text-secondary)] mt-1">Max 200 characters</p>
          </div>
          <Button
            type="submit"
            className="w-full bg-[var(--pulse-primary)] hover:bg-[var(--pulse-primary-hover)] text-white border-none font-semibold"
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? 'Saving...' : 'Save changes'}
          </Button>
        </form>
      </Card>

      {/* Danger Zone */}
      <Card className="p-4 border-rose-500/20 bg-rose-500/5">
        <h4 className="text-xs font-semibold mb-1.5 flex items-center gap-1.5 text-rose-500">
          <Trash2 size={14} />
          Delete account
        </h4>
        <p className="text-xs text-[var(--pulse-text-secondary)] mb-3 leading-relaxed">
          Permanently removes your account, messages, and all uploaded files. This cannot be undone.
        </p>
        <button
          type="button"
          onClick={() => setShowDeleteModal(true)}
          className="px-3.5 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs font-semibold transition-colors cursor-pointer"
        >
          Delete my account
        </button>
      </Card>

      <DeleteAccountModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
      />
    </div>
  )
}
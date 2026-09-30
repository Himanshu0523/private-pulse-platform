import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import SettingsForm from '@/features/profile/components/SettingsForm'

export default function SettingsPage() {
  const navigate = useNavigate()

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 animate-fadeInUp">
      <div className="flex items-center gap-3.5 mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-[10px] border border-[var(--pulse-border-subtle)] bg-[var(--pulse-surface)] hover:bg-[var(--pulse-surface-hover)] transition-colors shrink-0 cursor-pointer"
          title="Go Back"
        >
          <ArrowLeft className="h-4 w-4 text-[var(--pulse-text-primary)]" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--pulse-text-primary)]">Settings</h1>
          <p className="text-xs sm:text-sm text-[var(--pulse-text-secondary)] mt-0.5">Manage your appearance, notifications, security credentials, and data privacy</p>
        </div>
      </div>
      <SettingsForm />
    </div>
  )
}
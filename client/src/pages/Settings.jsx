import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import SettingsForm from '@/features/profile/components/SettingsForm'

export default function SettingsPage() {
  const navigate = useNavigate()

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 animate-in fade-in duration-150">
      <div className="flex items-center gap-3.5 mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl border border-border/80 bg-surface2/50 hover:bg-surface2 transition-colors shrink-0"
          title="Go Back"
        >
          <ArrowLeft className="h-4 w-4 text-text" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-text">Workspace Settings</h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">Manage your appearance, notifications, security credentials, and data privacy</p>
        </div>
      </div>
      <SettingsForm />
    </div>
  )
}
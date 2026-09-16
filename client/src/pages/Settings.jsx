import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import SettingsForm from '@/features/profile/components/SettingsForm'

export default function SettingsPage() {
  const navigate = useNavigate()

  return (
    <div className="py-6 max-w-xl mx-auto px-4 sm:px-0 animate-in fade-in duration-150">
      <div className="flex items-center gap-3.5 mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl border border-border/80 bg-surface2/50 hover:bg-surface2 transition-colors"
          title="Go Back"
        >
          <ArrowLeft className="h-4 w-4 text-text" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-text">Workspace Settings</h1>
          <p className="text-xs text-muted">Manage your appearance, security, notifications, and data privacy</p>
        </div>
      </div>
      <SettingsForm />
    </div>
  )
}
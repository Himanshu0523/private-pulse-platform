import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import SettingsForm from '@/features/profile/components/SettingsForm'

export default function SettingsPage() {
  const navigate = useNavigate()

  return (
    <div className="py-8 max-w-lg mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Go Back"
        >
          <ArrowLeft className="h-5 w-5 text-text" />
        </button>
        <h1 className="text-2xl font-bold">Settings</h1>
      </div>
      <SettingsForm />
    </div>
  )
}
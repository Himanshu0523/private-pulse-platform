import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import apiClient from '@/services/axios'
import { Bell, Clock, Hash, VolumeX, ArrowLeft } from 'lucide-react'
import { useToast } from '@/context/ToastContext'

export default function NotificationPreferences() {
  const { user } = useAuthStore()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { isDirty },
  } = useForm({
    defaultValues: {
      dndEnabled: user?.settings?.notifications?.dnd?.enabled || false,
      dndStart: user?.settings?.notifications?.dnd?.start || '21:00',
      dndEnd: user?.settings?.notifications?.dnd?.end || '07:00',
      digestEnabled: user?.settings?.notifications?.digest?.enabled || false,
      digestTime: user?.settings?.notifications?.digest?.time || '08:00',
      keywords: (user?.settings?.notifications?.keywords || []).join(', '),
    },
  })

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const payload = {
        settings: {
          ...user?.settings,
          notifications: {
            ...user?.settings?.notifications,
            dnd: {
              enabled: data.dndEnabled,
              start: data.dndStart,
              end: data.dndEnd,
            },
            digest: {
              enabled: data.digestEnabled,
              time: data.digestTime,
            },
            keywords: data.keywords
              .split(',')
              .map(k => k.trim().toLowerCase())
              .filter(Boolean),
          },
        },
      }
      await apiClient.patch('/users/settings', payload)
      useAuthStore.getState().setUser({ 
        ...user, 
        settings: payload.settings 
      })
      showToast('Preferences saved successfully', 'success')
      setTimeout(() => {
        navigate(-1)
      }, 500)
    } catch (err) {
      showToast('Failed to save preferences', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-2xl mx-auto p-6 space-y-8">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Go Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Bell className="h-6 w-6 text-primary" /> Notification Preferences
        </h1>
      </div>

      {/* Do Not Disturb */}
      <section className="p-4 border border-border rounded-xl space-y-3">
        <div className="flex items-center gap-2 text-lg font-semibold"><Clock className="h-5 w-5" /> Do Not Disturb</div>
        <label className="flex items-center gap-2">
          <input type="checkbox" {...register('dndEnabled')} />
          <span>Enable DND</span>
        </label>
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm">From</label>
            <input type="time" {...register('dndStart')} className="w-full border rounded-md px-3 py-2 text-sm" />
          </div>
          <div className="flex-1">
            <label className="block text-sm">To</label>
            <input type="time" {...register('dndEnd')} className="w-full border rounded-md px-3 py-2 text-sm" />
          </div>
        </div>
      </section>

      {/* Daily Digest */}
      <section className="p-4 border border-border rounded-xl space-y-3">
        <div className="flex items-center gap-2 text-lg font-semibold"><Hash className="h-5 w-5" /> Smart Digest</div>
        <label className="flex items-center gap-2">
          <input type="checkbox" {...register('digestEnabled')} />
          <span>Bundle notifications into one daily summary</span>
        </label>
        <div>
          <label className="block text-sm">Delivery time</label>
          <input type="time" {...register('digestTime')} className="border rounded-md px-3 py-2 text-sm" />
        </div>
      </section>

      {/* Keyword Alerts */}
      <section className="p-4 border border-border rounded-xl space-y-3">
        <div className="flex items-center gap-2 text-lg font-semibold"><VolumeX className="h-5 w-5" /> Keyword Alerts</div>
        <p className="text-sm text-muted">Get notified only when messages contain these words (comma separated)</p>
        <input
          type="text"
          {...register('keywords')}
          placeholder="urgent, review needed, deadline"
          className="w-full border rounded-md px-3 py-2 text-sm"
        />
      </section>

      <button
        type="submit"
        disabled={loading || !isDirty}
        className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary/90 disabled:opacity-50"
      >
        Save Preferences
      </button>
    </form>
  )
}
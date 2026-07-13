import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useSettings } from '../hooks/useSettings'
import { useUpdateSettings } from '../hooks/useUpdateSettings'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useTheme } from '@/context/ThemeContext'

export default function SettingsForm() {
  const { data: settings, isLoading } = useSettings()
  const { register, handleSubmit, reset } = useForm()
  const updateMutation = useUpdateSettings()
  const { darkMode, toggleTheme } = useTheme()

  useEffect(() => {
    if (settings) {
      reset({
        emailNotifications: settings.notifications?.email ?? true,
        pushNotifications: settings.notifications?.push ?? true,
        profileVisibility: settings.privacy?.profileVisibility ?? 'public',
        theme: settings.theme ?? 'light',
      })
    }
  }, [settings, reset])

  const onSubmit = (data) => {
    updateMutation.mutate({
      notifications: { email: data.emailNotifications, push: data.pushNotifications },
      privacy: { profileVisibility: data.profileVisibility },
      theme: data.theme,
    })
  }

  if (isLoading) return <p>Loading settings...</p>

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-lg mx-auto">
      <Card>
        <h3 className="font-semibold mb-3">Notifications</h3>
        <div className="space-y-2">
          <label className="flex items-center gap-2">
            <input type="checkbox" {...register('emailNotifications')} />
            <span>Email notifications</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" {...register('pushNotifications')} />
            <span>Push notifications (in-app)</span>
          </label>
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold mb-3">Privacy</h3>
        <select {...register('profileVisibility')} className="border rounded px-3 py-2">
          <option value="public">Public</option>
          <option value="friends">Friends only</option>
          <option value="private">Private</option>
        </select>
      </Card>
      <Card>
        <h3 className="font-semibold mb-3">Theme</h3>
        <div className="flex gap-4 items-center">
          <select {...register('theme')} className="border rounded px-3 py-2">
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          <Button type="button" variant="outline" onClick={toggleTheme}>
            Toggle now (local)
          </Button>
        </div>
        <p className="text-xs text-gray-500 mt-1">Syncs with backend on save.</p>
      </Card>
      <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
        {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
      </Button>
    </form>
  )
}
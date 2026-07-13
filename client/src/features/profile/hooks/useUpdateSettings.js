import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateSettings } from '../api/settings'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/context/ToastContext'

export function useUpdateSettings() {
  const setUser = useAuthStore((s) => s.setUser)
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: updateSettings,
    onSuccess: (updatedSettings) => {
      // update user in auth store
      const user = useAuthStore.getState().user
      if (user) {
        const updatedUser = { ...user, settings: updatedSettings }
        useAuthStore.getState().setUser(updatedUser)
      }
      queryClient.invalidateQueries(['userSettings'])
      showToast('Settings saved')
    },
    onError: (error) => {
      showToast(error.response?.data?.message || 'Failed to save settings', 'error')
    },
  })
}
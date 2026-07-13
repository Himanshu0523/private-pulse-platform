import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateAvatar } from '../api/profile'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/context/ToastContext'

export function useUpdateAvatar() {
  const setUser = useAuthStore((s) => s.setUser)
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: updateAvatar,
    onSuccess: (data) => {
      // data = { avatar, user } from backend, but the spec says it returns { avatar, user }
      // We'll update the user in the store with the new avatar
      const user = useAuthStore.getState().user
      if (user) {
        const updatedUser = { ...user, avatar: data.avatar }
        useAuthStore.getState().setUser(updatedUser)
      }
      queryClient.invalidateQueries(['myProfile'])
      showToast('Avatar updated')
    },
    onError: (error) => {
      showToast(error.response?.data?.message || 'Avatar upload failed', 'error')
    },
  })
}
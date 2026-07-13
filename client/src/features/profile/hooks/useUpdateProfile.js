import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateProfile } from '../api/profile'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/context/ToastContext'

export function useUpdateProfile() {
  const setUser = useAuthStore((s) => s.setUser)
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: updateProfile,
    onSuccess: (updatedUser) => {
      setUser(updatedUser) // update auth store
      queryClient.invalidateQueries(['myProfile'])
      showToast('Profile updated successfully')
    },
    onError: (error) => {
      showToast(error.response?.data?.message || 'Update failed', 'error')
    },
  })
}
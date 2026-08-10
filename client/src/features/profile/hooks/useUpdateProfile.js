import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { updateProfile } from '../api/profile'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/context/ToastContext'

export function useUpdateProfile() {
  const setUser = useAuthStore((s) => s.setUser)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: updateProfile,
    onSuccess: (updatedUser) => {
      setUser(updatedUser) // update auth store
      queryClient.invalidateQueries(['myProfile'])
      showToast('Profile updated successfully', 'success')
      setTimeout(() => {
        navigate(-1)
      }, 500)
    },
    onError: (error) => {
      showToast(error.response?.data?.message || 'Update failed', 'error')
    },
  })
}
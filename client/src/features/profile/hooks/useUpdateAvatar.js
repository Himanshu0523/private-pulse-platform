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
      setUser(data.user);
      queryClient.invalidateQueries({
        queryKey: ['myProfile']
      }); 
      showToast('Avatar updated')
    },
    onError: (error) => {
      showToast(error.response?.data?.message || 'upload failed', 'error')
    },
  })
}
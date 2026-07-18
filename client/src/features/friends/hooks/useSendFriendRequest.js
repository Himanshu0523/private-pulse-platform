import { useMutation, useQueryClient } from '@tanstack/react-query'
import { sendFriendRequest } from '../api/friends'
import { useToast } from '@/context/ToastContext'

export function useSendFriendRequest() {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: sendFriendRequest,
    onSuccess: () => {
      showToast('Friend request sent 🚀')
      queryClient.invalidateQueries({ queryKey: ['friends'] })
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
      queryClient.invalidateQueries({ queryKey: ['sent-requests'] })
      queryClient.invalidateQueries({ queryKey: ['friend-recommendations'] })
    },
    onError: (error) => {
      showToast(error.response?.data?.message || 'Failed to send request', 'error')
    },
  })
}
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { blockUser, unblockUser } from '../api/friends'
import { useToast } from '@/context/ToastContext'

export function useBlockUser() {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  const blockMutation = useMutation({
    mutationFn: blockUser,
    onSuccess: () => {
      // ✅ Standardized to v5 object syntax
      queryClient.invalidateQueries({ queryKey: ['friends'] })
      queryClient.invalidateQueries({ queryKey: ['blockedUsers'] })
      showToast('User blocked')
    },
    onError: (error) => showToast(error.response?.data?.message || 'Block failed', 'error'),
  })

  const unblockMutation = useMutation({
    mutationFn: unblockUser,
    onSuccess: () => {
      // ✅ Standardized v5 object syntax
      queryClient.invalidateQueries({ queryKey: ['friends'] })
      queryClient.invalidateQueries({ queryKey: ['blockedUsers'] })
      showToast('User unblocked')
    },
    onError: (error) => showToast(error.response?.data?.message || 'Unblock failed', 'error'),
  })

  return { 
    blockUser: blockMutation.mutate, 
    unblockUser: unblockMutation.mutate,
    isBlocking: blockMutation.isPending,
    isUnblocking: unblockMutation.isPending
  }
}
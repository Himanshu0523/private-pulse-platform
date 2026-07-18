import { useMutation, useQueryClient } from '@tanstack/react-query'
import { acceptRequest, rejectRequest, cancelRequest } from '../api/friends'
import { useToast } from '@/context/ToastContext'

/**
 * Mutation hook — provides accept / reject / cancel actions for friend requests.
 * Pairs with `useFriendRequestsQuery` which handles data fetching.
 */
export function useFriendRequestsMutations() {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  const acceptMutation = useMutation({
    mutationFn: acceptRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
      queryClient.invalidateQueries({ queryKey: ['friends'] })
      showToast('Friend request accepted 🎉')
    },
    onError: (error) =>
      showToast(error.response?.data?.message || 'Accept failed', 'error'),
  })

  const rejectMutation = useMutation({
    mutationFn: rejectRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
      showToast('Friend request declined')
    },
    onError: (error) =>
      showToast(error.response?.data?.message || 'Reject failed', 'error'),
  })

  const cancelMutation = useMutation({
    mutationFn: cancelRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
      queryClient.invalidateQueries({ queryKey: ['sent-requests'] })
      showToast('Friend request cancelled')
    },
    onError: (error) =>
      showToast(error.response?.data?.message || 'Cancel failed', 'error'),
  })

  return {
    acceptMutation,
    rejectMutation,
    cancelMutation,
    // Convenience shorthands
    accept: acceptMutation.mutate,
    reject: rejectMutation.mutate,
    cancel: cancelMutation.mutate,
    isAccepting: acceptMutation.isPending,
    isRejecting: rejectMutation.isPending,
    isCancelling: cancelMutation.isPending,
  }
}

// Keep backward-compatible named export for existing imports
export { useFriendRequestsMutations as useFriendRequests }
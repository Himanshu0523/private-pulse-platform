import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getBlockedUsers, unblockUser } from '@/features/friends/api/friends'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { useToast } from '@/context/ToastContext'

export default function BlockedUsersPage() {
  const { data: blockedUsers, isLoading } = useQuery({
    queryKey: ['blockedUsers'],
    queryFn: getBlockedUsers,
  })
  
  const queryClient = useQueryClient()
  const { showToast } = useToast()
  
  const unblockMutation = useMutation({
    mutationFn: unblockUser,
    onSuccess: () => {
      // ✅ Standardized v5 syntax
      queryClient.invalidateQueries({ queryKey: ['blockedUsers'] })
      queryClient.invalidateQueries({ queryKey: ['friends'] })
      showToast('User unblocked')
    },
    onError: (error) => {
      showToast(error.response?.data?.message || 'Failed to unblock', 'error')
    },
  })

  if (isLoading) return <Spinner center />

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto w-full min-h-full">
      <h1 className="text-2xl font-bold mb-6 text-text">Blocked Users</h1>
      
      {/* Improved empty state handling */}
      {(!blockedUsers || blockedUsers.length === 0) && (
        <p className="text-gray-500">No blocked users.</p>
      )}

      <div className="grid gap-4">
        {blockedUsers?.map((user) => (
          <Card key={user._id} className="flex justify-between items-center p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-200 flex items-center justify-center">
                {user.displayName?.charAt(0)}
              </div>
              <div>
                <p className="font-medium">{user.displayName}</p>
                <p className="text-sm text-gray-500">{user.email}</p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => unblockMutation.mutate(user._id)}
              disabled={unblockMutation.isPending}
            >
              {unblockMutation.isPending ? 'Unblocking...' : 'Unblock'}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  )
}
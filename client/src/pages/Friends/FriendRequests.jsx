import { useFriendRequests } from '@/features/friends/hooks/useFriendRequests'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { acceptRequest, rejectRequest } from '@/features/friends/api/friends'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export default function FriendRequestsPage() {
  const { data: requests, isLoading } = useFriendRequests()
  const queryClient = useQueryClient()

  const acceptMutation = useMutation({
    mutationFn: acceptRequest,
    onSuccess: () => {
      queryClient.invalidateQueries(['friend-requests'])
      queryClient.invalidateQueries(['friends'])
    },
  })
  const rejectMutation = useMutation({
    mutationFn: rejectRequest,
    onSuccess: () => queryClient.invalidateQueries(['friend-requests']),
  })

  if (isLoading) return <div>Loading...</div>

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Friend Requests</h1>
      {requests?.length === 0 && <p>No pending requests.</p>}
      <div className="grid gap-4">
        {requests?.map((req) => (
          <Card key={req._id} className="flex justify-between items-center">
            <div>
              <p className="font-medium">{req.requester.displayName}</p>
              <p className="text-sm text-gray-500">{req.requester.email}</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => acceptMutation.mutate(req._id)}>Accept</Button>
              <Button variant="outline" onClick={() => rejectMutation.mutate(req._id)}>
                Reject
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
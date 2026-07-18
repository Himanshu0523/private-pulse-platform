import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useFriendRequestsQuery } from '@/features/friends/hooks/useFriendRequestsQuery'
import { useFriendRequestsMutations } from '@/features/friends/hooks/useFriendRequests'

export default function FriendRequestsPage() {
  const { data: requests = [], isLoading } = useFriendRequestsQuery()
  const { acceptMutation, rejectMutation } = useFriendRequestsMutations()

  if (isLoading) return <div className="p-4">Loading...</div>

  return (
    <div className="py-6">
      <h1 className="text-2xl font-bold mb-6">Friend Requests</h1>

      {requests.length === 0 && (
        <p className="text-gray-500">No pending requests.</p>
      )}

      <div className="grid gap-4">
        {requests.map((req) => (
          <Card key={req._id} className="flex justify-between items-center p-4">
            <div>
              <p className="font-medium">{req.requester?.displayName}</p>
              <p className="text-sm text-gray-500">{req.requester?.email}</p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => acceptMutation.mutate(req._id)}
                disabled={acceptMutation.isPending || rejectMutation.isPending}
              >
                {acceptMutation.isPending ? 'Accepting...' : 'Accept'}
              </Button>
              <Button
                variant="outline"
                onClick={() => rejectMutation.mutate(req._id)}
                disabled={acceptMutation.isPending || rejectMutation.isPending}
              >
                {rejectMutation.isPending ? 'Rejecting...' : 'Decline'}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
import { useFriends } from '@/features/friends/hooks/useFriends'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { removeFriend } from '@/features/friends/api/friends'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export default function FriendsListPage() {
  const { data: friends, isLoading } = useFriends()
  const queryClient = useQueryClient()
  const removeMutation = useMutation({
    mutationFn: removeFriend,
    onSuccess: () => queryClient.invalidateQueries(['friends']),
  })

  if (isLoading) return <div>Loading...</div>

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Friends</h1>
      <div className="grid gap-4">
        {friends?.map((friend) => (
          <Card key={friend._id} className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-200 flex items-center justify-center">
                {friend.displayName?.charAt(0)}
              </div>
              <div>
                <p className="font-medium">{friend.displayName}</p>
                <p className="text-sm text-gray-500">{friend.email}</p>
              </div>
            </div>
            <Button variant="outline" onClick={() => removeMutation.mutate(friend._id)}>
              Remove
            </Button>
          </Card>
        ))}
      </div>
    </div>
  )
}
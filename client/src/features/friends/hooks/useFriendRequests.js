import { useQuery } from '@tanstack/react-query'
import { getFriendRequests } from '../api/friends'

export function useFriendRequests() {
  return useQuery({
    queryKey: ['friend-requests'],
    queryFn: getFriendRequests,
  })
}
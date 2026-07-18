import { useQuery } from '@tanstack/react-query'
import { getFriendRequests } from '../api/friends'

/**
 * Query hook — fetches the list of incoming pending friend requests.
 * Used to DISPLAY the requests list in the UI.
 */
export function useFriendRequestsQuery() {
  return useQuery({
    queryKey: ['friend-requests'],
    queryFn: getFriendRequests,
    staleTime: 30 * 1000, // 30s
  })
}

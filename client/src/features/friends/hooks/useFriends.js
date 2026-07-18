import { useQuery } from '@tanstack/react-query'
import { getFriends } from '../api/friends'

export function useFriends() {
  return useQuery({
    queryKey: ['friends'],
    queryFn: getFriends,
    staleTime: 30 * 1000, // 30 seconds
    initialData: [],
  })
}
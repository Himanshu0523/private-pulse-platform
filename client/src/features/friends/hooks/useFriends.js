import { useQuery } from '@tanstack/react-query'
import { getFriends } from '../api/friends'

export function useFriends() {
  return useQuery({
    queryKey: ['friends'],
    queryFn: getFriends,
  })
}
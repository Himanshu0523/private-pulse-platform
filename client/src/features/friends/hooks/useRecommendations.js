import { useQuery } from '@tanstack/react-query'
import { getRecommendations } from '../api/friends'

export function useRecommendations() {
  return useQuery({
    queryKey: ['friend-recommendations'],
    queryFn: getRecommendations,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

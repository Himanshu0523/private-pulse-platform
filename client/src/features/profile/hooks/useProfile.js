import { useQuery } from '@tanstack/react-query'
import { getMyProfile, getUserProfile } from '../api/profile'

export function useMyProfile() {
  return useQuery({
    queryKey: ['myProfile'],
    queryFn: getMyProfile,
    staleTime: 1000 * 60 * 5, // 5 min
  })
}

export function useUserProfile(userId) {
  return useQuery({
    queryKey: ['userProfile', userId],
    queryFn: () => getUserProfile(userId),
    enabled: !!userId,
  })
}
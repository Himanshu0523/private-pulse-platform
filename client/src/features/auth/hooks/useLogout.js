import { useMutation } from '@tanstack/react-query'
import { logoutRequest } from '../api/logout'
import { useAuthStore } from '@/store/authStore'
import { useNavigate } from 'react-router-dom'

export function useLogout() {
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const navigate = useNavigate()

  return useMutation({
    mutationFn: logoutRequest,
    onSettled: () => {
      clearAuth()
      navigate('/login')
    },
  })
}
import { useMutation } from '@tanstack/react-query'
import { registerRequest } from '../api/register'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/context/ToastContext'
import { useNavigate } from 'react-router-dom'

export function useRegister() {
  const setTokens = useAuthStore((s) => s.setTokens)
  const setUser = useAuthStore((s) => s.setUser)
  const { showToast } = useToast()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: registerRequest,
    onSuccess: (data) => {
      setTokens(data.accessToken)
      setUser(data.user)
      showToast('Registration successful')
      navigate('/dashboard')
    },
    onError: (error) => {
      showToast(error.response?.data?.message || 'Registration failed', 'error')
    },
  })
}
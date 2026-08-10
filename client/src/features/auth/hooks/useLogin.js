import { useMutation } from '@tanstack/react-query'
import { loginRequest } from '../api/login'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/context/ToastContext'
import { useNavigate } from 'react-router-dom'
import { useEncryptionContext } from '@/context/EncryptionContext'

export function useLogin() {
  const setTokens = useAuthStore((s) => s.setTokens)
  const setUser = useAuthStore((s) => s.setUser)
  const { showToast } = useToast()
  const navigate = useNavigate()
  const { unlock } = useEncryptionContext()

  return useMutation({
    mutationFn: async (credentials) => {
      const response = await loginRequest(credentials);
      return { ...response, password: credentials.password };
    },
    onSuccess: (data) => {
      setTokens(data.accessToken)
      setUser(data.user)
      if (data.password) {
        unlock(data.password)
      }
      showToast('Logged in successfully')
      navigate('/dashboard')
    },
    onError: (error) => {
      console.log('Login error full:', error)
      const message = error.response?.data?.message || error.message || 'Login failed'
      showToast(message, 'error')
    },
  })
}
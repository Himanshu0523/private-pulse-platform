import { useMutation } from '@tanstack/react-query'
import { loginRequest } from '../api/login'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/context/ToastContext'
import { useNavigate } from 'react-router-dom'
import { useEncryptionContext } from '@/context/EncryptionContext'

export function useLogin({ onRequires2FA, onUnverifiedEmail } = {}) {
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
      if (data.requires2FA) {
        if (onRequires2FA) {
          onRequires2FA(data);
        }
        return;
      }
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
      if (error.response?.data?.code === 'EMAIL_NOT_VERIFIED' && onUnverifiedEmail) {
        onUnverifiedEmail(error.response.data);
        return;
      }
      let message = error.response?.data?.message;
      if (!message) {
        if (error.response?.status === 429) {
          message = 'Too many login attempts. Account temporarily locked for security. Please try again in 15 minutes.';
        } else {
          message = error.message || 'Login failed';
        }
      }
      showToast(message, 'error')
    },
  })
}
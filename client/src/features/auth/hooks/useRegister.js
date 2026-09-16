import { useMutation } from '@tanstack/react-query'
import { registerRequest } from '../api/register'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/context/ToastContext'
import { useNavigate } from 'react-router-dom'
import { useEncryptionContext } from '@/context/EncryptionContext'

export function useRegister() {
  const setTokens = useAuthStore((s) => s.setTokens)
  const setUser = useAuthStore((s) => s.setUser)
  const { showToast } = useToast()
  const navigate = useNavigate()
  const { unlock } = useEncryptionContext()

  return useMutation({
    mutationFn: async (credentials) => {
      const response = await registerRequest(credentials);
      return { ...response, password: credentials.password };
    },
    onSuccess: (data) => {
      if (data.requiresEmailVerification) {
        showToast(data.message || 'Please check your email to verify your account.', 'info')
        navigate('/verify-email', {
          state: {
            email: data.user?.email,
            devVerificationUrl: data.devVerificationUrl,
          },
        })
        return
      }
      setTokens(data.accessToken)
      setUser(data.user)
      if (data.password) {
        unlock(data.password)
      }
      showToast('Registration successful')
      navigate('/dashboard')
    },
    onError: (error, variables) => {
      const status = error.response?.status;
      const message = error.response?.data?.message || 'Registration failed';

      if (status === 409 || message.toLowerCase().includes('already registered')) {
        showToast('This email is already registered. Redirecting to login...', 'info');
        setTimeout(() => {
          navigate('/login', { state: { email: variables?.email } });
        }, 1200);
        return;
      }

      showToast(message, 'error');
    },
  })
}
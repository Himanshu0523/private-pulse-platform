import { useMutation } from '@tanstack/react-query'
import { loginRequest } from '../api/login'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/context/ToastContext'
import { useNavigate } from 'react-router-dom'

export function useLogin() {
  const setTokens = useAuthStore((s) => s.setTokens)
  const setUser = useAuthStore((s) => s.setUser)
  const { showToast } = useToast()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: loginRequest,
    onSuccess: (data) => {
      setTokens(data.accessToken)
      setUser(data.user)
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
import { createContext, useContext, useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import { useThemeStore } from '@/store/themeStore'
import { connectSocket, disconnectSocket } from '@/services/socket'

const AuthContext = createContext({ user: null })

export function AuthProvider({ children }) {
  const { accessToken, user, fetchUser } = useAuthStore()

  useEffect(() => {
    if (accessToken && !user) {
      fetchUser()
    } else if (!accessToken) {
      useAuthStore.setState({ isLoading: false })
    }
  }, [accessToken, user])

  // Apply theme from user settings on initial load
  useEffect(() => {
    if (user?.settings?.theme) {
      const theme = user.settings.theme
      const current = localStorage.getItem('theme')
      if (current !== theme) {
        localStorage.setItem('theme', theme)
        document.documentElement.classList.toggle('dark', theme === 'dark')
        useThemeStore.setState({ darkMode: theme === 'dark' })
      }
    }
  }, [user?.settings?.theme])

  useEffect(() => {
    if (accessToken) connectSocket()
    return () => disconnectSocket()
  }, [accessToken])

  return (
    <AuthContext.Provider value={{ user }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
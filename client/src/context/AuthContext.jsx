import { createContext, useContext, useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import { useTheme } from '@/context/ThemeContext'

const AuthContext = createContext({ user: null })

export function AuthProvider({ children }) {
  const { accessToken, user, fetchUser } = useAuthStore()
  const { setDarkMode } = useTheme()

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
        setDarkMode(theme === 'dark')
      }
    }
  }, [user?.settings?.theme, setDarkMode])


  return (
    <AuthContext.Provider value={{ user }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
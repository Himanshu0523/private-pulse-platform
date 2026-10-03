import { create } from 'zustand'

export const useThemeStore = create((set) => ({
  darkMode: localStorage.getItem('theme') === 'dark',
  toggleTheme: () => {
    set((state) => {
      const newMode = !state.darkMode
      localStorage.setItem('theme', newMode ? 'dark' : 'light')
      document.documentElement.classList.toggle('dark', newMode)
      document.documentElement.classList.toggle('light', !newMode)
      return { darkMode: newMode }
    })
  },
}))
import { create } from 'zustand'
import { getToken, removeToken, setToken } from '@/utils/token';
import apiClient from '@/services/axios';


export const useAuthStore = create((set) => ({
  user: null,
  accessToken: getToken(),
  isLoading: true,

setTokens: (accessToken) => {
  setToken(accessToken)
  set({ accessToken })
},

setUser: (user) => set({ user, isLoading: false }),

  fetchUser: async () => {
    try {
      const { data } = await apiClient.get('/auth/me')
      set({ user: data.user, isLoading: false })
    } catch {
      set({ user: null, isLoading: false })
    }
  },

  clearAuth: () => {
    removeToken();
    sessionStorage.removeItem('pulse_session_pass');
    set({ user: null, accessToken: null, isLoading: false })
  },
}))
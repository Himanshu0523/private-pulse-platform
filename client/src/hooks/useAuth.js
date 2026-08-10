// import { useState, useEffect, useCallback } from 'react';
// import apiClient from '@/services/axios';
// import { useAuthStore } from '@/store/authStore';
// import { getToken } from '@/utils/token';

// export function useAuth() {
//   const [user, setUser] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const store = useAuthStore();

//   const fetchUser = useCallback(async () => {
//     if (!getToken()) {
//       setUser(null);
//       setLoading(false);
//       return;
//     }
//     try {
//       const { data } = await apiClient.get('/auth/me');
//       setUser(data.user);
//       store.setUser(data.user);
//     } catch {
//       setUser(null);
//       store.clearAuth();
//     } finally {
//       setLoading(false);
//     }
//   }, [store]);

//   useEffect(() => {
//     fetchUser();
//   }, [fetchUser]);

//   const login = async (email, password) => {
//     const { data } = await apiClient.post('/auth/login', { email, password });
//     store.setTokens(data.accessToken);
//     setUser(data.user);
//   };

//   const register = async (email, password, displayName) => {
//     const { data } = await apiClient.post('/auth/register', { email, password, displayName });
//     store.setTokens(data.accessToken);
//     setUser(data.user);
//   };

//   const logout = async () => {
//     await apiClient.post('/auth/logout');
//     store.clearAuth();
//     setUser(null);
//   };

//   return { user, loading, login, register, logout };
// }



import { useState, useEffect, useCallback } from 'react';
import apiClient from '@/services/axios';
import { useAuthStore } from '@/store/authStore';
import { getToken } from '@/utils/token';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // FIX: Extract only the actions from Zustand so they are stable references.
  // This prevents the hook from re-rendering and looping when the store updates.
  const setUserInStore = useAuthStore((state) => state.setUser);
  const clearAuthInStore = useAuthStore((state) => state.clearAuth);
  const setTokensInStore = useAuthStore((state) => state.setTokens);

  const fetchUser = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await apiClient.get('/auth/me');
      setUser(data.user);
      setUserInStore(data.user);
    } catch {
      setUser(null);
      clearAuthInStore();
    } finally {
      setLoading(false);
    }
  }, [setUserInStore, clearAuthInStore]); // Dependencies are now stable

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        fetchUser();
      }
    });
    return () => {
      active = false;
    };
  }, [fetchUser]);

  const login = async (email, password) => {
    const { data } = await apiClient.post('/auth/login', { email, password });
    setTokensInStore(data.accessToken);
    setUser(data.user);
  };

  const register = async (email, password, displayName) => {
    const { data } = await apiClient.post('/auth/register', { email, password, displayName });
    setTokensInStore(data.accessToken);
    setUser(data.user);
  };

  const logout = async () => {
    await apiClient.post('/auth/logout');
    clearAuthInStore();
    setUser(null);
  };

  return { user, loading, login, register, logout };
}
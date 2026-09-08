import axios from 'axios';
import { API_BASE_URL } from '@/config';
import { getToken, setToken, removeToken } from '@/utils/token';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

let csrfTokenPromise = null;

/**
 * Retrieves the current CSRF token from cookies or fetches from backend bootstrap route.
 */
export const getCsrfToken = async () => {
  if (typeof document !== 'undefined') {
    const match = document.cookie.match(/(?:^|;\s*)csrfToken=([^;]+)/);
    if (match && match[1]) {
      return decodeURIComponent(match[1]);
    }
  }

  if (!csrfTokenPromise) {
    csrfTokenPromise = axios
      .get(`${API_BASE_URL}/csrf-token`, { withCredentials: true })
      .then((res) => res.data?.csrfToken || null)
      .catch(() => null)
      .finally(() => {
        csrfTokenPromise = null;
      });
  }

  return csrfTokenPromise;
};

// Request interceptor – reads token from localStorage and attaches CSRF token on mutations
apiClient.interceptors.request.use(async (config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const method = (config.method || 'get').toLowerCase();
  if (!['get', 'head', 'options'].includes(method)) {
    // Look up cookie synchronously first
    let csrf = null;
    if (typeof document !== 'undefined') {
      const match = document.cookie.match(/(?:^|;\s*)csrfToken=([^;]+)/);
      if (match && match[1]) csrf = decodeURIComponent(match[1]);
    }

    if (!csrf) {
      csrf = await getCsrfToken();
    }

    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf;
    }
  }

  return config;
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response interceptor – auto‑refresh access token and handle CSRF invalidation
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (!originalRequest) return Promise.reject(error);

    // Auto-retry on CSRF error once with a fresh token
    if (
      error.response?.status === 403 &&
      (error.response?.data?.code?.includes('CSRF') || error.response?.data?.message?.toLowerCase().includes('csrf')) &&
      !originalRequest._csrfRetry
    ) {
      originalRequest._csrfRetry = true;
      const freshCsrf = await axios
        .get(`${API_BASE_URL}/csrf-token`, { withCredentials: true })
        .then((res) => res.data?.csrfToken)
        .catch(() => null);

      if (freshCsrf) {
        originalRequest.headers['X-CSRF-Token'] = freshCsrf;
        return apiClient(originalRequest);
      }
    }

    // Do not attempt refresh on authentication endpoints themselves
    if (originalRequest.url?.includes('/auth/refresh') || originalRequest.url?.includes('/auth/login')) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const newToken = data.accessToken;
        setToken(newToken);
        apiClient.defaults.headers.common.Authorization = `Bearer ${newToken}`;
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        removeToken();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
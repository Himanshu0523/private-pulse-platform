import axios from 'axios';
import { API_BASE_URL } from '@/config';
import { getToken, setToken, removeToken } from '@/utils/token';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

let cachedCsrfToken = null;
let csrfTokenPromise = null;

/**
 * Retrieves the current CSRF token from in-memory cache, cookies, or backend endpoint.
 */
export const getCsrfToken = async () => {
  if (cachedCsrfToken) {
    return cachedCsrfToken;
  }

  if (typeof document !== 'undefined') {
    const match = document.cookie.match(/(?:^|;\s*)csrfToken=([^;]+)/);
    if (match && match[1]) {
      cachedCsrfToken = decodeURIComponent(match[1]);
      return cachedCsrfToken;
    }
  }

  if (!csrfTokenPromise) {
    csrfTokenPromise = axios
      .get(`${API_BASE_URL}/csrf-token`, { withCredentials: true })
      .then((res) => {
        const token = res.data?.csrfToken || res.headers?.['x-csrf-token'] || null;
        if (token) {
          cachedCsrfToken = token;
        }
        return token;
      })
      .catch(() => null)
      .finally(() => {
        csrfTokenPromise = null;
      });
  }

  return csrfTokenPromise;
};

// Auto pre-fetch CSRF token on initialization
if (typeof window !== 'undefined') {
  getCsrfToken().catch(() => {});
}

// Request interceptor – attaches Bearer token and CSRF token on mutations
apiClient.interceptors.request.use(async (config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const method = (config.method || 'get').toLowerCase();
  if (!['get', 'head', 'options'].includes(method)) {
    let csrf = cachedCsrfToken;
    if (!csrf && typeof document !== 'undefined') {
      const match = document.cookie.match(/(?:^|;\s*)csrfToken=([^;]+)/);
      if (match && match[1]) csrf = decodeURIComponent(match[1]);
    }

    if (!csrf) {
      csrf = await getCsrfToken();
    }

    if (csrf) {
      cachedCsrfToken = csrf;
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

// Response interceptor – auto‑refresh access token, update CSRF token cache, and handle CSRF invalidation
apiClient.interceptors.response.use(
  (response) => {
    // Keep cached CSRF token fresh if returned in response headers
    const returnedCsrf = response.headers?.['x-csrf-token'];
    if (returnedCsrf) {
      cachedCsrfToken = returnedCsrf;
    }
    return response;
  },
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
      cachedCsrfToken = null; // Clear stale token
      const freshCsrf = await getCsrfToken();

      if (freshCsrf) {
        cachedCsrfToken = freshCsrf;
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

    if (error.response?.status === 429) {
      const retryAfter =
        error.response.headers?.['retry-after'] ||
        error.response.headers?.['x-ratelimit-reset-after'] ||
        error.response.data?.error?.retryAfter;
      if (retryAfter) {
        error.retryAfter = parseInt(retryAfter, 10);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
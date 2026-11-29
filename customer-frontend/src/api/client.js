import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    'Content-Type': 'application/json',
    'X-App-Client': 'CUSTOMER',
  },
});

// CSRF token is kept in memory (read from /auth/csrf response), so it also works
// when the frontend and API are deployed on different domains (document.cookie can't see API cookies).
let csrfToken = null;
export async function ensureCsrf(force = false) {
  if (csrfToken && !force) return csrfToken;
  try {
    const { data } = await api.get('/auth/csrf');
    csrfToken = data?.data?.token || null;
  } catch {
    // ignore
  }
  return csrfToken;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (!['get', 'head', 'options'].includes(method) && !config.url?.includes('/auth/csrf')) {
    const token = await ensureCsrf();
    if (token) config.headers['X-XSRF-TOKEN'] = token;
  }
  return config;
});

let isRefreshing = false;
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    // CSRF token rotated/expired -> fetch a fresh one and retry once
    if (err.response?.status === 403 && !original._csrfRetry && !original.url?.includes('/auth/')) {
      original._csrfRetry = true;
      const token = await ensureCsrf(true);
      if (token) original.headers['X-XSRF-TOKEN'] = token;
      return api(original);
    }
    if (err.response?.status === 401 && !original._retry && !original.url?.includes('/auth/')) {
      if (!isRefreshing) {
        isRefreshing = true;
        original._retry = true;
        try {
          await api.post('/auth/refresh');
          isRefreshing = false;
          return api(original);
        } catch {
          isRefreshing = false;
        }
      }
    }
    return Promise.reject(err);
  }
);

export default api;
export { API_BASE };

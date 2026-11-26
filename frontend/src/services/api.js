import axios from 'axios';

function normalizeApiBaseUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return 'http://localhost:5000/api';
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

const API_BASE_URL = (function () {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) {
    console.error('VITE_API_URL is not defined');
    return '';
  }
  const trimmed = raw.replace(/\\/+$/, '');
  return `${trimmed}/api`;
})();

const CSRF_STORAGE_KEY = 'boneguard_csrf_token';
let inMemoryCsrfToken = null;

function getCookie(name) {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

function getStoredCsrfToken() {
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  try {
    return window.sessionStorage?.getItem(CSRF_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function setStoredCsrfToken(token) {
  inMemoryCsrfToken = token || null;
  try {
    if (token) {
      window.sessionStorage?.setItem(CSRF_STORAGE_KEY, token);
    } else {
      window.sessionStorage?.removeItem(CSRF_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCookie('boneguard_csrf') || getStoredCsrfToken();
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const csrfFromPayload = response?.data?.data?.csrfToken;
    if (csrfFromPayload) {
      setStoredCsrfToken(csrfFromPayload);
    }
    if (response?.config?.url?.includes('/auth/logout')) {
      setStoredCsrfToken(null);
    }
    return response;
  },
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected network error occurred.';
    const formatted = new Error(message);
    formatted.status = error?.response?.status || 500;
    formatted.errors = error?.response?.data?.errors || [];
    return Promise.reject(formatted);
  }
);

export function getImageContentUrl(imageId) {
  return `${API_BASE_URL}/images/${imageId}/content`;
}

export default api;

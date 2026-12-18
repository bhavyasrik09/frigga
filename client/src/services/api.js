import axios from 'axios';
import { tokenStorage } from '../utils/tokenStorage';

const configuredBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const API_BASE_URL =
  configuredBaseUrl || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

if (import.meta.env.PROD && !configuredBaseUrl) {
  console.warn('[DevTrack] VITE_API_BASE_URL is not configured for this production build.');
}

let unauthorizedHandler = null;

/**
 * Registers a callback (e.g., AuthContext logout) invoked when a 401 response occurs
 * on an authenticated request.
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = tokenStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }

    return Promise.reject(normalizeApiError(error));
  }
);

/**
 * Normalizes Axios/Express errors into a consistent shape for UI components.
 */
export function normalizeApiError(error) {
  if (error?.normalized) return error;

  const responseData = error?.response?.data;
  const fieldErrors = {};

  if (Array.isArray(responseData?.errors)) {
    for (const item of responseData.errors) {
      if (item.field && !fieldErrors[item.field]) {
        fieldErrors[item.field] = item.message;
      }
    }
  }

  return {
    normalized: true,
    status: error?.response?.status || 0,
    message:
      responseData?.message ||
      (error?.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : 'Unable to reach the server. Please check your connection.'),
    fieldErrors,
  };
}

export default api;


import axios from 'axios';

const isLocalDevUrl = (url = '') => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(String(url).trim());

const envApiUrl = import.meta.env.VITE_API_URL;
const envServerUrl = import.meta.env.VITE_SERVER_BASE_URL;

const API_BASE_URL =
  envApiUrl && !(import.meta.env.PROD && isLocalDevUrl(envApiUrl))
    ? envApiUrl
    : import.meta.env.PROD
      ? '/api'
      : 'http://localhost:5000/api';

export const SERVER_BASE_URL =
  envServerUrl && !(import.meta.env.PROD && isLocalDevUrl(envServerUrl))
    ? envServerUrl
    : import.meta.env.PROD
      ? ''
      : 'http://localhost:5000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

// Interceptor to inject JWT token for protected admin endpoints
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('aktapa_admin_token') || sessionStorage.getItem('aktapa_admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle 401 Unauthorized globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('aktapa_admin_token');
      localStorage.removeItem('aktapa_admin_user');
      sessionStorage.removeItem('aktapa_admin_token');
      sessionStorage.removeItem('aktapa_admin_user');
      window.dispatchEvent(new Event('aktapa_admin_logout'));
    }
    return Promise.reject(error);
  }
);

// Format full photo URL
export const getFullPhotoUrl = (url) => {
  if (!url) return '/assets/president.jpg';
  if (url.startsWith('/assets/') || url.startsWith('assets/')) {
    return url.startsWith('/') ? url : `/${url}`;
  }
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }
  return `${SERVER_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

export default api;

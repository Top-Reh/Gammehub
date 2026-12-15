import axios from 'axios';

// VITE_API_URL lets deployments choose the backend without editing components.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const TOKEN_KEY = 'gw_token';

export const api = axios.create({ baseURL: API_URL });
export const apiUrl = (path) => `${API_URL}${path}`;

// Images uploaded to the backend are stored as "/uploads/..."; anything else is already a full URL.
export const mediaUrl = (src) => (typeof src === 'string' && src.startsWith('/uploads/') ? apiUrl(src) : src || '');

// Attach the login token (if any) to every request made through `api`.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Turns an axios error into a message that is safe to show to the user.
export const errorMessage = (error, fallback = 'Something went wrong, please try again.') => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.request && !error.response) return 'Cannot reach the server. Is the backend running?';
  return fallback;
};

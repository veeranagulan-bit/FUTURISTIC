import axios from 'axios';
import { Capacitor } from '@capacitor/core';

export function getBackendBaseUrl() {
  const saved = localStorage.getItem('bc_server_url');
  if (saved) return saved.replace(/\/+$/, '');
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '');
  }
  if (Capacitor.isNativePlatform()) {
    return 'https://futuristic-btno.onrender.com';
  }
  return '';
}

const api = axios.create({
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const base = getBackendBaseUrl();
  config.baseURL = base ? `${base}/api` : '/api';

  const token = sessionStorage.getItem('bc_token') || localStorage.getItem('bc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

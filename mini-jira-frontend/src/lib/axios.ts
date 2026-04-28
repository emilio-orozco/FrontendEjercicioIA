// src/lib/axios.ts
// Instancia singleton de Axios con interceptores para JWT, refresh y 409

import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL as string,
  headers: { 'Content-Type': 'application/json' },
});

// Request: adjunta el access token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response: maneja 401 (refresh) y deja pasar 409 (Optimistic Locking)
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as typeof error.config & { _retry?: boolean };

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');

      if (refreshToken) {
        try {
          const { data } = await axios.post(
            `${import.meta.env.VITE_API_BASE_URL as string}/auth/refresh`,
            { refresh_token: refreshToken },
          );
          localStorage.setItem('access_token', data.access_token as string);
          original.headers.Authorization = `Bearer ${data.access_token as string}`;
          return apiClient(original);
        } catch {
          // Refresh falló: limpiar sesión y redirigir a login
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          window.location.href = '/login';
        }
      } else {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  },
);

export default apiClient;

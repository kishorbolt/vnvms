import { createBaseApiClient } from './publicApiClient';

const TOKEN_STORAGE_KEY = 'vnv_admin_access_token';
export const AUTH_UNAUTHORIZED_EVENT = 'vnv:auth-unauthorized';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export const apiClient = createBaseApiClient();

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAdminContext =
      window.location.pathname.startsWith('/admin') || import.meta.env.VITE_APP_TARGET === 'admin';
    if (error.response?.status === 401 && isAdminContext && window.location.pathname !== '/admin/login') {
      clearStoredToken();
      window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  }
);

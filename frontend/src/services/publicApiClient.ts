import axios, { AxiosInstance } from 'axios';
import { API_BASE_URL, API_CONFIG_ERROR } from '../utils/format';

export function createBaseApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: `${API_BASE_URL}/api/v1`,
    timeout: 30000,
  });

  client.interceptors.request.use((config) => {
    if (API_CONFIG_ERROR) {
      return Promise.reject(new Error(API_CONFIG_ERROR));
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (import.meta.env.DEV && axios.isAxiosError(error)) {
        const method = (error.config?.method || 'GET').toUpperCase();
        const url = `${error.config?.baseURL || ''}${error.config?.url || ''}`;
        const status = error.response?.status ?? 'NETWORK_ERROR';
        console.error(`[API Error] ${method} ${url} -> ${status}`, error.code || error.message);
      }
      return Promise.reject(error);
    }
  );

  return client;
}

export const publicApiClient = createBaseApiClient();

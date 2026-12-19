import axios from 'axios';
import { toSnakeCase, toCamelCase } from './utils';

const api = axios.create({
  baseURL: '/api/proxy', // Route all requests through Next.js proxy
  timeout: 20000, // Admin commands might take slightly longer for ledger reporting
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    let originalUrl = config.url || '';
    let method = config.method?.toUpperCase() || 'GET';

    // 1. Convert request parameters to snake_case
    if (config.params) {
      config.params = toSnakeCase(config.params);
    }

    // 2. Convert request body to snake_case
    if (config.data && !(config.data instanceof FormData)) {
      config.data = toSnakeCase(config.data);
    }

    // Append params to URL if they exist (for proxy compatibility)
    if (config.params) {
      const params = new URLSearchParams();
      Object.keys(config.params).forEach((key) => {
        if (config.params[key] !== undefined && config.params[key] !== null) {
          params.append(key, String(config.params[key]));
        }
      });
      const queryString = params.toString();
      if (queryString) {
        originalUrl += (originalUrl.includes('?') ? '&' : '?') + queryString;
      }
      config.params = undefined;
    }

    const extraHeaders: Record<string, string> = {};
    if (config.headers) {
      const authHeader =
        typeof config.headers.get === 'function'
          ? config.headers.get('Authorization') || config.headers.get('authorization')
          : (config.headers as any)['Authorization'] || (config.headers as any)['authorization'];
      if (authHeader) {
        extraHeaders['Authorization'] = String(authHeader);
      }
    }

    // Transform the request to proxy format
    config.method = 'POST';
    config.url = '';
    config.data = {
      endpoint: originalUrl,
      method: method,
      ...(method !== 'GET' && method !== 'HEAD' && config.data ? { body: config.data } : {}),
      headers: extraHeaders,
    };

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    // 3. Convert response data recursively to camelCase
    if (response.data) {
      response.data = toCamelCase(response.data);
    }
    return response;
  },
  (error) => {
    // Convert error response payload keys to camelCase for client handling
    if (error.response?.data) {
      error.response.data = toCamelCase(error.response.data);
    }
    // TOTP is mandatory for staff: the backend answers 403 TOTP_REQUIRED on
    // every admin route until it is enabled -> go to the enrolment screen.
    if (
      typeof window !== 'undefined' &&
      error.response?.status === 403 &&
      error.response?.data?.error?.code === 'TOTP_REQUIRED' &&
      window.location.pathname !== '/setup-2fa'
    ) {
      window.location.assign('/setup-2fa');
    }
    return Promise.reject(error);
  }
);

export default api;

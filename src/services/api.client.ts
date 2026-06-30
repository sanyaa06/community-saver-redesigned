import axios from 'axios';

// Create standardized Axios client
export const apiClient = axios.create({
  baseURL: '', // Empty base URL since we run unified full-stack server on the same origin
  timeout: 60000, // Large timeout for heavy Gemini vision analysis requests
});

// Automatically inject JWT Token into request headers if available
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('community_saver_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Intercept responses for global login expiration redirects
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear invalid credentials
      localStorage.removeItem('community_saver_token');
    }
    return Promise.reject(error);
  }
);


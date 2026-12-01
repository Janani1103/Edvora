// API Configuration
// Use environment variable or fallback to localhost for development
const getApiBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }

  // If running in browser on localhost, always use localhost:4000
  if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    return 'http://localhost:4000';
  }

  // In production deployed builds
  if (import.meta.env.PROD) {
    return 'https://lms-tili.onrender.com';
  }

  return 'http://localhost:4000';
};

const API_BASE_URL = getApiBaseUrl();

export const API_CONFIG = {
  BASE_URL: API_BASE_URL,
  API_URL: `${API_BASE_URL}/api`,
};

// Log API configuration (helpful for debugging)
console.log('API Configuration:', API_CONFIG);

export default API_CONFIG;



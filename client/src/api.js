import axios from 'axios';

// In production (built with `npm run build`) we default to a relative URL,
// so the app talks to whatever host served it — this is what you want when
// the backend serves the built frontend itself (see server/src/index.js).
// Set VITE_API_URL at build time if your frontend and backend are deployed
// to different hosts.
export const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:4000');

const api = axios.create({ baseURL: `${API_URL}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('truckgo_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;

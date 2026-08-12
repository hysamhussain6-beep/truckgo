import axios from 'axios';

// In-memory mirrors of AsyncStorage, kept in sync by ServerConfigContext / AuthContext
// so axios interceptors (and the socket layer) can read them synchronously.
let currentServerUrl = '';
let currentToken = null;

export function setApiServerUrl(url) {
  currentServerUrl = (url || '').replace(/\/+$/, '');
  api.defaults.baseURL = currentServerUrl ? `${currentServerUrl}/api` : undefined;
}

export function getApiServerUrl() {
  return currentServerUrl;
}

export function setApiToken(token) {
  currentToken = token;
}

const api = axios.create();

api.interceptors.request.use((config) => {
  if (currentToken) config.headers.Authorization = `Bearer ${currentToken}`;
  return config;
});

export default api;

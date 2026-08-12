import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getServerUrl, setServerUrl as persistServerUrl } from '../config/storage';
import { setApiServerUrl, getApiServerUrl } from '../config/api';
import api from '../config/api';

const ServerConfigContext = createContext(null);

export function ServerConfigProvider({ children }) {
  const [serverUrl, setServerUrlState] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const saved = await getServerUrl();
      if (saved) {
        setApiServerUrl(saved);
        setServerUrlState(saved);
      }
      setLoading(false);
    })();
  }, []);

  const updateServerUrl = useCallback(async (url) => {
    const clean = (url || '').trim().replace(/\/+$/, '');
    await persistServerUrl(clean);
    setApiServerUrl(clean);
    setServerUrlState(clean);
  }, []);

  const testConnection = useCallback(async (url) => {
    const clean = (url || '').trim().replace(/\/+$/, '');
    if (!clean) return { ok: false, error: 'Enter a server address' };
    try {
      const res = await api.get(`${clean}/api/health`, { timeout: 6000 });
      return res.data?.ok ? { ok: true } : { ok: false, error: 'Unexpected response from server' };
    } catch (e) {
      return { ok: false, error: e.message || 'Could not reach server' };
    }
  }, []);

  return (
    <ServerConfigContext.Provider
      value={{ serverUrl, loading, updateServerUrl, testConnection, getApiServerUrl }}
    >
      {children}
    </ServerConfigContext.Provider>
  );
}

export function useServerConfig() {
  const ctx = useContext(ServerConfigContext);
  if (!ctx) throw new Error('useServerConfig must be used within ServerConfigProvider');
  return ctx;
}

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { setApiToken } from '../config/api';
import { getToken, setToken as persistToken } from '../config/storage';
import { authSocket } from '../config/socket';
import { useServerConfig } from './ServerConfigContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { serverUrl, loading: serverLoading } = useServerConfig();
  const [user, setUser] = useState(null);
  const [driverProfile, setDriverProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = await getToken();
    if (!token) {
      setApiToken(null);
      setUser(null);
      setDriverProfile(null);
      setLoading(false);
      return;
    }
    setApiToken(token);
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setDriverProfile(res.data.driverProfile);
      authSocket(token);
    } catch (e) {
      await persistToken(null);
      setApiToken(null);
      setUser(null);
      setDriverProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!serverLoading && serverUrl) {
      refreshMe();
    } else if (!serverLoading && !serverUrl) {
      setLoading(false);
    }
  }, [serverLoading, serverUrl, refreshMe]);

  async function loginWithToken(token, userObj, driverProfileObj) {
    await persistToken(token);
    setApiToken(token);
    setUser(userObj);
    setDriverProfile(driverProfileObj || null);
    authSocket(token);
  }

  async function logout() {
    await persistToken(null);
    setApiToken(null);
    setUser(null);
    setDriverProfile(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, driverProfile, setDriverProfile, loading, loginWithToken, logout, refreshMe }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

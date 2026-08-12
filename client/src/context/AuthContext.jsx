import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api';
import { reauth } from '../socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [driverProfile, setDriverProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('truckgo_token');
    if (!token) {
      setUser(null);
      setDriverProfile(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setDriverProfile(res.data.driverProfile);
    } catch (e) {
      localStorage.removeItem('truckgo_token');
      setUser(null);
      setDriverProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  function loginWithToken(token, userObj, driverProfileObj) {
    localStorage.setItem('truckgo_token', token);
    setUser(userObj);
    setDriverProfile(driverProfileObj || null);
    reauth();
  }

  function logout() {
    localStorage.removeItem('truckgo_token');
    setUser(null);
    setDriverProfile(null);
  }

  return (
    <AuthContext.Provider value={{ user, driverProfile, setDriverProfile, loading, loginWithToken, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

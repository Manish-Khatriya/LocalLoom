import React, { createContext, useContext, useEffect, useState } from 'react';
import api, { ensureCsrf, setAccessToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      await ensureCsrf();
      const { data } = await api.get('/auth/me');
      const u = data.data;
      if (u && u.roles?.includes('ADMIN')) {
        setAdmin(u);
      } else {
        setAdmin(null);
      }
    } catch {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/admin/login', { email, password });
    setAccessToken(data.data?.accessToken || null);
    await ensureCsrf();
    setAdmin(data.data);
    return data.data;
  };

  const logout = async () => {
    try { await api.post('/auth/logout'); } finally { setAccessToken(null); setAdmin(null); }
  };

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAdminAuth = () => useContext(AuthContext);

import React, { createContext, useEffect, useMemo, useState } from 'react';
import { decodeJwt } from '../utils/jwt.js';
import { getStoredToken, setStoredToken, clearStoredToken } from './tokenStorage.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => {
    const t = getStoredToken();
    return t ? decodeJwt(t) : null;
  });

  useEffect(() => {
    const t = getStoredToken();
    setToken(t);
    setUser(t ? decodeJwt(t) : null);
  }, []);

  const login = (newToken) => {
    setStoredToken(newToken);
    const decoded = decodeJwt(newToken);
    setToken(newToken);
    setUser(decoded);
  };

  const logout = () => {
    clearStoredToken();
    setToken(null);
    setUser(null);
  };

  const value = useMemo(() => ({ token, user, login, logout }), [token, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}


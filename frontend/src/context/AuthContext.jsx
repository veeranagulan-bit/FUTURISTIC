import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';
import { initNativePush } from '../utils/nativePush';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = sessionStorage.getItem('bc_token') || localStorage.getItem('bc_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
        connectSocket(token);
        initNativePush(res.data.user);
      })
      .catch(() => {
        sessionStorage.removeItem('bc_token');
        localStorage.removeItem('bc_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, user: loggedUser } = res.data;
    sessionStorage.setItem('bc_token', token);
    localStorage.setItem('bc_token', token);
    setUser(loggedUser);
    connectSocket(token);
    initNativePush(loggedUser);
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const { token, user: newUser } = res.data;
    sessionStorage.setItem('bc_token', token);
    localStorage.setItem('bc_token', token);
    setUser(newUser);
    connectSocket(token);
    initNativePush(newUser);
    return newUser;
  };

  const updateUser = (updated) => {
    setUser((prev) => ({ ...prev, ...updated }));
  };

  const logout = () => {
    sessionStorage.removeItem('bc_token');
    localStorage.removeItem('bc_token');
    disconnectSocket();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

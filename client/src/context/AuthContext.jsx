import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('taskflow_token'));
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const applyUser = useCallback(
    (userData) => {
      setUser(userData);
      if (userData?.settings?.theme) {
        setTheme(userData.settings.theme);
      }
    },
    [setTheme]
  );

  const fetchCurrentUser = useCallback(async () => {
    const storedToken = localStorage.getItem('taskflow_token');
    if (!storedToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      if (data.success && data.user) {
        applyUser(data.user);
      } else {
        localStorage.removeItem('taskflow_token');
        setToken(null);
        setUser(null);
      }
    } catch {
      localStorage.removeItem('taskflow_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [applyUser]);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setToken(null);
    };
    window.addEventListener('taskflow:unauthorized', onUnauthorized);
    return () => window.removeEventListener('taskflow:unauthorized', onUnauthorized);
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('taskflow_token', data.token);
    setToken(data.token);
    applyUser(data.user);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('taskflow_token', data.token);
    setToken(data.token);
    applyUser(data.user);
    return data;
  };

  const setSession = (nextToken, nextUser) => {
    localStorage.setItem('taskflow_token', nextToken);
    setToken(nextToken);
    applyUser(nextUser);
  };

  const logout = async () => {
    try {
      if (localStorage.getItem('taskflow_token')) {
        await api.post('/auth/logout');
      }
    } catch {
      // Ignore logout network error
    } finally {
      localStorage.removeItem('taskflow_token');
      setToken(null);
      setUser(null);
    }
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        isManager: user?.role === 'admin' || user?.role === 'manager',
        login,
        register,
        logout,
        setSession,
        refreshUser: fetchCurrentUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

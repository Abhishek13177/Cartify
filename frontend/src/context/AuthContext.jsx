import React, { createContext, useState, useEffect } from 'react';
import API from '../api/axios';

export const AuthContext = createContext({
  user: null,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  updateUserContext: () => {},
  loading: false,
});

const USER_CACHE_KEY = 'cartify_user';

// Only non-sensitive UI fields are stored in localStorage for instant initial render.
// Full profile details (email, address, phone) are fetched from /api/auth/me.
const saveMinimalUserCache = (u) => {
  try {
    if (u && u.id) {
      localStorage.setItem(
        USER_CACHE_KEY,
        JSON.stringify({ id: u.id, name: u.name, role: u.role })
      );
    } else {
      localStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem(USER_CACHE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      return !localStorage.getItem(USER_CACHE_KEY);
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await API.get('/auth/me');
        const currentUser = res.data.user || res.data;
        setUser(currentUser);
        saveMinimalUserCache(currentUser);
      } catch {
        setUser(null);
        saveMinimalUserCache(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    const res = await API.post('/auth/login', { email, password });
    const currentUser = res.data.user || res.data;
    setUser(currentUser);
    saveMinimalUserCache(currentUser);
    return res.data;
  };

  const register = async (userData) => {
    const res = await API.post('/auth/register', userData);
    const currentUser = res.data.user || res.data;
    setUser(currentUser);
    saveMinimalUserCache(currentUser);
    return res.data;
  };

  const logout = async () => {
    const currentUserId = user?.id;
    try {
      await API.post('/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      try {
        localStorage.removeItem(USER_CACHE_KEY);
        if (currentUserId) {
          sessionStorage.removeItem(`cartify_orders_${currentUserId}`);
        }
      } catch {
        // Ignore storage errors
      }
      setUser(null);
    }
  };

  const updateUserContext = (updatedUser) => {
    setUser(updatedUser);
    saveMinimalUserCache(updatedUser);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUserContext, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

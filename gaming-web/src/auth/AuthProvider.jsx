import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, TOKEN_KEY } from '../api';
import { turnOffPush } from '../app/pwa';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True until we know whether a saved token is still valid, so protected
  // pages don't redirect to /login during a page refresh.
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api
      .get('/me')
      .then((res) => setUser(res.data))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const startSession = useCallback(({ token, user }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(user);
    return user;
  }, []);

  const login = useCallback(
    async (username, password) => startSession((await api.post('/login', { username, password })).data),
    [startSession]
  );

  const signup = useCallback(
    async (fields) => startSession((await api.post('/signup', fields)).data),
    [startSession]
  );

  const logout = useCallback(() => {
    // This phone stops getting the account's notifications; the token is still needed to say so.
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) void turnOffPush(token);
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  // Re-fetches the profile, e.g. after liking or saving posts elsewhere.
  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    try {
      setUser((await api.get('/me')).data);
    } catch (error) {
      if (error.response?.status === 401) logout();
    }
  }, [logout]);

  // After a password change or "log out other devices" only the new token works.
  const replaceToken = useCallback((token) => localStorage.setItem(TOKEN_KEY, token), []);

  const value = useMemo(
    () => ({ user, loading, isAdmin: user?.usertype === 'admin', login, signup, logout, refreshUser, updateUser: setUser, replaceToken }),
    [user, loading, login, signup, logout, refreshUser, replaceToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

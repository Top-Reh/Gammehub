import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

// { user, loading, isAdmin, login, signup, logout, refreshUser }
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};

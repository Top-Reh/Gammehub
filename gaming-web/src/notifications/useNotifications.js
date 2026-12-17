import { createContext, useContext } from 'react';

export const NotificationsContext = createContext(null);

// { unread, setUnread } — how many notifications the logged-in person hasn't seen.
export const useNotifications = () => {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used inside <NotificationsProvider>');
  return ctx;
};

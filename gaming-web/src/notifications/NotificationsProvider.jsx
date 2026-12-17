import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth/useAuth';
import { NotificationsContext } from './useNotifications';

const CHECK_EVERY = 60 * 1000;

// Keeps the number on the bell up to date: on login, every minute, and when the
// visitor comes back to the tab. Hidden tabs don't ask.
export default function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const userId = user?._id;
  const [state, setState] = useState({ userId: null, unread: 0 });

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      api
        .get('/notifications/unread')
        .then(({ data }) => !cancelled && setState({ userId, unread: data.unread }))
        .catch(() => {}); // the next check tries again
    };
    refresh();
    const timer = setInterval(refresh, CHECK_EVERY);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [userId]);

  const setUnread = useCallback((unread) => setState({ userId, unread }), [userId]);
  // A count that belongs to someone who logged out is never shown to the next person.
  const unread = userId && state.userId === userId ? state.unread : 0;
  const value = useMemo(() => ({ unread, setUnread }), [unread, setUnread]);

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

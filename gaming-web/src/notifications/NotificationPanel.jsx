import { useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../auth/useAuth';
import SectionStatus from '../SectionStatus';
import useFetch from '../useFetch';
import NotificationItem from './NotificationItem';
import { useNotifications } from './useNotifications';

// The list. Opening it marks everything in it as read; new ones stay highlighted until the next visit.
export default function NotificationPanel() {
  const { isAdmin } = useAuth();
  const { setUnread } = useNotifications();
  const { data, loading, error, reload } = useFetch('/notifications', { initial: null });

  useEffect(() => {
    if (!data?.unread || !data.newest) return;
    api
      .post('/notifications/read', { upTo: data.newest })
      .then((res) => setUnread(res.data.unread))
      .catch(() => {}); // they stay unread and are marked next time
  }, [data, setUnread]);

  if (error) return <div className="mt-5"><SectionStatus error={error} onRetry={reload} /></div>;
  if (loading || !data) {
    return (
      <div role="status" aria-label="Loading notifications" className="mt-5 space-y-2">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-16" />)}
      </div>
    );
  }
  if (data.items.length === 0) {
    return (
      <p className="mt-5 rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
        {isAdmin
          ? 'Nothing yet. Likes, comments and new followers will show up here.'
          : "Nothing yet. Follow an admin and you'll hear when they go live or post."}
      </p>
    );
  }
  return (
    <ul aria-label="Notifications" className="card mt-5 divide-y divide-line overflow-hidden">
      {data.items.map((n) => <NotificationItem key={n._id} notification={n} />)}
    </ul>
  );
}

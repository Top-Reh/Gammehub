import { useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../auth/useAuth';
import MatchSource from '../match/MatchSource';
import SectionStatus from '../SectionStatus';
import useFetch from '../useFetch';
import NotificationItem from './NotificationItem';
import { useNotifications } from './useNotifications';

// Your own notifications.
export default function NotificationPanel() {
  const { setUnread } = useNotifications();
  return <NotificationList path="/notifications" onRead={setUnread} />;
}

// The list. Opening it marks everything in it as read; new ones stay highlighted until the next visit.
// `onRead(unread)` receives how many are left.
export function NotificationList({ path, onRead }) {
  const { isAdmin } = useAuth();
  const { data, loading, error, reload } = useFetch(path, { initial: null });

  useEffect(() => {
    if (!data?.unread || !data.newest) return;
    api
      .post(`${path}/read`, { upTo: data.newest })
      .then((res) => onRead(res.data.unread))
      .catch(() => {}); // they stay unread and are marked next time
  }, [data, path, onRead]);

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
          : "Nothing yet. Follow a team or an admin and you'll hear about matches, streams and posts."}
      </p>
    );
  }
  return (
    <>
      <ul aria-label="Notifications" className="card mt-5 divide-y divide-line overflow-hidden">
        {data.items.map((n) => <NotificationItem key={n._id} notification={n} />)}
      </ul>
      <MatchSource matches={data.items.map((n) => n.match).filter(Boolean)} className="mt-3" />
    </>
  );
}

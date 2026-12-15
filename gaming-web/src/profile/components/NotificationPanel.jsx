import NotificationItem from './NotificationItem';

export default function NotificationPanel({ notifications }) {
  if (notifications.length === 0) {
    return (
      <p className="mt-5 rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
        Nothing here yet — you'll see updates as they happen.
      </p>
    );
  }
  return (
    <ul className="card mt-5 divide-y divide-line overflow-hidden">
      {notifications.map((n) => <NotificationItem key={n.id} notif={n} />)}
    </ul>
  );
}

import NotificationItem from '../NotificationItem';

export default function NotificationPanel({ notifications, accent = '#FF4F1F' }) {
  return (
    <div className="mx-6 mt-4 overflow-hidden rounded-md border border-[#1F2530] bg-[#141A24]">
      {notifications.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-[#6B7480]">
          Nothing here yet — you'll see updates as they happen.
        </p>
      ) : (
        notifications.map((n) => <NotificationItem key={n.id} notif={n} accent={accent} />)
      )}
    </div>
  );
}

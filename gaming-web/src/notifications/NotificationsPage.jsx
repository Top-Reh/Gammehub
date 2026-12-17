import { useLocation } from 'react-router-dom';
import NotificationPanel from './NotificationPanel';

// /notifications — inside <ProtectedRoute>. The key makes the bell reload the list when already here.
export default function NotificationsPage() {
  const { key } = useLocation();
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">Notifications</h1>
        <NotificationPanel key={key} />
      </div>
    </div>
  );
}

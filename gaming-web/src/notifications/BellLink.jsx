import { Link } from 'react-router-dom';
import { BellIcon } from '../ui/Icons';
import { useNotifications } from './useNotifications';

// Bell with the number of unread notifications, for the top menu.
export default function BellLink({ className = '', onClick }) {
  const { unread } = useNotifications();
  return (
    <Link
      to="/notifications"
      onClick={onClick}
      title="Notifications"
      aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
      className={`btn btn-ghost btn-sm relative ${className}`}
    >
      <BellIcon className="size-4" />
      {unread > 0 && (
        <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-live px-1 text-[10px] font-bold leading-none text-white">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Link>
  );
}

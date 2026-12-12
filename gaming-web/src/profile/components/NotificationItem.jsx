import { BellIcon, CalendarIcon, CommentIcon, HeartIcon } from '../../ui/Icons';

const ICONS = {
  like: HeartIcon,
  comment: CommentIcon,
  reply: CommentIcon,
  deadline: CalendarIcon,
  live: BellIcon
};

export default function NotificationItem({ notif }) {
  const Icon = ICONS[notif.type] || BellIcon;
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink">{notif.text}</p>
        <p className="mt-0.5 text-xs text-subtle">{notif.time}</p>
      </div>
    </li>
  );
}

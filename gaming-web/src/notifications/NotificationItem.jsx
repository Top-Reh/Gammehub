import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import { BellIcon, BoltIcon, CalendarIcon, CommentIcon, ImageIcon, PlayIcon, PlusIcon, ShieldIcon } from '../ui/Icons';
import { formatWhen, timeAgo } from '../format';
import { postPath, profilePath, streamPath } from '../paths';

const ICONS = { live: PlayIcon, schedule: CalendarIcon, post: ImageIcon, comment: CommentIcon, like: BoltIcon, follow: PlusIcon, request: ShieldIcon, approved: ShieldIcon, declined: ShieldIcon };

const Title = ({ children }) => <span className="font-medium">“{children}”</span>;

// What happened, after the person's name.
function Message({ n }) {
  switch (n.type) {
    case 'live':
      return <>{n.stream.status === 'live' ? 'is live now' : 'was live'}: <Title>{n.stream.title}</Title></>;
    case 'schedule':
      return <>scheduled <Title>{n.stream.title}</Title> for {formatWhen(n.stream.startTime)}</>;
    case 'post':
      return <>posted <Title>{n.post.caption}</Title></>;
    case 'comment':
      return <>commented on <Title>{n.post.caption}</Title></>;
    case 'like':
      return <>{n.others > 0 && `and ${n.others} ${n.others === 1 ? 'other' : 'others'} `}liked <Title>{n.post.caption}</Title></>;
    case 'follow':
      return 'started following you';
    case 'request':
      return 'asked to become an admin';
    case 'approved':
      return 'made you an admin';
    case 'declined':
      return 'declined your request to become an admin';
    default:
      return 'has news for you';
  }
}

const PAGES = { request: '/admin?tab=Requests', approved: '/settings/admin', declined: '/settings/admin' };
const linkTo = (n) => PAGES[n.type] ?? (n.stream ? streamPath(n.stream._id) : n.post ? postPath(n.post._id) : profilePath(n.actor.username));

export default function NotificationItem({ notification: n }) {
  const Icon = ICONS[n.type] || BellIcon;
  const live = n.type === 'live' && n.stream.status === 'live';
  return (
    <li className={n.read ? '' : 'bg-brand/5'}>
      <Link to={linkTo(n)} className="flex items-start gap-3 px-4 py-3.5 transition hover:bg-surface-2">
        <span className="relative shrink-0">
          <Avatar src={n.actor.profilePictureUrl} name={n.actor.username} className="size-10 rounded-full text-sm" />
          <span className={`absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full ring-2 ring-surface ${live ? 'bg-live text-white' : 'bg-brand text-bg'}`}>
            <Icon className="size-3" />
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm text-ink">
            <span className="font-semibold">{n.actor.username}</span> <Message n={n} />
          </span>
          {n.comment && <span className="mt-1 line-clamp-2 break-words text-sm text-muted">{n.comment}</span>}
          <span className="mt-0.5 block text-xs text-subtle">{timeAgo(n.createdAt)}</span>
        </span>
        {!n.read && (
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand">
            <span className="sr-only">New</span>
          </span>
        )}
      </Link>
    </li>
  );
}

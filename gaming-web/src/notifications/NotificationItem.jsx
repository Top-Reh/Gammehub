import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import { useAuth } from '../auth/useAuth';
import { BellIcon, BoltIcon, CalendarIcon, CommentIcon, ImageIcon, PlayIcon, PlusIcon, ShieldIcon, TrophyIcon } from '../ui/Icons';
import { formatWhen, timeAgo } from '../format';
import { hasScore, winnerOf } from '../match/score';
import { useScoresHidden } from '../match/spoilers';
import { matchPath, postPath, profilePath, streamPath } from '../paths';
import { follows } from '../team/following';

const ICONS = { live: PlayIcon, schedule: CalendarIcon, post: ImageIcon, comment: CommentIcon, like: BoltIcon, follow: PlusIcon, request: ShieldIcon, approved: ShieldIcon, declined: ShieldIcon };

const MATCH_ICONS = { upcoming: CalendarIcon, live: PlayIcon, finished: TrophyIcon };

const Title = ({ children }) => <span className="font-medium">“{children}”</span>;

// A match as it is now: planned, being played, or its result.
function MatchNews({ match: m }) {
  const hidden = useScoresHidden();
  const winner = hidden ? null : winnerOf(m);
  if (hidden && m.status === 'finished') return <><span className="font-semibold">{m.teamA} vs {m.teamB}</span> has ended. Open it to see the result</>;
  if (winner) {
    const [first, second] = winner === 'a' ? [m.teamA, m.teamB] : [m.teamB, m.teamA];
    return <><span className="font-semibold">{first}</span> beat {second} {Math.max(m.scoreA, m.scoreB)}–{Math.min(m.scoreA, m.scoreB)}</>;
  }
  const teams = <span className="font-semibold">{m.teamA} vs {m.teamB}</span>;
  if (m.status === 'live') return <>{teams} is live now</>;
  if (m.status === 'upcoming') return <>{teams}: {formatWhen(m.startTime)}</>;
  return <>{teams} ended{hasScore(m) && ` ${m.scoreA}–${m.scoreB}`}</>;
}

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

// Older notifications about admin requests, from before game accounts: they open the dashboard or settings.
const PAGES = { request: '/admin', approved: '/settings', declined: '/settings' };
const linkTo = (n) => PAGES[n.type] ?? (n.match ? matchPath(n.match._id) : n.stream ? streamPath(n.stream._id) : n.post ? postPath(n.post._id) : profilePath(n.actor.username));

export default function NotificationItem({ notification: n }) {
  const { user } = useAuth();
  const { match } = n;
  const Icon = (match ? MATCH_ICONS[match.status] : ICONS[n.type]) || BellIcon;
  const live = (n.stream ?? match)?.status === 'live' && ['live', 'match'].includes(n.type);
  // For a match: the logo of the team this person follows.
  const side = match && !follows(user, { game: match.game, name: match.teamA }) ? 'B' : 'A';
  const picture = match ? { whole: true, src: match[`team${side}Logo`], name: match[`team${side}`] } : { src: n.actor.profilePictureUrl, name: n.actor.username };
  return (
    <li className={n.read ? '' : 'bg-brand/5'}>
      <Link to={linkTo(n)} className="flex items-start gap-3 px-4 py-3.5 transition hover:bg-surface-2">
        <span className="relative shrink-0">
          <Avatar {...picture} className={`size-10 text-sm ${match ? 'rounded-lg bg-white/5 p-1 ring-1 ring-line' : 'rounded-full'}`} />
          <span className={`absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full ring-2 ring-surface ${live ? 'bg-live text-white' : 'bg-brand text-bg'}`}>
            <Icon className="size-3" />
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm text-ink">
            {match ? <MatchNews match={match} /> : <><span className="font-semibold">{n.actor.username}</span> <Message n={n} /></>}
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

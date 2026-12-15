import { useState } from 'react';
import { Link } from 'react-router-dom';
import { streamPath } from '../paths';
import { mediaUrl } from '../api';
import Avatar from '../Avatar';
import { compactNumber, formatWhen } from '../format';
import { EyeIcon } from './Icons';
import UserLink from './UserLink';
import PlatformBadge from './PlatformBadge';

// 16:9 thumbnail, or a quiet placeholder if there is none / it fails to load.
function Thumbnail({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`relative overflow-hidden bg-surface-2 ${className}`}>
      {src && !failed ? (
        <img
          src={mediaUrl(src)}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface-2 to-surface">
          <svg viewBox="0 0 32 32" className="size-10 opacity-30" aria-hidden="true">
            <path d="M16 2 28.1 9v14L16 30 3.9 23V9Z" className="fill-muted" />
          </svg>
        </div>
      )}
    </div>
  );
}

const StatusBadge = ({ stream }) =>
  stream.status === 'live' ? (
    <span className="badge-live">LIVE</span>
  ) : (
    <span className="chip border-transparent bg-black/60 text-ink backdrop-blur">{formatWhen(stream.startTime)}</span>
  );

// The title link covers the whole card (::after), so the card is one big click target
// while the host's profile link (z-10) stays clickable on top of it.
const STRETCH = 'after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-brand';

// variant "card": thumbnail on top (grids). variant "compact": small row (sidebars).
export default function StreamCard({ stream, variant = 'card' }) {
  const isLive = stream.status === 'live';

  if (variant === 'compact') {
    return (
      <article className="group relative flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-surface-2">
        <Thumbnail src={stream.thumbnail} alt="" className="aspect-video w-28 shrink-0 rounded-lg" />
        <div className="min-w-0">
          <p className="text-xs font-medium text-brand">{isLive ? 'Live now' : formatWhen(stream.startTime)}</p>
          <h3 className="truncate text-sm font-semibold">
            <Link to={streamPath(stream._id)} className={STRETCH}>{stream.title}</Link>
          </h3>
          <p className="truncate text-xs text-muted">
            <UserLink username={stream.username} author={stream.author} className="relative z-10">{stream.username}</UserLink>
          </p>
        </div>
      </article>
    );
  }

  return (
    <article className="group relative">
      <div className="relative">
        <Thumbnail
          src={stream.thumbnail}
          alt={stream.title}
          className="aspect-video rounded-xl ring-1 ring-line transition group-hover:ring-brand/60"
        />
        <div className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        <div className="absolute left-3 top-3">
          <StatusBadge stream={stream} />
        </div>
        {isLive && stream.viewers > 0 && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium backdrop-blur">
            <EyeIcon className="size-3.5" />
            {compactNumber(stream.viewers)}
          </span>
        )}
        <PlatformBadge stream={stream} className="absolute bottom-3 right-3" />
      </div>
      <div className="mt-3 flex gap-3">
        <UserLink username={stream.username} author={stream.author} className="relative z-10 shrink-0" aria-label={`${stream.username}'s profile`}>
          <Avatar name={stream.username} className="size-9 rounded-full text-sm" />
        </UserLink>
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold leading-snug">
            <Link to={streamPath(stream._id)} className={STRETCH}>{stream.title}</Link>
          </h3>
          <p className="truncate text-sm text-muted">
            <UserLink username={stream.username} author={stream.author} className="relative z-10">{stream.username}</UserLink>
          </p>
          {stream.game && <p className="truncate text-xs text-subtle">{stream.game}</p>}
        </div>
      </div>
    </article>
  );
}

export function StreamCardSkeleton({ variant = 'card' }) {
  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-3 p-2">
        <div className="skeleton aspect-video w-28 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3 w-1/3" />
          <div className="skeleton h-3 w-3/4" />
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="skeleton aspect-video" />
      <div className="mt-3 flex gap-3">
        <div className="skeleton size-9 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3 w-3/4" />
          <div className="skeleton h-3 w-1/2" />
        </div>
      </div>
    </div>
  );
}

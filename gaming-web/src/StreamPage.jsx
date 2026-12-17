import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import useFetch from './useFetch';
import { mediaUrl } from './api';
import Avatar from './Avatar';
import SectionStatus from './SectionStatus';
import StreamList from './StreamList';
import Countdown from './ui/Countdown';
import FollowButton from './ui/FollowButton';
import UserLink from './ui/UserLink';
import PlatformBadge from './ui/PlatformBadge';
import { ExternalIcon, PlayIcon, ShareIcon } from './ui/Icons';
import { ExpandableText } from './post/PostParts';
import { compactNumber, formatLongDate, formatTime, formatWhen, timeAgo } from './format';
import { hostOf, platformOf, safeUrl } from './platforms';
import { absoluteUrl, streamPath } from './paths';

const NotFound = () => (
  <div className="card px-6 py-16 text-center">
    <h1 className="font-display text-2xl font-semibold">Stream not found</h1>
    <p className="mt-2 text-sm text-muted">It may have been removed by its host.</p>
    <Link to="/schedule" className="btn btn-primary mt-6">See the schedule</Link>
  </div>
);

// Opens the original stream in a new tab: no page in between, nothing added by us.
// rel="noopener noreferrer" so the other site can't control this tab or see where the visitor came from.
const SourceLink = ({ href, className, children, ...rest }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={className} {...rest}>
    {children}
  </a>
);

const watchLabel = (stream, name) =>
  stream.status === 'ended' ? `Watch the replay on ${name}` : stream.status === 'live' ? `Watch live on ${name}` : `Open on ${name}`;

// The big 16:9 "player": the stream's picture with a play button that goes to the source.
function Player({ stream }) {
  const link = safeUrl(stream.url);
  const platform = platformOf(stream);
  const name = platform?.name || hostOf(stream.url) || 'the source';

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-surface-2 ring-1 ring-line">
      {stream.thumbnail && <img src={mediaUrl(stream.thumbnail)} alt="" className="absolute inset-0 size-full object-cover" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />

      <div className="absolute left-4 top-4 flex items-center gap-2">
        {stream.status === 'live' && <span className="badge-live">LIVE</span>}
        {stream.status === 'upcoming' && <span className="chip border-transparent bg-black/60 text-ink">{formatWhen(stream.startTime)}</span>}
        {stream.status === 'ended' && <span className="chip border-transparent bg-black/60 text-ink">Ended</span>}
        {stream.status === 'live' && stream.viewers > 0 && (
          <span className="rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium">{compactNumber(stream.viewers)} watching</span>
        )}
      </div>
      <PlatformBadge stream={stream} className="absolute right-4 top-4" />

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
        {link ? (
          <SourceLink href={link.href} className="group flex flex-col items-center gap-3" aria-label={`${watchLabel(stream, name)} (opens ${hostOf(stream.url)})`}>
            <span className="flex size-16 items-center justify-center rounded-full bg-white text-black shadow-2xl transition group-hover:scale-110 sm:size-20">
              <PlayIcon filled className="ml-1 size-7 sm:size-9" />
            </span>
            <span className="font-display text-lg font-semibold drop-shadow sm:text-xl">{watchLabel(stream, name)}</span>
            <span className="flex items-center gap-1 text-xs text-ink/75">
              {hostOf(stream.url)} <ExternalIcon className="size-3.5" />
            </span>
          </SourceLink>
        ) : (
          <>
            <span className="flex size-16 items-center justify-center rounded-full bg-white/15 sm:size-20">
              <PlayIcon className="ml-1 size-7 text-ink/60 sm:size-9" />
            </span>
            <p className="text-sm text-ink/80">The host hasn't added a stream link yet.</p>
          </>
        )}
      </div>
    </div>
  );
}

// Host avatar, name, follower count and Follow button. Old sample streams have no account behind
// them (no author), so there is nothing to look up.
function Host({ stream }) {
  return stream.author ? <HostWithProfile stream={stream} /> : <HostRow stream={stream} profile={null} />;
}

function HostWithProfile({ stream }) {
  const { data: profile, setData } = useFetch(`/users/${encodeURIComponent(stream.username)}`, { initial: null });
  return <HostRow stream={stream} profile={profile} onFollowers={(followers) => setData((p) => ({ ...p, followers }))} />;
}

function HostRow({ stream, profile, onFollowers }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <UserLink username={stream.username} author={stream.author} className="shrink-0" aria-label={`${stream.username}'s profile`}>
        <Avatar src={profile?.profilePictureUrl} name={stream.username} className="size-10 rounded-full text-sm" />
      </UserLink>
      <div className="min-w-0">
        <UserLink username={stream.username} author={stream.author} className="block truncate font-semibold">{stream.username}</UserLink>
        {profile && (
          <p className="text-xs text-muted">{compactNumber(profile.followers)} {profile.followers === 1 ? 'follower' : 'followers'}</p>
        )}
      </div>
      {profile && <FollowButton profile={profile} onFollowers={onFollowers} className="ml-2" />}
    </div>
  );
}

function ShareButton({ stream }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = absoluteUrl(streamPath(stream._id));
    try {
      if (navigator.share) return await navigator.share({ title: stream.title, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // dismissed or not allowed: nothing to do
    }
  };
  return (
    <button type="button" onClick={share} className="btn btn-ghost">
      <ShareIcon className="size-4" /> {copied ? 'Link copied' : 'Share'}
    </button>
  );
}

// The grey box under the title, like YouTube's description: when, how many, then facts.
function About({ stream }) {
  const link = safeUrl(stream.url);
  const summary =
    stream.status === 'live'
      ? `${stream.viewers > 0 ? `${compactNumber(stream.viewers)} watching · ` : ''}Started ${timeAgo(stream.startTime)}`
      : stream.status === 'upcoming'
        ? `Scheduled for ${formatLongDate(stream.startTime)} · ${formatTime(stream.startTime)}`
        : `Streamed ${formatLongDate(stream.startTime)}`;

  const facts = [
    ['Game', stream.game],
    ['Platform', platformOf(stream)?.name],
    ['Source', link && (
      <SourceLink href={link.href} className="inline-flex items-center gap-1 text-brand hover:underline">
        {hostOf(stream.url)} <ExternalIcon className="size-3.5" />
      </SourceLink>
    )],
    [stream.status === 'upcoming' ? 'Starts' : 'Started', `${formatLongDate(stream.startTime)}, ${formatTime(stream.startTime)}`]
  ].filter(([, value]) => value);

  return (
    <section aria-label="About this stream" className="mt-4 rounded-2xl bg-surface-2/70 p-4 text-sm">
      <p className="font-semibold">{summary}</p>
      {stream.description ? (
        <ExpandableText text={stream.description} lines="line-clamp-3" className="mt-2 text-ink/85" />
      ) : (
        <p className="mt-2 text-muted">No description.</p>
      )}
      <dl className="mt-4 grid gap-x-6 gap-y-2 border-t border-line pt-4 sm:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 sm:block">
            <dt className="text-xs uppercase tracking-wider text-subtle">{label}</dt>
            <dd className="sm:mt-0.5">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function StreamView({ stream }) {
  const link = safeUrl(stream.url);
  const platform = platformOf(stream);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0">
        <Player stream={stream} />

        <h1 className="mt-4 font-display text-xl font-semibold leading-snug sm:text-2xl">{stream.title}</h1>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Host stream={stream} />
          <div className="flex flex-wrap gap-2">
            {link && (
              <SourceLink href={link.href} className="btn btn-primary">
                {watchLabel(stream, platform?.name || hostOf(stream.url))} <ExternalIcon className="size-4" />
              </SourceLink>
            )}
            <ShareButton stream={stream} />
          </div>
        </div>

        <About stream={stream} />
      </div>

      <aside className="min-w-0 space-y-8">
        {stream.status === 'upcoming' && (
          <div className="card p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand">Starts in</p>
            <Countdown to={stream.startTime}>
              <p className="text-sm text-muted">Starting any minute now…</p>
            </Countdown>
          </div>
        )}
        <StreamList status="live" excludeId={stream._id} layout="list" limit={5} title="Live now" link="/live" linkText="All" />
        <StreamList status="upcoming" excludeId={stream._id} layout="list" limit={5} title="Up next" link="/schedule" linkText="All" />
      </aside>
    </div>
  );
}

// /streams/:id
export default function StreamPage() {
  const { id } = useParams();
  const { data: stream, loading, error, reload } = useFetch(`/streams/${id}`, { initial: null });

  return (
    <div className="container-page py-6 sm:py-8">
      {error === 'Stream not found' || error === 'Invalid stream id' ? (
        <NotFound />
      ) : error ? (
        <SectionStatus error={error} onRetry={reload} />
      ) : loading || !stream ? (
        <div role="status" aria-label="Loading stream" className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="skeleton aspect-video" />
          <div className="skeleton h-72" />
        </div>
      ) : (
        <StreamView key={stream._id} stream={stream} />
      )}
    </div>
  );
}
